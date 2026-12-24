import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// 우리 우주 범선. 별바다의 갑판(starship.js)과 별에 내려앉은 모습이 같은 모델과 색을 쓴다.
export const paints={
 'Aged brass':0xe2a93f,'Amber lantern glass':0xffc25a,'Deep marine enamel':0x2a6f8f,'Flax cloth and paper':0xefd9a2,
 'Forged iron':0x4b5a6b,'Frosted cabin glazing':0xffdf94,'Hemp rigging':0xc9a565,'Honey Fresnel lantern':0xffcf6a,
 'Honey plank 0':0xc98a48,'Honey plank 1':0xd09352,'Honey plank 2':0xd79b59,'Honey plank 3':0xdda362,'Honey plank 4':0xe2aa69,
 'Oxide red leather':0xc9502f,'Satin chartroom bronze':0xd6923b,'Verdigris roof and canvas':0x3f9b95,'Walnut hull':0xa9622f,
 'Midnight hull panels':0x2f6285,'Pitch bed':0x7a4a2c,'Tar seams':0x5a3a28,'Woven ivory sail.001':0xfff0cf
};
export const glowing=/glass|lantern|glazing/i;
let packed;
export const hull=()=>packed??=new GLTFLoader().loadAsync('assets/models/starsail-v03.glb');

// 나루 오른쪽 바다. 뱃머리는 뭍을 본다. 갑판에 선 주인공의 자리와, 내려서 서는 나루의 자리.
export const MOOR={x:12.6,y:2.3,z:110};
export const STEP={x:1.4,y:1.76,z:97.5};
export const TOUCH=5.4;
const smooth=u=>{u=Math.min(1,Math.max(0,u));return u*u*(3-2*u)};
// 하늘에서 내려와 물에 닿고, 미끄러져 멎는다. [나루까지 남은 거리, 물 위 높이]
export const descent=t=>[78*Math.max(0,1-t/9.8)**2,34*Math.max(0,1-t/TOUCH)**2];
export function onDeck(t){const [off,lift]=descent(t);return {x:MOOR.x,y:MOOR.y+lift,z:MOOR.z+off-8,face:Math.PI}}

export async function moor(){
 const {scene:model}=await hull(),root=new T.Group(),parts={solid:[],glow:[],sail:[]};
 root.name='우주 범선';let cloth=null;
 model.updateWorldMatrix(true,true);
 const back=model.matrixWorld.clone().invert(),ink=new T.Color();
 model.traverse(o=>{
   if(!o.isMesh)return;
   for(let q=o;q&&q!==model;q=q.parent)if(/^(Mail|RecoveryDrum)/.test(q.name))return;
   const g=new T.BufferGeometry(),name=o.material.name,sail=/sail/i.test(name);
   for(const key of sail?['position','normal','uv']:['position','normal'])g.setAttribute(key,o.geometry.attributes[key].clone());
   g.setIndex(o.geometry.index.clone());g.applyMatrix4(back.clone().multiply(o.matrixWorld));
   if(sail){cloth=o.material.map;parts.sail.push(g);return}
   ink.setHex(paints[name]??0xcf9150);
   g.setAttribute('color',new T.Float32BufferAttribute(Array.from({length:g.attributes.position.count},()=>[ink.r,ink.g,ink.b]).flat(),3));
   parts[glowing.test(name)?'glow':'solid'].push(g);
 });
 const look={solid:new T.MeshLambertMaterial({vertexColors:true}),glow:new T.MeshBasicMaterial({vertexColors:true}),
  sail:new T.MeshLambertMaterial({color:paints['Woven ivory sail.001'],map:cloth,emissive:0x6a4a2a,side:T.DoubleSide})};
 for(const [id,list] of Object.entries(parts)){
   const m=new T.Mesh(mergeGeometries(list),look[id]);m.castShadow=id!=='glow';m.receiveShadow=id==='solid';root.add(m);
 }
 // 물에 닿을 때 튀는 물보라와 번지는 고리
 const spray=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xd2f3ff}),110),at=new T.Matrix4();
 const foam=new T.Mesh(new T.RingGeometry(.9,1,56),new T.MeshBasicMaterial({color:0xe8fffa,transparent:true,depthWrite:false}));
 spray.frustumCulled=foam.frustumCulled=false;foam.rotation.x=-Math.PI/2;foam.position.y=.12-MOOR.y;
 const splash=new T.Group();splash.add(spray,foam);splash.visible=false;root.add(splash);
 root.rotation.y=Math.PI;root.traverse(o=>o.layers.enable(3));
 function update(clock,t=null){
   const [off,lift]=t===null?[0,0]:descent(t),since=t===null?-1:t-TOUCH,dip=since>0?Math.exp(-1.7*since)*Math.sin(3.4*since):0;
   root.position.set(MOOR.x,MOOR.y+lift-.75*dip+(lift>.1?0:.06*Math.sin(clock*1.1)),MOOR.z+off);
   // 고개를 살짝 숙이고 내려오다가 물에 닿기 전에 든다.
   root.rotation.x=.17*smooth(lift/14)-.045*smooth(1-lift/7)*smooth((9-(t??9))/3)+.05*dip;
   root.rotation.z=.012*Math.sin(clock*.9);
   splash.visible=since>0&&since<2.6;
   if(!splash.visible)return;
   for(let i=0;i<110;i++){
     const a=i*2.399,k=.55+.45*Math.sin(i*7.1),v=5+6.5*k,y=v*since-9.8*since*since/2,r=5.4+(2.2+3.4*k)*since,s=y>-1?.5*k*Math.max(0,1-since/2.6):0;
     at.makeScale(s,s*1.6,s).setPosition(Math.cos(a)*r,y-MOOR.y,Math.sin(a)*r*2);spray.setMatrixAt(i,at);
   }
   spray.instanceMatrix.needsUpdate=true;
   foam.scale.set(6+7*since,12+10*since,1);foam.material.opacity=.75*Math.max(0,1-since/2.6);
 }
 update(0);
 return {root,update,blocks:[{x:MOOR.x,z:MOOR.z+2,w:13,d:24,h:2.9},{x:MOOR.x,z:MOOR.z-12.4,w:7,d:5,h:2.9}]};
}
