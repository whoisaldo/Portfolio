// src/braindance/roam/vehicle.js: the S4, driven.
//
// Arcade, on purpose: it should feel right the first time someone holds W,
// and like a chase in an animated show the first time they touch Space.
// The car has a velocity over the ground and a yaw rate of its own, and the
// two are only joined by its tyres. Each axle holds sideways by its slip
// angle (the way its rubber points against the way it is going) up to what
// the weight on it allows, and the weight goes forward under the brakes and
// back under power. The front pushing one way and the rear the other is
// what turns it. Below a walking-pace corner there is no slip to speak of
// and the bicycle model turns it, as it would a parked car.
//
// Space locks the rear wheels: they let go, and the tail comes round. From
// there the driver's hands are the car's, not the player's: the front
// wheels point where it is going, and while the throttle is down and the
// wheel is held either way the slide is held at an angle (tighter steering
// into it than out of it). Let go of either and the same hands straighten
// it. A slide only ever starts with Space, so nobody spins by accident.
// Steered into, it also bends its own way round (BEND), so that Space takes
// a street corner that the tyres alone would run wide of.
//
// W and the wheel held hard over take a corner too, slower: the car looks
// for the way round (cornerAhead), brakes for it by itself and turns in when
// the street opens. That and the slide both go round to their own side of the
// new street, and clear of the cars in it where there is a way.
//
// And with no corner to take, held on until the nose is well round, they turn it
// back the way it came: a street between its parked cars is narrower than the
// circle its wheels can do, so it throws its tail out, comes round nearly on
// the spot, and pulls away.
//
// A slide is worth holding: the longer, faster and further round it is, the
// more it winds up (car.charge), and straightening out of it on the throttle
// lets that go as a shove down the road (car.boost). Going close by another
// car at speed is a smaller one (car.tow, passes.js). Neither is ever needed,
// and driving straight is as it was.
//
// The gearbox (car.gear, rpm, shifting) is what the sound and the dials
// read. A change cuts the drive for a moment, and the nose nods after it.
//
// The street is the map's (nav.js): three circles down the car's length are
// each moved off whatever ground wheels cannot stand on, the car is moved
// and turned by what moved them, and what it was carrying into the wall is
// taken off its velocity, so it slides along a wall and does not stick to
// it. Each frame is cut into steps no longer than a third of a metre, so no
// speed carries it through anything (a wall met squarely gives a little
// back). Another car is not a wall: the two share what they were carrying
// (`strike`, collide.js), and the hit turns the nose. A step that would leave its
// middle over ground wheels cannot stand on is not taken at all: the car
// is put back where it stood. Its height, slope and camber are the ground's
// under its four wheels; how the body sits on them is stance.js's.
import { CAR } from "./nav.js";
import { GRIP, LEAN, noseTurn, offWall } from "./collide.js";

// The S4 B8.5: 4.72 m long, 1.83 wide, 2.81 between the axles.
const WHEELBASE = 2.81;
const TRACK = 1.56;
const AXLE = WHEELBASE / 2;
// Its shape on the ground, as circles the map can push about: three down
// the middle (nose, middle, tail) and a small one in each corner, which the
// big ones leave sticking out. Each is how far along the nose, how far to
// the right, and its radius.
const RADIUS = 0.95;
const CIRCLES = [
  [1.42, 0, RADIUS],
  [0, 0, RADIUS],
  [-1.42, 0, RADIUS],
  [1.94, 0.5, 0.42],
  [1.94, -0.5, 0.42],
  [-1.94, 0.5, 0.42],
  [-1.94, -0.5, 0.42],
];

const G = 9.81;
const TOP = 60; // m/s the throttle runs out at
const PUSH = 6.9; // m/s2 off the line, until the engine's power is the limit
const POWER = 362; // W a kilogram
const BRAKE = 13;
const HAND = 9;
const BACK = 4.5; // m/s2 backing up, to BACK_TOP
const BACK_TOP = 9;
const LOCK = 0.6; // rad of steering lock at a standstill

// The tyres: how much of the weight on it each axle holds sideways, the
// slip angle it has most of that by, and how much of the weight a metre a
// second squared along the nose moves from one axle to the other. The rear
// holds more than the front, so asked for too much it runs wide and does
// not spin.
const FRONT = 1.2;
const REAR = 1.46;
const SLIP = 0.06;
const SHIFT = 0.12;
const LOCKED = 0.24; // of its grip a locked rear wheel keeps
const TURNS = 1.75; // m2, the yaw inertia over the mass

// The slide, held (see `hands` below): how far round the nose is kept with
// the wheel into it and out of it, how firmly it is brought there, and the
// slip a slide is one past and over at.
const DEG = Math.PI / 180;
const INTO = 38 * DEG;
const AGAINST = 28 * DEG;
const HOLD = 7; // 1/s
const SLIDING = 8 * DEG;
const STEADY = 4; // 1/s the yaw settles to the bend the car is in
// Steered into, a slide bends the way it is going as well, and takes little
// speed for it. (On its tyres alone it needs 30 m of road to come round a
// corner at 80 km/h, and a street has 15.) How far round a second, at most,
// and the m/s2 across that is held to.
const BEND = 1.9;
const PULL = 44;
// It reads the road as it does: of these shares of that bend it takes the
// tightest that keeps its inside off the kerb for as long as it looks. So
// thrown early it slides on until the street opens, and then goes in.
const BENDS = [1, 0.85, 0.7, 0.6, 0.5, 0.4, 0.3, 0.2, 0, -0.2, -0.4];
const READS = [0.08, 0.2, 0.35, 0.5, 0.7, 0.9]; // seconds
const SEES = 40; // metres it minds the other cars within,
const BERTH = 1.25; // and what it leaves them, from its middle
const LETS = 0.75; // of what its tyres turn it by, let go of: it goes on the way it is going
const KEPT = 0.65; // of the speed its tyres would scrub off, held on the throttle
// With a car in every way round at the speed it has, and a clean one a little
// slower, it is slid wider open and scrubs that much off.
const SLOWER = [0.85, 0.7, 0.55]; // of its speed
const SCRUBS = 36; // m/s2
const SPARES = [11.5, 0.45]; // but never to under this (m/s), or this share of what it was thrown at: a slide that crawls is no fun
const WELL = 3; // m nearer its own kerb than the other, for its tail to be over there too
// And on its tyres with the wheel hard over, the engine is eased, so that W
// held all the way round a corner does not carry the car out of it.
const EASED = 0.9;
// And they hold this much more at the speeds of a street, all of it at 50
// km/h and none at 130.
const STREET = 0.6;
// With W down and the wheel hard over it takes a street corner as somebody
// who knows the car would. It looks for a turn that fits, from here or from
// a little further on once the brakes have been on that far: one that fits
// from here it takes, one that fits further on it brakes for, turning in no
// sooner than the kerb allows. With no way in near, the wheel is only the
// wheel.
const ASKS = 0.7; // of the wheel, held this long, is asking for a corner
const ASKED = 0.16; // seconds
const WAITS = [0, 1.5, 3, 5, 7, 9, 12, 15, 18, 22, 26, 30, 34, 38]; // metres on
const LOOKS = 1.35; // seconds on, at most
const TAKES = 12.5; // m/s most of them are taken at: when to start braking
const WAITING = 0.85; // of the wheel, held back till it fits
const DIGS = 21; // m/s2 it brakes at for one
const SLOWEST = 9.5; // m/s it brakes to for one
const HOLDS = 0.88; // of the front tyres' hold, what a turn is planned on
const ROUND = [0, 0.2, 0.45, 0.7, 0.95, 1.2, 1.45]; // rad of it that must fit,
const CORNER = 0.8; // until it has come round this far
const RUNS = [5, 10, 15, 20, 25]; // and there is street for this many metres
const TIGHT = 5.2; // m, the smallest circle its wheels do
// Turning round: how far the wheel has brought it with no corner there before
// it does, how fast it comes round (rad/s) and is going meanwhile and at the
// end (m/s), how hard its way is brought to that, and how near to round it is
// finished for a driver who lets go of the wheel.
const BACKS = 32 * DEG; // (or, faster, the last moment there is room for it,
const SWERVES = 13 * DEG; // from here on for a kerb, and from
const PASSES = 21 * DEG; // here for a car: less is only going round one)
const ROOMY = 2.9; // m it needs about it
const SPINS = 3.5;
const ABOUT = [2.4, 8];
const GRABS = 26; // m/s2
const NEARLY = 65 * DEG;
const SLOW = 9.5; // m/s under which Space and the wheel do it too
const ACROSS = [70 * DEG, 16]; // and how far round a fast one has it, at what speed
const STUCK = 0.5; // seconds of not coming round before it is given up
const STRAIGHT = 0.45; // seconds the wheel is no matter once it is

