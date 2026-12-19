import * as T from "three";
import { textures, paint, scans } from "./art";
import { PI, rand } from "./route";
export const scene = new T.Scene(),
  cube = new T.BoxGeometry(),
  pole = new T.CylinderGeometry(0.5, 0.5, 1, 12),
  ball = new T.SphereGeometry(0.5, 12, 8),
  plane = new T.PlaneGeometry();
const cache = new Map(),
  obj = new T.Object3D();
export const lamps = new T.MeshStandardMaterial({
  color: 0xffe6ac,
  emissive: 0xffae50,
});
export function material(k: any) {
  if (k.isMaterial) return k;
  if (!cache.has(k)) {
    let map = textures[k],
      arm = textures[k + "arm"],
      normal = textures[k + "nor_gl"];
    let metal = k === "metal" || k === "brass" || k === "steel" || k === "rail";
    const tints = {
      metal: 0x272a29,
      brass: 0xe9ab59,
      steel: 0xa3a9ae,
      wood: 0xa29788,
      gravel: 0xfffbeb,
      stone: 0xbdb8ac,
      rail: 0x7e5c49,
    };
    let m = new T.MeshStandardMaterial({
      color: tints[k] ?? (map ? 0xffffff : k),
      map: map || null,
      normalMap: normal || null,
      roughnessMap: arm || null,
      aoMap: arm || null,
      aoMapIntensity: 0.93,
      metalness: metal
        ? k === "steel"
          ? 0.52
          : k === "rail"
            ? 0.64
            : 0.71
        : 0,
      roughness:
        k === "brass"
          ? 0.23
          : k === "steel"
            ? 0.29
            : k === "metal"
              ? 0.49
              : k === "rock"
                ? 0.53
                : arm
                  ? 0.97
                  : 0.79,
    });
    if (k === "brass") {
      m.roughnessMap = textures.railarm;
      m.roughness = 0.44;
      m.normalMap = textures.railnor_gl;
      m.normalScale.setScalar(0.19);
    }
    if (k === "bark") {
      m.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, { sight, cutaway });
        s.vertexShader =
          "uniform float cutaway;uniform vec3 sight;\n" +
          s.vertexShader.replace(
            "#include <begin_vertex>",
            `#include <begin_vertex>
     vec3 diff=instanceMatrix[3].xyz-cameraPosition;
     vec3 ray=sight-cameraPosition;
     float a=dot(ray,diff)/max(.001,dot(ray,ray));
     if(cutaway>.5&&a>-.25&&a<1.25&&length(diff-ray*a)<20.)transformed*=.0001;`,
          );
      };
    }
    if (k === "masonry") {
      m.bumpMap = map;
      m.bumpScale = 0.6;
      m.roughness = 0.8;
      m.color.set(0xb5a788);
      m.onBeforeCompile = (s) => {
        s.fragmentShader = s.fragmentShader.replace(
          "#include <map_fragment>",
          `#include <map_fragment>
   float stain=texture2D(map,vMapUv*vec2(3.1,.17)).r;
   diffuseColor.rgb*=.65+1.78*stain;`,
        );
      };
    }
    if (k === "gravel" || k === "rail" || k === "wood") {
      m.onBeforeCompile = (s) => {
        s.fragmentShader = s.fragmentShader.replace(
          "#include <map_fragment>",
          `#include <map_fragment>
   diffuseColor.rgb=${k === "gravel" ? "2.42" : "1.49"}*mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.21,.63,.16))),${k === "gravel" ? ".93" : ".28"});`,
        );
      };
      m.customProgramCacheKey = () => k;
    }
    cache.set(k, m);
  }
  return cache.get(k);
}
export const sight = { value: new T.Vector3() },
  cutaway = { value: 0 },
  wind = { value: 0 };
