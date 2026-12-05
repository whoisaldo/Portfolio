//! The "Break the Wi-Fi" figure's engine: Eternal Monitor's own frame
//! reassembler (`proto/src/reassembly.rs`, linked unchanged from the commit
//! build.sh exports) on the host and link model of the project's Wi-Fi test,
//! `proto/tests/wifi_repair_sim.rs`, compiled to WebAssembly.
//!
//! What it keeps from that test: a host that sends 60 frames a second in
//! fragments 50 us apart, a keyframe every 30 frames and on request, keeps
//! every fragment and answers each repair request at once, and grants at most
//! one keyframe per 500 ms; an iPad that ticks its reassembler every
//! millisecond and asks for a keyframe at most once per 500 ms; a link whose
//! every datagram is lost independently, some of whose uplink datagrams leave
//! 50 to 150 ms late, whose radio dozes 50 ms after its last traffic until the
//! next 102.4 ms beacon, and whose downlink stalls for 40 to 150 ms once in
//! every 5 s. A datagram's fate depends only on which datagram it is, so both
//! receivers see the same losses.
//!
//! What differs: the loss share and the held-up share can change while it
//! runs; every random choice is drawn from a seed (seed 0 is the test's own
//! stream); it runs forever, a step of simulated time at a time; and it
//! reports each frame once its fate is known: shown when it is a complete
//! keyframe, or complete right after the frame before it was shown; lost when
//! it reached the decoder without that, or when a newer frame reached it
//! first.
//!
//! The page drives it through the plain functions at the end, over linear
//! memory.

use std::cell::RefCell;
use std::collections::{BTreeMap, HashMap};
use std::time::{Duration, Instant};

use eternal_wire::reassembly::Reassembler;
use eternal_wire::v2::control::Nack;
use eternal_wire::v2::media::MediaHeader;

const FPS: u64 = 60;
const PERIOD_US: u64 = 1_000_000 / FPS;
const GOP: u64 = 30;
const KEYFRAME_FRAGMENTS: u16 = 150;
const DELTA_FRAGMENTS: u16 = 12;
const KEYFRAME_SPACING_US: u64 = 500_000;
const STALL_EVERY_US: u64 = 5_000_000;
const DOZE_AFTER_US: u64 = 50_000;
const BEACON_US: u64 = 102_400;
/// How far back the host remembers a frame. A repair request comes at most
/// about a second and a half after its frame, so forgetting older frames
/// changes nothing; it keeps memory flat however long the figure runs.
const REMEMBER_FRAMES: u32 = 600;

/// The reassembler's clock is `std::time::Instant`, which has no clock on
/// wasm32-unknown-unknown: `Instant::now()` would trap. The reassembler only
/// takes instants as arguments and adds, subtracts and compares them, so
/// simulated time is an `Instant` built from its offset since the start. On
/// this target std's `Instant` is a `Duration` since an unspecified origin
/// (`std::sys` "unsupported" platform), which `start` checks before a run.
#[cfg(target_arch = "wasm32")]
fn at(us: u64) -> Instant {
    // SAFETY: same size, checked by transmute at compile time; same meaning,
    // checked by `clock_works` before every run.
    unsafe { std::mem::transmute::<Duration, Instant>(Duration::from_micros(us)) }
}
#[cfg(not(target_arch = "wasm32"))]
fn at(us: u64) -> Instant {
    thread_local!(static BASE: Instant = Instant::now());
    BASE.with(|base| *base + Duration::from_micros(us))
}

fn clock_works() -> bool {
    at(5_000) - at(2_000) == Duration::from_millis(3)
        && at(1) > at(0)
        && at(2_000) + Duration::from_micros(1) == at(2_001)
}

struct Rng(u64);
impl Rng {
    fn next(&mut self) -> f64 {
        self.0 ^= self.0 << 13;
        self.0 ^= self.0 >> 7;
        self.0 ^= self.0 << 17;
        (self.0 >> 11) as f64 / (1u64 << 53) as f64
    }
}

