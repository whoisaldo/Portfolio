// scripts/make-og.mjs: the link preview and the icon.
//
//   npm run og
//
// Writes public/og.png, public/favicon.svg and public/apple-touch-icon.png.
//
// The card is the homepage in small: the name, then the homepage's own
// photographs and stickers. Ali's portrait is the big print, his S4 and S6
// sit beside it, and the stickers are the places he works and the tools he
// works with.
//
// The icon is the site's volt button with its cut corner, holding "AY".
//
// Text is drawn as outlines read from the Chakra Petch files the site ships
// (@fontsource/chakra-petch, imported in src/main.jsx). The card used to be
// set in Avenir Next Condensed because sharp's SVG renderer only sees system
// fonts, and an SVG favicon cannot load a webfont at all. Outlines need
// neither, and they come out the same on any machine.
//
// Palette follows tailwind.config.js: ink, bone, volt.
import sharp from "sharp";
import opentype from "opentype.js";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const INK = "#0a0a0c";
const BONE = "#eceae4";
const VOLT = "#fcee0a";

const face = (weight) => {
  const file = readFileSync(
    join(root, "node_modules/@fontsource/chakra-petch/files", `chakra-petch-latin-${weight}-normal.woff`),
  );
  return opentype.parse(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));
};
const bold = face(700);
const medium = face(500);

// opentype's own toPathData() writes NaN for some coordinates when it rounds,
// so the commands are written out here.
const num = (v) => +v.toFixed(2);
const pathData = (path) =>
  path.commands
    .map((c) =>
      c.type === "Z"
        ? "Z"
        : c.type + [c.x1, c.y1, c.x2, c.y2, c.x, c.y].filter((v) => v !== undefined).map(num).join(" "),
    )
    .join("");

// One line of text as outlines, from `x` on `baseline`. `tracking` is in em,
// as CSS letter-spacing is. Returns the path and where the line ends.
function outline(font, text, x, baseline, size, tracking = 0) {
  const scale = size / font.unitsPerEm;
  const glyphs = font.stringToGlyphs(text);
  let at = x;
  const d = glyphs.map((glyph, i) => {
    const path = pathData(glyph.getPath(at, baseline, size));
    const kern = glyphs[i + 1] ? font.getKerningValue(glyph, glyphs[i + 1]) * scale : 0;
    at += glyph.advanceWidth * scale + kern + tracking * size;
    return path;
  });
  return { d: d.join(""), end: at - tracking * size };
}

/* ---------------------------------------------------------------------------
   The card, 1200 x 630.
   --------------------------------------------------------------------------- */
const W = 1200;
const H = 630;
// Everything is drawn at twice the size and scaled down at the end, so the
// edge of a turned photograph comes out smooth.
const S = 2;
const assets = join(root, "src/assets");
const clear = { r: 0, g: 0, b: 0, alpha: 0 };

// A photograph cut the way the homepage cuts one (.chamfer in src/index.css),
// with a faint edge so a night shot does not sink into the ground. `crop` is
// the part of the file to use, `lift` brightens it.
async function photo(file, w, h, { crop, lift = 1 } = {}) {
  const pw = w * S;
  const ph = h * S;
  const cut = 12 * S;
  const shape = `M${cut} 0H${pw}V${ph - cut}L${pw - cut} ${ph}H0V${cut}Z`;
  const svg = (inner) =>
    Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${pw}" height="${ph}">${inner}</svg>`);
  const source = sharp(join(assets, file));
  return sharp(await (crop ? source.extract(crop) : source).toBuffer())
    .resize(pw, ph, { fit: "cover" })
    .modulate({ brightness: lift })
    .ensureAlpha()
    .composite([
      { input: svg(`<path d="${shape}" fill="none" stroke="${BONE}" stroke-opacity="0.22" stroke-width="${2 * S}"/>`) },
      { input: svg(`<path d="${shape}"/>`), blend: "dest-in" },
    ])
    .png()
    .toBuffer();
}

// One of the homepage's stickers (scripts/make-stickers.mjs), `h` tall.
const sticker = (name, h) =>
  sharp(join(assets, "front/stickers", `${name}.png`)).resize({ height: h * S }).png().toBuffer();

// The piece turned by `angle` and set down with its centre at (cx, cy), over
// a soft shadow of its own outline.
async function place(piece, cx, cy, angle) {
  const turned = await sharp(await piece).rotate(angle, { background: clear }).png().toBuffer();
  const { data, info } = await sharp(turned).raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const left = Math.round(cx * S - width / 2);
  const top = Math.round(cy * S - height / 2);

  const pad = 24 * S;
  const sw = width + 2 * pad;
  const sh = height + 2 * pad;
  const outlineOf = Buffer.alloc(sw * sh);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) outlineOf[(y + pad) * sw + x + pad] = data[(y * width + x) * 4 + 3];
  }
  // extractChannel: libvips hands a blurred single band back as sRGB.
  const soft = await sharp(outlineOf, { raw: { width: sw, height: sh, channels: 1 } })
    .blur(7 * S)
    .extractChannel(0)
    .raw()
    .toBuffer();
  const shadow = Buffer.alloc(sw * sh * 4);
  for (let i = 0; i < soft.length; i++) shadow[i * 4 + 3] = Math.round(soft[i] * 0.6);

  return [
    { input: shadow, raw: { width: sw, height: sh, channels: 4 }, left: left - pad, top: top - pad + 6 * S },
    { input: turned, left, top },
  ];
}

