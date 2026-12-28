import {noise,palette} from './paint.js';
import {smooth} from './ground.js';
import {SNOW} from './gale.js';
import {area,trail} from './layers.js';
import * as T from 'three';

// Four waves from the sleeping place. Keep the sites deterministic, including
// when the Blender kit catches up halfway through the story.
function thawSites(blocks){
 const rng=noise(2412),near=[3,-10],sites=[],solids=[...blocks,area,trail];
 const free=(x,z)=>solids.every(b=>Math.abs(x-b.x)>b.w/2+.8||Math.abs(z-b.z)>b.d/2+.8);
 for(let band=0;band<4;band++){
   for(let i=0,tries=0;i<5+band*2&&tries<80;tries++){
     const a=rng()*Math.PI*2,r=2.6+band*3+rng()*2.6,x=near[0]+Math.cos(a)*r,z=near[1]+Math.sin(a)*r;
     if(Math.abs(x)>19||z<-22||z>3.4||!free(x,z))continue;
     i++;
     const plants=[],start=band*.9+(r-2.6-band*3)*.135;
     for(let k=0;k<6;k++){
       // Break up parallel rows of plants while keeping stems on the thaw.
       const b=a+(rng()-.5)*.38+k*Math.PI*.4,w=k?.38+.04*Math.cos(k*5.1+a):.024,size=.71+rng()*.52,tilt=.18+.49*rng();
       plants.push({x:x+Math.cos(b)*w,z:z+Math.sin(b)*w*.84,size,tilt,a:Math.PI*.5-b+.37*Math.sin(b*2.16),start:start+.077*k});
     }
     sites.push({x,z,a,start,plants});
   }
 }
 return sites;
}

// A soft, scalloped melt line. Transparent beyond the last rim of ice.
// The dark soil shows through only near the roots.
function meltMap(){
 const n=96,pixels=new Uint8Array(n*n*4),rng=noise(4591);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const x=i*2/n-1,y=j*2/n-1,a=Math.atan2(y,x);
   const r=Math.hypot(x,y)+.039*Math.sin(5*a)+.045*Math.cos(9*a)+.023*Math.sin(x*28+y*18)+.06*rng();
   const moss=smooth(.24,.69,r),wet=smooth(.59,.8,r);
   const shine=1-.19*rng()+.13*Math.cos(21*x-13*y);
   const color=[(72+63*moss+3*wet)*shine,(83+79*moss+27*wet)*shine,(56+8*moss+119*wet)*shine];
   pixels.set([...color,Math.round(235*(1-smooth(.43,.89,r)))],4*(i+j*n));
 }
 const map=new T.DataTexture(pixels,n,n);
 map.colorSpace=T.SRGBColorSpace;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
 map.generateMipmaps=true;map.needsUpdate=true;
 return map;
}

function basic(parent,sites){
 const bands=Array.from({length:4},()=>{
   const g=new T.Group();parent.add(g);g.position.y=SNOW;g.visible=false;
   return {g,...palette(g)};
 });
 for(const {plants,start} of sites){
   const {put}=bands[Math.floor(start/.9)];
   for(const {x,z,size:s,a} of plants){
     const h=.316*s;
     put('pole',0x527341,x,h/2,z,.026,h,.026);
     for(let q=0;q<4;q++)put('blade',q%2?0x488145:0x94ad43,x+.095*Math.cos(a+q*1.6),h*.31,z+.095*Math.sin(a+q*1.6),.086,h*.83,.08,0,-a-q*1.6,-.87);
     for(let q=0;q<6;q++)put('bud',q%2?0xffcd24:0xffe65b,x+.08*s*Math.cos(q*1.047),h+.03,z+.08*s*Math.sin(q*1.047),.15*s,.063*s,.11*s,0,-q*1.047,.5);
     put('bud',0xe9651d,x,h+.05,z,.097*s,.083*s,.097*s);
   }
 }
 for(const band of bands)band.mesh=band.finishLandmark();
 return {
   show(t){bands.forEach(({g},i)=>{const k=smooth(i*.9,i*.9+1.7,t);g.visible=k>0;g.scale.set(1,Math.max(.01,k),1)})},
   dispose(){for(const {g,mesh} of bands){parent.remove(g);mesh.geometry.dispose();mesh.material.dispose()}}
 };
}

function petalPaint(wind,head){
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:head?0x411b00:0x030802});
 mat.customProgramCacheKey=()=>head?'adonis-cup':'adonis-fern';
 mat.onBeforeCompile=shader=>{
   shader.uniforms.flow=wind;
   shader.vertexShader='attribute vec2 phase;uniform float flow;\n'+shader.vertexShader;
   // Lift the outer part of each petal around the calyx. The pollen and
   // centre stay in place. Turn the normals with the creases.
   if(head)shader.vertexShader=shader.vertexShader
    .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
      float r=length(position.xz);
      vec2 d=position.xz/max(.0001,r);
      float angle=(1.-phase.x)*1.04*smoothstep(.052,.126,r);
      float c=cos(angle),s=sin(angle);
      float nr=dot(objectNormal.xz,d);
      objectNormal.xz+=d*((c-1.)*nr-s*objectNormal.y);
      objectNormal.y=objectNormal.y*c+nr*s;`)
    .replace('#include <begin_vertex>',`#include <begin_vertex>
      transformed.xz+=d*((r-.046)*(c-1.)-position.y*s);
      transformed.y=position.y*c+(r-.046)*s;`);
   shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`
     transformed.x+=step(.001,flow)*(.009*sin(1.84*flow+phase.y)+.004*sin(4.12*flow+phase.y*3.))*${head?'1.':'smoothstep(0.,.308,position.y)'};
     #include <project_vertex>`);
 };
 return mat;
}

