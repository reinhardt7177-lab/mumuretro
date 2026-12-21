import * as T from 'three';
import {V,noise} from './paint.js';

// Stepped profiles share ledges, but the rock faces are split at bedding planes.
export function crags(scene,put){
 const rand=noise(775),{sin,cos}=Math;
 const vertices=[],colors=[];
 function tri(a,b,c,tint){
   const col=new T.Color(tint).multiplyScalar(.87+rand()*.23);
   for(const p of [a,b,c]){vertices.push(p.x,p.y,p.z);colors.push(col.r,col.g,col.b)}
 }
 function face(x,z,r,h,ice){
   const n=ice?10:13;
   const strands=Array.from({length:n},(_,i)=>({
     a:(i+rand()*.52)*Math.PI*2/n,d:.77+rand()*.36,
     hue:[0x889293,0x978e7d,0xcab18e,0x889498,0xb3aa8e][Math.floor(rand()*5)],
     dy:rand()*.094
   }));
   const rings=ice?[[0,1.2],[.45,.65],[.68,.46],[.84,.19],[1,.025]]:
     [[0,1.18],[.35,1.02],[.42,.87],[.77,.78],[.84,.8],[.94,.7],[1,.56],[1.01,.02]];
   let prev;
   for(const [f,w] of rings){
     const ring=strands.map(s=>{
       const rad=r*w*(s.d+(rand()-.5)*.16);
       return V(x+sin(s.a)*rad+f*f*r*.25,(h+3)*(f+s.dy*w)-3,z+cos(s.a)*rad*.79);
     });
     if(prev){
       for(let i=0;i<n;i++){
         const j=(i+1)%n;
         const c=ice?(f>.85||f>.66&&i%3?0xf2ffff:i%2?0xacc4d9:0x7da0b5):
           f>=1?0x8eaf43:f===.42||f===.84?0x67813f:strands[i].hue;
         tri(prev[i],prev[j],ring[i],c);tri(ring[i],prev[j],ring[j],c);
       }
     }
     prev=ring;
   }
 }
 for(let i=0;i<44;i++){
  const x=-116+i*5.6,z=-53-rand()*17,h=13+rand()*12+sin(x*.17)*4;
  face(x,z,9+rand()*6,h,false);
 }
 for(let i=0;i<43;i++){
   const x=-100+i*4.8,h=8+rand()*10;
   face(x,-42-rand()*7,8+rand()*6,h,false);
   for(let k=0;k<7;k++){
     const s=1+rand()*3;
     put('cone',k%2?0x235854:0x48714b,x+rand()*5-1,h+s*.34,-43+rand()*3,s*.55,s*1.7,s*.55);
   }
 }
 for(const s of [-1,1]){
  for(let j=0;j<11;j++){
   const h=41-j*1.6+rand()*10;
   face(-8+s*(18+j*6),-74-rand()*17,18+rand()*8,h,true);
  }
  face(-6+s*11,-55,17,29,false);
 }
 // The icy arch joins the two lower shoulders.
 for(let i=0;i<28;i++){
  const u=Math.PI*i/27;
  for(let j=0;j<4;j++){
   const y=28+9*sin(u)+j*.75;
   put('rock',j>2?0xf0ffff:j===0?0x53b8d2:0x93dfea,-6+15*cos(u),y,-58+rand()*1.5,2.8+rand()*2,1.9+rand(),5,0,.22,u);
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();
 scene.add(new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})));
}
