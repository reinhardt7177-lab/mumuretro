import * as T from 'three';

// A single inlaid wind rose, echoed more faintly in the ice under the moth.
export function windrose(parent,frost=false){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=768;
 const c=canvas.getContext('2d'),tau=Math.PI*2;
 const ink=frost?'#5085ad':'#4d3024',metal=frost?'#edfcff':'#ffdb80',jade=frost?'#9ddce7':'#144b4a';
 c.translate(384,384);
 function ring(r,w,col){
   c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.arc(0,0,r,0,tau);c.stroke();
 }
 function facet(col,...points){
   c.beginPath();c.moveTo(...points[0]);for(const pt of points.slice(1))c.lineTo(...pt);
   c.closePath();c.fillStyle=col;c.fill();
 }
 ring(306,39,ink);ring(306,31,jade);ring(318,4,metal);ring(293,4,metal);
 ring(253,7,ink);ring(254,3,metal);
 for(let i=0;i<96;i++){
   c.rotate(tau/96);c.fillStyle=metal;
   c.fillRect(-1.8,-313,3.6,i%3?8:15);
 }
 for(let i=0;i<16;i++){
   c.rotate(tau/16);
   const major=i%2===1,h=major?(i%4===3?365:261):179,w=major?48:26;
   facet(ink,[0,-h],[-w,-55],[0,0],[w,-55]);
   facet(major?metal:jade,[0,0],[0,-h+15],[-w+7,-54]);
   facet(major?jade:metal,[0,0],[w-7,-54],[0,-h+15]);
   if(!major)facet(metal,[0,-221],[9,-205],[0,-189],[-9,-205]);
 }
 ring(40,26,ink);ring(40,12,metal);ring(14,28,jade);
 facet(metal,[0,-22],[14,0],[0,22],[-14,0]);
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
 const surface=new T.MeshLambertMaterial({map:tex,transparent:true,opacity:frost?.29:.81,depthWrite:false,
   polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 const span=frost?12.5:3.7;
 const m=new T.Mesh(new T.PlaneGeometry(span,span).rotateX(-Math.PI/2),surface);
 m.position.set(frost?3:0,frost?1.51:1.773,frost?-10:94.45);
 m.name='항해사의 나침반';m.receiveShadow=true;m.renderOrder=-1;parent.add(m);
 return m;
}
