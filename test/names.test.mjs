// The city calls its places, machines and people by their names. A name that
// goes missing, or a piece swapped for another, fails here.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const NAMES = {
  "src/world/trauma.js": ['fillText("TRAUMA TEAM"'],
  "src/world/ncart.js": ["the NCART, Night City's rapid transit", "export function createNcart"],
  "src/world/megabuilding.js": ["Megabuilding H4, David's", 'line("MEGABUILDING"', 'line("H4"', "export function createMegabuilding"],
  "src/world/crew-model.js": ["Maine, Dorio, Rebecca, Kiwi and Pilar", "function maine(m)", "function dorio(m, thumb = true)", "function rebecca(m)", "function kiwi(m)", "function pilar(m)", "function faraday(m, alone = false)", "D: long and thin", "function dee(m)"],
  "src/world/maelstrom-model.js": ["Maelstrom, before the Totentanz: Talia Yang", "function talia(m)"],
  "src/world/maelstrom.js": ["Maelstrom's turf: the Totentanz", '"TOTENTANZ"', '"MAELSTROM"', "export function createMaelstrom"],
  "src/world/kabuki.js": ["Kabuki Market, Watson: the street market", "EdgeNet, Gun-O-Rama, KNJ's", "export function createKabuki"],
  "src/world/inside/doc.js": ["Doc's clinic, in Arroyo, Santo Domingo", "David Martinez goes to", "export function createDoc"],
  "src/world/inside/doc-figure.js": ["Doc: long and lean", "export function* docFigure"],
  "src/world/inside/totentanz.js": ["the Totentanz, Maelstrom's club", "export function createTotentanz"],
  "src/world/inside/totentanz-room.js": ["the Totentanz, Maelstrom's club, in what", "export function* totentanzRoom"],
  "src/world/inside/totentanz-paint.js": ['"TOTENTANZ"', '"MAELSTROM"', "export function drawTotentanz"],
  "src/world/inside/totentanz-crowd.js": ["who is in the Totentanz", "Maelstrom's on the floor in a ring", "export function createCrowd"],
  "src/world/inside/totentanz-staff.js": ["the two who work in the Totentanz", "export const decksOf", "export const sawOf"],
  "src/world/inside/totentanz-beams.js": ["the lasers in the Totentanz", "export function createBeams"],
  "src/world/inside/ncart.js": ["inside the NCART, Night City's trains", "where David Martinez sees Lucy lift a chip", "export function createNcart"],
  "src/world/inside/ncart-room.js": ["export function* ncartRoom"],
  "src/world/inside/ncart-riders.js": ["whoever Lucy is after", "export function createRiders"],
  "src/world/inside/ncart-paint.js": ['cut("nicola"', 'cut("kiroshi"', "export function drawNcart"],
  "src/world/inside/lucy.js": ["Lucy", "export const lucyOf"],
  "src/world/inside/afterlife.js": ["Afterlife, down under the garage street: the", "export function createAfterlife"],
  "src/world/inside/afterlife-paint.js": ['cut("sign"', 'for (const ch of "FTERLIFE")', 'say("johnny"', 'say("david"', 'say("silver"', "export function drawAfterlife"],
  "src/world/inside/claire.js": ["Claire Russell, who pours in Afterlife", "export const claireOf"],
  "src/world/inside/rogue.js": ["Rogue Amendiares, whose place Afterlife is", "SURVIVE", "export const rogueOf"],
  "src/world/inside/emmerick.js": ["Emmerick Bronson, who minds the door of", "export const emmerickOf"],
  "src/world/inside/moon.js": ["the Moon: Lucy's braindance of it, where she takes", "David Martinez", "export function createMoon"],
  "src/world/inside/lucy-flat.js": ["Lucy's flat, where she takes David Martinez in", "export function createLucyFlat"],
  "src/world/inside/lucy-flat-paint.js": ['say("moon"', "export function drawLucyFlat"],
  "src/world/inside/class.js": ["a class at Arasaka Academy, where David Martinez logs", "Katsuo Tanaka", "export function createClass"],
  "src/world/inside/wreck.js": ["the evening Gloria Martinez drove David", "Trauma Team comes down out of the smoke", "export function createWreck"],
  "src/world/inside/wreck-model.js": ["Thorton Galena on its roof", "function galena("],
  "src/world/inside/medic.js": ["one of Trauma Team", "export const medicOf"],
  "src/world/inside/yard.js": ["Maine, Dorio,", "Kiwi, Rebecca, Pilar, Lucy and David Martinez, back through a container yard in", "export function createYard"],
  "src/world/inside/psycho.js": ["When Pilar is funny at him", "export const psychoOf"],
  "src/world/inside/end.js": ["Maine has laid", "Dorio on all the ammunition there is and is waiting for MaxTac", "export function createEnd"],
  "src/world/inside/david.js": ["David Martinez, on his feet: his mother's yellow", "export const davidOf"],
  "src/world/inside/studio.js": ["Jimmy Kurosaki's studio, in \"All Eyez on Me\": David", "export function createStudio"],
  "src/world/inside/studio-model.js": ["One of Militech's Wyverns"],
  "src/world/inside/studio-letters.js": ["Jimmy Kurosaki"],
  "src/world/inside/tanaka.js": ["Tanaka, who sits on the board of Arasaka Academy", "is Katsuo's father", "export const tanakaOf"],
  "src/world/inside/jimmy.js": ["Jimmy Kurosaki, who signs JK", "export const jimmyOf"],
  "src/world/inside/reel.js": ["Kurosaki's cut of David Martinez", "export function createReel"],
  "src/world/inside/tower.js": ["the top floor of Arasaka Tower, in \"My Moon My Man\"", "Faraday has Lucy", "Adam Smasher, whom it was made", "export function createTower"],
  "src/world/inside/douglas.js": ["Douglas, of Arasaka's counter-intelligence", "export const douglasOf"],
  "src/world/inside/fall.js": ["David Martinez", "Lucy holding on to him", "export function createFall"],
  "src/world/inside/skeleton.js": ["the Cyberskeleton, Arasaka's, made for Adam", "worn by David Martinez", "export const skeletonOf"],
  "src/world/inside/truck.js": ["Rebecca, Kiwi and Falco are", "the Cyberskeleton", "export function createTruck"],
  "src/world/inside/badlands.js": ["David Martinez in the Cyberskeleton", "Militech could send", "Rebecca and Falco see", "export function createBadlands"],
  "src/world/inside/badlands-model.js": ["two of Militech's Behemoths"],
  "src/world/inside/militech.js": ["the Basilisk", "the Manticore", "export function basiliskModel", "export function manticoreModel"],
  "src/world/inside/falco.js": ["Falco, who drives for Maine's crew", "export const falcoOf"],
  "src/world/inside/katsuo.js": ["Katsuo Tanaka in his seat at Arasaka Academy", "export const katsuoOf"],
  "src/world/academy-paint.js": ["The Academy's own mark: a tree of three round crowns", "export function drawTree"],
  "src/braindance/roam/story-script.js": ['title: "Let You Down"', 'title: "Like a Boy"', 'title: "Smooth Criminal"', 'title: "Lucky You"', 'title: "All Eyez on Me"', 'title: "Girl on Fire"', 'title: "Stronger"', 'title: "Stay"', 'title: "Humanity"', 'title: "My Moon My Man"', 'gloria: "Gloria", katsuo: "Katsuo"', 'claire: "Claire Russell", rogue: "Rogue Amendiares", emmerick: "Emmerick Bronson"', 'falco: "Falco", jimmy: "Jimmy Kurosaki"'],
  "src/world/kang-tao.js": ["Kang Tao's tower, at the end of the corporate", "This is Kang Tao. This is intelligence.", "export function createKangTao"],
  "src/world/kang-tao-paint.js": ["康陶 Kang Tao as its mark has it"],
  "src/world/academy.js": ["Arasaka Academy, the school David Martinez goes to", "export function createAcademy"],
  "src/world/maelstrom-paint.js": ["Talia Yang", "vec3 taliaFace("],
  "src/world/crew.js": ["Maine's crew, outside Jacked and Coke", "export const createFaraday", "vec3 faraday(vec3 col", "D at the crossing", "export function createD"],
  "src/world/crossing.js": ["D and Capri at the crossing", "export function createCrossing"],
  "src/world/d-art.js": ["D's face, as the city's screens show it"],
  "src/world/takeover.js": ["D, on every screen", "the amber rain"],
  "src/world/heroes-model.js": ["David and Lucy", "function david(m, drinks = true)", "function lucy(m)"],
  "src/components/intro/overpass.js": ["The NCART on the long viaduct behind David", '"NCART"'],
  "src/components/intro/crew.js": ['"MAINE"', '"DORIO"', '"REBECCA"', '"KIWI"', '"PILAR"', '"FARADAY"', '"SMASHER"', '"TALIA"', "D with Capri behind"],
  "src/world/intro-drive.js": ["Trauma Team's flyer", "the NCART", "David and Lucy on their roof"],
  "src/world/heroes.js": ["vec3 davidFace(", "vec3 lucyFace("],
  "src/world/heroes-car.js": ["// David:", "// Lucy:"],
  "src/world/jacked.js": ["JACKED AND COKE"],
  "src/world/street-words.js": ['"JACKED"', '"AND COKE"', '"KIROSHI"', '"MILITECH"', '"TRAUMA TEAM"', '"TALES OF"', '"REAL WATER"'],
  "src/braindance/roam/sandevistan.js": ['super("Sandevistan"'],
  "src/braindance/roam/rooftop.js": ["up to David and Lucy"],
  "src/braindance/roam/capri-art.js": ["the drawings of Capri", "export function drawCapri", "Capri behind D at the crossing"],
  "src/braindance/roam/capri.js": ["Capri, along for the ride"],
  "src/data/braindance.js": ['what: "Up to David and Lucy"'],
  "src/braindance/roam/words.js": ['capri: "Capri"', 'implant: "Sandevistan"', '"Sandevistan, held at the wheel'],
  "src/braindance/roam/roam.js": ['"Megabuilding H4"', '"Adam Smasher", "Arasaka'],
  "src/braindance/roam/people.js": ["Maine's crew", '"Maine", "Runs the crew"', '"Dorio"', '"Rebecca"', '"Kiwi", "Netrunner"', '"Pilar"', '"Faraday", "The fixer"', '"Adam Smasher"', '"NCPD", "Night City Police Department"', '"David Martinez"', '"Lucy"', '"Megabuilding H4"', '"Afterlife"', '"D and Capri"', '"Talia Yang", "Maelstrom"', '"Totentanz"', '"Arasaka Academy"', '"Kabuki Market"', '"D", "Out of 2078"', '"Capri", "A projection. D\'s"'],
  "src/world/ads.js": ['"NICOLA"', '"kiroshi", "nicola"'],
  "src/world/ncpd.js": ["the NCPD, the Night City Police Department", '["NIGHT CITY"', '["POLICE"', '["DEPARTMENT"', "export function createNcpd"],
  "src/world/ncpd-letters.js": ["NCPD, as the show letters it"],
  "src/world/traffic-cel.js": ["The NCPD's, as the ones at its post are"],
  "src/world/smasher.js": ["Adam Smasher, at Arasaka's doors", "export function createSmasher"],
  "src/world/smasher-model.js": ["Adam Smasher, three metres of black plate"],
  "src/braindance/roam/smasher-cuts.js": ["how Adam Smasher's arrival is seen"],
  "src/world/arasaka.js": ['letter(c, "ARASAKA"', "export function createArasaka"],
  "src/data/world.js": ['"KIROSHI"', '"NICOLA"', '"ARASAKA"', '"MILITECH"', '"AFTERLIFE"', '"AFTERLIFE AUTO"'],
};
const HOOKS = ["createDoc(scene", "createKabuki(scene", "createKangTao(scene", "createSmasher(scene", "createNcpd(scene", "createArasaka(scene", "createCrew(scene", "createFaraday(scene", "createCrossing(scene", "createMaelstrom(scene", "createAcademy(scene", "createTakeover(scene", "createMegabuilding(scene", "createNcart(scene", "createTrauma(scene", "createHeroes(scene", "createStreetScreens(scene"];

for (const [file, names] of Object.entries(NAMES)) {
  test(`${file} keeps its names`, async () => {
    const source = await readFile(new URL(`../${file}`, import.meta.url), "utf8");
    for (const name of names) assert.ok(source.includes(name), `${name} is missing from ${file}`);
  });
}

test("the city builds each of them", async () => {
  const source = await readFile(new URL("../src/world/world-scene.js", import.meta.url), "utf8");
  for (const hook of HOOKS) assert.ok(source.includes(hook), `${hook}…) is missing from the city`);
});