function flowering(parent,kit,wind,total){
 const crowns=petalPaint(wind,true),ferns=petalPaint(wind,false);
 return ['','Far'].map(lod=>{
   const phase=new T.InstancedBufferAttribute(new Float32Array(total*2),2).setUsage(T.DynamicDrawUsage);
   function instance(name,mat){
     const geometry=kit['Thaw'+name+lod];
     geometry.setAttribute('phase',phase);
     const m=new T.InstancedMesh(geometry,mat,total);
     m.name='Thaw'+name+lod;
     m.instanceMatrix.setUsage(T.DynamicDrawUsage);
     m.count=0;m.visible=false;m.receiveShadow=true;
     m.frustumCulled=false;
     parent.add(m);return m;
   }
   return {phase,leaves:instance('Fern',ferns),cups:instance('Adonis',crowns)};
 });
}

// Late dressing retains all times, including an already completed wave.
// The waterline uses one draw and the flowers at most four, regardless of count.
export function spring(parent,blocks){
 const sites=thawSites(blocks),wind={value:0},stem=new T.Object3D(),last=new T.Vector3();
 const total=sites.reduce((n,b)=>n+b.plants.length,0);
 let grow=0,patches=null,bands=null,models=null,dirty=true;
 function thaw(t){
   if(!patches){
     const material=new T.MeshBasicMaterial({map:meltMap(),transparent:true,depthWrite:false});
     const ground=new T.PlaneGeometry(1,1).rotateX(-Math.PI*.5);
     patches=new T.InstancedMesh(ground,material,sites.length);
     patches.name='녹은 눈';patches.frustumCulled=false;patches.renderOrder=-1;parent.add(patches);
   }
   patches.visible=t>0;
   if(!t)return;
   let i=0;
   for(const {x,z,a,start} of sites){
     const size=smooth(start,start+1.21,t);
     if(!size)continue;
     stem.position.set(x,SNOW+.009,z);stem.scale.set(1.96*size,1,1.82*size);stem.rotation.set(0,a,0);
     stem.updateMatrix();patches.setMatrixAt(i++,stem.matrix);
   }
   patches.count=i;patches.instanceMatrix.needsUpdate=true;
 }
 function draw(on,dt,quick,eye,t,still){
   if(!on&&!grow&&!dirty)return;
   const past=grow;
   grow=on?quick||still?6:Math.min(6,grow+dt):0;
   wind.value=still?0:t;
   if(!dirty&&past===grow&&(!on||!models||last.distanceToSquared(eye)<.16))return;
   if(dirty||past!==grow){
     if(grow||patches)thaw(grow);
     if(!models&&grow)bands??=basic(parent,sites);
     bands?.show(grow);
   }
   dirty=false;
   if(!models)return;
   last.copy(eye);
   for(const {leaves,cups} of models)leaves.count=cups.count=0;
   for(const site of sites){
     if(grow<=site.start)continue;
     // Hysteresis keeps the same clump out of the LOD seam on a moving camera.
     const r2=(eye.x-site.x)**2+(eye.z-site.z)**2+(eye.y-SNOW)**2;
     site.near=r2<(site.near?182:144);
     const {leaves,cups,phase}=models[site.near?0:1];
     for(const {x,z,a,tilt,start,size} of site.plants){
       if(grow<=start)continue;
       const k=size*smooth(start,start+.865,grow);
       const open=smooth(start+.47,start+1.426,grow);
       const i=leaves.count++;
       phase.setXY(i,open,x*.81+z*.72+a);
       stem.position.set(x,SNOW,z);stem.rotation.set(0,a,0,'YXZ');stem.scale.setScalar(k);
       stem.updateMatrix();leaves.setMatrixAt(i,stem.matrix);
       stem.position.y+=.316*k;
       stem.rotation.x=tilt*(.32+.68*open);
       stem.scale.setScalar(k*(.51+.49*open));
       stem.updateMatrix();cups.setMatrixAt(i,stem.matrix);
     }
   }
   for(const {leaves,cups,phase} of models){
     cups.count=leaves.count;
     leaves.visible=cups.visible=leaves.count>0;
     if(leaves.visible)leaves.instanceMatrix.needsUpdate=cups.instanceMatrix.needsUpdate=phase.needsUpdate=true;
   }
 }
 draw.dress=kit=>{
   if(!kit||models)return;
   bands?.dispose();bands=null;
   models=flowering(parent,kit,wind,total);dirty=true;
 };
 return draw;
}
