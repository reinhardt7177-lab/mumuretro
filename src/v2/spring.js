import {noise,palette} from './paint.js';
import {smooth} from './ground.js';
import {SNOW} from './gale.js';
import {area,trail} from './layers.js';
import * as T from 'three';

// 루미라가 깨어난 뒤의 빙하. 눈을 녹이며 피는 노란 복수초가 루미라 곁에서부터 번진다.
export function spring(parent,blocks){
 const rng=noise(2412),near=[3,-10],bands=[];
 const free=(x,z)=>[...blocks,area,trail].every(b=>Math.abs(x-b.x)>b.w/2+.8||Math.abs(z-b.z)>b.d/2+.8);
 for(let band=0;band<4;band++){
   const g=new T.Group(),{put,finishLandmark}=palette(g);
   for(let i=0,tries=0;i<5+band*2&&tries<80;tries++){
     const a=rng()*Math.PI*2,r=2.6+band*3+rng()*2.6,x=near[0]+Math.cos(a)*r,z=near[1]+Math.sin(a)*r;
     if(Math.abs(x)>19||z<-22||z>3.4||!free(x,z))continue;
     i++;
     // 눈이 녹아 드러난 흙과 풀.
     put('pole',0x7d8f55,x,.012,z,1.5,.024,1.15,0,a);put('pole',0x9fb765,x+.2,.02,z-.1,1,.03,.8,0,a);
     for(let k=0;k<6;k++){
       const u=x+(rng()-.5)*1.15,v=z+(rng()-.5)*.85,h=.2+rng()*.2,s=.8+rng()*.5;
       put('box',0x5f8a3c,u,h/2,v,.035,h,.035);
       for(let q=0;q<3;q++)put('blade',q%2?0x6fa043:0x86b84f,u+.1*Math.cos(q*2.1),h*.42,v+.1*Math.sin(q*2.1),.12,h*.9,.12,0,q*2.1,.3);
       for(let q=0;q<6;q++)put('bud',q%2?0xffd43c:0xffe26e,u+.085*s*Math.cos(q*1.047),h+.03,v+.085*s*Math.sin(q*1.047),.13*s,.07*s,.13*s,0,-q*1.047,.5);
       put('bud',0xf08a24,u,h+.05,v,.09*s,.07*s,.09*s);
     }
   }
   finishLandmark();g.position.y=SNOW;g.visible=false;parent.add(g);bands.push(g);
 }
 let grow=0;
 // quick: 이미 피어 있던 꽃. 저장을 다시 열 때는 자라는 모습을 되풀이하지 않는다.
 return (on,dt,quick)=>{
   grow=on?quick?6:Math.min(6,grow+dt):0;
   bands.forEach((g,i)=>{const k=smooth(i*.9,i*.9+1.7,grow);g.visible=k>0;g.scale.set(1,Math.max(.01,k),1)});
 };
}
