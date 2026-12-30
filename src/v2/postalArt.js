// Blender masters are in art/starlit-post. One shared material per lighting context.
// Positions are in quantized local coordinates. The scale stays on the mesh, not its pivot.
import * as T from 'three';
import {readModel} from './packedModel.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

const libraries=new Map(),paints=new Map(),interrupted=new Set();
function paint(id){
 if(!paints.has(id)){
   const m=new T.MeshLambertMaterial({vertexColors:true,emissive:id==='sky'?0x211b1c:id==='fire'?0xfa6213:id==='lamp'?0x4a2811:0x0a0807});
   m.name='Pigment / '+id;m.userData.post=true;paints.set(id,m);
 }
 return paints.get(id);
}
async function read(name){
 const base='assets/models/starlit-post/';
 const signal=AbortSignal.timeout?.(7500);
 const {scene}=await readModel(new GLTFLoader(),base+name+'.glb','assets/v2/post/'+name+'.bin',signal);
 const parts=new Map();
 scene.traverse(o=>{
   if(!o.isMesh)return;
   if(!o.geometry.attributes.color||!o.geometry.attributes.normal)throw Error(o.name);
   o.material.dispose();o.geometry.computeBoundingSphere();
   parts.set(o.name,o);
 });
 return parts;
}
export function postKit(name){
 if(!libraries.has(name)){
   interrupted.delete(name);
   libraries.set(name,read(name).catch(error=>{
     if(error.name==='AbortError'||error.name==='TimeoutError'||error instanceof TypeError&&/network|fetch|load failed/i.test(error.message))interrupted.add(name);
     console.warn('별빛 우편 소품',name,error.message);libraries.delete(name);return null;
   }));
 }
 return libraries.get(name);
}
// Only optional scenery can wait for a second delivery. Reuse the new
// request if another consumer has already tried it. Stop at one retry.
const redelivery=new Map();
export function sceneryKit(name){
 if(!redelivery.has(name)){
   redelivery.set(name,postKit(name).then(async kit=>{
     if(kit)return kit;
     if(!interrupted.has(name))return libraries.get(name)??null;
     await new Promise(done=>setTimeout(done,470));
     return postKit(name);
   }).finally(()=>redelivery.delete(name)));
 }
 return redelivery.get(name);
}
export function prop(kit,id,light='day'){
 const orig=kit?.get(id);
 if(!orig)return null;
 const m=new T.Mesh(orig.geometry,paint(light));
 m.name=id;m.scale.copy(orig.scale);
 return m;
}
export function fixture(kit,id,shadow=true,light='day'){
 const m=prop(kit,id,light);
 if(!m)return null;
 m.layers.enable(3);m.castShadow=shadow;m.receiveShadow=true;
 return m;
}
export function packet(kit,dawn=false,light='day'){
 const base=dawn?'Dawn':'Tide';
 const shell=prop(kit,base+'Case',light),cover=prop(kit,base+'Lid',light),bow=prop(kit,dawn?'SilkFeather':'RedLoops',light);
 if(!shell||!cover||!bow)return null;
 const root=new T.Group(),hinge=new T.Group();
 root.name=dawn?'흰 실의 소포':'붉은 매듭의 소포';
 hinge.name='JournalHinge';hinge.position.set(0,.4,-.43);cover.position.z=.43;
 bow.position.set(0,.135,.43);hinge.add(cover,bow);
 root.add(shell,hinge);return root;
}
// One star appears at either end of the same signal.
export function postLight(){
 // Billboard with soft, tapering rays. Only one quad, no bloom target.
 const star=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:'varying vec2 v; void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec2 v;
     void main(){
       vec2 p=abs(v);float r=length(p);
       float spoke=.016/(.016+min(p.x,p.y)*3.);
       float core=exp(-21.*r)+.57*exp(-6.*r);
       float a=(core+spoke*1.57)*(1.-smoothstep(.05,.99,r));
       gl_FragColor=vec4(1.,.85,.42,a);
       #include <colorspace_fragment>
     }`
 }));
 star.renderOrder=7;return star;
}
const hinges=new WeakMap();
export function bindCover(model,gap){
 if(!hinges.has(model))hinges.set(model,model.getObjectByName('JournalHinge'));
 const pivot=hinges.get(model);
 if(!pivot)return;
 pivot.rotation.x=-1.76*gap;
 const bow=pivot.children[1];
 bow.visible=gap<.86;
 const u=Math.min(1,gap/.86);
 bow.position.set(-u*.22,.135+Math.sin(Math.PI*u)*.16,.43+u*.41);
 bow.rotation.y=-.75*u;
}