/// The test's `noise`, with the seed folded into its start.
fn noise(seed: u64, key: [u64; 3], draw: u64) -> f64 {
    let mut x = 0x9E37_79B9_7F4A_7C15u64 ^ seed;
    for part in key.into_iter().chain([draw]) {
        x = (x ^ part).wrapping_add(0x9E37_79B9_7F4A_7C15);
        x = (x ^ (x >> 30)).wrapping_mul(0xBF58_476D_1CE4_E5B9);
        x = (x ^ (x >> 27)).wrapping_mul(0x94D0_49BB_1331_11EB);
        x ^= x >> 31;
    }
    (x >> 11) as f64 / (1u64 << 53) as f64
}

struct Link {
    seed: u64,
    loss: f64,
    late_uplink: f64,
    awake_until: u64,
    /// Stalls drawn so far, in order, and the next 5 s window to draw for.
    stalls: Vec<(u64, u64)>,
    stall_rng: Rng,
    next_window: u64,
}

impl Link {
    fn air_us(&self, key: [u64; 3]) -> u64 {
        500 + (noise(self.seed, key, 1) * 2_500.0) as u64
    }

    /// The test draws one stall in every 5 s window after the first, two
    /// draws each, in order; so does this, as far ahead as it is needed.
    fn stall_at(&mut self, at: u64) -> Option<u64> {
        while self.next_window * STALL_EVERY_US <= at + STALL_EVERY_US {
            let start = self.next_window * STALL_EVERY_US + (self.stall_rng.next() * 1_000_000.0) as u64;
            self.stalls.push((start, start + 40_000 + (self.stall_rng.next() * 110_000.0) as u64));
            self.next_window += 1;
        }
        // Only the latest few can still hold a datagram.
        let keep = self.stalls.len().saturating_sub(4);
        self.stalls.drain(..keep);
        self.stalls
            .iter()
            .find(|(start, end)| (*start..*end).contains(&at))
            .map(|&(_, end)| end)
    }

    /// When a datagram sent now reaches the iPad, or `None` if it is lost.
    fn downlink(&mut self, now: u64, key: [u64; 3]) -> Option<u64> {
        if noise(self.seed, key, 0) < self.loss {
            return None;
        }
        let mut at = now + self.air_us(key);
        if let Some(end) = self.stall_at(at) {
            at = end;
        }
        if at > self.awake_until {
            at = at.div_ceil(BEACON_US) * BEACON_US;
        }
        self.awake_until = self.awake_until.max(at + DOZE_AFTER_US);
        Some(at)
    }

    /// When a datagram the iPad sends now reaches the PC.
    fn uplink(&mut self, now: u64, key: [u64; 3]) -> Option<u64> {
        self.awake_until = self.awake_until.max(now + DOZE_AFTER_US);
        if noise(self.seed, key, 0) < self.loss {
            return None;
        }
        Some(if noise(self.seed, key, 2) < self.late_uplink {
            now + 50_000 + (noise(self.seed, key, 3) * 100_000.0) as u64
        } else {
            now + self.air_us(key)
        })
    }
}

enum Event {
    SendFrame,
    Media(MediaHeader),
    Nack(Nack),
    KeyframeRequest,
    Tick,
}

/// Counted over the whole run, the way the test counts them, so a run with
/// seed 0 can be held against the numbers the project recorded.
#[derive(Default)]
struct Totals {
    frames: u64,
    keyframes_sent: u64,
    keyframes_complete: u64,
    decodable: u64,
    longest_freeze_us: u64,
}

struct Sim {
    r: Reassembler,
    link: Link,
    events: BTreeMap<(u64, u64), Event>,
    order: u64,
    now: u64,
    seq: u32,
    keyframe_pending: bool,
    last_grant: Option<u64>,
    last_request: Option<u64>,
    keyframe_requests: u64,
    decodes_from: Option<u32>,
    last_decoded: u64,
    /// Every frame the host still remembers: when it was captured, its
    /// fragment count, whether it is a keyframe.
    sent: BTreeMap<u32, (u64, u16, bool)>,
    resends: HashMap<(u32, u16), u64>,
    nacks_sent: HashMap<u32, u64>,
    /// Frames whose fate is not known yet.
    open: BTreeMap<u32, (u64, bool)>,
    /// Frames whose fate became known in the last step: seq, keyframe (0 or
    /// 1), captured at, known at (us), shown (0 or 1).
    out: Vec<f64>,
    totals: Totals,
}

