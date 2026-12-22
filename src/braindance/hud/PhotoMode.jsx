// src/braindance/hud/PhotoMode.jsx: photo mode, a camera raised to the eye.
//
// P freezes the moment and brings the camera up (../camcorder.js has the
// drawings it comes in): drag to orbit, scroll to move in and out. Its
// picture is the tape (createTape, ../layers.js); its body, beside the
// picture or under it on a narrow screen, has the lens, the roll, the filter
// or a layer, and the stamp. Enter (or the shutter) saves the picture.
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { bd, set, useBd } from "../store";
import { LAYERS } from "../layers";
import { DRAWING, UP, drawMarks, pictureRect, seesAt } from "../camcorder";
import { LAYER_NAMES } from "../../data/braindance";
import "./photo-mode.css";

const FILTERS = [
  ["tape", "Tape"],
  ["off", "None"],
  ["noir", "Noir"],
  ["neon", "Neon"],
  ["film", "Film"],
];
const HINTS = [
  ["Drag", "orbit"],
  ["Scroll", "move"],
  ["Enter", "shoot"],
  ["P", "leave"],
];

/** The page's size, as it changes. */
function useScreen() {
  const [size, setSize] = useState(() => [window.innerWidth, window.innerHeight]);
  useEffect(() => {
    const measure = () => setSize([window.innerWidth, window.innerHeight]);
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);
  return size;
}

// The viewfinder's drawings: where the middle of its screen is (of the page
// from its middle), how big (1 is up to the eye), how far it is turned, and
// what is on the screen. It is up at 5; from 7 it goes back.
const POSES = {
  1: [-0.33, 0.5, 0.3, -17, "off"],
  2: [-0.22, 0.27, 0.46, -11, "off"],
  3: [-0.09, 0.08, 0.7, -6, "green"],
  4: [-0.015, 0.012, 0.93, -1.5, "green"],
  5: [0, 0, 1.035, 0, "picture"],
  7: [-0.05, 0.05, 0.84, -4, "green"],
  8: [-0.2, 0.25, 0.5, -11, "off"],
  9: [-0.34, 0.54, 0.29, -18, "off"],
};

/** The camera from behind: a thick black bezel round a 4:3 screen (400 by
 *  300 here), the teal grip over it with its square lamp, and the white side
 *  plate showing past its edge. Flat paint and one line round each part. */
function Viewfinder({ n, size: [w, h], rect }) {
  const [x, y, big, turn, screen] = POSES[n];
  const k = (big * rect.w) / 400;
  const at = `translate(${rect.x + rect.w / 2 + x * w} ${rect.y + rect.h / 2 + y * h}) rotate(${turn}) skewY(${turn * -0.35}) scale(${k})`;
  return (
    <svg className="bd-cam-finder" width={w} height={h} aria-hidden="true">
      <g transform={at} className="bd-cam-ink">
        <path fill="#1f7d86" d="M40 -236 L52 -392 L70 -410 L150 -410 L166 -392 L170 -236 Z" />
        <path fill="#46b3c4" d="M150 -410 L190 -396 L206 -372 L206 -236 L170 -236 L166 -392 Z" />
        <path fill="#135a63" d="M176 -372 L194 -362 L194 -250 L178 -250 Z" />
        <rect fill="#135a63" x="74" y="-388" width="66" height="60" />
        <rect fill={screen === "off" ? "#14664f" : "#35e58a"} x="86" y="-377" width="42" height="38" />
        <path fill="#e9ebee" d="M250 -206 L322 -164 L334 -140 L334 150 L300 180 V-150 Z" />
        <path fill="#b3b7bf" d="M300 -120 L334 -140 L334 150 L312 206 L238 250 L-190 250 L-226 226 L240 226 L300 160 Z" />
        <path fill="#2f3033" fillRule="evenodd" d="M-258 -244 L252 -244 L306 -192 L306 176 L262 234 L-250 234 L-306 184 L-306 -190 Z M-200 -150 V150 H200 V-150 Z" />
        <path fill="#141415" fillRule="evenodd" d="M-240 -226 L236 -226 L286 -180 L286 166 L246 214 L-234 214 L-286 172 L-286 -178 Z M-200 -150 V150 H200 V-150 Z" />
        <path fill="none" className="bd-cam-crease" d="M-240 -226 L-226 -180 M236 -226 L224 -180 M246 214 L226 178 M-234 214 L-226 178 M-226 -180 H224 V178 H-226 Z" />
        <rect fill="#8b8f86" x="246" y="26" width="42" height="44" />
        <path fill="#5d6159" d="M246 26 H258 V70 H246 Z" />
        {screen !== "picture" && <rect x="-200" y="-150" width="400" height="300" fill={screen === "green" ? "#35e58a" : "#0c1512"} />}
        {screen === "green" && (
          <g className="bd-cam-rings">
            {[34, 58, 72, 112, 122].map((r) => <circle key={r} r={r} />)}
            <path d="M-172 -150 Q-142 0 -176 150" />
            <path className="is-lit" d="M-20 -14 L2 -16 L10 -2 L-4 14 L-18 10 Z" />
          </g>
        )}
      </g>
    </svg>
  );
}

/** What the camera writes over its picture: drawn by the hand that draws it
 *  in the file, twelve times a second while the counter runs. */
function Marks({ engineRef, rect }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const canvas = ref.current;
    canvas.width = Math.round(rect.w * ratio);
    canvas.height = Math.round(rect.h * ratio);
    const ctx = canvas.getContext("2d");
    let was = "";
    const draw = () => {
      const marks = engineRef.current?.marks();
      if (!marks || marks.count === was) return;
      was = marks.count;
      drawMarks(ctx, canvas.width, canvas.height, marks);
    };
    draw();
    const timer = window.setInterval(draw, DRAWING);
    return () => window.clearInterval(timer);
  }, [engineRef, rect.w, rect.h]);
  return <canvas ref={ref} className="bd-cam-marks" style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h }} aria-hidden="true" />;
}

