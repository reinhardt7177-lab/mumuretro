import * as T from 'three';

// Draw expressions in cheek coordinates on the curved face. The back of the
// sphere sits inside the hair. Cache the frames between blinks and syllables.
export function expression(head,captain){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
 const g=canvas.getContext('2d'),texture=new T.CanvasTexture(canvas);
 texture.colorSpace=T.SRGBColorSpace;
 const geo=new T.SphereGeometry(.5,48,32),{position,uv}=geo.attributes;
 for(let i=0;i<position.count;i++){
   const x=position.getX(i),y=position.getY(i);
   uv.setXY(i,x+.5,y+.5);
   position.setX(i,x*(1+Math.max(0,-y)*.05));
 }
 const face=new T.Mesh(geo,new T.MeshLambertMaterial({map:texture}));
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
 let last='';
 return (blink,open,curious,smile)=>{
   const key=[blink,open,curious,smile].join('/');
   if(last===key)return;
   last=key;
   const tone=g.createLinearGradient(0,0,0,512);
   tone.addColorStop(0,'#da7646');tone.addColorStop(.4,captain?'#ffbc84':'#ffd09a');
   tone.addColorStop(.74,captain?'#ffb181':'#ffc08c');tone.addColorStop(1,'#e88b63');
   g.fillStyle=tone;g.fillRect(0,0,512,512);
   for(const side of [-1,1]){
     g.save();g.translate(256,0);g.scale(side,1);
     blush(153,321,67);
     for(let i=0;i<4;i++)oval('#ad4c36a8',119+i*16,318+9*Math.sin(i*5),3.4,3);
     const brow=curious?185+side*10:192;
     arc(captain?'#855241':ink,10,55,brow,93,brow-19,132,194);
     if(captain||blink||smile){
       arc(ink,10,55,272,93,blink?287:224,134,269);
       if(captain){
         arc('#c26753',4,147,276,158,276,166,272);
         arc('#c26753',3,145,284,154,285,160,289);
       }
     }else{
       oval('#fff5de',94,263,36,42);
       oval(ink,91,262,29,41);
       oval('#94522b',91,269,24,31);
       oval('#311f20',90,255,23,29);
       oval('#ffb854',93,289,11,5);
       arc(ink,10,58,240,81,201,132,236);
       arc(ink,6,123,231,135,234,142,223);
       oval('#fffcee',84-side*8,239,10,11);
       oval('#ffe3bb',102,274,5,5);
     }
     g.restore();
   }
   arc('#c76240',5,248,308,254,314,263,308);
   oval('#ffe6b8',252,301,6,4);
   if(!open)arc('#81372e',6,221,353,251,curious?357:382,292,350);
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