// The shove out of a slide: how far round it has to be to wind up, seconds of
// a good one for all of it, how long it keeps once the slide is over, the
// least that is worth letting go, and what it gives: m/s2, for how long, and
// how far past the top speed it may carry.
const WINDS = 12 * DEG;
const WIND = 0.95;
const KEEPS = 0.9;
const LEAST = 0.18;
const SHOVE = 9;
const LASTS = [0.45, 1.25];
const PAST = 9;

// Metres a second each gear reaches at UP rpm.
const GEARS = [10, 14, 23, 33, 43, 53, 63];
const IDLE = 900;
const UP = 6800;
const DOWN = 2800;
const CHANGE = 0.18; // seconds
const CUT = 0.3; // of the drive, meanwhile

// Held against something that does not give, the throttle spins the tyres.
const GIVES = 1.5; // m/s forward at which it is giving
const SPUN = 10; // m/s the tyres turn at
const SWINGS = 2.4; // rad/s its nose comes round along a wall it is held to,
const LATE = 40 * DEG; // and with less than this to go the wheel does not change its mind
const GRAZES = 0.15; // seconds a wall it ran along is still beside it
const CLEARS = 1.6; // m/s off it meanwhile (its corners need the room)
// Held up by cars it has leant on this long and is still at a crawl, its nose
// comes round to the most open way there is, looked for again this often: of
// these turns, how many metres are clear, less what a turn is worth in them.
// (One it is in line with it shoulders out of its way instead.)
const HELDUP = [0.3, 0.4]; // seconds
const INLINE = 0.2; // sine of the angle between them
const CRAWLS = 3.4; // m/s
const OPENS = [15, 30, 45, 60, 75, 90].map((d) => d * DEG);
const OPEN = 14; // metres looked at
const PUSHED = 0.25; // of a metre, one with a car in it that can be pushed
const TURNED = 3; // metres a radian
const BETTER = 2.5; // metres more than straight on
// In a gap of the map it fits into and cannot turn in: seconds of W or S that
// have got it no further than so many metres, and then it is let out to the
// nearest place it has room about it, so far off at most, at this pace.
const PINNED = [2.2, 0.8];
const FREES = [2.45, 12, 4.5]; // m of room, m, m/s
const DIP = 7; // m/s2 of braking its nose goes down as if for

