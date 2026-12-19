// Export the Three scene once, then sample every moving transform on the film clock.
// This module is loaded only by the local offline capture client.
import * as T from "three";
import { scene, foliage, plane } from "../model";
import { cars, wheels, rod, smoke, engineLamp } from "../train";
import { cards } from "../world";
import { textures } from "../art";
import { maps } from "../effects";
export async function exportFilm(renderer, cam, sun, fog, advance) {
  const emit = async (name, body) => {
    const res = await fetch("/export/" + name, { method: "POST", body });
    if (!res.ok) throw Error(name);
  };
  const geometry = [],
    images = [],
    moving: any[] = [
      ...cars,
      ...wheels,
      ...rod,
      ...smoke,
      engineLamp,
      engineLamp.target,
    ];
  const id = (a, x) => {
    if (!x) return -1;
    if (!a.includes(x)) a.push(x);
    return a.indexOf(x);
  };
  const matrix = new T.Matrix4(),
    color = new T.Color(),
    parts = [];
  advance(0, false);
  scene.updateMatrixWorld(true);
  for (let i = 0; i < 5; i++) for (let j of [1, 3]) id(images, maps.get(i)[j]);
  const f = (...n) => new Float32Array(n);
  scene.traverse((o: any) => {
    if (
      (!o.isMesh && !o.isSprite) ||
      o.material.isShaderMaterial ||
      cards.includes(o)
    )
      return;
    let root = o;
    while (root.parent && root.parent !== scene) root = root.parent;
    const m = o.material,
      map = m.map;
    const key = Object.keys(textures).find((k) => textures[k] === map);
    const flag =
      m.userData.film ??
      (o.name
        ? 3
        : o.isSprite
          ? 4
          : foliage.includes(m)
            ? 2
            : key === "gravel"
              ? 5
              : key === "bark"
                ? 6
                : key === "masonry"
                  ? 7
                  : m.isMeshBasicMaterial
                    ? 8
                    : map?.isCanvasTexture
                      ? 9
                      : key === "moss" && !o.isInstancedMesh
                        ? 12
                        : key === "stone"
                          ? 10
                          : 0);
    const amount = o.isInstancedMesh ? o.instanceMatrix.count : 1;
    const instances = new Float32Array(amount * 19);
    const dynamic = moving.includes(o.parent) ? o.parent : null;
    const anim =
      o.isSprite ||
      o.name ||
      rod.includes(o) ||
      (!o.isInstancedMesh && dynamic);
    const bind = anim ? o : dynamic;
    for (let i = 0; i < amount; i++) {
      if (o.isInstancedMesh) o.getMatrixAt(i, matrix);
      else matrix.identity();
      if (!anim) matrix.premultiply(bind ? o.matrix : o.matrixWorld);
      matrix.toArray(instances, i * 19);
      if (o.instanceColor) o.getColorAt(i, color);
      else color.set(0xffffff);
      color.multiply(m.color).toArray(instances, i * 19 + 16);
    }
    let sector = root.userData.s ?? -10000;
    const gid = id(geometry, o.isSprite ? plane : o.geometry);
    parts.push(
      f(
        gid,
        id(images, map),
        flag,
        id(moving, bind),
        sector,
        m.metalness || 0,
        m.roughness || 0,
        m.opacity,
        m.side,
        m.emissive?.r || 0,
        amount,
      ),
      instances,
    );
  });
  const gdata = [];
  for (const g of geometry) {
    const a = g.attributes,
      n = a.position.count;
    let verts = new Float32Array(n * 11);
    for (let i = 0; i < n; i++) {
      let o = i * 11;
      for (let key of ["position", "normal", "uv", "color"]) {
        const att = a[key];
        const d = key === "uv" ? 2 : 3;
        for (let k = 0; k < d; k++)
          verts[o++] = att ? att.getComponent(i, k) : key === "color" ? 1 : 0;
      }
    }
    const indices = g.index
      ? new Uint32Array(g.index.array)
      : Uint32Array.from({ length: n }, (_, i) => i);
    gdata.push(f(n, indices.length), verts, indices);
  }
  await emit(
    "scene",
    new Blob([
      f(images.length, geometry.length, parts.length / 2, moving.length),
      ...gdata,
      ...parts,
    ]),
  );
  console.log(
    "scene",
    images.length,
    geometry.length,
    parts.length / 2,
    moving.length,
  );
  const quad = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.MeshBasicMaterial({ transparent: true, blending: T.NoBlending }),
  );
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 10);
  camera.position.z = 1;
  for (const [i, m] of images.entries()) {
    let { width: w, height: h } = m.image;
    // The software renderer reads textures in UV order, including KTX2 transcodes.
    const rt = new T.WebGLRenderTarget(w, h, {
      colorSpace: T.SRGBColorSpace,
      depthBuffer: false,
    });
    quad.material.map = m;
    quad.material.needsUpdate = true;
    const pixels = new Uint8Array(w * h * 4);
    renderer.setRenderTarget(rt);
    renderer.render(quad, camera);
    renderer.readRenderTargetPixels(rt, 0, 0, w, h, pixels);
    renderer.setRenderTarget(null);
    rt.dispose();
    await emit("texture" + i, new Blob([f(w, h), pixels]));
  }
  console.log("textures complete");
  const chunk = 60;
  for (let start = 0; start < 10200; start += chunk) {
    const stride = 32 + moving.length * 17;
    const samples = new Float32Array(chunk * stride);
    for (let j = 0; j < chunk; j++) {
      const k = start + j;
      const { s, v, t, camera } = advance(k, false);
      const base = j * stride;
      samples.set(
        [
          s,
          v,
          t,
          camera,
          cam.fov,
          fog.density,
          ...fog.color.toArray(),
          ...sun.position
            .clone()
            .sub(sun.target.position)
            .normalize()
            .toArray(),
          sun.intensity,
        ],
        base,
      );
      cam.matrixWorldInverse.toArray(samples, base + 16);
      for (const [i, o] of moving.entries()) {
        const offset = base + 32 + i * 17;
        if (o.isSprite && !o.visible) continue;
        o.updateWorldMatrix(true, false);
        o.matrixWorld.toArray(samples, offset);
        samples[offset + 16] = o.isSprite ? o.material.opacity : 1;
      }
    }
    await emit("frame" + start, samples);
  }
  console.log("timeline complete");
}
