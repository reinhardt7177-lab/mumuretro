import {installCraft} from './planetCraft.js';
import * as T from 'three';
import {palette} from './paint.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// 바다 건너. 별돛나루에서는 별들판이, 별들판에서는 별돛나루가 수평선에 보인다.
// 두 곳은 따로 짓는 땅이라 가까이 갈 수 없는 자리에, 진짜 땅을 바다에서 찍은 그림을 세운다.
// shortcut: 땅의 모습을 크게 바꾸면 그림도 다시 찍어야 한다.
function farShore(parent,file,x,z,w,h,turn){
 new T.TextureLoader().load(file,map=>{
   map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
   const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false}));
   m.position.set(x,h/2-1.6,z);m.rotation.y=turn;parent.add(m);
 },undefined,()=>{});
}
export const starIsle=parent=>farShore(parent,'assets/v2/far-isle.webp',34,216,96,22.8,Math.PI);
export const starCoast=parent=>farShore(parent,'assets/v2/far-coast.webp',-14,192,130,41.3,Math.PI);

// This is the same instrument at both ends of the crossing. On the
// meadow side the stone apron sits just above the flat path.
export function transitDial(parent,art,meadow=false){
 const geometry=meadow?mergeGeometries([art.WindPavement.clone().translate(0,-.063,0),
   art.CompassPost.clone().translate(0,.05,0)]):art.CompassPost;
 const post=new T.Mesh(geometry,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
 post.castShadow=true;post.receiveShadow=true;
 post.name='청동 나침반 받침';parent.add(post);
 const meridian=new T.Mesh(art.Meridian,new T.MeshLambertMaterial({vertexColors:true,
   side:T.DoubleSide,emissive:0x174d48,emissiveIntensity:.37}));
 meridian.name='푸른 별의 자오환';
 parent.add(meridian);
 const calm=matchMedia('(prefers-reduced-motion: reduce)');
 return (t,selected=false,clearance=1)=>{
   const phase=calm.matches?0:t;
   meridian.position.y=1.35+(meadow?.05:0)+Math.sin(phase*1.86)*.056;
   meridian.rotation.y=Math.sin(phase*.93)*.74;
   meridian.rotation.z=Math.sin(phase*.64)*.073;
   meridian.material.emissiveIntensity=selected?.93:.28+.14*Math.cos(phase*2.03);
   meridian.visible=clearance>.02;
   meridian.scale.setScalar(clearance);
 };
}

// 어디로 가는 길인지 적힌 나무 이름표. 앞뒤에서 똑같이 읽힌다.
export function signboard(parent,text,x,y,z){
 const c=document.createElement('canvas');c.width=512;c.height=150;
 const g=c.getContext('2d');
 const sea=g.createLinearGradient(0,0,0,150);
 sea.addColorStop(0,'#205c62');sea.addColorStop(.48,'#0d444c');sea.addColorStop(1,'#092934');
 g.fillStyle=sea;g.fillRect(0,0,512,150);
 g.strokeStyle='#f1ba69';g.lineWidth=5;
 g.beginPath();g.moveTo(28,9);g.lineTo(484,9);g.lineTo(503,28);g.lineTo(503,122);
 g.lineTo(484,141);g.lineTo(28,141);g.lineTo(9,122);g.lineTo(9,28);g.closePath();g.stroke();
 for(const a of [46,466]){
   g.fillStyle='#ffcb74';g.beginPath();g.moveTo(a,44);g.lineTo(a+6,67);g.lineTo(a+21,75);
   g.lineTo(a+6,83);g.lineTo(a,106);g.lineTo(a-6,83);g.lineTo(a-21,75);g.lineTo(a-6,67);
   g.closePath();g.fill();
 }
 g.fillStyle='#fff4cd';g.font='bold 86px "Malgun Gothic","Noto Sans KR",sans-serif';
 g.textAlign='center';g.textBaseline='middle';g.fillText(text,256,79,365);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const group=new T.Group(),{put,finishLandmark}=palette(group);
 group.name=text+' 이름표';group.position.set(x,y,z);
 put('box',0x68351f,0,0,0,2.02,.66,.09);
 for(const s of [-1,1]){
   put('box',0x995731,0,s*.324,0,2.107,.073,.17);
   put('box',0xf4ac4f,0,s*.296,0,2.105,.026,.187);
   put('taper',0x6e412f,s*.5,-1.3,0,.13,3.3,.13);
   put('pole',0xd78032,s*1.02,0,0,.115,.72,.14);
   put('bud',0xffc76b,s*1.02,.38,0,.135,.161,.14);
   for(const y of [-.49,-.56,-2.47])put('pole',0xffc465,s*.5,y,0,.152,.037,.152);
 }
 const fallback=finishLandmark();
 installCraft(group,'coast',[['RouteFrame']],[fallback],47);
 const face=new T.MeshLambertMaterial({map}),plate=new T.PlaneGeometry(1.92,.562);
 for(const s of [0,1]){const m=new T.Mesh(plate,face);m.position.z=s?-.05:.05;m.rotation.y=s*Math.PI;group.add(m)}
 parent.add(group);
}
