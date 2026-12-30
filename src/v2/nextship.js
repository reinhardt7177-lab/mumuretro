import * as T from 'three';
import {V} from './paint.js';
import {smooth} from './ground.js';
import {bundle} from './outcrop.js';
import {newcomer} from './residents.js';
import {bindCover} from './postalArt.js';

// 종장의 끝. 내가 띄운 소포가 별바다를 건너, 엔진이 꺼진 다른 범선에 닿는다.
// 새 여행의 첫 장면(starship.js의 wake)과 짝이다. s는 소포가 별바다로 나온 뒤의 초.
export const BEATS=[4.9,9.5,14.5],SPARK=16.1;
const REST=V(8.3,2.2,4),FROM=V(6,10,-44),TRAIL=70;
const way=u=>V(0,0,0).lerpVectors(FROM,REST,u).add(V(7*Math.sin(Math.PI*u),3*Math.sin(Math.PI*u),0));

function halo(){
 const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);
 r.addColorStop(0,'#ffffffdd');r.addColorStop(.3,'#ffffff77');r.addColorStop(1,'#ffffff00');g.fillStyle=r;g.fillRect(0,0,64,64);return new T.CanvasTexture(c);
}
export function nextShip(hull,letter=null,art=null,post=null){
 const root=new T.Group();root.name='다음 여행자의 배';hull.add(root);
 const child=newcomer(root,art,post),parcel=letter?.clone()??bundle(),dot=new T.Object3D();root.add(parcel);
 parcel.visible=true;
 const dust=new T.InstancedMesh(new T.OctahedronGeometry(.5),new T.MeshBasicMaterial({color:0xffdf8a,transparent:true,opacity:.85,depthWrite:false}),TRAIL);
 dust.frustumCulled=false;root.add(dust);
 // 엔진 첫째 창(engineRoom.js)에 살아나는 불씨. 처음 켜질 때 한 번 크게 번진다.
 const glow=new T.Sprite(new T.SpriteMaterial({map:halo(),color:0xffa63c,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));glow.position.set(-1.08,2.02,-8.35);root.add(glow);
 const inset=11.52;
 return {root,
  update(s,t,tall,page){
    const [near,open,wonder]=BEATS,u=1-(1-Math.min(1,Math.max(0,(s-.5)/near)))**2,opened=s>=open;
    // 난간에 서서 소포를 보다가, 갑판에 앉힌 소포 곁에서 읽고, 고개를 들어 엔진을 본다.
    if(!opened){child.body.position.set(4.75,0,5.7);child.body.rotation.y=1.85}
    else{child.body.position.set(s<wonder?.9:tall?-.3:-1.15,0,s<wonder?3.6:2.3);child.body.rotation.y=s<wonder?.16:Math.PI-.12}
    child.update(t,s<open?0:s<wonder?smooth(open-.4,open+.9,s):0,s>=inset&&s<wonder,page);
    parcel.scale.setScalar(letter?.85:1.5);
    bindCover(parcel,smooth(open-.84,open+.55,s));
    if(opened){parcel.position.set(-.54,.026,3.55);parcel.rotation.set(0,.4,0)}
    else{parcel.position.copy(way(u));parcel.position.y+=.12*Math.sin(t*.9);parcel.rotation.set(.15+.08*Math.cos(t*.7),.2+Math.sin(t*.65)*.32,.1*Math.sin(t*.8))}
    const lit=s-SPARK;glow.visible=lit>0;if(lit>0)glow.scale.setScalar((3.4+5*Math.exp(-1.6*lit))*Math.min(1,lit*5)*(1+.06*Math.sin(t*9)));
    dust.visible=!opened;
    if(!dust.visible)return;
    for(let i=0;i<TRAIL;i++){
      const v=u-i*.006,k=i/40;
      dot.position.copy(way(Math.max(0,v))).add(V(.3*Math.sin(i*2.4)*k,-.2*k,.3*Math.cos(i*3.1)*k));dot.rotation.set(i,t*2+i,0);
      dot.scale.setScalar(v<0?0:(.18+.57*(1-u))*(1-i/TRAIL)*(.6+.4*Math.sin(t*9+i*2)));dot.updateMatrix();dust.setMatrixAt(i,dot.matrix);
    }
    dust.instanceMatrix.needsUpdate=true;
  },
  shot(camera,s){
    const [near,open,wonder]=BEATS,tall=camera.aspect<.83,at=V(0,3.6,1),eye=V(0,0,0),u=smooth(wonder,wonder+4.5,s);
    if(s>=inset&&s<wonder){child.journal.view(camera,s-inset);return}
    if(s<near){at.set(1.5,4,-3);eye.set(25-.7*s,9-.2*s,25-.5*s)}
    else if(s<open){at.set(6.6,1.98,4.4);eye.set(9.9-.23*(s-near),3.36,8.92-.32*(s-near))}
    else if(s<wonder){at.set(.6,1.12,3.5);eye.set(1.39-.09*(s-open),1.81,6.63-.084*(s-open))}
    else{at.set(-.35,2.05+.25*u,-9);eye.set(.95-.75*u,2.05+.25*u,6.2-2.1*u)}
    // 세로로 든 화면은 좌우가 좁다. 아이와 소포가 함께 들어오는 자리를 따로 잡는다.
    if(tall){
      if(s<near)eye.sub(at).multiplyScalar(1.6).add(at);
      else if(s<open){const fit=smooth(.44,.78,camera.aspect);at.set(6.4,1.69,4.87);eye.set(13.2-fit*1.78,3.38,13.2-fit*2.08)}
      else if(s<wonder){at.set(.31,.99,3.53);eye.set(1.08,1.78,6.69)}
      else{at.set(-.15,1.75+.2*u,-9);eye.set(.8-.45*u,2.1+.3*u,6.3-1.5*u)}
    }
    camera.position.copy(eye);camera.up.set(0,1,0);camera.lookAt(at);
  }};
}
