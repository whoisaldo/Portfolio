// src/braindance/roam/rooms.js: the places behind a door: walked into from the
// street with E, and out again the same way.
//
// A room stands by itself, a long way off from the city, and while somebody is
// in it nothing of the city is drawn (world.inside): so it can be as full as it
// likes. What it is (world/inside/index.js) is told in plain numbers: where its
// door is in the city and where in the room, the floor and what is solid
// (plan.js), what there is to take hold of (`uses`), and how it is seen when
// somebody in it talks (`shots`). It is made the first time it is gone into,
// behind the black of the door.
import { bd, emit, set } from "../store.js";
import { createCourt } from "../../world/inside/court.js";
import { ROOMS } from "../../world/inside/index.js";
import { createPlan } from "./plan.js";
import { createRoomSounds } from "./room-sounds.js";
import { reads } from "./story-script.js";
import { nameOf } from "./story.js";
import { warm } from "./warm.js";

const SHUT = 0.45; // seconds of black at a door, at the least
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function createRooms({ parts, world, audio = null, chimes, act, reduced = false }) {
  const sounds = createRoomSounds(audio);
  const made = new Map();
  let now = null; // the room somebody is in
  let plan = null;
  let going = false; // through a door
  let near = null; // what E would do
  let saying = null; // what was just looked at says: { lines, n, t }
  let clear = false;
  let reached = null; // what was come to without a key
  let showing = null; // one that is only looked into: { id, stop, wants, ready }
  let drawn = null; // the one that was drawn last
  let court = null; // who is before Arasaka's, once they are wanted

  const local = (room, [x, y, z]) => [room.at[0] + x, room.at[1] + y, room.at[2] + z];
  const moved = (room, b) => ({ min: local(room, b.min), max: local(room, b.max) });
  const pieceOf = (id) => {
    if (!made.has(id)) {
      const room = ROOMS[id];
      made.set(id, room.make(parts.scene, parts.shared, { at: room.at, reduced }));
    }
    return made.get(id);
  };
  /** Made, whoever is in it, and what the graphics card wants to know of it. */
  const ready = async (id) => {
    const piece = pieceOf(id);
    while (!piece.make()) await new Promise((done) => setTimeout(done));
    while (!act.him.make(id)) await new Promise((done) => setTimeout(done));
    await Promise.all(meshesOf(id).map((m) => warm(parts, m)));
    return piece;
  };
  const meshesOf = (id) => [...pieceOf(id).meshes, ...act.him.meshes];
  const prompt = (what) => {
    if ((bd.near?.what ?? null) === (what ?? null)) return;
    set({ near: what ? { what } : null });
  };
  /** Through a door: black, whatever `then` does behind it, and the picture. */
  const through = async (then) => {
    going = true;
    prompt(null);
    act.black(true);
    chimes.play("door");
    const since = performance.now();
    try {
      await then();
    } finally {
      await new Promise((done) => setTimeout(done, Math.max(0, SHUT * 1000 - (performance.now() - since))));
      going = false;
      act.black(false);
    }
  };
  const say = (lines) => {
    saying = { lines, n: 0, t: 0 };
  };

  const rooms = {
    /** The room somebody is in, or null; and its own ground. */
    get now() {
      return now;
    },
    get plan() {
      return plan;
    },
    get going() {
      return going;
    },
    /** Where a room's door is, in the city: its own, or that of the room it is
     *  gone into from. */
    doorOf: (id) => ROOMS[id]?.door ?? ROOMS[ROOMS[id]?.from]?.door ?? null,
    /** In at the door. */
    enter(id, back = null) {
      const room = ROOMS[id];
      if (!room || going || now?.id === id) return false;
      through(async () => {
        const piece = await ready(id);
        now = room;
        plan = createPlan({ floors: room.floors.map((f) => ({ ...f, x0: f.x0 + room.at[0], x1: f.x1 + room.at[0], z0: f.z0 + room.at[2], z1: f.z1 + room.at[2] })), solids: room.solids.map((b) => moved(room, b)) });
        world.inside(meshesOf(id));
        sounds.enter(id);
        piece.enter?.();
        reached = null;
        // (Come back to from further in, one is by whatever led there.)
        const by = back && room.uses.find((u) => u.enter === back);
        const [x, y, z] = local(room, by ? [by.at[0] + 0.75, 0, by.at[2] + 0.75] : room.spawn.at);
        act.stand(x, z, by ? -2.36 : room.spawn.yaw, y);
        set({ room: { id, title: room.title, plays: room.plays ?? null, light: Boolean(room.pull), quiet: Boolean(room.quiet) } });
        emit("room", { id, state: "in" });
      });
      return true;
    },
    /** And out, before the door in the street; or wherever it has gone to
     *  meanwhile, and the car there too (`exit.out`, `exit.car`). */
    leave() {
      if (!now || going) return false;
      if (!now.door) return now.from ? this.enter(now.from, now.id) : false;
      through(async () => {
        const room = now;
        this.away();
        const [x, z, yaw] = room.exit.out ?? room.door.out;
        if (room.exit.car) act.car(...room.exit.car);
        act.stand(x, z, yaw, 0.15);
        emit("room", { id: room.id, state: "out" });
      });
      return true;
    },
    /** A look into a room from out of it (the story's): how the story `wants`
     *  it; or at a `stop` in the city. */
    async show({ room: id = null, stop = null, wants = null }) {
      const mine = (showing = { id, stop, wants, ready: false });
      if (id) await ready(id);
      else if (stop === "court") {
        court ??= createCourt(parts.scene, parts.shared, { reduced });
        while (!court.make()) await new Promise((done) => setTimeout(done));
        await Promise.all(court.meshes.map((m) => warm(parts, m)));
      }
      if (showing !== mine) return;
      mine.ready = true;
      world.inside(id && meshesOf(id));
    },
    get shows() {
      return Boolean(showing?.ready);
    },
    /** And back to where one is. */
    hide() {
      if (!showing) return;
      // (Down before the court, he is there from then on.)
      if (showing.ready && showing.stop === "court" && showing.wants === "after") parts.smasher?.arrive(-60);
      showing = null;
      world.inside(now && meshesOf(now.id));
    },
    /** Out of it at once, wherever to (the car was sent for, the drive is over). */
    away() {
      if (!now) return;
      now = plan = null;
      saying = null;
      sounds.leave();
      world.inside(null);
      prompt(null);
      set({ room: null });
    },
    /** E. True if there was anything it did. */
    yes() {
      if (going || !near) return false;
      const it = near;
      if (it.up) {
        act.up();
        return true;
      }
      if (it.enter) return this.enter(it.enter);
      if (it.leave) return this.leave();
      // (It may not be to be had just now: then that is what is said.)
      const miss = made.get(now.id).touch?.(it.id);
      chimes.play(miss ? "dropped" : "touch");
      if (miss) {
        say(miss.says);
        return true;
      }
      const says = made.get(now.id).says?.(it.id) ?? it.says;
      if (says) say(says);
      emit("touch", { room: now.id, id: it.id });
      return true;
    },
    /** Something is being said about what was looked at. */
    get says() {
      return Boolean(saying);
    },
    /**
     * One frame of `dt`. `who`: where the player is and looks (x, y, z, yaw,
     * pitch), whether on foot, their pace, whether they are free to
     * (`free`), whether the implant is held (`slow`); `wants` what the story
     * asks for ({ room, use }, or { up } for the roof), told apart; `hands` what
     * is worn in there, if anything is (heavy.js).
     */
    frame(dt, who, wants = null, hands = null) {
      const looked = showing?.ready ? showing : null;
      const id = looked ? looked.id : now?.id ?? null;
      // (Whatever is not looked at any more is not drawn any more.)
      if (drawn && drawn !== id) made.get(drawn).update(false, { story: bd.story });
      drawn = id;
      if (court && parts.smasher) parts.smasher.away = Boolean(looked?.stop === "court" && looked.wants);
      court?.update(looked?.stop === "court" ? looked.wants : null);
      if (looked && id) made.get(id).update(true, { wants: looked.wants, story: bd.story, slow: false });
      else if (id) made.get(id).update(true, { wants: wants?.room === now.id ? wants.use : null, story: bd.story, slow: who.slow && dt > 0, hands });
      const come = now && made.get(now.id).reached;
      if (come && come !== reached) {
        reached = come;
        emit("touch", { room: now.id, id: come });
      }
      if (now) sounds.frame(dt, { slowed: made.get(now.id).slowed ?? 0, wrong: made.get(now.id).wrong ?? 0, many: hands?.foes?.reduce((n, f) => n + (f.fires ? 1 : 0), 0) ?? 0, clock: parts.shared.uTime.value % 3600 });
      if (saying && dt > 0) {
        const row = saying.lines[saying.n];
        if (saying.t === 0) {
          set({ said: { who: row[0], name: nameOf(row[0]), text: row[1], call: false, n: saying.n } });
          chimes.play("line");
          clear = true;
        }
        saying.t += dt;
        if (saying.t > reads(row[1])) {
          saying.t = 0;
          saying.n += 1;
          if (saying.n >= saying.lines.length) saying = null;
        }
      } else if (!saying && clear) {
        clear = false;
        set({ said: null });
      }
      near = null;
      if (who.free && !going && !saying) {
        if (now) {
          // Whatever is within reach and most nearly looked at; the door last.
          let best = 0.95;
          for (const u of [...now.uses, ...(now.exit ? [{ id: "door", at: [now.exit.at[0], 1.2, now.exit.at[1]], r: now.exit.r ?? 1.5, what: now.exit.what, leave: true }] : [])]) {
            if (made.get(now.id).has?.(u.id) === false) continue;
            const [x, y, z] = local(now, u.at);
            const d = Math.hypot(x - who.x, z - who.z);
            if (d > (u.r ?? 1.7) || Math.abs(y - who.y - 1) > 1.6) continue;
            // (What the story is after comes before what is beside it.)
            const off = (d < 0.5 ? 0 : Math.abs(wrap(Math.atan2(x - who.x, z - who.z) - who.yaw))) - (wants?.room === now.id && wants.use === u.id ? 0.5 : 0);
            if (off < best) {
              best = off;
              near = u;
            }
          }
        } else {
          // The nearest door; the story's before any other.
          let best = Infinity;
          for (const room of Object.values(ROOMS)) {
            if (!room.door) continue;
            const d = Math.hypot(room.door.at[0] - who.x, room.door.at[1] - who.z);
            if (d > room.door.reach[who.afoot ? 1 : 0] || (!who.afoot && who.pace >= 3)) continue;
            const far = wants?.room === room.id ? d - 1000 : d;
            if (far > best) continue;
            best = far;
            near = wants?.up && room.door.stop === "roof" ? { up: true, what: "Go up on the roof" } : { enter: room.id, what: room.door.what };
          }
        }
      }
      prompt(near?.what);
    },
    dispose() {
      this.away();
      sounds.dispose();
      for (const p of made.values()) p.dispose();
      court?.dispose();
      made.clear();
    },
  };
  return rooms;
}
