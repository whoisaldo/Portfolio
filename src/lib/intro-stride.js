// A complete contact → recovery → flight cycle, in drawing units. Each
// entry sets an ankle, shoe pitch and the two arm angles on that side.
// The opposite limbs lead by half a cycle. Ground is y=0.
const KEYS = [
  [112, -44, 0, 133, 33],
  [-86, -44, 0, 88, -23],
  [-273, -83, 47, 55, -39],
  [-330, -191, 69, 37, -46],
  [-310, -268, 82, 37, -46],
  [-248, -298, 92, 58, -39],
  [-171, -277, 96, 89, -18],
  [-106, -236, 89, 138, 37],
  [-37, -197, 72, 172, 94],
  [57, -173, 49, 198, 144],
  [137, -152, 29, 192, 132],
  [199, -95, 3, 169, 87],
];
const HIP = [356, 331, 353, 389, 396, 382];
const LEAN = [32, 29, 30, 32, 34, 34];
const RAD = Math.PI / 180;
export const CYCLE = KEYS.length;
export const BEATS = CYCLE / 2;
export const PACE = 24;
export const TRAVEL = 198; // One cel of travel along the ground.

export function strideAt(frame) {
  const i = ((Math.floor(frame) % CYCLE) + CYCLE) % CYCLE;
  const hip = -HIP[i % BEATS];
  const lean = LEAN[i % BEATS] * RAD;
  const shoulder = { x: 232 * Math.cos(lean), y: hip - 232 * Math.sin(lean) };
  const side = (key) => {
    const [x, y, pitch, upper, lower] = key;
    // Two segments of equal length. Choose the forward solution so that
    // the knee folds underneath the torso when the foot leaves the road.
    const d = Math.hypot(x, y - hip);
    const a = Math.atan2(y - hip, x) - Math.acos(Math.min(1, d / 394));
    const knee = { x: 197 * Math.cos(a), y: hip + 197 * Math.sin(a) };
    const elbow = { x: shoulder.x + 146 * Math.cos(upper * RAD), y: shoulder.y + 146 * Math.sin(upper * RAD) };
    return { x, y, pitch: pitch * RAD, knee, elbow, upper: upper * RAD, lower: lower * RAD };
  };
  return {
    i,
    hip,
    lean,
    shoulder,
    near: side(KEYS[i]),
    far: side(KEYS[(i + BEATS) % CYCLE]),
    flutter: Math.sin((i * Math.PI) / 3 - 0.8),
  };
}
