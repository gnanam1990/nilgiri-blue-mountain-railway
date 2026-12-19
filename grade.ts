import * as T from "three";
import { Effect, BlendFunction } from "postprocessing";
// Separate from the depth effects, so the grain is at display resolution.
const film = `
uniform float seedTime;
uniform float tourLens;
float salt(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.1099,.1387));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void mainImage(const in vec4 inputColor,const in vec2 uv,out vec4 outputColor){
 vec3 c=max(inputColor.rgb,vec3(.0));
 float l=dot(c,vec3(.22,.70,.08));
 float v=dot(uv-.5,uv-.5);
 c=mix(vec3(l),c,.94);
 c*=mix(vec3(.86,.989,1.073),vec3(1.056,1.009,.943),smoothstep(.04,.7,l));
 c*=1.-v*.69;
 c+=vec3(.001,.0023,.004)*(1.-l);
 float grain=salt(gl_FragCoord.xy+fract(seedTime*19.73)*123.4)-.5;
 c+=grain*(.004+.024*sqrt(l));
 if(tourLens>0.){
 vec2 grid=uv*vec2(43.,24.);
 float noise=salt(floor(grid));
 float d=length(fract(grid)-.5);
 float dust=(1.-smoothstep(.0,.47,d))*smoothstep(.89,1.,noise);
 c+=vec3(1.,.82,.6)*dust*(.012+.071*l);
 }
 outputColor=vec4(max(c,vec3(.0)),inputColor.a);
}`;
export class Grade extends Effect {
  constructor() {
    super("Grade", film, {
      blendFunction: BlendFunction.NORMAL,
      uniforms: new Map([
        ["seedTime", new T.Uniform(0)],
        ["tourLens", new T.Uniform(0)],
      ]),
    });
  }
  tick(t: number, tour: boolean) {
    this.uniforms.get("seedTime").value = t;
    this.uniforms.get("tourLens").value = tour ? 1 : 0;
  }
}
