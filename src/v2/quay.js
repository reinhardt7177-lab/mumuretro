import * as T from 'three';
import {palette,V,noise} from './paint.js';
import {smooth} from './ground.js';
import {lensDistance} from './coastDetail.js';

// Small-scale details clustered at the water line; the landing strip stays clear.
export function dressQuay(parent){
 const random=noise(922),{put,beam,finish}=palette(parent),blocks=[];
 const green=[0x437638,0x91ad36,0x699c41,0x327352,0xb7cc43];
 const wood=0x763e29,oak=0xb87440,cream=0xfff0c1,red=0xcc4223;
 function daisy(x,y,z,r){
   const c=random()<.23?0xff9637:random()<.19?0xff8263:cream;
   for(let k=0;k<5;k++){
     const a=k*1.2566;
     put('bud',c,x+r*.62*Math.cos(a),y+r*.58*Math.sin(a),z,.95*r,.96*r,.67*r);
   }
   put('bud',0xffb320,x,y,z+r*.45,r,r,.7*r);
 }
 function vine(x,y,z,len,r){
   for(let i=0;i<len;i++){
     const step=i*.176*r,dx=.128*r*Math.sin(i*1.11),w=r*(1-.58*i/len);
     put('rock',green[Math.floor(random()*green.length)],x+dx,y-step,z,.415*w,.375*w,.284*w,.58,random(),i);
     if(i%4===1)daisy(x+dx,y-step+.037,z+.125*w,w*.109);
   }
 }
 function planter(x,y,z,w){
   blocks.push({x,z,w:w+.1,d:.61,h:y+.56});
   put('box',wood,x,y+.205,z,w,.41,.51);
   for(const dy of [.056,.388])put('box',oak,x,y+dy,z,w+.105,.096,.61);
   for(let i=0;i<w*6;i++){
     const u=x+random()*w-w*.5;
     put('rock',green[i%5],u,y+.48,z,.412,.422,.537,i*.26,.3,.1);
     daisy(u,y+.56+random()*.245,z+.156,.09+.049*random());
     if(i%4===0)vine(u,y+.43,z+.29,4,.48);
   }
 }
 for(const x of [19.35,22.76,27.79,31.63,35.94]){
   for(let i=-2;i<=2;i++)vine(x+i*.223,6.436,10.329,4+Math.floor(random()*12),.78);
 }
 for(const x of [-15.72,-10.32,-5.41,2.13,9.17,16.32]){
   for(let i=-1;i<=1;i++)vine(x+i*.31,1.32,5.044,3+Math.floor(random()*6),.67);
 }
 for(const x of [-4.56,-1.23,4.12])for(let i=0;i<3;i++)
   vine(x+.24*i,14.18-.041*x,-20.475+.24*x,8+Math.floor(random()*11),.98);
 for(let i=0;i<4;i++)vine(-5.61-i*.21,4.56,1.31,6+Math.floor(random()*9),.78);
 planter(-6.63,1.5,1.622,1.94);
 // Keep the walk from the bakery awning to the angler clear.
 planter(-15.72,1.5,4.16,2.19);
 planter(12.68,1.5,.29,2.15);
 planter(1.21,1.5,-16.34,1.46);
 // Rope belayed on the old pier and mail fenders on the timber edge.
 for(const x of [-19.5,-15,-10.5,-6]){
   for(let i=0;i<4;i++)put('pole',i%2?0xd9a564:0xeec386,x,1.89+i*.077,4.58,.513,.073,.513);
   if(x===-6)continue;
   let prev=V(x,2.1,4.58);
   for(let j=1;j<=12;j++){
     const u=j/12,next=V(x+4.5*u,2.1-.44*Math.sin(u*Math.PI),4.58);
     beam(0xe7b267,prev,next,.066,.066,'pole');prev=next;
   }
 }
 for(const x of [-3.82,1.19,7.93,15.7]){
   for(let i=0;i<16;i++){
     const a=i*Math.PI/8,b=a+Math.PI/8;
     beam(i%4===1?cream:red,V(x+.319*Math.cos(a),.93+.319*Math.sin(a),5.154),
       V(x+.319*Math.cos(b),.93+.319*Math.sin(b),5.154),.135,.135,'pole');
   }
   beam(0xf9d69a,V(x,1.22,5.145),V(x,1.454,4.93),.048);
 }
 // Bell bracket and enamel postal crest at the upper landing.
 for(const x of [34.47,36.47]){
   put('box',wood,x,7.69,9.94,.176,2.87,.194);
   beam(oak,V(x,8.46,9.94),V(x+(x<35?.47:-.47),9,9.94),.135);
   put('pole',0xffbd42,x,8.564,9.94,.229,.114,.229);
 }
 put('box',wood,35.47,9.049,9.94,2.65,.182,.224);
 put('box',red,35.47,9.25,9.94,2.92,.234,.94);
 put('box',0x1d6760,35.47,8.124,9.94,1.31,.862,.137);
 put('box',cream,35.47,8.124,10.021,.85,.473,.05);
 for(const s of [-1,1]){
   beam(0xa13323,V(35.47+s*.419,8.327,10.058),V(35.47,8.064,10.058),.042);
   beam(0xde9132,V(35.47+s*.51,8.538,9.94),V(35.47+s*.51,9.04,9.94),.044);
 }
 // Departure bell under the yellow signal on the hoist.
 beam(oak,V(18.74,9.23,6.43),V(17.36,9.23,6.43),.124);
 beam(wood,V(18.74,8.7,6.43),V(18.17,9.23,6.43),.093);
 put('pole',wood,17.621,9.014,6.43,.067,.381,.067);
 const {rock:leaves,bud:petals}=finish();
 leaves.name='나루의 담쟁이';petals.name='나루의 데이지';
 leaves.computeBoundingBox();petals.computeBoundingBox();
 const fine=[leaves.geometry,petals.geometry];
 const simple=new T.OctahedronGeometry(.5);
 let near=true;
 const bell=new T.Group();bell.position.set(17.621,9.064,6.43);parent.add(bell);
 const cast=palette(bell);
 cast.put('peak',0xffaf24,0,-.544,0,.745,.749,.745);
 cast.put('pole',0xffcd5c,0,-.897,0,.89,.119,.89);
 cast.put('pole',0x9a4a1d,0,-.787,0,.759,.06,.759);
 cast.put('round',0xf3891c,0,-1.017,0,.213,.21,.218);cast.finish();
 return {blocks,update(seconds,camera){
   if(camera){
     const d=leaves.boundingBox.distanceToPoint(camera.position)*lensDistance(camera);
     if(near?d>48:d<42){
       near=!near;
       leaves.geometry=near?fine[0]:simple;petals.geometry=near?fine[1]:simple;
     }
   }
   const t=Math.max(0,seconds-7.81);
   bell.rotation.z=Math.sin(10*t)*Math.exp(-1.81*t)*.73*smooth(12,11.62,seconds);
 }};
}
