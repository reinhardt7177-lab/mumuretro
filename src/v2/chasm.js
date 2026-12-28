import * as T from 'three';

// The play surfaces sit above these two basins. The masks are computed
// once per visible fragment, without reflection cameras or offscreen passes.
const groundVertex=`
varying vec2 land;
varying float depth;
void main(){
  vec4 wp=modelMatrix*vec4(position,1.);
  land=wp.xz;
  vec4 eye=viewMatrix*wp;
  depth=-eye.z;
  gl_Position=projectionMatrix*eye;
}`;
const liquid=`
varying vec2 land;
varying float depth;
uniform float flow;
uniform vec3 haze;
vec2 hash(vec2 p){
 vec3 h=fract(p.xyx*vec3(.1031,.11369,.13787));
 h+=dot(h,h.yzx+19.19);
 return fract((h.xx+h.yz)*h.zy);
}
float mist(vec2 q){
 vec2 cell=floor(q),v=fract(q);
 v=v*v*(3.-2.*v);
 return mix(mix(hash(cell).x,hash(cell+vec2(1,0)).x,v.x),
            mix(hash(cell+vec2(0,1)).x,hash(cell+vec2(1,1)).x,v.x),v.y);
}
`;
const molten=`
void main(){
  // Two nearest neighbours define the fine fissure between crust plates.
  vec2 p=land*.26;
  float slow=flow*.11;
  vec2 drift=vec2(sin(p.y*.74+slow),cos(p.x*.91+slow*.7));
  p+=drift*.31+.245*vec2(mist(land*.7+slow),mist(land*1.26));
  vec2 cell=floor(p),f=fract(p);
  float nearest=9.,second=9.;
  vec2 face=vec2(0.);
  for(int v=-1;v<=1;v++)for(int u=-1;u<=1;u++){
    vec2 uv=vec2(float(u),float(v)),r=hash(cell+uv);
    vec2 d=uv+.15+.7*r-f;
    float a=dot(d,d);
    if(a<nearest){second=nearest;nearest=a;face=r;}
    else second=min(second,a);
  }
  float fissure=sqrt(second)-sqrt(nearest);
  float vein=mist(land*2.2+drift*.39);
  float ash=.64*mist(land*.63+drift*.36)+.36*vein;
  float heat=mist(land*.18+vec2(slow,-slow*.36));
  float t=smoothstep(.11,.94,heat);
  float rim=fissure+(.2-ash*.265)-t*.095;
  float width=max(fwidth(fissure)*.47,.021);
  float seam=1.-smoothstep(.004,.054+width,rim);
  float pulse=.93+.07*sin(flow+4.*ash+8.*heat);
  vec3 dark=mix(vec3(.032,.013,.03),vec3(.32,.043,.032),face.x*.37+ash*.4);
  vec3 red=mix(dark,vec3(.82,.063,.014),smoothstep(.27,.88,t)*.8+.095*ash);
  red+=vec3(.133,.019,.002)*smoothstep(.62,.82,vein)*ash;
  vec3 color=mix(red,vec3(1.0,.193,.006),(1.-smoothstep(.06,.265,rim))*.88);
  color=mix(color,vec3(1.25,.31+t*.43,.022+ash*.073)*pulse,seam);
  color*=.72+(.4+vein*.2)*smoothstep(.13,.84,ash);
  float veil=smoothstep(18.,106.,depth);
  color=mix(color,vec3(.71,.14,.048),veil*.57);
  gl_FragColor=vec4(mix(color,haze,veil*.91),1.);
  #include <colorspace_fragment>
}`;
const water=`
void main(){
  vec2 p=land*.24,wind=vec2(flow*.062,-flow*.047);
  float a=mist(p+wind)*.46+mist(p*2.1-wind)*.27;
  float eddy=mist(p*vec2(1.4,7.6)+a*2.+wind);
  float foam=smoothstep(.76,.86,eddy)*smoothstep(.31,.6,a);
  float wake=sin(land.y*2.2+land.x*.7+wind.x*8.+a*16.);
  vec3 color=mix(vec3(.029,.18,.225),vec3(.083,.59,.51),a+.1*eddy);
  color+=vec3(.34,.39,.29)*(foam*.57+smoothstep(.95,1.,wake)*.13);
  float fog=smoothstep(12.,88.,depth+10.*mist(p*.24+wind*.23));
  gl_FragColor=vec4(mix(color,haze,fog*.97),1.);
  #include <colorspace_fragment>
}`;
export function basin(root,flow,haze,fire){
 const bottom=fire?-8.2:-12.2;
 const material=new T.ShaderMaterial({
   uniforms:{flow,haze:{value:haze}},
   vertexShader:groundVertex,fragmentShader:liquid+(fire?molten:water)
 });
 const plane=new T.Mesh(new T.PlaneGeometry(420,420).rotateX(-Math.PI/2),material);
 plane.name=fire?'용암 분지':'시간의 물길';
 plane.position.set(0,bottom,fire?-10:-38);
 // Let solid architecture fill the depth buffer first.
 plane.renderOrder=2;
 root.add(plane);
 return bottom;
}

