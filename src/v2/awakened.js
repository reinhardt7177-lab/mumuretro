import * as T from 'three';
import {loadVista} from './shrineVista.js';
import {detail,load as pressure} from './artDirection.js';
import {almanac,parts,flowerBeds,clockRise} from './afterglow.js';
import {smooth,ground} from './ground.js';
import {gates} from '../core/Journey.js';

// Reading the ornament can overlap the puzzle. The site itself owns every
// pivot and collider. A slow or damaged transfer cannot hold the exit open.
const load=almanac(loadVista),ready=new Map(),waiting=new Map(),requested=new Set();
export function warmInstrument(id){
 if(requested.has(id)||!Object.hasOwn(parts,id))return;
 requested.add(id);
 if(!waiting.has(id))waiting.set(id,[]);
 load(id).then(kit=>{
   if(kit){
     ready.set(id,kit);
     for(const attach of waiting.get(id)??[])attach(kit);
   }
   waiting.delete(id);
 });
}
export function whenReady(id,attach){
 const kit=ready.get(id);
 if(kit){attach(kit);return}
 if(requested.has(id)&&!waiting.has(id))return;
 if(!waiting.has(id))waiting.set(id,[]);
 waiting.get(id).push(attach);
}

// A single paint shader handles rough mineral, gilding and self-lit enamel.
// UV.x is the Blender finish code. The stroke width doesn't depend on DPR.
const flutter={value:0};
function pigment(bird=false){
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 mat.customProgramCacheKey=()=>bird?'post-swallow':'post-enamel';
 mat.onBeforeCompile=s=>{
   s.uniforms.level=detail;s.uniforms.flutter=flutter;
   const h='varying float finishCode;\n';
   s.vertexShader=h+'uniform float flutter;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     finishCode=uv.x;
     ${bird?`
       float w=max(0.,abs(position.x)-.142);
       float stroke=flutter*5.12;
       float lift=sin(stroke-position.z*.77)*.34;
       transformed.x+=sign(position.x)*w*(cos(lift)-1.);
       transformed.y+=w*lift;
     `:''}
   `);
   s.fragmentShader=h+'uniform float level;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`
     #include <emissivemap_fragment>
     float gleam=step(.5,finishCode)*step(4.5,level);
     float glass=step(1.5,finishCode);
     vec3 eye=normalize(vViewPosition);
     float rim=pow(1.-clamp(dot(normal,eye),0.,1.),3.);
     float edge=pow(max(0.,dot(normal,normalize(eye+vec3(-.56,.8,.4)))),18.);
     totalEmissiveRadiance+=diffuseColor.rgb*((rim*.19+edge*.45)*gleam+glass*.73);
   `);
 };
 return mat;
}
const mineral=pigment(),feather=pigment(true);
export function setPiece(parent,source,x=0,y=0,z=0,material=mineral){
 const mesh=new T.Mesh(source.geometry,material);
 mesh.name=source.name;
 mesh.position.set(x,y,z);
 mesh.receiveShadow=mesh.castShadow=true;
 parent.add(mesh);
 return mesh;
}
export function swap(old,source,x,y,z){
 const mesh=setPiece(old.parent,source,x,y,z);
 retire(old);
 return mesh;
}
export function retire(old){
 old.removeFromParent();
 // palette() gave this baked, single-use mesh its own buffer. Its shader
 // and the source GLB, by contrast, are shared with other landmarks.
 old.geometry.dispose();
}
export function reactivePaint(){
 const m=pigment();m.emissive.setHex(0xffb54a);m.emissiveIntensity=0;
 return m;
}

// Around each door, the plants stay after the first departure. No new save
// flag: even a very old traveller sees exactly the beds they have earned.
function threshold(parent,g,kit){
 const beds=flowerBeds(g);
 const flowers=new T.InstancedMesh(kit.Blossom.geometry,mineral,beds.length);
 const pose=new T.Object3D(),base=g.ice?1.5:ground(g.x,g.z);
 flowers.name=kit.Blossom.name;flowers.receiveShadow=true;
 flowers.position.set(g.x,base,g.z);
 for(let i=0;i<beds.length;i++){
   const [x,y,z,size]=beds[i];
   pose.position.set(x-g.x,y-base,z-g.z);
   pose.rotation.y=.82*Math.sin(i*3.47+g.x)+(g.id==='water'?Math.PI/2:0);
   pose.scale.setScalar(size);pose.updateMatrix();
   flowers.setMatrixAt(i,pose.matrix);
 }
 flowers.instanceMatrix.needsUpdate=true;
 parent.add(flowers);
 const bird=setPiece(parent,kit.Courier,0,0,0,feather);
 bird.visible=bird.castShadow=false;
 bird.name='첫 날갯짓 · '+g.id;
 const across=g.id==='water';
 let age=99,side=1;
 return (t,dt,p,film,quiet,near,show)=>{
   if(show){age=0;side=(across?p.x-g.x:p.z-g.z)<0?-1:1}
   if(quiet||!near)age=99;
   else if(!film)age+=dt;
   flowers.visible=near;
   flowers.scale.y=age>1?1:.04+.96*smooth(0,.92,age);
   bird.visible=age<2.85&&!film;
   if(!bird.visible)return;
   // Lift off beside the cut stone, clear the pilot, bank toward the pass.
   const u=age/2.85;
   const dx=side*(1.92+.7*Math.sin(u*5.4)-2.58*smooth(.33,.98,u));
   const dz=side*(1.18+1.04*Math.sin(u*3.14)-5.9*u*u);
   bird.position.set(g.x+(across?dz:dx),base+.58+1.28*Math.sin(u*3.14)+6.83*u*u,g.z+(across?-dx:dz));
   bird.rotation.set(.22+.61*u,(across?0:Math.PI/2)-.72+u*1.32+(side<0?Math.PI:0),.42*Math.sin(6*u));
   bird.scale.setScalar(.57*smooth(0,.14,u)*(1-smooth(.8,1,u)));
 };
}
export function courtyards(port,snow,book){
 const gardens=new Map(),asked=new Set();
 return (t,dt,p,film,snowy,quiet,hidden)=>{
   flutter.value=quiet?0:t;
   const ids=book.cleared;
   if(!ids.length)return;
   for(const g of gates){
     if(snowy!==g.ice||!ids.includes(g.id))continue;
     const show=film?.id==='stir'?film.site===g.id:g.ice&&!film?.remembered&&(film?.id==='heave'||film?.id==='orbits');
     const near=!hidden&&Math.hypot(p.x-g.x,p.z-g.z)<(pressure.pressure===3?20:32);
     if(!asked.has(g.id)&&(show||near)){
       asked.add(g.id);
       whenReady(g.id,kit=>gardens.set(g.id,threshold(g.ice?snow:port,g,kit)));
       warmInstrument(g.id);
     }
     const draw=gardens.get(g.id);
     if(draw)draw(t,dt,p,film,quiet,near,show);
   }
 };
}

// The six post swallows return to the same wind above the pass. Their
// silhouettes are also visible in economy mode. The birds are never targets.
export function flock(port,book){
 const birds=new Map(),asked=new Set();
 let next=0;
 return (t,p,film,quiet)=>{
   flutter.value=quiet?0:t;
   const flights=book.cleared,atPass=Math.hypot(p.x,p.z-46);
   if(!flights.length)return;
   for(let i=0;i<gates.length;i++){
     const {id}=gates[i];
     if(!flights.includes(id))continue;
     const visible=atPass<39&&!film;
     let o=birds.get(id);
     if(!o){
       if(!visible||asked.has(id)||t<next)continue;
       next=t+.15;
       asked.add(id);
       whenReady(id,kit=>{
         const bird=setPiece(port,kit.Courier,0,0,0,feather);
         bird.name='제비깃 · '+id;
         bird.castShadow=false;bird.visible=false;birds.set(id,bird);
       });
       warmInstrument(id);
       continue;
     }
     o.visible=visible;
     if(!visible)continue;
     const s=i-2.5,phase=quiet?0:t*.55+1.71*i;
     const x=s*2.46+Math.sin(phase)*.44,y=16.28+Math.abs(s)*.36+.39*Math.cos(phase);
     const z=42+Math.abs(s)*.91+Math.sin(phase*.76);
     o.position.set(x,y,z);
     o.rotation.set(-.11+.066*Math.cos(phase),-.29*s+.3*Math.sin(phase),.19*Math.sin(phase));
     o.scale.setScalar(.85*smooth(39,29,atPass));
   }
 };
}

// The backward snow and the long silk of light are drawn in two batches.
// Neither contributes a collision box or covers the footprints on the bank.
function reverseSnow(root){
 const n=128,a=new Float32Array(n*3);
 for(let i=0;i<n;i++){
   const t=i*2.39996;
   a.set([(3.3+(i%7)*.69)*Math.cos(t),i*.381966%1,-.8+2.85*Math.sin(t)],i*3);
 }
 const phase={value:0},geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.BufferAttribute(a,3));
 geo.boundingSphere=new T.Sphere(new T.Vector3(),13);
 const snow=new T.Points(geo,new T.ShaderMaterial({
   uniforms:{phase},transparent:true,depthWrite:false,
   vertexShader:`uniform float phase;
     varying float glow;
     void main(){
       float r=fract(position.y+phase*.15);
       vec3 p=position;
       p.x+=.5*sin(phase+position.z)+.74*cos(r*6.+position.x);
       p.y=r*14.-8.;
       p.xz*=1.-smoothstep(.31,.61,r)*.51;
       vec4 v=modelViewMatrix*vec4(p,1.);
       gl_Position=projectionMatrix*v;
       gl_PointSize=clamp(96./max(1.,-v.z),2.,8.);
       glow=sin(3.14159*r);
     }`,
   fragmentShader:`varying float glow;
     void main(){
       vec2 q=abs(2.*gl_PointCoord-1.);
       gl_FragColor=vec4(.83,1.,.98,(1.-smoothstep(.48,1.,q.x+q.y))*glow);
     }`
 }));
 snow.name='거슬러 오르는 눈';root.add(snow);
 const band=new T.PlaneGeometry(39,6.6,56,3);
 const silk=new T.Mesh(band,new T.ShaderMaterial({
   uniforms:{phase},transparent:true,depthWrite:false,side:T.DoubleSide,
   vertexShader:`uniform float phase;varying vec2 st;
     void main(){
       st=uv;
       vec3 p=position;
       p.y+=1.71*sin(uv.x*11.+.35*phase)+.65*cos(uv.x*23.-.45*phase);
       p.z+=1.42*sin(uv.x*15.+phase*.16);
       gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
     }`,
   fragmentShader:`uniform float phase;varying vec2 st;
     void main(){
       float cols=.815+.15*sin(300.*st.x+phase)+.033*cos(457.*st.x-2.*phase);
       float e=smoothstep(0.,.13,st.y)*(1.-smoothstep(.17,1.,st.y));
       float cut=smoothstep(0.,.23,st.x)*(1.-smoothstep(.77,1.,st.x));
       vec3 c=mix(vec3(.29,.88,.91),vec3(.68,.37,1.),.52+.45*sin(12.*st.x+phase*.28));
       gl_FragColor=vec4(mix(c,vec3(1.),.46*exp(-40.*abs(st.y-.13))),cut*e*cols*.55);
     }`
 }));
 silk.name='여섯 빛의 오로라';silk.position.set(0,3.87,-4.5);root.add(silk);
 return (t,quiet)=>{
   phase.value=quiet?0:t;
   snow.visible=!quiet&&detail.value>=8&&pressure.pressure<3;
   silk.visible=detail.value>=4;
 };
}

function clockwork(parent){
 const root=new T.Group();
 root.name='거꾸로 흐르는 시간';
 root.position.set(-.66,9.6,-26.64);
 parent.add(root);
 const sky=reverseSnow(root);
 const rim=new T.Mesh(new T.TorusGeometry(3.65,.138,6,48),new T.MeshBasicMaterial({color:0xffda8e}));
 const mark=new T.Mesh(new T.OctahedronGeometry(.4),new T.MeshBasicMaterial({color:0x93fff6}));
 const needle=new T.Mesh(new T.BoxGeometry(.114,3.15,.112).translate(0,1.16,0),rim.material);
 root.add(rim,mark,needle);
 let disc=mark,hand=needle;
 whenReady('strata',kit=>{
   setPiece(root,kit.Arch);
   disc=setPiece(root,kit.Clock);hand=setPiece(root,kit.Hand);
   for(const m of [rim,mark,needle])retire(m);
   rim.material.dispose();mark.material.dispose();
 });
 warmInstrument('strata');
 return (t,film,quiet,past)=>{
   const up=clockRise(film,quiet);
   root.visible=!past&&up>.001;
   if(!root.visible)return;
   root.position.y=9.6-15.2*(1-up);
   const turn=quiet?0:t;
   disc.rotation.z=-.048*turn;
   hand.rotation.z=.22*turn+2.37*up;
   sky(t,quiet);
 };
}
export function glacierTime(parent,book){
 let draw;
 return (t,film,quiet,past)=>{
   if(!book.cleared.includes('strata'))return;
   draw??=clockwork(parent);
   draw(t,film,quiet,past);
 };
}