const degrees = (v) => `${v > 0 ? "+" : ""}${v}°`;

function Body({ engineRef, rect, size: [w] }) {
  const state = useBd();
  const ref = useRef(null);
  const photo = state.photo;
  const patch = (p) => set({ photo: { ...bd.photo, ...p } });
  const shoot = () => engineRef.current?.capture();
  // The keyboard starts at the camera, whatever had it before.
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);
  // A slider keeps its keys from the page's (../controls.js), so the
  // camera's own are heard here.
  const onKeyDown = (event) => {
    if (event.target.tagName !== "INPUT" || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === "Enter") shoot();
    else if (event.key === "Escape" || event.key === "p" || event.key === "P") set({ mode: "play" });
    else return;
    event.preventDefault();
  };
  const room = w - rect.x - rect.w;
  const wide = Math.min(204, room - 10);
  const place = rect.under
    ? { left: Math.max(8, (w - Math.max(rect.w, 860)) / 2), right: Math.max(8, (w - Math.max(rect.w, 860)) / 2), top: rect.y + rect.h + 8 }
    : { left: rect.x + rect.w + (room - wide) / 2, width: wide };
  const slider = (name, label, min, max) => (
    <label className="bd-cam-dial">
      <span>{label}</span>
      <output>{degrees(photo[name])}</output>
      <input type="range" min={min} max={max} step={1} value={photo[name]} aria-valuetext={`${photo[name]} degrees`} onChange={(e) => patch({ [name]: Number(e.target.value) })} />
    </label>
  );
  return (
    <div ref={ref} tabIndex={-1} className={`bd-cam-body ${rect.under ? "is-under" : ""} ${wide > 150 && !rect.under ? "is-roomy" : ""}`} style={place} data-bd-ui="" role="dialog" aria-label="Photo mode" onKeyDown={onKeyDown}>
      <div className="bd-cam-head">
        <span className={`bd-cam-lamp ${state.shot ? "is-lit" : ""}`} aria-hidden="true" />
        <p>Photo mode</p>
      </div>
      <div className="bd-cam-plate">
        <div className="bd-cam-dials">
          {slider("fov", "Lens", -25, 30)}
          {slider("roll", "Roll", -25, 25)}
        </div>
        <div className="bd-cam-set" role="group" aria-label="Filter">
          <p aria-hidden="true">Filter</p>
          {FILTERS.map(([id, label]) => (
            <button key={id} type="button" aria-pressed={photo.filter === id} onClick={() => patch({ filter: id })}>
              {label}
            </button>
          ))}
        </div>
        <div className="bd-cam-set" role="group" aria-label="Layer">
          <p aria-hidden="true">Layer</p>
          {LAYERS.map((l) => (
            <button key={l} type="button" aria-pressed={state.layer === l} onClick={() => engineRef.current?.setLayer(l)}>
              {LAYER_NAMES[l]}
            </button>
          ))}
        </div>
        <label className="bd-cam-stamp">
          <input type="checkbox" checked={photo.stamp} onChange={(e) => patch({ stamp: e.target.checked })} />
          <span>Stamp</span>
        </label>
      </div>
      <div className="bd-cam-foot">
        <button type="button" className="bd-cam-shoot" onClick={shoot} aria-disabled={Boolean(state.shot)}>
          {state.shot ? "Saving" : "Shoot"}
        </button>
        <dl>
          {HINTS.map(([key, what]) => (
            <div key={key}>
              <dt>{key}</dt>
              <dd>{what}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}

export default function PhotoMode({ engineRef }) {
  const { rise } = useBd();
  // (Nothing of it is on the page until P.)
  return rise ? <Camera engineRef={engineRef} rise={rise} /> : null;
}

function Camera({ engineRef, rise }) {
  const state = useBd();
  const size = useScreen();
  const rect = pictureRect(...size);
  const taped = state.photo.filter === "tape";
  return (
    <div className="bd-cam">
      {seesAt(rise) && taped && state.photo.stamp && <Marks engineRef={engineRef} rect={rect} />}
      {state.shot === "white" && <div className="bd-cam-white" style={taped ? { left: rect.x, top: rect.y, width: rect.w, height: rect.h, borderRadius: 6 } : { inset: 0 }} />}
      {rise === UP ? <Body engineRef={engineRef} rect={rect} size={size} /> : <Viewfinder n={rise} size={size} rect={rect} />}
    </div>
  );
}