impl Sim {
    fn new(seed: u64, loss: f64, late_uplink: f64) -> Self {
        let mut r = Reassembler::new();
        r.configure_repair(true, Duration::from_micros(PERIOD_US), Duration::from_millis(3));
        let mut sim = Sim {
            r,
            link: Link {
                seed,
                loss,
                late_uplink,
                awake_until: 0,
                stalls: Vec::new(),
                stall_rng: Rng(0x2545_F491_4F6C_DD1D ^ seed.wrapping_mul(0x9E37_79B9_7F4A_7C15)),
                next_window: 1,
            },
            events: BTreeMap::new(),
            order: 0,
            now: 0,
            seq: 0,
            keyframe_pending: false,
            last_grant: None,
            last_request: None,
            keyframe_requests: 0,
            decodes_from: None,
            last_decoded: 0,
            sent: BTreeMap::new(),
            resends: HashMap::new(),
            nacks_sent: HashMap::new(),
            open: BTreeMap::new(),
            out: Vec::new(),
            totals: Totals::default(),
        };
        sim.push(0, Event::SendFrame);
        sim.push(0, Event::Tick);
        sim
    }

    fn push(&mut self, time: u64, event: Event) {
        self.order += 1;
        self.events.insert((time, self.order), event);
    }

    fn settle(&mut self, seq: u32, now: u64, shown: bool) {
        if let Some((captured, keyframe)) = self.open.remove(&seq) {
            self.out
                .extend([f64::from(seq), f64::from(u8::from(keyframe)), captured as f64, now as f64, f64::from(u8::from(shown))]);
        }
    }

    /// Runs every event up to `until` (us).
    fn advance(&mut self, until: u64) {
        self.out.clear();
        while let Some(entry) = self.events.first_entry() {
            let now = entry.key().0;
            if now > until {
                break;
            }
            let event = entry.remove();
            self.now = now;
            self.handle(now, event);
        }
        self.now = until;
    }

    fn handle(&mut self, now: u64, event: Event) {
        match event {
            Event::SendFrame => {
                self.seq += 1;
                let seq = self.seq;
                let keyframe = self.totals.frames.is_multiple_of(GOP) || self.keyframe_pending;
                self.keyframe_pending = false;
                self.totals.keyframes_sent += u64::from(keyframe);
                let count = if keyframe { KEYFRAME_FRAGMENTS } else { DELTA_FRAGMENTS };
                self.sent.insert(seq, (now, count, keyframe));
                self.open.insert(seq, (now, keyframe));
                for index in 0..count {
                    let header = header(seq, index, count, keyframe, false, now);
                    let key = [1, u64::from(seq), u64::from(index)];
                    if let Some(arrival) = self.link.downlink(now + 50 * u64::from(index), key) {
                        self.push(arrival, Event::Media(header));
                    }
                }
                self.totals.frames += 1;
                self.push(now + PERIOD_US, Event::SendFrame);
                self.forget(seq);
            }
            Event::Media(header) => {
                self.r.add_media(header, &[0], at(now));
            }
            Event::Nack(nack) => {
                for &index in &nack.missing {
                    let Some(&(captured, count, keyframe)) = self.sent.get(&nack.frame_seq) else {
                        continue;
                    };
                    let attempt = self.resends.entry((nack.frame_seq, index)).or_insert(0u64);
                    *attempt += 1;
                    let key = [2, u64::from(nack.frame_seq) << 16 | u64::from(index), *attempt];
                    if let Some(arrival) = self.link.downlink(now, key) {
                        let header = header(nack.frame_seq, index, count, keyframe, true, captured);
                        self.push(arrival, Event::Media(header));
                    }
                }
            }
            Event::KeyframeRequest => {
                if self.last_grant.is_none_or(|grant| now - grant >= KEYFRAME_SPACING_US) {
                    self.last_grant = Some(now);
                    self.keyframe_pending = true;
                }
            }
            Event::Tick => {
                self.r.tick(at(now));
                self.push(now + 1_000, Event::Tick);
            }
        }
        for nack in self.r.take_nacks() {
            let sent = self.nacks_sent.entry(nack.frame_seq).or_insert(0u64);
            *sent += 1;
            let key = [3, u64::from(nack.frame_seq), *sent];
            if let Some(arrival) = self.link.uplink(now, key) {
                self.push(arrival, Event::Nack(nack));
            }
        }
        if self.r.take_keyframe_request().is_some()
            && self.last_request.is_none_or(|request| now - request >= KEYFRAME_SPACING_US)
        {
            self.last_request = Some(now);
            self.keyframe_requests += 1;
            if let Some(arrival) = self.link.uplink(now, [4, self.keyframe_requests, 0]) {
                self.push(arrival, Event::KeyframeRequest);
            }
        }
        for frame in self.r.take_ready() {
            // A delta frame decodes only right after the frame sent before it,
            // if that one decoded. Frames are numbered one after another.
            let decodes = frame.is_keyframe || self.decodes_from == Some(frame.seq - 1);
            self.decodes_from = decodes.then_some(frame.seq);
            self.totals.keyframes_complete += u64::from(frame.is_keyframe);
            // The reassembler hands frames over in order and never one older
            // than the last: whatever is still open before this one is lost.
            let skipped: Vec<_> = self.open.range(..frame.seq).map(|(&s, _)| s).collect();
            for s in skipped {
                self.settle(s, now, false);
            }
            self.settle(frame.seq, now, decodes);
            if decodes {
                self.totals.longest_freeze_us = self.totals.longest_freeze_us.max(now - self.last_decoded);
                self.last_decoded = now;
                self.totals.decodable += 1;
            }
        }
    }

