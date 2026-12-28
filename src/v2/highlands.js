import * as T from 'three';
import {moraine,treeLine} from './alpine.js';

// The foothills pick up cool reflected lake light. Higher ridges catch a
// warm, thinner haze. Preserve the native brush layers underneath.
const distanceWash=`
vec3 ridgeAir(vec3 c,vec3 world){
 vec3 v=world-cameraPosition;
 float dist=length(v);
 float floorMist=1.-smoothstep(14.,48.,world.y);
 float bloom=smoothstep(.72,1.,dot(normalize(v),normalize(vec3(-.55,.47,-1.))));
 vec3 remote=air(c,world);
 float veil=(.068+.189*floorMist)*smoothstep(25.,118.,dist);
 vec3 light=mix(vec3(.31,.62,.85),vec3(.76,.80,.91),bloom*.65);
 remote*=mix(vec3(.92,.978,1.08),vec3(1.08,1.02,.987),smoothstep(.23,.75,remote.g));
 return mix(remote,light,veil);
}`;

// Bind the WebAssembly geometry and GLSL programs to the Three.js scene.
export function highlands(parent,art,kit){
 const {shaders,pigment,wind,nightfall}=art;
 let shelf;
 const add=(name,geo,mat)=>{
   const mesh=new T.Mesh(geo,mat);mesh.name=name;parent.add(mesh);
 };
 const material=(key,layer=0)=>new T.ShaderMaterial({
   uniforms:{pigment:{value:pigment},seconds:wind,nightfall,stratum:{value:layer}},
   side:T.DoubleSide,vertexShader:shaders[key+'.vert'],fragmentShader:shaders.weather+distanceWash+shaders[key+'.frag'].replace('air(','ridgeAir(')
 });
 ['쌍봉 설릉','폭포의 절벽','여울 계곡'].forEach((name,layer)=>{
   const nx=layer?276:320,ny=layer?34:60,g=new T.BufferGeometry();
   g.setAttribute('position',new T.BufferAttribute(art.ridge(layer,nx,ny),3));
   g.setIndex(art.grid(nx,ny));g.computeVertexNormals();
   if(layer===1)shelf=g.attributes.position;
   add(name,g,material('range',layer));
   parent.children.at(-1).userData.landscapeSurface=true;
 });
 const firs=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
 const trees=art.geometry(0),bridge=art.geometry(1).setIndex(art.grid(14,62));
 const tint=()=>firs.color.setRGB(1-.7*nightfall.value,1-.72*nightfall.value,1-.45*nightfall.value);
 add('고원 전나무 숲',trees,firs);
 parent.children.at(-1).onBeforeRender=tint;
 if(kit){
   treeLine(parent,trees,kit.RidgeCedar,firs);
   parent.children.at(-1).onBeforeRender=tint;
   moraine(parent,shelf,bridge,kit,art);
 }
 bridge.computeVertexNormals();
 const frost=material('ice');
 frost.vertexShader=`
   varying vec3 w,pressed;
   void main(){
     w=position;pressed=normal;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`;
 frost.fragmentShader=shaders.weather+distanceWash+`
   varying vec3 w,pressed;uniform float nightfall;
   void main(){
     vec3 face=normalize(cross(dFdx(w),dFdy(w)));
     vec3 n=normalize(mix(face,pressed*sign(dot(pressed,face)),.56));
     vec2 plate=vec2(w.x,w.y+.23*w.z);
     vec4 site=texture2D(pigment,plate*vec2(.045,.027));
     vec4 flake=texture2D(pigment,plate*vec2(.125,.168)+.069*site.ra);
     float rime=smoothstep(.19,.53,n.y+.36*(site.a-.47)+.25*(flake.r-.37));
     float valley=clamp(.58+.45*n.y+.35*(site.b-.5),0.,1.);
     vec3 blue=mix(vec3(.027,.167,.38),vec3(.16,.795,.921),valley);
     // Thin, old snow strata remain visible on the inside of the arch.
     float shelf=fract(w.y*.39-.3*sin(.33*w.x)+.18*site.a+.087*flake.b);
     float line=smoothstep(.76,.98,shelf)*smoothstep(.28,.52,site.b);
     blue+=vec3(.13,.19,.16)*line+vec3(.07,.13,.12)*flake.g;
     vec3 ice=mix(blue,vec3(.89,.976,1.04),rime);
     float skim=pow(1.-abs(dot(n,normalize(cameraPosition-w))),2.);
     vec3 color=ridgeAir(ice*(sunlight(w,n)*.71+vec3(.18,.26,.31)),w);
     color+=vec3(.19,.23,.23)*skim+vec3(.1,.13,.14)*smoothstep(.68,.94,flake.a);
     color=mix(color,color*vec3(.21,.25,.52)+vec3(.012,.016,.043),nightfall);
     gl_FragColor=vec4(color,1.);
     #include <colorspace_fragment>
   }`;
 add('쌍봉 빙하 다리',bridge,frost);
}

export function planes(parent,art,id,name,mat,tilt=0){
 const data=art.batch(id),m=new T.InstancedMesh(new T.PlaneGeometry(),mat,data.count);
 const matrix=new T.Matrix4(),scale=new T.Vector3();
 for(let i=0;i<data.count;i++){
   const [x,y,z,w,h,opacity]=data.array.subarray(i*6,i*6+6);
   m.setMatrixAt(i,matrix.makeRotationZ(tilt).scale(scale.set(w,h,1)).setPosition(x,y,z));
   m.setColorAt(i,new T.Color(opacity,1,1));
 }
 m.name=name;parent.add(m);return m;
}
