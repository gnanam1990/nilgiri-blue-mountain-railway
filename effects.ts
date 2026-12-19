import * as T from "three";
import { paint } from "./art";
import { scene, mesh, plane } from "./model";
import { point, sin, abs } from "./route";

// Soft light curtains live in world space, so foliage and embankments occlude them.
const shaft = paint(128, 512, (c) => {
  const g = c.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, "#fff8d500");
  g.addColorStop(0.38, "#ffefbb");
  g.addColorStop(1, "#ffe6aa00");
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 512);
  c.globalCompositeOperation = "destination-in";
  const v = c.createLinearGradient(0, 0, 128, 0);
  v.addColorStop(0, "#fff0");
  v.addColorStop(0.42, "#fff");
  v.addColorStop(0.65, "#fff9");
  v.addColorStop(1, "#fff0");
  c.fillStyle = v;
  c.fillRect(0, 0, 128, 512);
});
const rays = Array.from({ length: 15 }, (_, i) => {
  const o = mesh(
    scene,
    plane,
    new T.MeshBasicMaterial({
      map: shaft,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      fog: false,
    }),
  );
  o.castShadow = false;
  o.rotation.z = -0.74;
  o.rotation.y = -0.21;
  o.scale.set(1.2 + (i % 3) * 2.7, 48, 1);
  return o;
});
export function shafts(s: number, t: number, power: number) {
  rays.forEach((o, i) => {
    let z = Math.floor((s + 85 - i * 23) / 170) * 170 + i * 23;
    o.visible = power > 0 && z > 420 && z < 2110;
    if (o.visible) {
      let p = point(z);
      o.position.set(p.x + 7 * sin(i * 116) + sin(t * 0.18), p.y + 7, -z);
      (o.material as T.MeshBasicMaterial).opacity =
        power * 0.112 * (1 - abs(z - s) / 85);
    }
  });
}

// The four layers use the same spherical coordinates, with a shorter
// effective viewing distance for the near ridge to give it parallax.
export const maps = new Map<number, T.Texture[]>(),
  tasks = new Map<number, Promise<void>>();
const uniforms: any = {
  biome: { value: 0 },
  sunset: { value: 0 },
  day: { value: 1 },
  rain: { value: 0 },
  offset: { value: 0 },
  turn: { value: 0 },
  seconds: { value: 0 },
  lakeHaze: { value: 0 },
  airColor: { value: new T.Color() },
  sunDir: { value: new T.Vector3() },
};
for (let i = 0; i < 8; i++) uniforms["p" + i] = { value: null };
const dome = new T.Mesh(
  new T.SphereGeometry(1200, 64, 40),
  new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms,
    vertexShader: `varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
 varying vec3 dir;
 uniform sampler2D p0,p1,p2,p3,p4,p5,p6,p7;
 uniform float biome,sunset,day,rain,offset,turn,seconds;
 uniform vec3 sunDir,airColor;
 uniform float lakeHaze;
// Fade the outer 6% of the generated panorama over the opposite end.
// The blend stays away from the solar disc.
vec3 samplePlate(sampler2D image, vec2 uv){
 const float width=.06;
 float x=fract(uv.x)*(1.-width);
 uv.y=clamp(uv.y,.002,.998);
 vec3 mainPlate=textureLod(image,vec2(x,uv.y),.28).rgb;
 if(x<width){
   vec3 seam=textureLod(image,vec2(x+1.-width,uv.y),.28).rgb;
   return mix(seam,mainPlate,smoothstep(0.,width,x));
 }
 return mainPlate;
}
 vec3 landscape(sampler2D a,sampler2D b,sampler2D n,sampler2D nearMap,vec2 uv,float az){

  float x=uv.x;
  float lowAir=exp(-abs(uv.y-.5)*16.);
  vec2 q=vec2(x+(offset-.32)*.012*(.65+.35*lowAir),uv.y);
  q.x+=seconds*.000053*smoothstep(.52,.61,uv.y);
  vec3 col=mix(samplePlate(a,q),samplePlate(b,q),sunset);
  vec3 night=samplePlate(n,q)*.72;
  float lateral=az*.318309886+offset;
  float ry=(uv.y-.505)*4.28+.725;
  vec4 ridge=texture2D(nearMap,vec2(abs(2.*fract(lateral)-1.),clamp(ry,0.,1.)));
  float coverage=ridge.a*smoothstep(.0,.28,ry)*(1.-smoothstep(.855,1.,ry));
  vec3 nearColor=ridge.rgb*mix(vec3(1.),vec3(1.25,.95,.64),sunset);
  nearColor=mix(nearColor,mix(vec3(.46,.56,.63),vec3(.44,.40,.32),sunset),.063);
  float cloudPatch=sin(az*9.+seconds*.086+ry*3.3)+.55*sin(az*16.-seconds*.137-ry*7.2);
  vec3 haze=mix(vec3(.58,.70,.80),vec3(.77,.61,.42),sunset);
  col=mix(col*1.045,haze,.164*lowAir);
  nearColor=mix(nearColor*(1.04-.22*smoothstep(-.52,.87,cloudPatch)),haze,.1+.14*(1.-smoothstep(.12,.92,ry)));
  col=mix(col,nearColor,coverage*.93);
  return mix(night,col,day);
 }
 void main(){
  vec3 d=normalize(dir);
  float az=atan(d.x,-d.z), elev=asin(clamp(d.y,-1.,1.));
  float u=fract((az+turn)/6.2831853+.5);

  vec2 uv=vec2(u,elev/2.73+.491);
  vec3 c=landscape(p0,p1,p2,p3,uv,az);
  if(biome>.001)c=mix(c,landscape(p4,p5,p6,p7,uv,az),biome);
  // Fade both polar caps before the repeating spherical lookup can fold.
  c=mix(c,vec3(.43,.55,.635)*day,smoothstep(.865,1.,uv.y));
  c=mix(c,vec3(.345,.393,.306)*day,1.-smoothstep(.002,.15,uv.y));
  float dotSun=max(dot(d,sunDir),.0);
  // Integrate a single atmospheric path using Rayleigh extinction and
  // Henyey-Greenstein forward scattering for the low, humid Nilgiri air.
  float airMass=1./max(.065,d.y+.08);
  vec3 tau=vec3(.0058,.0135,.0331)*airMass*2.2;
  float g=.79;
  float phase=(1.-g*g)/(12.566*pow(max(.001,1.+g*g-2.*g*dotSun),1.5));
  vec3 inscatter=(1.-exp(-tau))*(.75+.75*dotSun*dotSun)*vec3(.61,.78,1.);
  c=mix(c,c*exp(-tau*.29)+inscatter*.12*day,smoothstep(-.075,.17,d.y));
  c+=vec3(1.,.555,.16)*day*(.079*phase+1.1*pow(dotSun,535.)+12.*smoothstep(.99986,.999983,dotSun))*sunset;
  float gray=dot(c,vec3(.27,.62,.11));
  c=mix(c,vec3(.76,.88,1.)*(gray*.47+day*.10),.73*rain);
  c=mix(c,c*vec3(.73,.91,1.13),.81*(1.-smoothstep(.25,.75,gray)));
  c=mix(c,airColor,lakeHaze*(1.-smoothstep(-.085,.18,d.y)));
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`,
  }),
);
dome.renderOrder = 10;
const path = [0, 1, 2, 3, 2, 4],
  gates = [396, 1510, 2300, 2800, 3780];
