import * as T from "three";
export const names =
  "Mettupalayam|Kallar|Adderley|Hillgrove|Runneymede|Kateri Road|Coonoor|Wellington|Aruvankadu|Ketti|Lovedale|Udhagamandalam".split(
    "|",
  );
export const tamil =
  "மேட்டுப்பாளையம் கல்லாறு அடர்லி ஹில்குரோவ் ரன்னிமேடு கேத்தேரி-ரோடு குன்னூர் வெலிங்டன் அருவங்காடு கேத்தி லவ்டேல் உதகமண்டலம்".split(
    " ",
  );
export const hindi =
  "मेट्टुपालयम कल्लार अडरली हिलग्रोव रन्नीमेड केटेरी-रोड कुन्नूर वेलिंगटन अरुवंकाडु केट्टी लवडेल उदगमंडलम".split(
    " ",
  );
export const facts = [
  "The first section opened between Mettupalayam and Coonoor in 1899.",
  "A toothed centre rail helps the train climb from Kallar to Coonoor.",
  "The line uses metre gauge. Its rails are one metre apart.",
  "Steam locomotives take on water at Hillgrove.",
  "The railway winds through 208 curves.",
  "The mountain route crosses some 250 bridges.",
  "Coonoor marks the upper end of the Abt rack section.",
  "Wellington is home to the Madras Regimental Centre.",
  "The Nilgiri Mountain Railway joined UNESCO’s Mountain Railways of India in 2005.",
  "The line passes through 16 tunnels.",
  "Lovedale is the last station before the Ooty terminus on the uphill journey.",
  "The railway reached Udhagamandalam in 1908.",
];
export const alt = [
    326, 405, 730, 1090, 1210, 1390, 1712, 1760, 1890, 2130, 2200, 2203,
  ],
  km = [0, 8, 13, 18, 21, 25, 28, 30, 33, 38, 42, 46];
export const mix = (a: number[], s: number) => {
  let i = Math.min(10, Math.max(0, Math.floor(s / 400)));
  return T.MathUtils.lerp(a[i], a[i + 1], s / 400 - i);
};
export const { sin, cos, abs, max, min, PI } = Math;
let seed = 123;
export function rand() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
export function noise(x: number, z: number) {
  let a = Math.floor(x),
    b = Math.floor(z),
    u = x - a,
    v = z - b;
  u *= u * (3 - 2 * u);
  v *= v * (3 - 2 * v);
  function h(i, j) {
    let n = Math.imul(i, 1597334677) ^ Math.imul(j, 3812015801);
    n = Math.imul(n ^ (n >>> 16), 2246822519);
    return (n ^ (n >>> 13)) / 2147483648;
  }
  return (
    (1 - v) * ((1 - u) * h(a, b) + u * h(a + 1, b)) +
    v * ((1 - u) * h(a, b + 1) + u * h(a + 1, b + 1))
  );
}
const curve = new T.CatmullRomCurve3(
  Array.from({ length: 511 }, (_, i) => {
    let s = i * 10 - 300;
    return new T.Vector3(
      40 * sin(s / 103) +
        19 * sin(s / 49) +
        (s > 400 && s < 4000
          ? 36 * sin((PI * s) / 400) ** 4 * Math.tanh(sin(s / 63) * 3)
          : 0),
      mix(alt, s) * 0.129,
      -s,
    );
  }),
  false,
  "catmullrom",
);
const raw = (s: number) => curve.getPoint((s + 300) / 5100);
// Straight tangent and level platform through each stop.
const platforms = names.map((_, i) => {
  let s = i * 400,
    p = raw(s),
    slope = (raw(s + 1).x - raw(s - 1).x) / 2;
  return { p, slope };
});
export function point(s: number) {
  const base = raw(s),
    i = Math.round((s + 16) / 400),
    local = s - i * 400;
  if (platforms[i] && abs(local + 16) < 83) {
    let { p, slope } = platforms[i],
      f = smooth((83 - abs(local + 16)) / 50);
    base.x += (p.x + local * slope - base.x) * f;
    base.y += (p.y - base.y) * f;
  }
  return base;
}
export function yaw(s) {
  return -Math.atan(point(s + 0.5).x - point(s - 0.5).x);
}
export function pose(o: T.Object3D, s: number, turn = false) {
  o.position.copy(point(s));
  const direction = yaw(s);
  const incline = Math.atan(
    (point(s + 0.5).y - point(s - 0.5).y) * cos(direction),
  );
  // Equivalent to post-multiplying the pitched track frame by Ry(π).
  // Explicit Euler components avoid accumulating rotations on repeated seeks.
  o.rotation.set(
    turn ? -incline : incline,
    direction + (turn ? PI : 0),
    0,
    "YXZ",
  );
}
export const tunnels = [
  520, 900, 1080, 1300, 1680, 1900, 2070, 2510, 2960, 3670,
];
export const bridges = [270, 680, 1020, 1400, 1780, 2220, 2740, 3420, 3880];
export const near = (s: number, list: number[]) =>
  list.reduce((n, x) => min(n, abs(s - x)), 999);
export const station = (s: number) =>
  abs(s + 15 - 400 * Math.round((s + 15) / 400));
