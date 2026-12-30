import * as T from 'three';
import {features} from './manners.js';

// Draw expressions in cheek coordinates on the curved face. The back of the
// sphere sits inside the hair. Cache the frames between blinks and syllables.
export function expression(head,id){
 const feature=features[id],captain=id==='captain',fisher=id==='fisher';
 const senior=captain||fisher;
 const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
 const g=canvas.getContext('2d'),texture=new T.CanvasTexture(canvas);
 texture.colorSpace=T.SRGBColorSpace;
 const geo=new T.SphereGeometry(.5,48,32),{position,uv}=geo.attributes;
 for(let i=0;i<position.count;i++){
   const x=position.getX(i),y=position.getY(i);
   uv.setXY(i,x+.5,y+.5);
   const z=position.getZ(i),jaw=Math.max(0,-y-.18);
   position.setX(i,x*(1+Math.max(0,-y)*.05-jaw*jaw*1.61));
   if(z>0){
     const nose=Math.exp(-x*x*182-(y+.085)**2*93);
     const cheek=Math.exp(-((Math.abs(x)-.25)**2+(y+.109)**2)*46);
     position.setZ(i,z+z*(.075*nose+.036*cheek));
   }
 }
 geo.computeVertexNormals();
 const face=new T.Mesh(geo,new T.MeshLambertMaterial({
   map:texture,emissiveMap:texture,emissive:0xffead2,emissiveIntensity:.115
 }));
 face.name='눈빛 · '+id;
 face.scale.set(.636,.595,.596);face.position.set(0,1.595,.064);head.add(face);
 const ink='#42251e';
 function oval(c,x,y,w,h,angle=0){
   g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,angle,0,2*Math.PI);g.fill();
 }
 function arc(c,w,x,y,m,n,r,s){
   g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(m,n,r,s);
   g.strokeStyle=c;g.lineWidth=w;g.lineCap='round';g.stroke();
 }
 function blush(x,y,r){
   const grad=g.createRadialGradient(x,y,3,x,y,r);
   grad.addColorStop(0,'#ff6959b0');grad.addColorStop(1,'#ff785100');
   oval(grad,x,y,r,r);
 }
 const tone=g.createLinearGradient(0,0,0,512);
 tone.addColorStop(0,'#b6643e');tone.addColorStop(.41,feature.skin);
 tone.addColorStop(.72,feature.skin);tone.addColorStop(1,senior?'#b46345':'#e68b61');
 let last=-1;
 return (blink,open,curious,smile,gaze=0)=>{
   const key=(blink?1:0)+(curious?2:0)+(smile?4:0)+8*open+(gaze+1)*32;
   if(last===key)return;
   last=key;
   g.fillStyle=tone;g.fillRect(0,0,512,512);
   for(const side of [-1,1]){
     g.save();g.translate(256,0);g.scale(side,1);
     blush(144,321,senior?57:71);
     if(id==='yeoul'||id==='porter'||id==='next'){
       for(let i=0;i<5;i++)oval('#ab4c33ad',96+i*17,315+10*Math.sin(i*5+side),i%2?3:4,3.6);
     }
     const brow=curious?187+side*9:senior?201:195;
     arc(feature.brow,fisher?15:captain?12:9,55,brow,93,brow-(id==='keeper'?12:20),136,brow+(fisher?2:6));
     if(captain)arc('#f2dfba',5,54,brow-4,92,brow-15,125,brow-3);
     if(blink||smile){
       arc(ink,10,55,272,93,blink?287:224,134,269);
     }else{
       const h=feature.height,w=feature.width,cy=262+(senior?4:0);
       const x=92+gaze*side*6;
       oval('#fff7e5',95,cy,w+2,h);
       oval('#402422',x,cy,w-6,h);
       oval(feature.iris,x,cy+4,w-10,h*.81);
       oval('#211c27',x,cy-6,w-15,h*.64);
       oval(feature.glint,x+1,cy+h*.68,w*.341,5);
       arc('#43262a',senior?11:9,93-w,cy-h*.5,84,cy-h*1.46,95+w,cy-h*.61);
       if(!fisher&&id!=='porter')arc(ink,6,122,cy-h*.68,141,cy-h*.5,146,cy-h*.98);
       oval('#fffdf1',x-side*9,cy-h*.5,10,senior?8:11);
       oval('#ffebc6',x+side*10,cy+8,4.7,4.7);
     }
     if(senior){
       arc('#b45c48',4,143,273,155,273,164,267);
       arc('#c3634e',3,143,280,153,285,162,286);
     }
     g.restore();
   }
   if(id==='baker'){
     // Flour on one cheek, left behind by the baker's knuckles.
     for(let j=0;j<4;j++)oval('#fff9dcd6',393+j*6,321-4*j,6,12,1);
     oval('#ffefcf',388,342,5,4);
   }else if(id==='yeoul'){
     arc('#9a684d99',8,92,327,108,320,128,320);
     arc('#9a684d99',5,112,335,123,326,139,329);
   }else if(id==='keeper'){
     oval('#854332',377,316,4.8,4.8);
   }else if(fisher){
     for(let i=-3;i<=3;i++)arc(i%2?'#7d5345':'#e6c9a6',6,256+i*15,390-1.1*i*i,256+i*14,396,256+i*14,404-i*i);
   }
   arc('#c76240',5,248,308,254,314,263,308);
   oval('#ffe6b8',252,301,6,4);
   if(!open)arc('#79352d',7,senior?212:219,353,251,curious?362:smile?390:380,senior?301:293,id==='yeoul'?346:350);
   else{
     g.save();g.beginPath();g.moveTo(213,348);
     g.quadraticCurveTo(254,356,299,344);
     g.bezierCurveTo(292,356+open*16,235,370+open*16,213,348);
     g.closePath();g.fillStyle='#6c2928';g.fill();g.clip();
     oval('#f27b73',262,371+open*10,38,17);
     oval('#fff6d9',250,347,53,10);
     g.restore();
   }
   texture.needsUpdate=true;
 };
}
