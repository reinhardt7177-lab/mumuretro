// Mechanical joints for the six living guardian sculptures. The light
// experiment still uses the exact static owl. Only the arena clones move.
import * as T from '../../vendor/three/build/three.module.js';
let motions;
export function loadMotions(){
 return motions??=(async()=>{
   try{
     const reply=await fetch(new URL('../../assets/models/starlit-post/articulation.json',import.meta.url),
       {signal:AbortSignal.timeout(6500)});
     if(!reply.ok)throw Error(reply.status);
     return await reply.json();
   }catch(error){console.warn('여신의 관절 동작',error.message);return null}
 })();
}

const crc=new Uint32Array(256);
for(let i=0;i<crc.length;i++){
 let c=i;
 for(let j=0;j<8;j++)c=c&1?(c>>>1)^0xedb88320:c>>>1;
 crc[i]=c;
}
// A triangle can be split at a UV seam during export. Refuse to attach
// weights by vertex number if even one position in the GLB has changed.
function fingerprint(attribute){
 const data=attribute.array;
 if(!data||attribute.itemSize!==3||attribute.normalized)return;
 const bytes=new Uint8Array(data.buffer,data.byteOffset,data.byteLength);
 let c=0xffffffff;
 for(let i=0;i<bytes.length;i++)c=crc[(c^bytes[i])&255]^(c>>>8);
 return (c^0xffffffff)>>>0;
}
export function bindMotion(geometry,record){
 const position=geometry?.attributes?.position;
 if(!record||!position||position.count!==record.count||fingerprint(position)!==record.crc)return null;
 const {bones,clips,runs}=record;
 if(!bones?.length||bones.length>16||!runs?.length||!clips)return null;
 const size=bones.length;
 const transforms=bones.map(()=>new T.Matrix4()),pivot=bones.map(b=>new T.Vector3(b[2],b[3],b[4]));
 for(let i=0;i<size;i++)if(!Number.isInteger(bones[i][1])||bones[i][1]<-1||bones[i][1]>=i)return null;
 for(const key of ['rest','listen','gather','cast','recoil','answer']){
   if(clips[key]?.length!==size*7||!clips[key].every(Number.isFinite))return null;
 }
 const joints=new Uint8Array(position.count);let at=0;
 for(let i=0;i<runs.length;i+=2){
   const joint=runs[i],n=runs[i+1];
   if(!Number.isInteger(joint)||joint<0||joint>=size||!Number.isInteger(n)||n<1)return null;
   joints.fill(joint,at,at+n);at+=n;
 }
 if(at!==position.count)return null;
 geometry.setAttribute('castJoint',new T.Uint8BufferAttribute(joints,1));
 const qa=new T.Quaternion(),qb=new T.Quaternion(),va=new T.Vector3(),vb=new T.Vector3(),shift=new T.Vector3();
 function pose(first,second,fraction){
   const a=clips[first],b=clips[second];
   const t=Math.min(1,Math.max(0,fraction));
   for(let i=0;i<size;i++){
     const k=i*7,out=transforms[i],parent=bones[i][1];
     va.fromArray(a,k);vb.fromArray(b,k);
     qa.fromArray(a,k+3);qb.fromArray(b,k+3);
     qa.slerp(qb,t).normalize();
     out.makeRotationFromQuaternion(qa);
     // Rotate around the hinge itself. Linear matrix blending collapses
     // the hourglass halfway through its half-turn.
     shift.copy(pivot[i]).applyQuaternion(qa);
     out.setPosition(va.lerp(vb,t).add(pivot[i]).sub(shift));
     if(parent>=0)out.premultiply(transforms[parent]);
   }
 }
 return {transforms,pose};
}

const ease=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)};
export function profile(s,u,quiet){
 if(quiet)return ['rest','rest',0];
 switch(s.phase){
   case 'warn':
     if(u<.72)return ['listen','gather',ease(u/.72)];
     return ['gather','cast',ease((u-.72)/.28)];
   case 'hurt':case 'evade':case 'lost':return ['cast','listen',ease(u)];
   case 'strike':
     if(!s.landed)return ['listen','listen',0];
     if(s.hits===3||u<.71)return ['listen','recoil',ease((u-.48)/.17)];
     return ['recoil','listen',ease((u-.71)/.29)];
   case 'free':return ['recoil','answer',ease(u*1.52)];
   default:return ['listen','listen',0];
 }
}

export function casting(keeper,record){
 const source=keeper?.material;
 if(!source?.uniforms?.duel)return;
 const state=bindMotion(keeper.geometry,record);
 if(!state)return;
 const material=new T.ShaderMaterial({
   name:'Enamel · moving guardian',
   uniforms:{...source.uniforms,jointWorld:{value:state.transforms}},
   defines:{...source.defines,PIN_COUNT:state.transforms.length},
   vertexShader:`
     attribute float castJoint;
     uniform mat4 jointWorld[PIN_COUNT];
     varying vec2 st;
     varying vec3 P,N,local;
     void main(){
       local=position;st=uv;
       mat4 hinge=jointWorld[int(castJoint)];
       P=(modelMatrix*hinge*vec4(position,1.)).xyz;
       N=normalize(mat3(modelMatrix)*mat3(hinge)*normal);
       gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
     }`,
   fragmentShader:source.fragmentShader,side:source.side
 });
 material.onBeforeRender=source.onBeforeRender;
 return {material,update(s,u,reduced){state.pose(...profile(s,u,reduced))}};
}