export const sat = (x: number) => max(0, min(1, x));
export const smooth = (x: number) => sat(x) ** 2 * (3 - 2 * sat(x));
// Absolute coordinates keep both lake banks independent of the railway bends.
export const lakeLevel = point(4400).y - 8.8;
export function lakeContour(s: number, x: number) {
  const q = s - 4370;
  const mid = 43 + 5.5 * sin(q * 0.042) + 3.3 * sin(q * 0.085);
  return (
    Math.hypot(x - mid, q * 0.325) -
    39.2 +
    4 * noise(x / 22, s / 27) +
    1.8 * noise(x / 9, s / 11) +
    0.6 * noise(x / 3, s / 4)
  );
}
export function land(
  s: number,
  x: number,
  p = point(s),
  b = near(s, bridges),
  t = near(s, tunnels),
) {
  let d = x - p.x,
    a = abs(d),
    g = smooth((s - 100) / 450),
    r = station(s);
  let flat = 3 + smooth((50 - r) / 20) * 10;
  let n =
    noise(x / 70, s / 70) * 32 +
    noise(x / 21, s / 21) * 6 +
    noise(x / 5, s / 5) * 1.3 +
    noise(x, s) * 0.26;
  let h =
    (n + (-d * 0.48 + 25 * sin(s / 72) * sin(d / 90)) * g) *
    smooth((a - flat) / 48);
  h +=
    max(0, -d - flat) *
    smooth((r - 40) / 35) *
    0.36 *
    g *
    (1 - smooth((a - 24) / 50));
  // Erode the far bank of the long estate viaduct away from the rail.
  const shoulderErosion =
    smooth((s - 2220) / 32) *
    (1 - smooth((s - 2281) / 38)) *
    smooth((a - 3) / 26);
  const gullies =
    shoulderErosion *
    (18 + noise(x / 18, s / 20) * 13 + noise(x / 4, s / 5) * 2.4);
  h -=
    smooth((62 + gullies - b) / (32 + gullies)) *
    (32 + 15 * g) *
    (1 - smooth(a / 100));
  // Taper the portal mound into a rounded spur beyond the tunnel bore.
  const portal = smooth((26 - t) / 6);
  const town = smooth((s - 2240) / 90) * (1 - smooth((s - 2580) / 72));
  const spur = smooth((57 - t) / 47) * (1 - smooth((a - 5) / 45));
  const rim = smooth((a - 3) / 10);
  h +=
    (1 - town) * portal * max(0, 19 - a * 0.33) +
    town * (8 * portal * (1 - rim) + 11 * spur * rim);
  // A shared falloff keeps rails, structures and foliage on the same surface.
  const estate = smooth((s - 1480) / 230) * (1 - smooth((s - 3900) / 225));
  const shoulder = smooth((a - 10) / 31);
  const cut = smooth((a - 36) / 67);
  h -= max(0, h) * shoulder * (0.53 + estate * 0.39);
  h -= cut * cut * 56 + max(0, a - 83) * 1.7;
  if (s < 410) h -= max(0, h) * smooth((d - 4) / 15) * 0.73;
  // A continuous, gently irregular shoulder for the town and its gardens.
  const suburb = max(town, smooth((s - 4150) / 90));
  if (suburb > 0 && d < -13) {
    const shoulderRise =
      max(0, -d - 15) * 0.235 +
      noise(x / 29, s / 31) * 3.6 +
      noise(x / 9, s / 12) * 0.92 +
      noise(x / 3, s / 3) * 0.16;
    const k = suburb * smooth((-d - 13) / 17);
    h += (shoulderRise - h) * k;
    h -= suburb * max(0, -d - 96) ** 1.4 * 0.285;
  }
  let y = p.y - 0.36 + h;
  if (s > 4140 && d > 11.5) {
    const edge = lakeContour(s, x);
    const depth = lakeLevel + Math.max(-6.5, edge * 0.38);
    const foothill = smooth(edge / 33);
    const bank =
      depth +
      foothill *
        (noise(x / 65, s / 51) * 10 +
          noise(x / 17, s / 12) * 2.8 +
          noise(x / 4, s / 5) * 0.54);
    const blend = smooth((s - 4140) / 65) * smooth((d - 11.5) / 13.5);
    y += (bank - y) * blend;
  }
  return y;
}
// Accumulate physical rail length so couplers stay together through bends.
const distance = [0];
for (let i = 1; i <= 47000; i++)
  distance.push(
    distance[i - 1] + point(i / 10 - 150).distanceTo(point((i - 1) / 10 - 150)),
  );
export function railDistance(s: number) {
  const index = (s + 150) * 10,
    i = Math.floor(index);
  return distance[i] + (index - i) * (distance[i + 1] - distance[i]);
}
export function trailing(s: number, metres: number) {
  let pos = (s + 150) * 10,
    j = Math.floor(pos),
    d = distance[j] + (pos - j) * (distance[j + 1] - distance[j]) - metres;
  let a = 0,
    b = j + 1;
  while (b - a > 1) {
    let k = (a + b) >> 1;
    if (distance[k] < d) a = k;
    else b = k;
  }
  return (a + (d - distance[a]) / (distance[b] - distance[a])) / 10 - 150;
}
