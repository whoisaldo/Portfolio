// src/braindance/hud/Hud.jsx: everything drawn over the braindance.
//
// The editor's interface, in the corners, so the middle of the screen is
// the city: the recording's name and chapter top left, the minimap top
// right, the timeline along the bottom, the scan card and the journal when
// asked for. H hides all of it. In free roam (src/braindance/roam) the
// timeline gives its place to roam's bar and the header names the district.
import React from "react";
import { bd, set, useBd } from "../store";
import { pointerHandlers } from "../controls";
import Timeline from "./Timeline";
import Markers from "./Markers";
import ScanCard from "./ScanCard";
import Toasts from "./Toasts";
import Guide from "./Guide";
import CityMap from "./CityMap";
import Cast from "./Cast";
import Gig from "./Gig";
import Worn from "./Worn";
import Brawl from "./Brawl";
import Touch from "./Touch";
import Shop from "./Shop";
import Street from "./Street";
import Story from "./Story";
import Journal from "./Journal";
import Minimap from "./Minimap";
import Radio from "./Radio";
import PhotoMode from "./PhotoMode";
import Call from "./Call";
import Roam, { Layers } from "./Roam";
import Rearview from "./Rearview";
import { EditHint, EndScreen, TitleCard, Tutorial } from "./Overlays";
import { CHAPTERS, CONTROLS, LAYER_NAMES } from "../../data/braindance";
import { SLASH } from "../../lib/hand";
import { mainOf } from "../../world/cel-key";
import { ROAM, ROAM_CONTROLS, STORY } from "../roam/words";

// Where each chapter is: its name is painted over that district's own colour.
const CHAPTER_PLACE = { jackin: "avenue", avenue: "avenue", plaza: "plaza", corpo: "corpo", roof: "afterlife", garage: "afterlife", moon: "santo" };

function Header({ engineRef }) {
  const state = useBd();
  const ch = CHAPTERS[state.chapter];
  const roaming = state.roam !== "off";
  return (
    <div className="bd-header" data-bd-ui="">
      <p className="bd-rec">
        <span className={`bd-rec-dot ${state.playing ? "is-live" : ""}`} aria-hidden="true" />
        {roaming ? (state.story.on ? STORY.header : ROAM.header) : state.playing ? (state.direction < 0 ? "Rewinding" : "Playing") : state.mode === "edit" ? "Editor" : "Paused"}
        <span className="bd-dim"> · ALI_YOUNES.bd</span>
      </p>
      <p className="bd-chapter-title" key={roaming ? (state.room?.title ?? state.district) : state.chapter}>
        <svg viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden="true">
          <path d={SLASH} fillRule="evenodd" />
        </svg>
        <span>{roaming ? (state.room?.title ?? state.district) : ch?.title}</span>
      </p>
      {!roaming && ch?.line && <p className="bd-chapter-line">{ch.line}</p>}
      {roaming ? (
        state.layer !== "visual" && <Layers engineRef={engineRef} />
      ) : (
        <p className={`bd-layer-name bd-layer-${state.layer}`}>
          {LAYER_NAMES[state.layer]} layer
        </p>
      )}
    </div>
  );
}

function Help() {
  const state = useBd();
  if (!state.help) return null;
  return (
    <div className="bd-panel bd-help" data-bd-ui="" role="dialog" aria-label="Controls">
      <p className="bd-kicker">Controls</p>
      <ul>
        {(state.roam !== "off" ? ROAM_CONTROLS : CONTROLS).map((c) => (
          <li key={c.what}>
            <span className="bd-keys">
              {c.keys.map((k) => (
                <kbd key={k}>{k}</kbd>
              ))}
            </span>
            <span>{c.what}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// (A finger has no mouse to give.)
const FINE = typeof window !== "undefined" && Boolean(window.matchMedia?.("(pointer: fine)").matches);

export default function Hud({ engineRef, drive = false }) {
  const state = useBd();
  const handlers = React.useMemo(() => pointerHandlers(engineRef), [engineRef]);
  const windows = engineRef.current?.scanner.windows ?? [];
  const roaming = state.roam !== "off";
  const place = mainOf(roaming ? state.ward : CHAPTER_PLACE[CHAPTERS[state.chapter]?.id]);
  return (
    <>
      <div className={`bd-look ${state.mode === "edit" ? "is-edit" : ""} ${state.hover ? "is-scan" : ""} ${state.roam === "walk" ? "is-walk" : ""}`} {...handlers} aria-hidden="true" />
      <div className={`bd-hud ${state.hud ? "" : "is-hidden"} ${state.above ? "is-above" : ""} ${state.mode === "photo" ? "is-photo" : ""} ${roaming ? "is-roam" : ""} ${state.roof ? "is-roof" : ""} ${state.room ? "is-inside" : ""} ${state.help ? "is-help" : ""} ${state.help || state.journal ? "is-panel" : ""}`} style={{ "--place": place }}>
        {state.locked && state.roam === "walk" && <span className="bd-cross" aria-hidden="true" />}
        {/* (Driving, the clues are for whoever looks for them: on the other layers.) */}
        {(!roaming || state.layer !== "visual") && <Markers engineRef={engineRef} />}
        {!roaming && <TitleCard />}
        <Header engineRef={engineRef} />
        <Minimap engineRef={engineRef} />
        <Radio engineRef={engineRef} />
        {roaming ? <Roam engineRef={engineRef} drive={drive} /> : <Timeline engineRef={engineRef} clues={windows} />}
        {roaming && <Rearview engineRef={engineRef} />}
        {roaming && <Guide engineRef={engineRef} />}
        {roaming && <Cast />}
        {roaming && <Gig engineRef={engineRef} />}
        {roaming && <Street />}
        {roaming && <Story />}
        {roaming && <Brawl />}
        {roaming && <Worn />}
        {roaming && <Touch />}
        {roaming && !state.locked && !state.pad && !state.atlas && FINE && <span className="bd-take">{ROAM.take}</span>}
        {!roaming && <Tutorial />}
        <Call />
        <EditHint />
        <PhotoMode engineRef={engineRef} />
        <EndScreen engineRef={engineRef} />
        <ScanCard />
        <Journal engineRef={engineRef} windows={windows} />
        <Toasts />
        <Help />
        {roaming && <CityMap engineRef={engineRef} />}
        {roaming && <Shop engineRef={engineRef} />}
        {/* (In a drive they are in the menu.) */}
        {!drive && (
          <button type="button" className="bd-help-btn" data-bd-ui="" onClick={() => set({ help: !bd.help, journal: false })} aria-label="Controls">
            ?
          </button>
        )}
      </div>
    </>
  );
}
