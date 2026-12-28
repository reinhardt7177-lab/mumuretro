import * as T from 'three';

// Woven navigation runner in the open lane between the two tall desks.
function runner(){
 const cloth=document.createElement('canvas');cloth.width=384;cloth.height=1536;
 const g=cloth.getContext('2d'),gold='#e6af5a',ivory='#ffeeb2',teal='#58b9b7';
 const wash=g.createLinearGradient(0,0,384,0);
 for(const [u,c] of [[0,'#0c243a'],[.07,'#275263'],[.26,'#124a5c'],[.5,'#22626b'],[.74,'#124a5c'],[.93,'#275263'],[1,'#0c243a']])wash.addColorStop(u,c);
 g.fillStyle=wash;g.fillRect(0,0,384,1536);
 function diamond(x,y,w,h,c){
   g.beginPath();g.moveTo(x-w,y);g.lineTo(x,y-h);g.lineTo(x+w,y);g.lineTo(x,y+h);g.closePath();g.fillStyle=c;g.fill();
 }
 for(let i=0;i<5;i++){
   const d=[4,12,23,44,51][i];
   g.lineWidth=i%2?4:2;g.strokeStyle=i%2?gold:'#6bbdb7';
   g.strokeRect(d,d,384-2*d,1536-2*d);
 }
 for(const x of [33,351])for(let j=0;j<38;j++)diamond(x,65+j*38,7,j%3?9:16,j%3?gold:ivory);
 for(const y of [33,1503])for(let j=0;j<8;j++)diamond(59+j*38,y,14,6,ivory);
 // Compass needles and the same split feather as the courier's scarf.
 for(const y of [265,768,1271]){
   g.save();g.translate(192,y);
   for(const r of [88,98,108]){
     g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.strokeStyle=r===98?gold:teal;g.lineWidth=r===98?3:2;g.stroke();
   }
   for(let i=0;i<32;i++){g.rotate(Math.PI/16);diamond(0,98,2,i%4?4:11,gold)}
   for(let i=0;i<8;i++){
     g.rotate(Math.PI/4);
     const tip=i%4===3?174:i%2?101:74;
     for(const d of [-1,1]){
       g.beginPath();g.moveTo(0,0);g.lineTo(d*20,30);g.lineTo(0,tip);g.fillStyle=d>0?gold:ivory;g.fill();
     }
   }
   diamond(0,0,31,37,'#af5527');diamond(0,0,15,23,ivory);
   g.restore();
 }
 for(const y of [503,1006]){
   diamond(192,y,13,33,teal);diamond(192,y,5,14,ivory);
   for(const d of [-1,1])for(let i=-2;i<=2;i++){diamond(192+d*(83-Math.abs(i)*22),y+i*33,8,25,teal)}
 }
 // The grain follows warp and weft. Mipmaps filter it in the distance.
 g.fillStyle='#160b2526';for(let j=0;j<1536;j+=4)g.fillRect(0,j,384,1);
 g.fillStyle='#ffc87312';for(let i=0;i<384;i+=4)g.fillRect(i,0,1,1536);
 const map=new T.CanvasTexture(cloth);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const textile=new T.Mesh(new T.PlaneGeometry(2.32,9.28),new T.MeshLambertMaterial({map}));
 textile.name='항해사의 길쌈';textile.rotation.x=-Math.PI/2;textile.position.set(0,.014,8.15);
 textile.receiveShadow=true;return textile;
}

// Each lit fleck runs along a clear stretch of deck. The winch is behind a
// panel from the arrival position. Follow the aisle first, then turn right.
export function guideWinch(hull,end){
 hull.add(runner());
 const quiet=matchMedia('(prefers-reduced-motion: reduce)');
 const path=new T.CatmullRomCurve3([[.56,.13,9.8],[.64,.2,8.4],[.7,.21,6.7],[1.43,.19,5.52],[2.75,.35,4.95],[end.x-.34,.9,end.z+.08]].map(a=>new T.Vector3(...a)));
 const N=34,stars=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xffeaa8}),N);
 stars.name='손잡이로 가는 금빛 길';stars.frustumCulled=false;hull.add(stars);
 const temp=new T.Object3D(),sun=new T.Color(0xffc555),hot=new T.Color(0xfffee3);
 for(let i=0;i<N;i++)stars.setColorAt(i,i%3?sun:hot);
 return (t,active,p)=>{
   stars.visible=active&&p.z>4.9&&Math.hypot(p.x-end.x,p.z-end.z)>2.25;
   if(!stars.visible)return;
   const v=quiet.matches?0:t;
   for(let i=0;i<N;i++){
     const u=(i+v*3%1)/N,phase=i*1.71+v*3.2;
     path.getPointAt(u,temp.position);
     temp.position.x+=Math.sin(phase)*.084;temp.position.y+=.061*Math.sin(phase+1);
     const d=Math.hypot(p.x-temp.position.x,p.z-temp.position.z);
     const s=(i%3?.027:.072)*(.84+.27*Math.cos(v*4-u*9))*T.MathUtils.smoothstep(d,.31,1.05);
     temp.rotation.set(0,phase,0);temp.scale.set(s,s*(i%3?1.3:1.75),s);
     temp.updateMatrix();stars.setMatrixAt(i,temp.matrix);
   }
   stars.instanceMatrix.needsUpdate=true;
 };
}