export const foliage: T.MeshLambertMaterial[] = [];
export async function grow() {
  const baked = await Promise.all(
    [
      "broad",
      "palms",
      "pine",
      "banana",
      "oak",
      "grass",
      "island",
      "euca",
      "teahedge",
      "fern",
    ].map(
      (k) =>
        textures[k] ||
        new T.TextureLoader().loadAsync("./flora/" + k + ".webp"),
    ),
  );
  for (const [i, map] of baked.entries()) {
    map.colorSpace = T.SRGBColorSpace;
    let m = new T.MeshLambertMaterial({
      map,
      alphaTest: 0.34,
      side: T.DoubleSide,
    });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { wind, cutaway, sight });
      const mesh = i === 5 || i === 9;
      s.vertexShader =
        "uniform vec3 sight;uniform float wind;uniform float cutaway;\n" +
        s.vertexShader.replace(
          "#include <begin_vertex>",
          `
   #include <begin_vertex>
   vec3 base=instanceMatrix[3].xyz;
   vec3 ray=sight-cameraPosition;vec3 off=base-cameraPosition;
   float ratio=dot(off,ray)/max(dot(ray,ray),.1);
   float phase=base.z+base.x*.7;
   ${
     mesh
       ? `transformed.x+=max(0.,position.y)*.12*sin(wind*1.8+phase+position.x*24.);`
       : `
   transformed.x+=.012*uv.y*uv.y*sin(wind+phase);
   float dist=length(off);
   transformed.y-=.55*smoothstep(78.,143.,dist);
   if(instanceMatrix[1][1]>3.5 && cutaway>.5 && ratio>-.1 && ratio<1.15){
     float clear=smoothstep(3.+ratio*4.8,8.+ratio*6.,length(off-ratio*ray));
     transformed.y-=.48*(1.-clear);transformed*=.35+.65*clear;
   }
   `
   }
   `,
        );
      // A diffuse skylight term on both sides approximates light through leaves.
      s.fragmentShader = s.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
    outgoingLight=outgoingLight*.82+diffuseColor.rgb*irradiance*.218;
    #include <opaque_fragment>`,
      );
    };
    m.customProgramCacheKey = () => (i === 5 || i === 9 ? "blades" : "canopy");
    foliage.push(m);
  }
}
export function mesh(parent, g, k, x = 0, y = 0, z = 0) {
  let o = new T.Mesh(g, material(k));
  o.position.set(x, y, z);
  parent.add(o);
  o.castShadow = o.receiveShadow = true;
  return o;
}
export function group(parent = scene as T.Object3D) {
  let o = new T.Group();
  parent.add(o);
  return o;
}
export class Batch {
  data = new Map<any, Map<any, any[]>>();
  constructor(public root: T.Object3D) {}
  add(
    k: any,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    ry = 0,
    rx = 0,
    rz = 0,
    g: T.BufferGeometry = cube,
    col = 0xffffff,
  ) {
    if (typeof k === "number") {
      col = k;
      k = 0xffffff;
    }
    if (!this.data.has(k)) this.data.set(k, new Map());
    let list = this.data.get(k)!;
    if (!list.has(g)) list.set(g, []);
    obj.position.set(x, y, z);
    obj.rotation.set(rx, ry, rz, "YXZ");
    obj.scale.set(w, h, d);
    obj.updateMatrix();
    list.get(g)!.push([obj.matrix.clone(), col]);
  }
  finish() {
    for (let [k, gs] of this.data)
      for (let [g, a] of gs) {
        let o = new T.InstancedMesh(g, material(k), a.length);
        a.forEach(([m, c], i) => {
          o.setMatrixAt(i, m);
          if (c !== 0xffffff || o.instanceColor)
            o.setColorAt(i, new T.Color(c));
        });
        o.receiveShadow = true;
        o.castShadow = k !== foliage[5];
        this.root.add(o);
      }
    this.data.clear();
  }
}
export function sign(
  parent,
  text: string[],
  x,
  y,
  z,
  w,
  h,
  angle = 0,
  bg = "#ffc439",
  fg = "#171813",
) {
  const station = text.length === 3;
  const map = paint(station ? 2048 : 1024, station ? 768 : 384, (c) => {
    if (station) c.scale(2, 2);
    c.fillStyle = bg;
    c.fillRect(0, 0, 1024, 384);
    c.lineWidth = 10;
    c.strokeStyle = fg;
    c.strokeRect(10, 10, 1004, 364);
    c.fillStyle = fg;
    text.forEach((line, i) => {
      const family =
        station && i < 2 ? ["Tamil", "Devanagari"][i] : "Arial, sans-serif";
      let size = station ? [89, 96, 100][i] : text.length === 1 ? 144 : 98;
      const measure = () => {
        c.font = "700 " + size + "px " + family;
        return c.measureText(line);
      };
      let m = measure();
      size *= Math.min(
        1,
        935 / (m.actualBoundingBoxLeft + m.actualBoundingBoxRight),
        (station ? 100 : 305 / text.length) /
          (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent),
      );
      m = measure();
      const y = station
        ? [82, 197, 305][i]
        : 28 + (328 * (i + 0.5)) / text.length;
      c.fillText(
        line,
        512 + (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2,
        y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2,
      );
    });
  });
  if (station) boards.set(text[2], map.image);
  let o = mesh(
    parent,
    plane,
    new T.MeshStandardMaterial({
      map,
      side: station ? T.FrontSide : T.DoubleSide,
    }),
    x,
    y,
    z,
  );
  o.scale.set(w, h, 1);
  o.rotation.y = angle;
  if (station) {
    const back = o.clone();
    back.rotation.y += Math.PI;
    back.translateZ(0.015);
    parent.add(back);
  }
  return o;
}
export const boards = new Map<string, HTMLCanvasElement>();
const people: T.Mesh[] = [];
const subjects = new Map<string, T.MeshLambertMaterial>();
const shadowMap = paint(96, 96, (c) => {
  const g = c.createRadialGradient(48, 48, 0, 48, 48, 47);
  g.addColorStop(0, "#1b100bd6");
  g.addColorStop(0.4, "#110a0572");
  g.addColorStop(1, "#140e0500");
  c.fillStyle = g;
  c.fillRect(0, 0, 96, 96);
});
const contact = new T.MeshBasicMaterial({
  map: shadowMap,
  transparent: true,
  depthWrite: false,
});
export async function company() {
  await Promise.all([
    ...["Tamil", "Devanagari"].map(async (lang) => {
      const f = await new FontFace(
        lang,
        "url(./fonts/NotoSans" + lang + "-Bold.ttf)",
        { weight: "700" },
      ).load();
      document.fonts.add(f);
    }),
    ...["vendor", "master", "man", "woman", "tea1", "tea2"].map(async (key) => {
      const map = await new T.TextureLoader().loadAsync(
        "./people/" + key + ".png",
      );
      map.colorSpace = T.SRGBColorSpace;
      map.anisotropy = 4;
      const m = new T.MeshLambertMaterial({
        map,
        alphaTest: 0.23,
        transparent: true,
        depthWrite: true,
        side: T.DoubleSide,
        emissive: 0x343332,
        emissiveMap: map,
      });
      m.forceSinglePass = true;
      subjects.set(key, m);
    }),
  ]);
}
export function person(
  b: Batch,
  x: number,
  y: number,
  z: number,
  key: string,
  side = 0,
) {
  const m = subjects.get(key);
  const h = side
    ? 0.71
    : key === "vendor"
      ? 1.7
      : key === "master"
        ? 1.79
        : 1.55;
  const o = mesh(b.root, plane, m, x, y + h / 2, z);
  o.scale.set(
    (h * (m.map.image as HTMLImageElement).width) /
      (m.map.image as HTMLImageElement).height,
    h,
    1,
  );
  o.userData.side = side;
  o.rotation.y = (side * Math.PI) / 2;
  o.name = key;
  people.push(o);
  if (!side) {
    let sh = mesh(
      b.root,
      plane,
      contact,
      x + (key === "master" ? 0.24 : 0),
      y + 0.012,
      z,
    );
    sh.scale.set(1.2, 0.65, 1);
    sh.rotation.x = -Math.PI / 2;
    sh.castShadow = false;
    sh.renderOrder = -1;
  }
}
const eye = new T.Vector3();
export function faceCamera(cam: T.Camera) {
  for (const p of people) {
    if (!p.parent.visible) continue;
    eye.copy(cam.position);
    p.parent.worldToLocal(eye).sub(p.position);
    const side = p.userData.side;
    p.visible = eye.lengthSq() > 0.26;
    // Keep seated figures within the coach aperture and away from the glazing.
    if (side)
      p.rotation.y =
        side * Math.PI * 0.5 -
        side *
          T.MathUtils.clamp(Math.atan2(eye.z, Math.abs(eye.x)), -0.35, 0.35);
    else p.rotation.y = Math.atan2(eye.x, eye.z);
  }
}
