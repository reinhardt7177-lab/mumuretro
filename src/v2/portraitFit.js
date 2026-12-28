// Fit the equipment to a perspective shot. Each entry is a point on the
// actual held mesh plus a small safety radius, in world metres. Panning a
// little toward the weapon keeps the pilot large on portrait displays.
export function equipmentFrame(lens){
 const point=lens.position.clone(),samples=new Float32Array(4*12);
 const slope=2*Math.tan(lens.fov*Math.PI/360);
 const result={span:0,offset:0};
 let count=0,ca=0,sa=0,centreHeight=0,range=0,ceiling=0;
 function add(object,x,y,z,r){
   point.set(x,y,z).applyMatrix4(object.matrixWorld);
   const high=point.y-centreHeight;
   const depth=slope*(high*sa+point.z*ca+r);
   const dy=Math.abs(high*ca-point.z*sa)+r;
   ceiling=Math.max(ceiling,depth+range*dy);
   samples[count++]=point.x-r;
   samples[count++]=point.x+r;
   samples[count++]=depth;
   samples[count++]=high*ca-point.z*sa+r;
 }
 let left=0,right=0,freeLeft=0,freeRight=0,cap;
 function project(span,h){
   left=-.395*h/span;right=-left;
   freeLeft=left;freeRight=right;
   for(let i=0;i<count;i+=4){
     const k=h/(span-samples[i+2]);
     const a=samples[i]*k,b=samples[i+1]*k;
     left=Math.min(left,a);
     right=Math.max(right,b);
     // Keep the tip clear of the caption and the pose selector. Fade in
     // the extra margin over 18 CSS pixels before it enters the toolbar.
     const t=Math.min(1,Math.max(0,(samples[i+3]*k-cap.high+18)/18));
     freeLeft=Math.min(freeLeft,a-cap.start*t);
     freeRight=Math.max(freeRight,b+cap.end*t);
   }
   return freeRight-freeLeft;
 }
 return (book,actor,minimum,focus,pitch,w,h,available,margin,corners)=>{
   cap=corners;
   count=0;centreHeight=focus;ca=Math.cos(pitch);sa=Math.sin(pitch);
   range=2*h/available;
   ceiling=minimum;
   const {right:hand,left:off}=actor.userData.sockets;
   add(hand,0,0,0,.096);
   add(off,0,0,0,.095);
   const {blade,gun,barrel,flower}=book.held;
   if(book.choice===1){
     add(blade,.124,0,1.53,.038);
     add(blade,0,0,-.236,.06);
     add(blade,-.304,0,.412,.039);
     add(blade,.304,0,.412,.039);
   }else if(book.choice===2){
     add(barrel,0,0,.65,.092);
     add(gun,0,.28,-.176,.054);
     add(gun,0,-.185,-.039,.065);
   }else if(book.choice===3){
     // The petals open and orbit. Enclose the whole orbit so their motion
     // never makes the camera pulse six times on each revolution.
     add(flower,0,0,0,.387);
   }
   const room=Math.max(54,w-2*margin);
   let span=ceiling;
   if(project(span,h)>room){
     let lo=span,hi=span;
     while(project(hi,h)>room&&hi<32)hi*=1.5;
     for(let n=0;n<9;n++){
       const mid=(hi+lo)*.5;
       if(project(mid,h)>room)lo=mid;
       else hi=mid;
     }
     span=hi;
     project(span,h);
   }
   const pan=-(left+right)*.32;
   result.span=span;
   result.offset=Math.min(room*.5-freeRight,Math.max(-room*.5-freeLeft,pan));
   return result;
 };
}
