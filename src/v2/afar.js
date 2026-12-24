import * as T from 'three';
import {palette} from './paint.js';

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

// 어디로 가는 길인지 적힌 나무 이름표. 앞뒤에서 똑같이 읽힌다.
export function signboard(parent,text,x,y,z){
 const c=document.createElement('canvas');c.width=512;c.height=150;
 const g=c.getContext('2d');
 g.fillStyle='#fff3d1';g.fillRect(0,0,512,150);
 g.strokeStyle='#b97a34';g.lineWidth=10;g.strokeRect(11,11,490,128);
 g.fillStyle='#3a2a1c';g.font='bold 88px "Malgun Gothic","Noto Sans KR",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(text,256,80,450);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const group=new T.Group(),{put,finishLandmark}=palette(group);
 group.name=text+' 이름표';group.position.set(x,y,z);
 put('box',0x7c4a2c,0,0,0,2.02,.66,.09);
 for(const s of [-1,1]){put('taper',0x7c4a2c,s*.5,-1.3,0,.13,3.3,.13);put('pole',0xffc45b,s*1.02,0,0,.1,.74,.14)}
 finishLandmark();
 const face=new T.MeshLambertMaterial({map}),plate=new T.PlaneGeometry(1.92,.562);
 for(const s of [0,1]){const m=new T.Mesh(plate,face);m.position.z=s?-.05:.05;m.rotation.y=s*Math.PI;group.add(m)}
 parent.add(group);
}
