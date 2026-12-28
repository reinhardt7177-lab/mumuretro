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
let boards;

// Village surfaces share a single draw program. Positive values above 2
// carry the board length. Negative tags are the mill, glass and clay.
const harbourFinish=`
  float surface=vPlank.z;
  float brush=max(.0001,fwidth(vPlank.x)+fwidth(vPlank.y));
  vec2 p=vPlank.xy;
  if(surface>2.){
    // Wood plugs sit in matching pairs on both ends. Let them fall away
    // below pixel size so they don't sparkle as the player crosses the quay.
    float end=(surface-2.)*.5-abs(p.x);
    float side=abs(mod(p.y,.5)-.25);
    vec2 q=vec2(end-.138,side-.126);
    float wear=1.-smoothstep(.006,.037,min(end,.24-side));
    float r=length(q),aa=clamp(brush*.29,.002,.08);
    float crisp=1.-smoothstep(.06,.26,brush);
    float socket=1.-smoothstep(.039-aa,.039+aa,r);
    float plug=1.-smoothstep(.026-aa,.026+aa,r);
    float shine=1.-smoothstep(.015-aa,.015+aa,length(q+vec2(.008,.009)));
    vec3 peg=mix(vec3(.078,.032,.02),vec3(.367,.186,.073),plug);
    diffuseColor.rgb*=1.-.24*wear*crisp;
    diffuseColor.rgb=mix(diffuseColor.rgb,peg+vec3(.41,.24,.128)*shine,socket*crisp);
  }else if(surface< -2.5){
    float edge=abs(p.y)*2.;
    float roll=1.-smoothstep(.0,.99,edge);
    float lip=smoothstep(.74,.999,edge);
    diffuseColor.rgb*=.91+.16*roll+.23*lip;
    diffuseColor.rgb+=vec3(.062,.031,.013)*lip;
  }else if(surface< -1.5){
    // Warm panes, a cool slice of reflected sky and the slanted
    // counterlight that shifts as the player walks past a window.
    float face=p.y-.43*p.x;
    float stripe=1.-smoothstep(.069,.082+min(brush,.16),abs(face+.062));
    float sky=smoothstep(-.52,.37,face);
    diffuseColor.rgb=mix(c*vec3(.92,.64,.47),vec3(.18,.4,.49),sky*.95);
    totalEmissiveRadiance+=vec3(.175,.07,.014)*(1.-sky)+
       vec3(.102,.156,.176)*(sky+.91*stripe);
  }else if(surface< -.5){
    // The point of each woven droplet faces the axle. Its round end
    // rolls past a double ochre selvedge on the outside of the wheel.
    float u=(p.x-3.42)/2.82;
    float v=p.y/(.48+.85*u);
    float rim=min(1.-abs(v),2.8*(1.-u));
    vec2 q=vec2((u-.64)*2.82,p.y);
    float drop=q.x<-.23?abs(q.y)*.856-.52*(q.x+.87):length(q)-.405;
    float aa=clamp(.29*brush,.01,.29);
    float hem=1.-smoothstep(.11-aa,.11+aa,rim);
    float dyed=1.-smoothstep(-aa,aa,drop);
    float spark=1.-smoothstep(.077-aa,.077+aa,length(q-vec2(.052,.142)));
    float thread=min(abs(drop-.114),abs(rim-.219));
    float gold=1.-smoothstep(.028-aa,.028+aa,thread);
    vec3 tint=mix(diffuseColor.rgb,vec3(.035,.29,.313),max(hem,dyed));
    tint=mix(tint,vec3(.982,.47,.072),gold*(1.-smoothstep(.01,.075,aa)));
    diffuseColor.rgb=mix(tint,vec3(1.,.93,.67),spark);
  }`;
export function weatherTimber(parent){
 const tile=boards??=grainTile(),done=new Set();
 parent.traverse(o=>{
   if(!o.isMesh)return;
   const mat=o.material;
   if(done.has(mat)||!mat.isMeshLambertMaterial||mat.map)return;
   if(mat.onBeforeCompile!==T.Material.prototype.onBeforeCompile)return;
   const merged=!!o.geometry.attributes.plank;
   if(!merged&&(!o.isInstancedMesh||!o.instanceColor))return;
   done.add(mat);
   mat.customProgramCacheKey=()=>merged?'timber-merged':'timber-instanced';
   mat.onBeforeCompile=s=>{
     s.uniforms.grain={value:tile};
     s.vertexShader='varying vec3 vPlank;\n'+(merged?'attribute vec3 plank;\n':'')+s.vertexShader;
     s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
       ${merged?`
       vPlank=plank;
       if(plank.z< -1.5 && plank.z> -2.5)
         vPlank.y+=normalize((modelViewMatrix*vec4(position,1.)).xyz).x*.22;
       `:`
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
       float timber=smoothstep(.05,.19,c.r-c.g)*clamp(vPlank.z,0.,1.);
       float grainLight=texture2D(grain,vPlank.xy*vec2(.45,1.09)).r-.51;
       diffuseColor.rgb*=1.+grainLight*(.16+.74*timber);
       ${merged?harbourFinish:''}
     `);
   };
 });
}

// Soft contact darkening for feet, rail posts and the mill supports.
let footprint;
export function softContact(){
 if(footprint)return footprint;
 const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
 const ctx=canvas.getContext('2d'),grad=ctx.createRadialGradient(32,32,1,32,32,32);
 grad.addColorStop(0,'#fff');grad.addColorStop(.45,'#ffffff89');grad.addColorStop(1,'#ffffff00');
 ctx.fillStyle=grad;ctx.fillRect(0,0,64,64);
 return footprint=new T.CanvasTexture(canvas);
}
export function contacts(parent,avatar,village){
 const material=new T.MeshBasicMaterial({map:softContact(),color:0x451b24,transparent:true,opacity:.47,depthWrite:false});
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