function pair(s: number) {
  let i = gates.findIndex((d) => s < d + 115);
  if (i < 0) return [4, 4, 0];
  return [
    path[i],
    path[i + 1],
    T.MathUtils.smoothstep(s, gates[i] - 115, gates[i] + 115),
  ];
}
function prepare(n: number) {
  if (!tasks.has(n))
    tasks.set(
      n,
      Promise.all(
        ["day", "gold", "night", "layer"].map(async (label) => {
          const m = await new T.TextureLoader().loadAsync(
            "./sky/" + label + n + ".webp",
          );
          m.colorSpace = T.SRGBColorSpace;
          return m;
        }),
      ).then((a) => {
        maps.set(n, a);
      }),
    );
  return tasks.get(n);
}
export async function skyline(s: number) {
  scene.add(dome);
  await prepare(pair(s)[0]);
}
export function ranges(
  s: number,
  cam: T.Camera,
  day: number,
  gold: number,
  rain: boolean,
  sun: T.Vector3,
  h: number,
  seconds = 0,
) {
  const [i, j, a] = pair(s);
  prepare(i);
  if (a > 0 || pair(s + 180)[0] !== i || pair(s + 180)[2] > 0) prepare(j);
  let first = maps.get(i) || maps.values().next().value,
    second = maps.get(j) || first;
  for (let k = 0; k < 4; k++) {
    uniforms["p" + k].value = first[k];
    uniforms["p" + (4 + k)].value = second[k];
  }
  uniforms.lakeHaze.value = T.MathUtils.smoothstep(s, 4150, 4240);
  uniforms.airColor.value.copy(scene.fog.color);
  uniforms.seconds.value = seconds;
  uniforms.biome.value = a;
  uniforms.sunset.value = gold;
  uniforms.day.value = day;
  uniforms.rain.value = +rain;
  uniforms.turn.value = 2.35 - Math.atan2(sun.x, -sun.z);
  uniforms.sunDir.value.copy(sun);
  uniforms.offset.value = 0.32 + s * 0.00081 + cam.position.x * 0.0012;
  dome.position.copy(cam.position);
}

export async function prepareTour() {
  await Promise.all([0, 1, 2, 3, 4].map(prepare));
}
