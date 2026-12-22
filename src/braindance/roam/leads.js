// src/braindance/roam/leads.js: taking the player round everybody.
//
// Free roam always has somebody to look for (people.js): the way to them is
// painted on the road (trail.js), their mark hangs over them and their name is
// at the top of the picture (hud/Guide.jsx). Come up to them and they are
// found, and the guide goes on to the next. The city's map (hud/CityMap.jsx,
// on Tab) says where everybody is, and changes who it leads to.
import { bd, set } from "../store";
import { markMet } from "../journal";
import { createTrail } from "./trail";
import { OFF, along, createRoads } from "./guide";
import { CAST, STOPS, nextStop, stopOf } from "./people";
import { CAR } from "./nav-build";
import { warm } from "./warm";

const AGAIN = 0.7; // seconds between looks for a better way
const SLOW = 11; // m/s: at the wheel, slow enough to have come to see them

export function createLeads({ parts, graph, nav, reduced = false }) {
  const roads = createRoads(graph);
  const trail = createTrail(parts.scene, parts.shared, { reduced });
  void warm(parts, trail.group);
  let way = null;
  let i = 0;
  let since = AGAIN;
  let goal = null;
  let last = { x: 0, z: 0, heading: null };
  const height = (x, z) => nav.floor(x, z, 0.2, CAR, 0.6);

  const choose = (id) => {
    const stop = stopOf(id);
    goal = stop;
    way = null;
    since = AGAIN;
    set({ goal: stop?.id ?? null });
  };
  const next = (after = goal?.id ?? bd.goal) => choose(nextStop(bd.met, after)?.id ?? null);

  return {
    /** The way now, for the maps: its points, and how far along it is. */
    get way() {
      return way && { pts: way.pts, i };
    },
    choose,
    next,
    /** Lead to a place that is nobody's (a gig's), until told of another. */
    mark(at, high) {
      goal = { id: null, at, high };
      way = null;
      since = AGAIN;
    },
    /** The way from the player to a stop, for a gig to be run along. */
    wayTo(id) {
      return roads.way(last, stopOf(id).at);
    },
    /** Along a way of a gig's own, by these places, and no other. */
    round(places) {
      const round = roads.way(last, ...places);
      if (!round) return null;
      const end = round.pts.at(-1);
      goal = { id: null, at: [end.x, end.z], high: 3, fixed: true };
      way = round;
      i = 0;
      return round;
    },
    /** Free roam begins: with somebody to look for. */
    start() {
      if (!goal || bd.met.includes(goal.id)) next(null);
      else set({ goal: goal.id });
    },
    /** `id` has been found. True the first time. */
    found(id) {
      return markMet(id);
    },
    /**
     * One frame. `who` is where the player is (x, y, z) and the way they
     * face, `afoot`, their `pace`, whether the picture is theirs to be led in
     * (`free`), whether anybody can be found just now (`find`) or be led to
     * (`lead`), and whether time runs. Returns the stop they have just come
     * to, or null.
     */
    frame(dt, who, { afoot, pace, free, find = true, lead: leads = true, still }) {
      last = { x: who.x, z: who.z, heading: who.heading };
      const led = free && leads && bd.guided && goal !== null && !still;
      if (goal && !still) {
        since += dt;
        const now = way ? along(way, who.x, who.z, i) : null;
        if (now) i = now.i;
        if (since >= AGAIN && !goal.fixed && (!way || now.off > OFF)) {
          since = 0;
          i = 0;
          way = roads.way({ x: who.x, z: who.z, heading: who.heading }, goal.at);
        }
        const straight = Math.hypot(goal.at[0] - who.x, goal.at[1] - who.z);
        const lead = bd.lead;
        lead.left = Math.max(straight, way ? along(way, who.x, who.z, i).left : 0);
        // (Within the last block it is as it is seen, and not as it is driven.)
        // (A way round comes past where it ends before it gets there.)
        if (straight < 45 && !goal.fixed) lead.left = straight;
        else if (goal.fixed) lead.left = way.pts.length - 1 - i;
        lead.turn = straight < 45 && !goal.fixed ? null : now?.turn ?? null;
        // The way goes off behind them, at the wheel: first they turn round.
        const at = way?.pts[Math.min(i + 5, way.pts.length - 1)];
        const off = at && Math.abs(Math.atan2(Math.sin(at.turn - who.heading), Math.cos(at.turn - who.heading)));
        lead.behind = Boolean(at) && !afoot && off > (lead.behind ? 1.2 : 1.9);
        lead.at = [goal.at[0], goal.high, goal.at[1]];
      }
      bd.lead.shown = led;
      trail.frame(dt, way, i, goal && [goal.at[0], goal.id === "roof" ? goal.high - 3 : 0.1, goal.at[1]], led, height);
      if (!free || !find || still) return null;
      for (const stop of STOPS) {
        const reach = stop.reach[afoot ? 1 : 0];
        if (!reach || bd.met.includes(stop.id) || (!afoot && pace > SLOW)) continue;
        if (Math.hypot(stop.at[0] - who.x, stop.at[1] - who.z) < reach) return stop;
      }
      return null;
    },
    /** Their name and what they are, for the card. */
    card(id) {
      const c = CAST.find((q) => q.id === id);
      return c ? { name: c.name, line: c.line } : null;
    },
    dispose() {
      trail.dispose();
      set({ goal: null });
      bd.lead.shown = false;
    },
  };
}
