// Long before anyone rings the bell the places already have a history.
// Props can go away with the island. Progress belongs only to fieldwork.
import * as T from 'three';
import {TREE,BELL,land,NEST} from './field.js';
import {fixture} from './postalArt.js';
import {lensDistance} from './coastDetail.js';

const {sin,cos,PI}=Math;
const rare={icebloom:'RimeAnemone',nightmoss:'NightCarpet',starstone:'VesperCore'};
export function specimen(kit,kind){
 const model=fixture(kit,rare[kind],true,'sky');
 if(model)model.userData.glow={icebloom:0xbfeeff,nightmoss:0x6dffae,starstone:0xd9a8ff}[kind];
 return model;
}
function holder(parent,name,x,y,z,ry=0){
 const g=new T.Group();g.name=name;g.position.set(x,y,z);g.rotation.y=ry;parent.add(g);return g;
}

export function orchard(root,f,kit){
 if(!kit?.has('SignWing'))return null;
 const still=matchMedia('(prefers-reduced-motion: reduce)');
 function place(g,id,x=0,y=0,z=0,turn=0,light='day'){
   const model=fixture(kit,id,true,light);
   model.position.set(x,y,z);model.rotation.y=turn;g.add(model);return model;
 }
 const stamp=new T.Object3D();
 // Separate material for instancing keeps Three's program cache stable.
 const coat=fixture(kit,'IceFan').material.clone();
 function cluster(g,id,points){
   const model=kit.get(id);
   const m=new T.InstancedMesh(model.geometry,coat,points.length);
   m.name=id;m.receiveShadow=true;m.castShadow=true;
   for(const [i,[x,y,z,scale,turn=0]] of points.entries()){
     stamp.position.set(x,y,z);stamp.rotation.set(0,turn,0);
     stamp.scale.copy(model.scale).multiplyScalar(scale);stamp.updateMatrix();
     m.setMatrixAt(i,stamp.matrix);
   }
   m.computeBoundingSphere();g.add(m);
   return m;
 }
 const y=land(TREE.x,TREE.z);
 const far=place(root,'FarOak',TREE.x,y,TREE.z);
 const oak=holder(root,'별나무의 둥지',TREE.x,y,TREE.z);
 place(oak,'ArchivistOak');
 const lights=Array.from({length:6},(_,i)=>{
   const a=i*PI/3,r=4.41;return [r*sin(a),4.78,r*cos(a),1,a];
 });
 cluster(oak,'FoldedRoute',lights);
 const shelf=holder(oak,'둥지 곁 지도',0,0,NEST.z-TREE.z);
 place(shelf,'SwallowHouse',0,0,0,0,'sky');
 const map=place(shelf,'TornMap',.544,1.21,.379,-.157,'sky');
 const scraps=place(shelf,'MapStrips',0,0,0,0,'sky');
 const chicks=[-1,1].map(s=>place(shelf,'Nestling',-.115+s*.162,1.423,.063,-s*.32,'sky'));
 const bell=holder(root,'제비깃 세 줄',BELL.x,land(BELL.x,BELL.z),BELL.z,.5);
 place(root,'EavesTimber',BELL.x,land(BELL.x,BELL.z),BELL.z,.5);
 const locks=[-1,0,1].map(i=>place(bell,'SongQuill',i*.79,2.592,.485,i*.13,'lamp'));
 const habitats=[];
 // Never attach a decoration to the collectable itself. If it is still
 // hidden, or if the player just gathered it, the land must remain.
 for(const s of f.sites){
   if(!(s.kind in rare))continue;
   const g=holder(root,'풍경 · '+s.kind,s.x,s.y,s.z);
   habitats.push(g);
   if(s.kind==='nightmoss'){
     cluster(g,'DewBank',[[-3.69,-.083,-.856,1.32,.11],[3.52,-.07,-.66,1.56,-.6],
       [2.624,-.057,-.845,.93,-.38],[-2.504,-.064,-1.154,.86,-1],[-1.72,-.065,-1.85,1.27,1],[1.566,-.094,-1.84,.91,.98]]);
     cluster(g,'MossFringe',[-2.94,-1.69,-.48,.738,2.141,3.263].map((x,i)=>
       [x,3.9*Math.sqrt(1-(x/4.4)**2)+.713,-1.585+.14*sin(i*2.2),1+.16*sin(i*2.6),x*.14]));
   }else{
     const crystal=s.kind==='icebloom';
     const group=crystal?[1.78,2.11,2.49,2.94,3.32,3.85,4.23,4.63,5.09]:
       [.834,1.49,1.938,2.52,2.91,3.34,3.729,4.088,4.652,5.039,5.52];
     cluster(g,crystal?'IceFan':'MeteorFault',group.map((a,i)=>{
       const r=(crystal?2.2:3.527)+.25*sin(i*3.79),x=sin(a)*r,z=cos(a)*r;
       return [x,land(s.x+x,s.z+z)-s.y-.167,z,.83+.27*cos(i*2.68)+.58*Math.max(0,-cos(a)),a-PI];
     }));
   }
 }
 const distance=(camera,o)=>camera.position.distanceToSquared(o.position);
 return function draw(t,camera,reading){
   const k=lensDistance(camera),squared=k*k;
   const near=distance(camera,oak)*squared<(oak.visible?37*37:32*32);
   oak.visible=near;far.visible=!near;
   for(const g of habitats)g.visible=distance(camera,g)*squared<(g.visible?51*51:45*45);
   bell.visible=f.song&&distance(camera,bell)*squared<42*42;
   if(bell.visible)for(let j=0;j<3;j++)locks[j].rotation.z=still.matches?0:sin(2.8*t+1.56*j)*.14;
   if(!near)return;
   scraps.visible=map.visible=f.song;
   if(f.song){
     map.rotation.z=-.144+(reading||still.matches?0:sin(2.56*t)*.075);
     map.rotation.x=reading?-.081:-.16;
   }
   for(const [i,b] of chicks.entries()){
     b.visible=f.song;
     if(!b.visible||still.matches)continue;
     b.rotation.y=.24*sin(1.616*t+2.639*i)+.27*(1-2*i);
     b.rotation.x=-.036-.07*sin(t*3.24+2.388*i);
     b.position.y=1.428+.017*cos(t*3.24+2.388*i);
   }
 };
}