// Back to front. The cars are cropped to the car: both files are tall shots
// with the Boston Public Library filling the top half.
const pieces = (
  await Promise.all([
    place(photo("Photos/audi-s4-front-1024.webp", 220, 165, { crop: { left: 0, top: 530, width: 1024, height: 768 }, lift: 1.25 }), 764, 212, -5),
    place(photo("front/photos/large/s6-night.webp", 220, 165, { crop: { left: 0, top: 610, width: 880, height: 660 }, lift: 1.25 }), 778, 418, 4),
    place(photo("Photos/portrait-seattle-1024.webp", 290, 368), 1012, 316, 2.5),
    place(sticker("claude", 62), 884, 126, -12),
    place(sticker("kiro", 52), 1150, 150, 10),
    place(sticker("neu", 60), 668, 316, -9),
    place(sticker("openai", 54), 1162, 372, 9),
    place(sticker("aws", 46), 884, 500, -7),
    place(sticker("philips", 60), 1120, 500, 7),
  ])
).flat();

// The name as the playground hero sets it: "ALI" in bone, "YOUNES" in volt,
// -0.02em tracking and 0.86 leading (display-hero in tailwind.config.js).
const MARGIN = 64;
const ali = outline(bold, "ALI", MARGIN, 274, 140, -0.02);
const younes = outline(bold, "YOUNES", MARGIN, 394, 140, -0.02);

// Boston for school, Seattle for AWS.
const role = outline(medium, "SOFTWARE ENGINEER", MARGIN + 3, 456, 25, 0.08);
const bos = outline(medium, "BOS", role.end + 24, 456, 25, 0.08);
const bar = outline(medium, "|", bos.end + 12, 456, 25);
const sea = outline(medium, "SEA", bar.end + 12, 456, 25, 0.08);

const text = `
<svg xmlns="http://www.w3.org/2000/svg" width="${W * S}" height="${H * S}" viewBox="0 0 ${W} ${H}">
  <path d="${ali.d}" fill="${BONE}"/>
  <path d="${younes.d}" fill="${VOLT}"/>
  <path d="${role.d}" fill="${BONE}" fill-opacity="0.7"/>
  <path d="${bos.d}${sea.d}" fill="${BONE}"/>
  <path d="${bar.d}" fill="${VOLT}"/>
</svg>`;

const card = await sharp({ create: { width: W * S, height: H * S, channels: 4, background: INK } })
  .composite([...pieces, { input: Buffer.from(text) }])
  .png()
  .toBuffer();
// 256 colours: the card is mostly flat ink, and the photographs are small
// enough on it that the difference does not show. Full colour is four times
// the bytes, and some chat apps skip a preview image that heavy.
const og = await sharp(await sharp(card).resize(W, H).png().toBuffer())
  .png({ palette: true, quality: 90, effort: 10 })
  .toFile(join(root, "public", "og.png"));
console.log(`og.png                ${W}x${H}, ${Math.round(og.size / 1024)} KB`);

/* ---------------------------------------------------------------------------
   The icon, on a 512 grid.
   --------------------------------------------------------------------------- */
// "AY", `width` wide and centred in the square.
function monogram(width) {
  const probe = outline(bold, "AY", 0, 0, 1000, -0.03);
  const size = (width / probe.end) * 1000;
  const cap = (bold.tables.os2.sCapHeight / bold.unitsPerEm) * size;
  return outline(bold, "AY", (512 - width) / 2, (512 + cap) / 2, size, -0.03).d;
}

// The cut is the buttons' chamfer: bottom right only, about a quarter of the
// side, which is still a visible corner at 16px.
const CUT = 120;
const favicon = `<!-- public/favicon.svg: written by scripts/make-og.mjs, so edit that instead.
     The site's volt button with its cut corner, and "AY" in Chakra Petch 700,
     the face the name is set in. The letters are outlines because an SVG
     favicon cannot load a webfont. -->
<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <path d="M0 0H512V${512 - CUT}L${512 - CUT} 512H0Z" fill="${VOLT}"/>
  <path d="${monogram(416)}" fill="${INK}"/>
</svg>
`;
writeFileSync(join(root, "public", "favicon.svg"), favicon);
console.log("favicon.svg           512x512");

// iOS rounds the corners of a home screen icon itself, so this one is the
// whole square with no cut, and the letters sit further in.
const touch = `
<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="${VOLT}"/>
  <path d="${monogram(352)}" fill="${INK}"/>
</svg>`;
await sharp(Buffer.from(touch)).png().toFile(join(root, "public", "apple-touch-icon.png"));
console.log("apple-touch-icon.png  180x180");
