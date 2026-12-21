import * as T from 'three';
import {noise} from './paint.js';

// One tile shared by timber parts. Long strokes use the major axis of each
// piece, including the independently rotating paddles and sloped rails.
function grainTile(){
 const random=noise(5321),size=512,data=new Uint8Array(size*size),tau=2*Math.PI;
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const u=x/size,v=y/size;
   const dx=u-.53,dy=v-.47;
   const knot=Math.exp(-70*dx*dx-160*dy*dy);
   const f=v+.012*Math.sin(tau*(u+v*3))+.005*Math.sin(tau*(3*u+v*6))+dy*knot*1.52;
   const ring=Math.sin(tau*(f*13+.27*Math.sin(f*19)));
   const vein=Math.sin(tau*(f*63+Math.sin(f*154)*.25));
   const fleck=(random()-.5)*35;
   data[y*size+x]=Math.max(0,Math.min(255,145+ring*19+vein*10-43*Math.pow((1+ring)*.5,9)
     -knot*(33+51*Math.sin(35*Math.sqrt(dx*dx+dy*dy)))+fleck));
 }
 const map=new T.DataTexture(data,size,size,T.RedFormat);
 map.wrapS=map.wrapT=T.MirroredRepeatWrapping;
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;
 map.needsUpdate=true;return map;
}
export function weatherTimber(parent){
 const tile=grainTile(),done=new Set();
 parent.traverse(o=>{
   if(!o.isMesh)return;
   const mat=o.material;
   if(done.has(mat)||!mat.isMeshLambertMaterial||mat.map)return;
   const merged=!!o.geometry.attributes.plank;
   if(!merged&&(!o.isInstancedMesh||!o.instanceColor))return;
   done.add(mat);
   mat.customProgramCacheKey=()=>merged?'timber-merged':'timber-instanced';
   mat.onBeforeCompile=s=>{
     s.uniforms.grain={value:tile};
     s.vertexShader='varying vec3 vPlank;\n'+(merged?'attribute vec3 plank;\n':'')+s.vertexShader;
     s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
       ${merged?'vPlank=plank;':`
       vec3 span=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
       vec3 local=position*span;
       vec2 coords=span.x>max(span.y,span.z)?vec2(local.x,local.y+local.z):
         span.y>span.z?vec2(local.y,local.x+local.z):vec2(local.z,local.x+local.y);
       vPlank=vec3(coords+instanceMatrix[3].xy,step(.35,max(max(span.x,span.y),span.z)));
       `}
     `);
     s.fragmentShader='uniform sampler2D grain; varying vec3 vPlank;\n'+s.fragmentShader;
     s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
       vec3 c=diffuseColor.rgb;
       float timber=smoothstep(.05,.19,c.r-c.g)*vPlank.z;
       float grainLight=texture2D(grain,vPlank.xy*vec2(.45,1.09)).r-.51;
       diffuseColor.rgb*=1.+grainLight*(.16+.74*timber);
     `);
   };
 });
}

// Soft contact darkening for feet, rail posts and the mill supports.
export function contacts(parent,avatar,village){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
 const ctx=canvas.getContext('2d'),grad=ctx.createRadialGradient(32,32,1,32,32,32);
 grad.addColorStop(0,'#fff');grad.addColorStop(.45,'#ffffff89');grad.addColorStop(1,'#ffffff00');
 ctx.fillStyle=grad;ctx.fillRect(0,0,64,64);
 const material=new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),color:0x451b24,transparent:true,opacity:.47,depthWrite:false});
 const plane=new T.PlaneGeometry().rotateX(-Math.PI/2);
 const spots=[[7,.85,1.46,.94],[4.65,4.1,1.46,.94],[-9,.9,10,2.5],[11,-.15,11,1.3],[3.78,-5.21,4.3,1.61],
  [-16,2,4.9,2.88],[-14.75,2,2.3,2.2],[-4.95,-6.8,2.6,2.4],[8.35,-7,3.32,2.52]];
 for(const x of [-19.5,-15,-10.5,-6])spots.push([x,4.56,.95,.81]);
 const shadows=new T.InstancedMesh(plane,material,spots.length);
 const matrix=new T.Matrix4();
 spots.forEach(([x,z,w,d],i)=>shadows.setMatrixAt(i,matrix.makeScale(w,1,d).setPosition(x,1.51,z)));
 village.add(shadows);
 const feet=new T.Mesh(plane,material);parent.add(feet);
 return (p,aboard,ice)=>{
   feet.visible=!aboard&&avatar.visible&&p.grounded&&!p.swim&&(ice||p.z<=5&&Math.abs(p.x)<20);
   feet.scale.set(1.12,1,.71);feet.position.set(p.x,p.y+.012,p.z);
 };
}