    fn forget(&mut self, newest: u32) {
        // Once a second is often enough.
        let Some(oldest) = newest.checked_sub(REMEMBER_FRAMES).filter(|_| newest.is_multiple_of(60)) else {
            return;
        };
        while self.sent.first_key_value().is_some_and(|(&s, _)| s < oldest) {
            self.sent.pop_first();
        }
        self.resends.retain(|&(s, _), _| s >= oldest);
        self.nacks_sent.retain(|&s, _| s >= oldest);
    }
}

fn header(seq: u32, index: u16, count: u16, keyframe: bool, retransmit: bool, captured: u64) -> MediaHeader {
    MediaHeader {
        session_id: 1,
        stream_epoch: 1,
        frame_seq: seq,
        frag_index: index,
        frag_count: count,
        is_keyframe: keyframe,
        is_retransmit: retransmit,
        capture_ts_us: captured,
        payload_len: 1,
    }
}

thread_local!(static SIM: RefCell<Option<Sim>> = const { RefCell::new(None) });

/// Starts a run from simulated time 0. Returns 0 if this build's clock does
/// not behave, and the run cannot start.
#[no_mangle]
pub extern "C" fn start(seed: u32, loss: f64, held_up: f64) -> u32 {
    if !clock_works() {
        return 0;
    }
    SIM.with(|s| *s.borrow_mut() = Some(Sim::new(u64::from(seed), loss, held_up)));
    1
}

/// The share of datagrams lost each way, and of the iPad's datagrams that
/// leave 50 to 150 ms late, from now on.
#[no_mangle]
pub extern "C" fn set_network(loss: f64, held_up: f64) {
    SIM.with(|s| {
        if let Some(sim) = s.borrow_mut().as_mut() {
            sim.link.loss = loss;
            sim.link.late_uplink = held_up;
        }
    });
}

/// Runs to `until_us` of simulated time and returns how many frames' fates
/// became known; `settled` points at them, five numbers each.
#[no_mangle]
pub extern "C" fn advance(until_us: f64) -> u32 {
    SIM.with(|s| {
        s.borrow_mut().as_mut().map_or(0, |sim| {
            sim.advance(until_us as u64);
            (sim.out.len() / 5) as u32
        })
    })
}

#[no_mangle]
pub extern "C" fn settled() -> *const f64 {
    SIM.with(|s| s.borrow().as_ref().map_or(std::ptr::null(), |sim| sim.out.as_ptr()))
}

/// The whole run's counts, the way the project's test counts them:
/// 0 frames, 1 keyframes sent, 2 keyframes complete, 3 frames decodable,
/// 4 longest time between decodable frames (us).
#[no_mangle]
pub extern "C" fn total(which: u32) -> f64 {
    SIM.with(|s| {
        s.borrow().as_ref().map_or(0.0, |sim| {
            let t = &sim.totals;
            (match which {
                0 => t.frames,
                1 => t.keyframes_sent,
                2 => t.keyframes_complete,
                3 => t.decodable,
                4 => t.longest_freeze_us,
                _ => 0,
            }) as f64
        })
    })
}
