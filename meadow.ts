import * as T from "three";
import { noise } from "./route";
import { paint, textures } from "./art";

// A periodic 10 m patch with tussocks, short blades and dry pine litter.
export function meadow() {
  const map = paint(768, 768, (c) => {
    const img = c.createImageData(768, 768);
    let seed = 757;
    const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    function octave(u: number, v: number, n: number) {
      const x = u * n,
        y = v * n;
      return (
        (1 - v) * ((1 - u) * noise(x, y) + u * noise(x - n, y)) +
        v * ((1 - u) * noise(x, y - n) + u * noise(x - n, y - n))
      );
    }
    for (let y = 0; y < 768; y++)
      for (let x = 0; x < 768; x++) {
        const u = x / 768,
          v = y / 768;
        const l =
          octave(u, v, 6) * 0.57 +
          octave(u, v, 22) * 0.45 +
          octave(u, v, 80) * 0.33 +
          octave(u, v, 219) * 0.22;
        const dry = octave(v, u, 12);
        const grain = r() * 39 - 19;
        img.data.set(
          [
            112 + 54 * l + 24 * dry + grain,
            135 + 51 * l + grain,
            73 + 32 * l + 18 * dry + grain,
            255,
          ],
          (y * 768 + x) * 4,
        );
      }
    c.putImageData(img, 0, 0);
    for (let i = 0; i < 61000; i++) {
      const x = r() * 768,
        y = r() * 768,
        l = 1.4 + r() * 6.8;
      c.strokeStyle =
        i % 4 === 0 ? "#342e216d" : i % 7 === 0 ? "#e9b9708c" : "#d6d88659";
      c.lineWidth = 0.65 + r() * 0.87;
      c.beginPath();
      c.moveTo(x, y);
      const theta = noise(x / 62, y / 62) * 4 + r() * 2.7;
      c.lineTo(x + l * Math.cos(theta), y + l * Math.sin(theta));
      c.stroke();
    }
  });
  map.wrapS = map.wrapT = T.RepeatWrapping;
  const m = new T.MeshStandardMaterial({
    map,
    vertexColors: true,
    normalMap: textures.groundnor_gl,
    normalScale: new T.Vector2(0.56, 0.56),
    roughness: 0.91,
    side: T.DoubleSide,
  });
  m.userData.film = 13;
  return m;
}
