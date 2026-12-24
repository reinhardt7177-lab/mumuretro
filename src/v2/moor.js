import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {palette} from './paint.js';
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

// 범선이 내려앉는 세 자리. back: 뱃고물 쪽, side: 장면을 찍는 트인 바다 쪽, foot: 널판 앞, step: 내려서 서는 곳.
const DECK=2.3;
export const BERTHS={
 dock:{x:12.6,z:110,turn:Math.PI,back:[0,1],side:[-1,0],foot:{x:4.5,z:98.2,y:1.8},step:{x:1.4,z:97.5}},
 field:{x:28,z:71.5,turn:-Math.PI/2,back:[1,0],side:[0,1],foot:{x:16.2,z:62.2,y:2.05},step:{x:15.2,z:60.4}},
 ice:{x:13.4,z:24,turn:Math.PI,back:[0,1],side:[-1,0],foot:{x:5.3,z:12.2,y:1.55},step:{x:3,z:10.6}}
};
// 갑판 위의 엔진과 네 장치의 틀. 별바다의 갑판과 물에 뜬 배가 같은 것을 싣는다.
export const SLOTS={fuel:{x:-2.75,z:7.4},gear:{x:2.75,z:7.4},rope:{x:-2.8,z:-1.4},seal:{x:4.25,z:-8.5}},FURNACE={x:0,z:-9.6};
export const panel=id=>id==='gear'?{h:1.75,y:2.06}:{h:1.44,y:2.1};
export function fittings(put){
 for(const [id,{x,z}] of Object.entries(SLOTS)){
   const {h,y}=panel(id);
   put('box',0xa9622f,x,.4,z,2.5,.8,.62);put('box',0xe2aa69,x,.84,z,2.7,.1,.82);put('box',0x2a6f8f,x,.4,z+.32,2.1,.46,.04);put('box',0x8a5228,x,y,z-.36,2.6,h+.12,.07);
   for(const s of [-1,1]){put('pole',0xa9622f,x+s*1.28,1.55,z-.3,.12,3,.12);put('bud',0xffc25a,x+s*1.28,3.08,z-.3,.17,.17,.17)}
 }
 const {x,z}=FURNACE;
 put('pole',0x3d4f60,x,.35,z,3.3,.7,3.3);put('pole',0x2f6f84,x,1.7,z,2.7,2.2,2.7);put('taper',0x2f6f84,x,3.15,z,2.7,.8,2.7);put('pole',0x3d4f60,x,4.1,z,.7,1.5,.7);
 for(const y of [.72,2.72])put('pole',0xe2a93f,x,y,z,2.86,.16,2.86);put('pole',0xe2a93f,x,4.75,z,.9,.16,.9);
 for(const s of [-2.3,2.3]){put('taper',0xe2a93f,s,-1.1,-14.9,1.5,1.3,1.5,Math.PI/2);put('pole',0x3d4f60,s,-1.1,-15.55,1.2,.1,1.2,Math.PI/2)}
}
export const TOUCH=5.4,RISE=3.8;
const smooth=u=>{u=Math.min(1,Math.max(0,u));return u*u*(3-2*u)};
// 하늘에서 내려와 물에 닿고, 미끄러져 멎는다. [나루까지 남은 거리, 물 위 높이]
export const descent=t=>[78*Math.max(0,1-t/9.8)**2,34*Math.max(0,1-t/TOUCH)**2];
// 물을 떠나 뭍 위로 날아오른다.
const ascent=t=>{const u=Math.max(0,t-.5)/(RISE-.5);return [-16*u*u,30*u*u]};
export const flown=({id,t})=>id==='rise'?ascent(t):descent(t);
export function onDeck(b,film){const [off,lift]=flown(film);return {x:b.x+b.back[0]*(off-8),y:DECK+lift,z:b.z+b.back[1]*(off-8),face:b.turn}}
// 배가 놓인 자리에서 막히는 곳
export function hullBlocks({x,z,back:[a,c],foot}){
 const box=(along,w,d)=>({x:x+a*along,z:z+c*along,w:a?d:w,d:a?w:d,h:2.9});
 // 널판도 막는다. 밑으로 카메라가 들어가면 화면이 판자로 덮인다.
 const near=a?z-3.5:x-3.5,from=(a?foot.z:foot.x)+.75,mid=(near+from)/2;
 return [box(2,13,24),box(-12.4,7,5),a?{x:foot.x,z:mid,w:.95,d:near-from,h:3.3}:{x:mid,z:foot.z,w:near-from,d:.95,h:3.3}];
}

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
 const deck=palette(root);fittings(deck.put);
 for(const [id,{x,z}] of Object.entries(SLOTS)){const {h,y}=panel(id);deck.put('box',0xfff0cf,x,y,z-.3,2.44,h,.05)}
 for(let k=-2;k<3;k++)deck.put('bud',0xffd98a,FURNACE.x+Math.sin(k*.44)*1.38,2.05,FURNACE.z+Math.cos(k*.44)*1.38,.44,.44,.44);
 deck.finish(true,true);
 // 물에 닿을 때 튀는 물보라와 번지는 고리
 const spray=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xd2f3ff}),110),at=new T.Matrix4();
 const foam=new T.Mesh(new T.RingGeometry(.9,1,56),new T.MeshBasicMaterial({color:0xe8fffa,transparent:true,depthWrite:false}));
 spray.frustumCulled=foam.frustumCulled=false;foam.rotation.x=-Math.PI/2;foam.position.y=.12-DECK;
 const splash=new T.Group();splash.add(spray,foam);splash.visible=false;root.add(splash);
 root.rotation.order='YXZ';
 // 뭍에서 뱃전으로 건너는 널판. 배가 멎어 있을 때만 걸친다.
 const planks={};
 for(const [id,b] of Object.entries(BERTHS)){
   const g=new T.Group(),s=b.back[0]*(b.foot.z-b.z)-b.back[1]*(b.foot.x-b.x),z=-(b.back[0]*(b.foot.x-b.x)+b.back[1]*(b.foot.z-b.z));
   const from=new T.Vector3(s,b.foot.y-DECK,z),to=new T.Vector3(Math.sign(s)*3.5,1.02,z),p=palette(g),n=Math.round(from.distanceTo(to)/.34);
   for(let i=0;i<=n;i++){const q=from.clone().lerp(to,i/n);p.put('box',i%2?0xd69a5f:0xc58a52,q.x,q.y,q.z,.32,.075,.92)}
   for(const k of [-.4,.4])p.beam(0x975332,from.clone().add(new T.Vector3(0,-.08,k)),to.clone().add(new T.Vector3(0,-.08,k)),.11);
   p.finish();root.add(g);planks[id]=g;
 }
 root.traverse(o=>o.layers.enable(3));
 // id: 어느 자리에 있는가. film: 내려앉거나 떠오르는 장면.
 function update(clock,id,film=null){
   const b=BERTHS[id],t=film?.t,down=film&&film.id!=='rise',[off,lift]=film?flown(film):[0,0],since=down?t-TOUCH:-1,dip=since>0?Math.exp(-1.7*since)*Math.sin(3.4*since):0;
   root.position.set(b.x+b.back[0]*off,DECK+lift-.75*dip+(lift>.1?0:.06*Math.sin(clock*1.1)),b.z+b.back[1]*off);root.rotation.y=b.turn;
   for(const k in planks)planks[k].visible=k===id&&(!film||film.id==='dawn'&&t>9);
   // 고개를 살짝 숙이고 내려오다가 물에 닿기 전에 든다.
   root.rotation.x=film?.id==='rise'?-.2*smooth(lift/9):-.17*smooth(lift/14)+(down?.045*smooth(1-lift/7)*smooth((9-t)/3):0)-.05*dip;
   root.rotation.z=.012*Math.sin(clock*.9);
   splash.visible=since>0&&since<2.6;
   if(!splash.visible)return;
   for(let i=0;i<110;i++){
     const a=i*2.399,k=.55+.45*Math.sin(i*7.1),v=5+6.5*k,y=v*since-9.8*since*since/2,r=5.4+(2.2+3.4*k)*since,s=y>-1?.5*k*Math.max(0,1-since/2.6):0;
     at.makeScale(s,s*1.6,s).setPosition(Math.cos(a)*r,y-DECK,Math.sin(a)*r*2);spray.setMatrixAt(i,at);
   }
   spray.instanceMatrix.needsUpdate=true;
   foam.scale.set(6+7*since,12+10*since,1);foam.material.opacity=.75*Math.max(0,1-since/2.6);
 }
 update(0,'dock');
 return {root,update};
}
