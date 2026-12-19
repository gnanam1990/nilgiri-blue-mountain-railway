import * as T from "three";
import { rand as r, PI, sin, cos } from "./route";
export function paint(
  w: number,
  h: number,
  draw: (c: CanvasRenderingContext2D) => void,
) {
  let a = document.createElement("canvas");
  a.width = w;
  a.height = h;
  draw(a.getContext("2d")!);
  let t = new T.CanvasTexture(a);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
export const cloud = paint(256, 256, (c) => {
  for (let i = 0; i < 500; i++) {
    let a = r() * PI * 2,
      d = r() ** 0.65 * 92,
      x = 128 + d * sin(a),
      y = 128 + d * cos(a),
      g = c.createRadialGradient(x, y, 0, x, y, 32);
    g.addColorStop(0, "rgba(255,255,255,.16)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g;
    c.fillRect(x - 32, y - 32, 64, 64);
  }
});
import { KTX2Loader } from "three/examples/jsm/loaders/KTX2Loader.js";
export const textures: Record<string, T.Texture> = {},
  scans: Record<string, T.BufferGeometry> = {};
const decoder = new KTX2Loader().setWorkerLimit(2);

async function surface(k: string) {
  await Promise.all(
    ["Diffuse", "nor_gl", "arm"].map(async (channel) => {
      const map = await decoder.loadAsync(
        "./pbr/" + k + "_" + channel + ".ktx2",
      );
      map.wrapS = map.wrapT = T.RepeatWrapping;
      map.colorSpace =
        channel === "Diffuse" ? T.SRGBColorSpace : T.NoColorSpace;
      map.anisotropy = channel === "Diffuse" ? 4 : 1;
      textures[k + (channel === "Diffuse" ? "" : channel)] = map;
    }),
  );
}
// Tea and exposed rock are requested before their first visible sectors.
// A shared base map keeps direct station jumps usable while they decode.
const pending = new Map<string, Promise<void>>();
export function requestSurface(key: string) {
  if (!pending.has(key)) pending.set(key, surface(key));
  return pending.get(key);
}
export async function load(renderer: T.WebGLRenderer) {
  decoder.detectSupport(renderer);
  async function scan(k: string) {
    let [binary, map] = await Promise.all([
      fetch("./flora/" + k + ".bin").then((r) => r.arrayBuffer()),
      new T.TextureLoader().loadAsync("./flora/" + k + ".webp"),
    ]);
    let [n, count] = new Uint32Array(binary, 0, 2);
    let g = (scans[k] = new T.BufferGeometry()),
      data = new T.InterleavedBuffer(new Float32Array(binary, 8, n * 8), 8);
    for (let [key, size, offset] of [
      ["position", 3, 0],
      ["normal", 3, 3],
      ["uv", 2, 6],
    ] as const)
      g.setAttribute(key, new T.InterleavedBufferAttribute(data, size, offset));
    g.setIndex(
      new T.BufferAttribute(new Uint16Array(binary, 8 + n * 32, count), 1),
    );
    map.flipY = false;
    map.colorSpace = T.SRGBColorSpace;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    textures[k] = map;
  }
  await Promise.all([
    ...["gravel", "ground", "stone", "moss", "bark", "rail", "wood"].map(
      surface,
    ),
    ...["fern", "boulder", "grass"].map(scan),
  ]);
  await Promise.all(
    ["masonry", "steam"].map(async (k) => {
      let m = (textures[k] = await new T.TextureLoader().loadAsync(
        "./" + k + ".webp",
      ));
      m.colorSpace = T.SRGBColorSpace;
      if (k === "masonry") {
        m.wrapS = m.wrapT = T.RepeatWrapping;
        m.anisotropy = 4;
      }
    }),
  );
  textures.rock = textures.stone;
  textures.tea = textures.ground;
}