const TICK = 1 / 240; // seconds a step of the simulation may last
const STEP = 0.3; // metres a step of the simulation may cover

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function createVehicle(nav) {
  const car = {
    x: 0,
    y: 0,
    z: 0,
    heading: 0,
    // Metres a second along the nose (what the speedometer shows) and to
    // its right; the ground velocity is both.
    v: 0,
    slide: 0,
    steer: 0,
    ds: 0,
    brake: 0,
    reverse: 0,
    cut: true,
    // The gearbox: 1 to 6, 0 for reverse; `shifting` falls from 1 to 0
    // through a change; `throttle` is what the engine is being asked for.
    gear: 1,
    rpm: IDLE,
    shifting: 0,
    throttle: 0,
    // Radians between the way it points and the way it is going (never
    // negative: `slide` says which side), and whether its rear tyres are
    // sliding enough to leave a mark.
    slip: 0,
    sliding: false,
    // Where the rear wheels, left and right, stand on the ground, and how
    // the ground lies under the car.
    rear: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }],
    slope: 0,
    camber: 0,
    // What throws the body about on its springs (stance.js): m/s2 to its
    // left, m/s2 along its nose, and the nod after a change.
    across: 0,
    surge: 0,
    nod: 0,
    // The hardest knock this frame, the m/s it took off; whether it touched;
    // and where that knock was, which way it pushed, how fast the two met
    // and whether it was a car. `rub` is how fast it is going along what it
    // touches, m/s, and `at` where and which way that pushes.
    knock: 0,
    touching: false,
    hit: { x: 0, y: 0, z: 0, nx: 0, nz: 0, closing: 0, car: false },
    rub: 0,
    // Seconds the throttle has been held against something ahead of it, and
    // how much the tyres are spinning for it, 0..1.
    press: 0,
    leans: 1, // with its nose, or -1 backing up, with its tail
    spin: 0,
    // What a slide has wound up, 0..1; the shove it gave, 1 as it begins to 0;
    // how big a one began this frame; and what a close pass has just given.
    charge: 0,
    boost: 0,
    fired: 0,
    tow: 0,
    at: { x: 0, y: 0, z: 0, nx: 0, nz: 0 },
  };
  // The ground velocity, world.
  let vx = 0;
  let vz = 0;
  let wheel = 0;
  // Radians a second, positive to the left.
  let yaw = 0;
  // Along the nose, eased: what has moved the weight.
  let surge = 0;
  // Whether a slide Space began is still going.
  let drifting = false;
  let shiftFrom = 0; // the rpm a change began at
  let clutch = 0; // the revs a standing start is given, 0..1
  let bob = 9; // seconds since the last change ended
  // How far the last hit has still to turn the nose.
  let swung = 0;
  let apart = 1; // seconds since something ahead of it was touched
  let grazed = 1; // seconds since it ran into a wall, and the way out of that
  let grazeX = 0;
  let grazeZ = 0;
  let walled = 1; // seconds since it touched any
  let pinned = 0; // seconds of driving that have got it nowhere from here
  let pinX = 0;
  let pinZ = 0;
  let freed = null; // where it is being let out to
  let looked = 0; // seconds since it last looked for a way out of the cars
  let fast = 0; // seconds it has been held fast with the engine pulling
  let letGo = false; // the throttle was, in the middle of a shove
  let kept = 0; // seconds the charge still keeps
  let size = 0; // of the shove going on, and the seconds it lasts
  let lasts = 1;
  // (`body`: the car that moved it, if it was a car and not the map.)
  const p = { x: 0, z: 0, nx: 0, nz: 0, body: null };
  const knocked = (off, x, z, nx, nz, closing = off, other = false) => {
    if (off <= car.knock) return;
    car.knock = off;
    Object.assign(car.hit, { x, y: car.y + 0.5, z, nx, nz, closing, car: other });
  };
  // Along the flank of something: what is left of the way it was going.
  const rubbed = (x, z, nx, nz) => {
    const along = Math.abs(vx * -nz + vz * nx);
    if (along <= car.rub) return;
    car.rub = along;
    Object.assign(car.at, { x, y: car.y + 0.32, z, nx, nz });
  };

  const groundAt = (x, z) => {
    const h = nav.ground(x, z, car.y, CAR, 0.8);
    return h === h ? h : car.y;
  };

  /** Put it down at (x, z) near height y, facing `heading`, at rest. */
  const place = (x, z, heading, y = 0) => {
    car.x = x;
    car.z = z;
    car.heading = heading;
    const h = nav.ground(x, z, y, CAR, 1.5);
    car.y = h === h ? h : y;
    car.v = car.slide = car.steer = car.ds = car.across = car.surge = car.nod = car.rub = 0;
    car.brake = car.reverse = car.knock = 0;
    car.touching = false;
    car.gear = 1;
    car.rpm = IDLE;
    car.shifting = car.throttle = car.slip = 0;
    car.press = car.spin = 0;
    car.charge = car.boost = car.fired = car.tow = kept = size = 0;
    apart = grazed = walled = 1;
    pinned = 0;
    freed = null;
    fast = 0;
    car.sliding = drifting = letGo = false;
    car.slope = car.camber = 0;
    vx = vz = wheel = yaw = surge = clutch = swung = 0;
    along = about = null;
    askedAt = facing = heading;
    spun = 0;
    bend = asked = waiting = easing = 0;
    bob = 9;
    car.cut = true;
  };

  // A shove of `k`, 0..1, unless a bigger one is going on.
  const shove = (k) => {
    if (k <= size * car.boost) return;
    size = k;
    lasts = LASTS[0] + (LASTS[1] - LASTS[0]) * k;
    car.boost = 1;
    car.fired = Math.max(car.fired, k);
  };
  // Into something is no way out of a slide: a brush costs half of what it
  // had wound up, a hit all of it.
  const spill = (off) => {
    if (off < 1.5) return;
    car.charge *= off > 5 ? 0 : 0.5;
    car.boost *= off > 5 ? 0 : 0.5;
  };
  /** The charge, `h` seconds on, sliding by `slip` at `speed`. Returns the
   *  m/s2 the shove is worth now. */
  const wind = (h, slip, speed, input) => {
    const pulling = input.throttle > 0.4 && !input.hand && !(input.brake > 0);
    if (slip > WINDS && speed > 7) {
      // (Space throws it out; it is holding it on the throttle that counts.)
      const good = smooth(WINDS, 30 * DEG, slip) * clamp(speed / 20, 0.4, 1.25) * (pulling ? 1 : 0.6);
      car.charge = Math.min(1, car.charge + (good * h) / WIND);
      kept = KEEPS;
    } else {
      if (car.charge > LEAST && slip < 7 * DEG && pulling) {
        shove(car.charge);
        car.charge = 0;
      }
      kept = Math.max(0, kept - h);
      if (!kept) car.charge = Math.max(0, car.charge - h * 1.5);
    }
    if (car.tow > 0) {
      if (pulling) shove(car.tow);
      car.tow = 0;
    }
    if (!pulling && car.boost) car.boost = Math.max(0, car.boost - h * 5);
    car.boost = Math.max(0, car.boost - h / lasts);
    if (!car.boost) size = 0;
    return SHOVE * size * smooth(0, 0.55, car.boost);
  };

  // The gearbox for `h` seconds with the driven wheels turning at `roll`
  // metres a second. Returns the share of the drive that gets through.
  const gearbox = (h, roll, reversing) => {
    clutch += (car.throttle - clutch) * (1 - Math.exp(-h * 9));
    const at = (gear) => Math.max((roll / GEARS[gear]) * UP, IDLE + (gear < 2 ? 1900 * clutch : 0));
    const change = (gear) => {
      shiftFrom = car.rpm;
      car.gear = gear;
      car.shifting = 1;
    };
    bob += h;
    if (reversing !== (car.gear === 0)) {
      car.gear = reversing ? 0 : 1;
      car.shifting = 0;
    } else if (car.shifting > 0) {
      car.shifting = Math.max(0, car.shifting - h / CHANGE);
      if (!car.shifting) bob = 0;
    } else if (car.gear && car.gear < 6 && at(car.gear) >= UP) change(car.gear + 1);
    else if (car.gear > 1 && at(car.gear) < DOWN) change(car.gear - 1);
    car.rpm = clamp(at(car.gear) + (car.shifting ? (shiftFrom - at(car.gear)) * car.shifting : 0), IDLE, 7000);
    return car.shifting ? CUT : 1;
  };

  // The cars about, for the ways round a corner to keep clear of: as many
  // seconds on as they are looked at, each has gone on as it was going.
  const cars = [];
  const lookAbout = () => {
    cars.length = 0;
    for (const c of nav.around?.(car.x, car.z, car.y, SEES) ?? []) cars.push(c);
  };
  const inCar = (x, z, t, berth = BERTH) => cars.some((c) => {
    const dx = x - c.x - c.vx * t;
    const dz = z - c.z - c.vz * t;
    if (dx * dx + dz * dz > (c.hl + c.hw + berth) ** 2) return false;
    const along = Math.max(0, Math.abs(dx * c.fx + dz * c.fz) - c.hl);
    const across = Math.max(0, Math.abs(dz * c.fx - dx * c.fz) - c.hw);
    return along * along + across * across < berth * berth;
  });
  // How far from here to the most open way on for one held up by cars, or null
  // if straight on is as good (`by`: the wheel, whose side it is then). A car
  // in the way can be pushed, a wall cannot.
  const openWay = (by) => {
    lookAbout();
    if (!cars.length) return null;
    const worth = (turn) => {
      const [dx, dz] = [Math.sin(car.heading + turn), Math.cos(car.heading + turn)];
      let clear = 0; // of cars
      for (let d = 1; d <= OPEN; d++) {
        const [x, z] = [car.x + dx * d, car.z + dz * d];
        if (!nav.fits(x, z, 1.05, car.y, CAR, 0.6)) return clear + d * PUSHED;
        if (clear === d - 1 && !inCar(x, z, 0, 1)) clear = d;
      }
      return clear + OPEN * PUSHED;
    };
    let best = null;
    let most = worth(0) + BETTER;
    for (const turn of OPENS) for (const side of [1, -1]) {
      if (Math.abs(by) > 0.3 && by * side < 0) continue;
      const is = worth(turn * side) - TURNED * turn;
      if (is > most) [best, most] = [turn * side, is];
    }
    return best;
  };
  // Whether (x, z), going `way`, is on its own side of the street: nearer the
  // kerb to its right than the one to its left, by `by` metres.
  const ownSide = (x, z, way, by = 0) => {
    const kerb = (side) => {
      for (let w = 1.5; w < 16; w += 1) {
        const under = nav.floor(x + Math.cos(way) * w * side, z - Math.sin(way) * w * side, car.y, CAR, 0.8);
        if (under !== under) return w;
      }
      return 16;
    };
    return kerb(-1) + by <= kerb(1);
  };
  // The bend to `side` (1 left) the S4 can take from here at `speed`, and how
  // good it is.
  const bendAt = (side, speed) => {
    const from = Math.atan2(vx, vz);
    const most = Math.min(BEND, PULL / speed);
    const left = Math.PI / 2 - wrap(from - thrownAt) * side; // of the corner
    // How good the way round at `k` of it is: off the kerb it must be; best
    // is clear of the cars too and out on its own side, then clear of them,
    // then the longest clear.
    const worth = (k) => {
      const rate = most * k;
      const place = (t) => {
        const turned = rate > 0.05 && left > 0 ? Math.min(t, left / rate) : t;
        const way = from + side * rate * turned;
        const mid = from + (side * rate * turned) / 2;
        const on = speed * (t - turned);
        return [car.x + Math.sin(mid) * speed * turned + Math.sin(way) * on, car.z + Math.cos(mid) * speed * turned + Math.cos(way) * on, way];
      };
      for (const t of READS) {
        const [x, z, way] = place(t);
        const under = nav.floor(x + Math.sin(way) * 1.5 + Math.cos(way) * side * 2.5, z + Math.cos(way) * 1.5 - Math.sin(way) * side * 2.5, car.y, CAR, 0.8);
        if (under !== under) return -1;
      }
      const round = left > 0.2 && rate > 0.05 ? left / rate : 0;
      for (let t = 0.1; t < round + 0.9; t += 0.15) {
        const [x, z] = place(t);
        const under = nav.floor(x, z, car.y, CAR, 0.8);
        if (under !== under || inCar(x, z, t)) return t;
      }
      return round && ownSide(...place(round + 8 / speed), WELL) ? 100 : 50;
    };
    let best = BENDS.at(-1);
    let most0 = -1;
    for (const k of BENDS) {
      const is = worth(k);
      if (is > most0) [best, most0] = [k, is];
      if (is === 100) break;
    }
    return [best * most, most0];
  };
  // The one it takes, and whether it is to slow down for a better.
  const bendTo = (side, speed) => {
    lookAbout();
    const [to, is] = bendAt(side, speed);
    scrubs = is < 100 && SLOWER.some((k) => speed * k > Math.max(SPARES[0], thrownFrom * SPARES[1]) && bendAt(side, speed * k)[1] === 100);
    return to;
  };
  // The corner asked for with the wheel to `side` (1 left): how many metres
  // on it fits from, braking till then, or -1 for none.
  const cornerFrom = (side, speed, mind) => {
    const done = wrap(car.heading - askedAt) * side;
    const from = Math.atan2(vx, vz);
    const [dx, dz] = [Math.sin(from), Math.cos(from)];
    const fits = (x, z, way) => [1.25, -1.25].every((w) => {
      const [px, pz] = [x + Math.sin(way) * 1.4 + Math.cos(way) * w, z + Math.cos(way) * 1.4 - Math.sin(way) * w];
      const under = nav.floor(px, pz, car.y, CAR, 0.8);
      return under === under;
    });
    let late = -1; // one there is, but not at this speed
    for (const on of WAITS) {
      if (on > 6 + speed * LOOKS) break;
      const [x, z] = [car.x + dx * on, car.z + dz * on];
      if (!fits(x, z, from)) break;
      const round = (at) => {
        const r = Math.max(TIGHT, (at * at) / (HOLDS * FRONT * G * (1 + STREET * (1 - smooth(14, 36, at)))));
        for (const t of ROUND) {
          const way = from + side * t;
          const ax = x + side * r * (Math.cos(from) - Math.cos(way));
          const az = z + side * r * (Math.sin(way) - Math.sin(from));
          const when = (2 * on) / (speed + at) + (r * t) / at;
          if (!fits(ax, az, way) || (mind && inCar(ax, az, when))) return false;
          if (done + t >= CORNER && RUNS.every((d) => {
            const [bx, bz] = [ax + Math.sin(way) * d, az + Math.cos(way) * d];
            return fits(bx, bz, way) && !(mind && inCar(bx, bz, when + d / at));
          }) && (mind < 2 || ownSide(ax + Math.sin(way) * 8, az + Math.cos(way) * 8, way))) return true;
        }
        return false;
      };
      const slowest = Math.min(SLOWEST, speed);
      const at = Math.max(slowest, Math.sqrt(Math.max(0, speed * speed - 2 * DIGS * on)));
      if (round(at)) return on;
      if (late < 0 && at > slowest && round(slowest)) late = Math.max(on, 0.1);
    }
    return late;
  };
  // The best of them: one that ends on its own side and clear of the cars;
  // or one clear of them; or, with a car in every one, any.
  const cornerAhead = (side, speed) => {
    const any = cornerFrom(side, speed, 0);
    if (any < 0) return -1;
    lookAbout();
    for (const mind of [2, 1]) {
      const on = cornerFrom(side, speed, mind);
      if (on >= 0) return on;
    }
    return any;
  };
  // Turned `by` from the way the street goes, with no corner there: whether it
  // is time to turn round.
  const lastChance = (by, speed) => {
    if (by > BACKS) return true;
    if (by < SWERVES) return false;
    const on = speed / (2 * GRABS) + 0.05; // seconds' worth of road to stop in
    const [x, z] = [car.x + vx * on, car.z + vz * on];
    if (speed > 11 && !nav.fits(x, z, ROOMY, car.y, CAR, 0.6)) return true;
    if (by < PASSES) return false;
    lookAbout();
    return inCar(x, z, 2 * on, ROOMY - 0.5);
  };
  // And thrown across the street by a fast one, with no street before its nose:
  // it finishes what it began, and is not left standing there.
  const acrossIt = (way, speed) => {
    const by = wrap(car.heading - facing) * way;
    if (speed < 1 || speed > ACROSS[1] || by < ACROSS[0]) return false;
    return [6, 12, 18].some((d) => {
      const under = nav.floor(car.x + Math.sin(car.heading) * d, car.z + Math.cos(car.heading) * d, car.y, CAR, 0.8);
      return under !== under;
    });
  };
  const turnRound = (way) => {
    about = { way, to: facing + way * Math.PI, best: 9, since: 0 };
  };
  let facing = 0; // which way it pointed when there was last a corner to take
  let askedAt = 0; // which way it pointed when it was asked for one
  let asked = 0; // seconds the wheel has been hard over
  let waiting = 0; // 0..1, how much the wheel waits for it
  let easing = 0; // 0..1, how much it brakes for a corner by itself
  let along = null; // the swing off a wall it is held to
  let about = null; // the turn back the way it came: which side by, and to
  let spun = 0; // seconds since one was done, while the wheel is still held
  let sliding = false; // a slide is being steered round,
  let thrownAt = 0; // and the way it was going as it began
  let thrownFrom = 0; // m/s
  let bend = 0; // rad/s a held slide comes round by
  let scrubs = false; // and whether it is losing speed for it

  /**
   * One frame. `input`: throttle, brake (0..1 each), steer (-1 right .. 1
   * left), hand (the Space brake). Returns the car.
   */
  const step = (dt, input) => {
    car.ds = 0;
    car.knock = car.rub = car.fired = 0;
    car.touching = false;
    if (dt <= 0) return car;
    const speed0 = Math.hypot(vx, vz);
    const steps = clamp(Math.max(Math.ceil(dt / TICK - 1e-6), Math.ceil((speed0 * dt) / STEP)), 1, 12);
    const h = dt / steps;
    let leaning = 0;
    let ahead = false;
    let skew = 0; // sine of the angle to the car ahead it touches
    let wallX = 0; // the way out of a wall it is up against, last frame's end
    let wallZ = 0;
    let offX = 0; // and out of whatever it touches
    let offZ = 0;
    if (speed0 > 6 && car.slip > 8 * DEG && (drifting || input.hand)) {
      if (!sliding) [thrownAt, thrownFrom] = [Math.atan2(vx, vz), speed0];
      sliding = true;
      const to = bendTo(Math.sign(car.slide), speed0);
      bend += (to - bend) * (1 - Math.exp(-dt * (to < bend ? 40 : 14)));
    } else {
      bend = 0;
      sliding = scrubs = false;
    }
    const over = input.throttle > 0.5 && !(input.brake > 0) && Math.abs(input.steer) > ASKS;
    const holds = over && !input.hand && !drifting && !about && car.v > 0 && car.slip < 10 * DEG;
    const asks = holds && !car.boost && speed0 > SLOWEST;
    if (!asked && !((holds || (over && input.hand)) && speed0 > 2)) askedAt = car.heading;
    asked = asks ? asked + dt : 0;
    const on = asked > ASKED ? cornerAhead(Math.sign(input.steer), speed0) : -1;
    const brakes = on > 0 && on < 3 + (speed0 * speed0 - TAKES * TAKES) / (2 * DIGS) + speed0 * dt;
    waiting += ((on > 0 ? 1 : 0) - waiting) * (1 - Math.exp(-dt * 30));
    easing += ((brakes ? 1 : 0) - easing) * (1 - Math.exp(-dt * 30));
    if (easing < 0.02) easing = 0;
    if (!over) spun = 0;
    else if (spun) spun += dt;
    const way = Math.sign(input.steer);
    if (on >= 0) facing = car.heading;
    else if (!holds && !about) facing = askedAt;
    if (holds && !spun && !along && speed0 > 2 && on < 0 && lastChance(wrap(car.heading - facing) * way, speed0) && (asked > ASKED || cornerFrom(way, speed0, 0) < 0)) turnRound(way);
    // (Slow, Space is asking for it at once: there is no slide in it.)
    else if (over && input.hand && !spun && !about && ((speed0 > 2 && speed0 < SLOW && car.v > 0 && cornerFrom(way, speed0, 0) < 0) || acrossIt(way, speed0))) turnRound(way);
    if (about) {
      const left = (about.to - car.heading) * about.way;
      const goes = !(input.brake > 0) && (over ? way === about.way : left < NEARLY && input.steer * about.way > -0.3);
      about.since = left < about.best - 2 * DEG ? 0 : about.since + dt;
      about.best = Math.min(about.best, left);
      if (left < 3 * DEG || about.since > STUCK) spun = left < 3 * DEG ? dt : STRAIGHT;
      if (!goes || spun) about = null;
    }
    walled += dt;
    if (freed) pinned = 0;
    else if (walled > 0.6 || Math.hypot(car.x - pinX, car.z - pinZ) > PINNED[1]) [pinX, pinZ, pinned] = [car.x, car.z, 0];
    else if (input.throttle > 0 || input.brake > 0) pinned += dt;
    if (pinned > PINNED[0]) {
      pinned -= 1; // (or it looks again in a second)
      const out = nav.nearest?.(car.x, car.z, car.y, CAR, FREES[0], FREES[1], 0.6);
      lookAbout();
      if (out && !inCar(out.x, out.z, 0, FREES[0])) freed = out;
    }
    for (let s = 0; s < steps; s++) {
      if (freed) {
        const [ox, oz] = [freed.x - car.x, freed.z - car.z];
        const far = Math.hypot(ox, oz);
        const k = Math.min(1, (FREES[2] * h) / Math.max(far, 1e-6));
        car.x += ox * k;
        car.z += oz * k;
        vx = vz = yaw = swung = 0;
        along = about = null;
        if (k === 1) freed = null;
        continue;
      }
      const fromX = car.x;
      const fromZ = car.z;
      const fromHeading = car.heading;
      let fx = Math.sin(car.heading);
      let fz = Math.cos(car.heading);
      let v = vx * fx + vz * fz;
      let slide = vx * -fz + vz * fx;
      const [vx0, vz0, yaw0] = [vx, vz, yaw];

      if (swung) {
        const turn = swung * (1 - Math.exp(-h * 24));
        car.heading += turn;
        swung = Math.abs(swung - turn) < 1e-4 ? 0 : swung - turn;
      }

      const speed = Math.hypot(v, slide);
      // The nose against the travel: positive with the tail out to the
      // right (the nose turned in to the left).
      const slip = speed > 0.5 ? Math.atan2(slide, Math.abs(v)) : 0;
      const hand = Boolean(input.hand);

      // The wheel: quick to turn in, quicker to centre.
      const turnRate = Math.abs(input.steer) > Math.abs(wheel) || input.steer * wheel < 0 ? 4.2 : 6.5;
      wheel += clamp((spun && spun < STRAIGHT ? 0 : input.steer) - wheel, -turnRate * h, turnRate * h);

      // Along the nose.
      const forward = input.throttle > 0;
      const back = input.brake > 0;
      const reversing = v < -0.3 || (back && !forward && v <= 0.4);
      car.throttle = forward && v >= -0.3 ? input.throttle : reversing && back ? input.brake : 0;
      // (Sliding under power the wheels turn faster than the road goes by.)
      const drive = gearbox(h, Math.max(Math.abs(v) + (speed - Math.abs(v)) * car.throttle, SPUN * car.spin), reversing);
      let a = 0;
      let braking = false;
      if (forward && v >= -0.3) a = Math.min(PUSH, POWER / Math.max(v, 1)) * clamp((TOP + 2.1 - v) / 3, 0, 1) * input.throttle * drive * (1 - 0.25 * car.spin);
      else if (forward) {
        a = BRAKE;
        braking = true;
      } else if (back && v > 0.4) {
        a = -BRAKE * input.brake;
        braking = true;
      } else if (back) a = v > -BACK_TOP ? -BACK * input.brake : 0;
      // (Off the throttle in the middle of a shove, both stop.)
      if (forward || (back && v < 0) || Math.abs(v) < 0.05) letGo = false;
      if (letGo) {
        a = -Math.sign(v) * GRIP;
        braking = true;
      }
      if (hand) {
        // (At rest it holds the car where it is. Sideways, the rubber is
        // already spending its grip on the slide.)
        const hold = HAND * (1 - 0.55 * Math.min(1, Math.abs(slip) / 0.45));
        a = v > 0.05 ? Math.min(a, 0) - hold : v < -0.05 ? Math.max(a, 0) + hold : 0;
        if (Math.abs(v) <= 0.05) v = 0;
        braking = true;
      }
      if (forward && v > 0 && !hand) a *= 1 - EASED * wheel * wheel * smooth(8, 12, v) * (1 - smooth(22, 36, v)) * (1 - smooth(5 * DEG, 12 * DEG, Math.abs(slip)));
      if (along) a = Math.min(a, (1.5 - v) * 8);
      if (easing && forward && v > SLOWEST) {
        a += (-DIGS - a) * easing;
        car.throttle *= 1 - easing;
      }
      const extra = wind(h, Math.abs(slip) * (v > 0 ? 1 : 0), speed, input);
      if (extra && forward && v >= 0) a += extra * clamp((TOP + PAST - v) / 4, 0, 1);
      // Rolling and the air.
      const drag = (0.35 + 0.0011 * v * v) * Math.sign(v);
      const before = v;
      v += (a - drag) * h;
      // A brake stops the car; it does not send it the other way.
      if ((braking || (!forward && !back)) && before * v < 0) v = 0;
      if (Math.abs(v) < 0.05 && !forward && !back) v = 0;
      surge += (a - surge) * (1 - Math.exp(-h * 9));

      // How much of the turning is the tyres' (none at a crawl or backing
      // up, where there is no slip worth the name).
      const alive = smooth(3, 7, speed) * smooth(-4, 0, v);
      // The slide's hands: on once the tail is out, unless Space is still
      // throwing it.
      if (hand && alive > 0.5 && Math.abs(slip) > 12 * DEG) drifting = true;
      else if (!hand && Math.abs(slip) < 5 * DEG) drifting = false;
      // (Space with the wheel thrown the other way swings the tail across.)
      const side = Math.sign(slip);
      const swing = hand && wheel * side < 0;
      const hands = hand && !swing ? 0 : alive * smooth(4 * DEG, 10 * DEG, Math.abs(slip));

      // The front wheels: the lock comes off with speed, to no more than
      // the front tyres can use (so half a stick is half a corner), unless
      // Space is throwing it; in a slide they point the way it is going.
      const grip = 1 + STREET * (1 - smooth(14, 36, speed));
      const most = LOCK / Math.sqrt(1 + (v / 13) * (v / 13));
      const lock = hand ? most : Math.min(most, (WHEELBASE * FRONT * grip * G) / Math.max(1, v * v) + SLIP * 1.6);
      const turned = wheel * lock * (1 - WAITING * waiting);
      car.steer = turned + (clamp(-slip, -LOCK, LOCK) - turned) * hands;

      // Each axle's hold, positive to the left.
      const left = -slide;
      const sin = Math.sin(car.steer);
      const cos = Math.cos(car.steer);
      const nose = left + AXLE * yaw;
      const frontSlip = Math.atan2(nose * cos - v * sin, Math.max(3, Math.abs(v * cos + nose * sin)));
      const rearSlip = Math.atan2(left - AXLE * yaw, Math.max(3, Math.abs(v)));
      const front = -FRONT * grip * (G / 2 - SHIFT * surge) * Math.tanh(frontSlip / SLIP);
      const rear = -REAR * (hand ? 1 : grip) * (G / 2 + SHIFT * surge) * (hand ? LOCKED : 1) * Math.tanh(rearSlip / SLIP);
      const across = (front * cos + rear) * alive;
      leaning = across;

      // Round the corner. The tyres turn it; the hands, when they are on,
      // take over from them and bring the slip to what is wanted.
      const crawl = (v * Math.tan(car.steer)) / WHEELBASE;
      const into = Math.max(0, wheel * side) * (hand ? 1 : drifting ? input.throttle : 0);
      const tyres = (across * Math.cos(slip) + Math.max(0, a) * Math.abs(Math.sin(slip)) * side) / Math.max(speed, 4);
      // (What the tyres do not turn it by, or turn it by too much.)
      const carve = (bend * side - tyres) * Math.min(1, into) * alive * smooth((hand ? 20 : 8) * DEG, (hand ? 34 : 20) * DEG, Math.abs(slip)) * smooth(6, 10, speed);
      const loose = drifting && !hand ? Math.max(0, 1 - 3 * Math.abs(wheel)) * hands * LETS * tyres : 0;
      const turns = carve - loose; // beside what the tyres do
      const round = tyres + turns;
      yaw += ((AXLE * (front * cos - rear)) / TURNS) * alive * (1 - hands) * h;
      // (At speed the tyres alone leave it weaving.)
      if (!hand) yaw += (round - yaw) * alive * (1 - hands) * STEADY * h;
      yaw += (crawl - yaw) * (1 - Math.exp(-h * 30 * (1 - alive)));
      const wanted = swing ? wheel * AGAINST : drifting ? side * Math.abs(wheel) * input.throttle * (wheel * side > 0 ? INTO : AGAINST) * smooth(6, 10, speed) : 0;
      yaw += (HOLD * HOLD * (wanted - slip) + 2 * HOLD * (round - yaw)) * hands * h;
      // Space all the way round is a turn in the road, not a spin.
      if (hand && !swing) yaw -= HOLD * 2 * Math.max(0, yaw * side - round * side) * side * smooth(50 * DEG, 75 * DEG, Math.abs(slip)) * h;

      // The slip the tyres take back, and at a crawl all of it.
      const held = drifting && !hand ? input.throttle * hands : 0;
      const had = Math.hypot(v, slide);
      slide = (slide - across * h) * Math.exp(-h * 9 * (1 - alive));
      if (held && v > 0) {
        const has = Math.hypot(v, slide);
        const k = has > 0.1 && has < had ? 1 + (KEPT * held * (had - has)) / has : 1;
        v *= k;
        slide *= k;
      }
      if (scrubs && into > 0.5) {
        const k = 1 - (SCRUBS * h) / Math.max(speed, SLOWEST);
        v *= k;
        slide *= k;
      }
      if (turns) {
        const [cc, cs] = [Math.cos(turns * h), Math.sin(turns * h)];
        [v, slide] = [v * cc + slide * cs, slide * cc - v * cs];
      }
      vx = fx * v - fz * slide;
      vz = fz * v + fx * slide;
      if (about) {
        // Round on the spot: the nose at its own pace, and the way it is
        // going brought after it.
        const left = Math.max(0, (about.to - car.heading) * about.way);
        const pace = left < 50 * DEG ? ABOUT[1] : ABOUT[0];
        yaw = yaw0 + (about.way * Math.min(SPINS, 0.4 + left * 5) - yaw0) * (1 - Math.exp(-h * 14));
        // (And off what it touches: its corners need the room.)
        const [ax, az] = [fx * pace + offX * CLEARS - vx0, fz * pace + offZ * CLEARS - vz0];
        offX = offZ = 0;
        const k = Math.min(1, (GRABS * h) / Math.max(1e-6, Math.hypot(ax, az)));
        vx = vx0 + ax * k;
        vz = vz0 + az * k;
        v = vx * fx + vz * fz;
      }
      car.heading += yaw * h;
      fx = Math.sin(car.heading);
      fz = Math.cos(car.heading);
      car.x += vx * h;
      car.z += vz * h;
      car.ds += v * h;

      // The street. Each circle at the height of the ground under it.
      ahead = false;
      skew = 0;
      const end = back && !forward && v <= 0.4 ? -1 : 1;
      if (end !== car.leans) Object.assign(car, { leans: end, press: 0 });
      for (let pass = 0; pass < 2; pass++) {
        let any = false;
        for (const [d, side, radius] of CIRCLES) {
          p.x = car.x + fx * d - fz * side;
          p.z = car.z + fz * d + fx * side;
          const px = p.x;
          const pz = p.z;
          p.body = null;
          if (!nav.resolve(p, radius, car.y - Math.sin(car.slope) * d, CAR, 0.6)) continue;
          any = true;
          car.touching = true;
          const out = Math.hypot(p.x - px, p.z - pz) || 1;
          [offX, offZ] = [(p.x - px) / out, (p.z - pz) / out];
          if (p.body) {
            // Another car: clear of it, and what each was carrying shared.
            car.x += p.x - px;
            car.z += p.z - pz;
            if ((p.body.nx * fx + p.body.nz * fz) * end < -0.15) {
              ahead = true;
              skew = Math.max(skew, Math.abs(p.body.fx * fz - p.body.fz * fx));
            }
            const hit = nav.strike(p.body, p.x, p.z, vx, vz, end > 0 ? car.heading : car.heading + Math.PI);
            rubbed(p.x - p.body.nx * radius, p.z - p.body.nz * radius, p.body.nx, p.body.nz);
            if (!hit) continue;
            vx += hit.nx * hit.off;
            vz += hit.nz * hit.off;
            spill(hit.off);
            swung = noseTurn((hit.z - car.z) * fx - (hit.x - car.x) * fz, hit.off) || swung;
            // (Leaning on one it shoves is no knock.)
            if (!nav.shoving?.()) knocked(hit.off, hit.x, hit.z, hit.nx, hit.nz, hit.closing, true);
            continue;
          }
          walled = 0;
          yaw *= Math.exp(-h * 12);
          const mx = p.x - px;
          const mz = p.z - pz;
          // Along the nose and across it (right is (-fz, fx)).
          const along = mx * fx + mz * fz;
          const across = mx * -fz + mz * fx;
          const share = d ? 0.5 : 1;
          car.x += fx * along - fz * across * share;
          car.z += fz * along + fx * across * share;
          if (d) {
            car.heading -= (across * (1 - share)) / d;
            fx = Math.sin(car.heading);
            fz = Math.cos(car.heading);
          }
          // What it was carrying into the wall comes off, and the wall
          // scrubs a little of the rest.
          const len = Math.hypot(mx, mz) || 1;
          const nx = mx / len;
          const nz = mz / len;
          const into = vx * nx + vz * nz;
          ahead ||= end > 0 && nx * fx + nz * fz < -0.7;
          if (nx * fx + nz * fz < -0.25) [wallX, wallZ] = [nx, nz];
          if (into < 0) {
            const off = offWall(-into, Math.hypot(vx, vz));
            vx += off * nx;
            vz += off * nz;
            knocked(off, p.x - nx * radius, p.z - nz * radius, nx, nz, -into);
            spill(off);
            rubbed(p.x - nx * radius, p.z - nz * radius, nx, nz);
            [grazed, grazeX, grazeZ] = [0, nx, nz];
            const scrub = Math.exp(-h * 1.2);
            vx *= scrub;
            vz *= scrub;
            // And the wall turns the car the way it is now going (nose
            // first, or tail first backing up), so it runs on along it
            // and does not grind to a stop with its nose in the kerb.
            if (vx * vx + vz * vz > 1) {
              const way = vx * fx + vz * fz >= 0 ? 1 : -1;
              const off = wrap(Math.atan2(vx * way, vz * way) - car.heading);
              if (Math.abs(off) < 1.3) {
                car.heading += off * (1 - Math.exp(-h * 12));
                fx = Math.sin(car.heading);
                fz = Math.cos(car.heading);
              }
            }
          }
        }
        if (!any) break;
      }
      // (It is clear of the wall again between one touch and the next, and
      // its tyres pull it back: its nose goes on coming round meanwhile.)
      grazed += h;
      if (grazed < GRAZES && !hand && grazeX * fx + grazeZ * fz < 0 && vx * fx + vz * fz > 3) {
        const off = wrap(Math.atan2(vx, vz) - car.heading);
        if (Math.abs(off) < 1.3) car.heading += off * (1 - Math.exp(-h * 12));
      }
      // Held to a wall by its nose, W brings it round along it: the way the
      // wheel is turned, or the shorter; and it goes on till it is round.
      const pulling = forward && !hand && !input.above;
      if ((wallX || wallZ) && !along && !about && pulling && Math.hypot(vx, vz) < 3) {
        const out = Math.atan2(wallX, wallZ);
        const turns = [1, -1].map((k) => wrap(out + k * (Math.PI / 2 - 10 * DEG) - car.heading));
        const by = Math.abs(input.steer) > 0.3 ? input.steer : wheel;
        const pick = Math.abs(by) > 0.3 ? turns.find((t) => t * by > 0) : null;
        along = { to: car.heading + (pick ?? turns.sort((p, q) => Math.abs(p) - Math.abs(q))[0]), x: wallX, z: wallZ, left: 1.6, ends: turns.map((t) => car.heading + t), asked: pick != null };
      }
      // And held up by cars, to the most open way.
      looked += h;
      if (ahead && !along && !about && pulling && car.press > HELDUP[0] && skew > INLINE && looked > HELDUP[1] && Math.hypot(vx, vz) < CRAWLS) {
        looked = 0;
        const turn = openWay(input.steer);
        if (turn !== null) along = { to: car.heading + turn, x: offX, z: offZ, left: 0.9, ends: [], asked: false };
      }
      wallX = wallZ = 0;
      if (along) {
        let off = wrap(along.to - car.heading);
        // (The wheel turned against it early on has it come round the other
        // way: once, or it would rock there with its nose in the wall.)
        if (!along.other && Math.abs(input.steer) > ASKS && off * input.steer < 0 && Math.abs(off) > LATE) {
          const other = along.ends.find((to) => wrap(to - car.heading) * input.steer > 0);
          if (other !== undefined) {
            Object.assign(along, { to: other, other: along.asked, asked: true, left: 1.6 });
            off = wrap(other - car.heading);
          }
        }
        along.left -= h;
        if (!pulling || Math.abs(off) < 3 * DEG || along.left <= 0) along = null;
        else {
          car.heading += clamp(off, -SWINGS * h, SWINGS * h);
          car.x += along.x * CLEARS * h;
          car.z += along.z * CLEARS * h;
        }
      }
      // Never off the road: if all that pushing has left its middle over
      // ground it cannot stand on, it stays where it was, stopped.
      const under = nav.floor(car.x, car.z, car.y, CAR, 0.8);
      if (under !== under) {
        car.x = fromX;
        car.z = fromZ;
        car.heading = fromHeading;
        const was = Math.hypot(vx, vz);
        if (was > 0) knocked(was, car.x + (vx / was) * 2.3, car.z + (vz / was) * 2.3, -vx / was, -vz / was);
        vx = vz = yaw = 0;
        car.touching = true;
        ahead = true;
      }
      // Held fast between two of them it has no speed, whatever the engine
      // gives it: else it would shoot out the moment it is free.
      const going = Math.hypot(vx, vz);
      fast = car.touching && going > 1 && Math.hypot(car.x - fromX, car.z - fromZ) < 0.2 * going * h ? fast + h : 0;
      if (fast > 0.15) vx = vz = 0;
      // Leaning on it, and then for as long as one it shoves is in its way.
      apart = ahead ? 0 : apart + h;
      const shoving = nav.shoving?.();
      const pushes = end > 0 ? forward : back;
      if (pushes && !hand && !input.above && (shoving || (apart < 0.15 && (vx * fx + vz * fz) * end < GIVES))) car.press += h;
      else {
        letGo ||= shoving && !pushes;
        car.press = 0;
      }
      car.spin += ((car.press > LEAN ? 1 : 0) - car.spin) * (1 - Math.exp(-h * 10));
      if (under !== under) break;
    }

    const fx = Math.sin(car.heading);
    const fz = Math.cos(car.heading);
    const was = car.v;
    car.v = vx * fx + vz * fz;
    car.slide = vx * -fz + vz * fx;
    const pace = Math.hypot(car.v, car.slide);
    car.slip = pace > 0.5 ? Math.atan2(Math.abs(car.slide), Math.abs(car.v)) : 0;
    car.sliding = (car.slip > SLIDING && pace > 3) || (Boolean(input.hand) && pace > 20 / 3.6) || car.press > LEAN;

    // The ground under the four wheels: height, pitch, roll. (Right is
    // (-fz, fx); the front is +nose.)
    const rx = -fz * (TRACK / 2);
    const rz = fx * (TRACK / 2);
    const fl = groundAt(car.x + fx * AXLE - rx, car.z + fz * AXLE - rz);
    const fr = groundAt(car.x + fx * AXLE + rx, car.z + fz * AXLE + rz);
    const rl = groundAt(car.x - fx * AXLE - rx, car.z - fz * AXLE - rz);
    const rr = groundAt(car.x - fx * AXLE + rx, car.z - fz * AXLE + rz);
    Object.assign(car.rear[0], { x: car.x - fx * AXLE - rx, y: rl, z: car.z - fz * AXLE - rz });
    Object.assign(car.rear[1], { x: car.x - fx * AXLE + rx, y: rr, z: car.z - fz * AXLE + rz });
    const k = 1 - Math.exp(-dt * 18);
    car.y += ((fl + fr + rl + rr) / 4 - car.y) * k;
    car.across = leaning;
    // (Its nose goes down onto what it leans on.)
    car.surge = surge + (-DIP * car.leans - surge) * car.spin;
    car.nod = -Math.exp(-bob * 7) * Math.sin(bob * 19) * 0.016;
    const slope = -Math.atan2((fl + fr - rl - rr) / 2, WHEELBASE);
    const camber = Math.atan2((fl + rl - fr - rr) / 2, TRACK);
    car.slope += (slope - car.slope) * k;
    car.camber += (camber - car.camber) * k;
    car.brake = (input.brake > 0 && was > 0.4) || (input.throttle > 0 && was < -0.3) || input.hand || easing > 0.5 ? 1 : 0;
    car.reverse = car.v < -0.3 ? 1 : 0;
    return car;
  };

  return {
    car,
    place,
    step,
    /** The ground velocity, world metres a second. */
    velocity(out) {
      out.x = vx;
      out.z = vz;
      return out;
    },
    /** Set it going, metres a second over the ground (the playtest's and
     *  the tests' way to a speed without the road to it). */
    push(x, z) {
      vx = x;
      vz = z;
      car.v = vx * Math.sin(car.heading) + vz * Math.cos(car.heading);
      car.slide = vz * Math.sin(car.heading) - vx * Math.cos(car.heading);
    },
    /** Take speed off (something soft in the way): the share kept. */
    slow(keep) {
      vx *= keep;
      vz *= keep;
      yaw *= keep;
    },
    RADIUS,
    CIRCLES,
  };
}
