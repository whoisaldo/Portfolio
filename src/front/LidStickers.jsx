// src/front/LidStickers.jsx: the ten stickers a visitor can leave on the
// lid at the bottom of the homepage (src/front/StickerBoard.jsx), drawn
// here, for the sheet and the lid alike.
//
// Each has the margin stickers' die-cut look (src/front/Stickers.jsx): the
// mark with a white border that follows its outline, here a white copy of
// the outline stroked under it, 5.5 units round art about 100 wide, so 5%
// of the sticker's width; and the margin stickers' soft shadow. The text is
// Chakra Petch, or JetBrains Mono where it is code; the sizes were measured
// against the faces so each fits its shape. The lettering is part of the
// picture, so each one is hidden from screen readers; the sheet names them.
import React from "react";
import { Coffee, Hand } from "lucide-react";

const INK = "#0d0d10";
const BONE = "#eceae4";
const VOLT = "#fcee0a";
const GREEN = "#2da44e";
const B = 5.5;
const DISPLAY = "'Chakra Petch', ui-sans-serif, system-ui, sans-serif";
const MONO = "'JetBrains Mono Variable', 'JetBrains Mono', ui-monospace, monospace";

/** A die-cut sticker: `shape` (an SVG element, w by h) filled `fill`, on a
 *  white border following it, with `children` drawn over it. `round` is a
 *  stroke of the fill's own colour that rounds the shape's corners. */
function Cut({ w, h, shape, fill, round = 0, children }) {
  const pad = B + round / 2;
  return (
    <svg viewBox={`${-pad} ${-pad} ${w + 2 * pad} ${h + 2 * pad}`} className="block h-auto w-full" aria-hidden="true" focusable="false">
      {React.cloneElement(shape, { fill: "#fff", stroke: "#fff", strokeWidth: 2 * B + round, strokeLinejoin: "round" })}
      {React.cloneElement(shape, round ? { fill, stroke: fill, strokeWidth: round, strokeLinejoin: "round" } : { fill })}
      {children}
    </svg>
  );
}

const Words = ({ x = 50, y, size, weight = 700, fill, children }) => (
  <text x={x} y={y} fontFamily={DISPLAY} fontSize={size} fontWeight={weight} fill={fill} textAnchor="middle">
    {children}
  </text>
);

const Lgtm = () => (
  <Cut w={100} h={52} fill={GREEN} shape={<rect width="100" height="52" rx="26" />}>
    <Words y={35.1} size={26} fill="#fff">LGTM</Words>
  </Cut>
);

const ShipIt = () => (
  <Cut w={100} h={56} fill={VOLT} shape={<path d="M0 0H100V40L84 56H0Z" />}>
    <Words y={35.7} size={22} fill={INK}>SHIP IT</Words>
  </Cut>
);

const Works = () => (
  <Cut w={100} h={100} fill={INK} shape={<circle cx="50" cy="50" r="50" />}>
    <path d="M42 34.5l6 6 11-11" fill="none" stroke={VOLT} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
    <Words y={57.5} size={12.5} weight={600} fill={BONE}>WORKS ON</Words>
    <Words y={71.5} size={12.5} weight={600} fill={BONE}>MY MACHINE</Words>
  </Cut>
);

// JetBrains Mono's every character is 0.6em wide: "hello, world" at 11 is
// 79.2, then a gap and a block the width of one character.
const Hello = () => (
  <Cut w={100} h={44} fill={INK} shape={<rect width="100" height="44" rx="8" />}>
    <text x="6.4" y="26" fontFamily={MONO} fontSize="11" fontWeight="500" fill={BONE}>
      hello, world
    </text>
    <rect x="87.1" y="15.5" width="6.6" height="13" fill={VOLT} />
  </Cut>
);

const Ok = () => (
  <Cut w={100} h={48} fill="#f5f4f0" shape={<rect width="100" height="48" rx="10" />}>
    <circle cx="18.2" cy="24" r="5" fill={GREEN} />
    <text x="29.2" y="29.8" fontFamily={MONO} fontSize="16" fontWeight="600" fill={INK}>
      200 OK
    </text>
  </Cut>
);

// Five points 50 out and five 21 in, from the top, fitted to its box.
const STAR = `M${Array.from({ length: 10 }, (_, i) => {
  const a = ((-90 + i * 36) * Math.PI) / 180;
  const r = i % 2 ? 21 : 50;
  return `${(47.55 + r * Math.cos(a)).toFixed(2)} ${(50 + r * Math.sin(a)).toFixed(2)}`;
}).join("L")}Z`;

const Star = () => <Cut w={95.1} h={90.45} round={4} fill="#f2b632" shape={<path d={STAR} />} />;

const Heart = () => (
  <Cut
    w={100}
    h={88}
    fill="#ff4d6d"
    shape={<path d="M50 88C20 66 0 48 0 26 0 11 12 0 26 0c11 0 19 6 24 15C55 6 63 0 74 0c14 0 26 11 26 26 0 22-20 40-50 62Z" />}
  />
);

// lucide's icons at 56% of the circle.
const Mug = () => (
  <Cut w={100} h={100} fill={BONE} shape={<circle cx="50" cy="50" r="50" />}>
    <Coffee x={22} y={22} size={56} color={INK} />
  </Cut>
);

const Cars = () => (
  <Cut w={100} h={46} fill={INK} shape={<rect width="100" height="46" rx="8" />}>
    <Words y={24.8} size={15} fill={BONE}>NICE CARS</Words>
    <rect x="11.6" y="28.8" width="76.8" height="3" fill={VOLT} />
  </Cut>
);

const Wave = () => (
  <Cut w={100} h={100} fill={VOLT} shape={<circle cx="50" cy="50" r="50" />}>
    <g transform="rotate(-15 50 50)">
      <Hand x={22} y={22} size={56} color={INK} />
    </g>
  </Cut>
);

const ART = { lgtm: Lgtm, "ship-it": ShipIt, works: Works, hello: Hello, ok: Ok, star: Star, heart: Heart, coffee: Mug, cars: Cars, wave: Wave };

// The margin stickers' shadow, which follows the outline.
const SHADOW = "drop-shadow-[0_5px_8px_rgb(0_0_0/0.55)]";

/** One sticker, as wide as its box. */
export function LidSticker({ kind, className = "" }) {
  const Art = ART[kind];
  return (
    <span className={`block ${SHADOW} ${className}`} data-kind={kind}>
      <Art />
    </span>
  );
}