// Billboard faces share one geometry. The core, inner tongues and soft
// spill use the brazier's changing silhouette, including at oblique angles.
const facing=`
varying vec2 p;
varying float phase;
void main(){
  p=uv*2.-1.;
  phase=instanceMatrix[3].x+instanceMatrix[3].z*.41;
  vec4 center=modelViewMatrix*instanceMatrix[3];
  center.xy+=position.xy*vec2(instanceMatrix[0].x,instanceMatrix[1].y);
  gl_Position=projectionMatrix*center;
}`;
const blaze=`
varying vec2 p;
varying float phase;
uniform float flow;
void main(){
  float age=phase+flow*5.,t=p.y*.5+.5;
  float h=(t-.123)*1.32;
  float k=h-.074*sin(age+2.*h);
  float x=p.x+h*(.117*sin(h*5.-age)+.064*sin(h*9.-age*1.3));
  float u=abs(x+.04*sin(age+7.*p.x+2.*h));
  float plume=u+smoothstep(.07,.99,k)*.45+.082*sin(h*11.+p.x*8.-age*1.44)*h;
  float edge=1.-smoothstep(.37,.467,plume);
  float inner=(1.-smoothstep(.119,.357,plume))*(1.-smoothstep(.45,.96,h));
  float fire=edge*smoothstep(-.065,.028,h)*(1.-smoothstep(.81,1.,h));
  float glow=pow(max(0.,1.-length(vec2(p.x,(p.y+.34)*.86))),2.)*.57;
  vec3 color=mix(vec3(1.,.086,.002),vec3(1.,.49,.016),1.-smoothstep(.1,.85,k));
  color=mix(color,vec3(1.,.95,.47),inner);
  gl_FragColor=vec4(color*(.72+.25*inner),min(1.,fire+glow)*smoothstep(0.,.082,t));
  #include <colorspace_fragment>
}`;
const shine=`
varying vec2 p;
uniform vec3 glow;
void main(){
  float a=max(0.,1.-length(p));
  gl_FragColor=vec4(glow,.33*a*a+.3*pow(a,8.));
  #include <colorspace_fragment>
}`;
export function glimmers(root,flow,positions,color){
 if(!positions.length)return;
 const material=new T.ShaderMaterial({
   vertexShader:facing,fragmentShader:color?shine:blaze,
   uniforms:{flow,glow:{value:new T.Color(color??0xff9944)}},
   depthWrite:false,transparent:true,blending:T.AdditiveBlending
 });
 const mesh=new T.InstancedMesh(new T.PlaneGeometry(),material,positions.length);
 const mat=new T.Matrix4();
 positions.forEach(([x,y,z,w,h=w],i)=>mesh.setMatrixAt(i,mat.makeScale(w,h,1).setPosition(x,y,z)));
 mesh.name=color?'등불이 번지는 빛':'화로의 불꽃';mesh.renderOrder=3;root.add(mesh);
}
