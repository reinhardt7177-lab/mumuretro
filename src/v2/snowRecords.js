// Keep the collision heights, prints and surface in one coordinate system.
// Each shape is instanced. Buried prints and melted layers have no draw slots.
import * as T from 'three';
import {BASE,H,W,area,eras,moonprints,prints} from './layers.js';
import {lensDistance,inMetres} from './coastDetail.js';
import {smooth} from './ground.js';

const inks=[
 [0x94d1f3,0x376ba9],[0xffde90,0xb16d23],[0xd1b0f9,0x6642ba],
 [0xfb9882,0x983738],[0xf6fbff,0x799acd]
];
const shapes=['SnowShelf','RimeEave','Inclusion','BootTrail','LumiraPrint','FirstImprint'];
const count=[64,16,64,72,12,4];
const detail=[0,1,2,3,4,5],plain=[0,3,4,5];
const up=new T.Vector3(0,1,0),turn=new T.Quaternion(),scale=new T.Vector3(),pivot=new T.Vector3();
const m=new T.Matrix4(),dye=new T.Color();
// Deform all the beds in world space. A band crosses column boundaries
// continuously, while its top stays flush with the boots and collision desk.
const ripple=`
#include <begin_vertex>
vec3 q=(instanceMatrix*vec4(position,1.)).xyz;
float base=.76*sin(q.x*1.64+q.y*.66+q.z*.37)+.41*cos(3.57*q.x-q.y*.88)+.19*cos(6.2*q.z+q.y);
float wind=sin(q.x*2.12+q.y*.91+q.z*.35)+.39*sin(4.53*q.x+q.y*.87+q.z);
float edge=clamp(1.-abs(position.y-.445)*2.02,0.,1.);
vec3 wave=vec3(.036*wind*edge,.152*base*edge,.14*wind*(.49+edge*.51));
transformed+=wave*mat3(instanceMatrix);
`;
function sculpt(m,paint){
 m.onBeforeCompile=s=>{
   s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',ripple+
     (paint?'vColor.rgb*=.955+.046*base+.048*wind;':''));
 };
 m.customProgramCacheKey=()=>paint?'frozen firn':'firn shadow';
 return m;
}
function batch(parent,kit){
 const full=!!kit,parts=[];
 const fallback=full?null:[new T.BoxGeometry(W,H,W).translate(0,H/2,0),null,null,
   new T.CylinderGeometry(.5,.5,1,9).scale(.19,.018,.33).translate(0,.009,0),
   new T.OctahedronGeometry(.41).scale(.83,.052,1.6),new T.TorusGeometry(.542,.024,5,22).rotateX(-Math.PI/2)];
 const lit=new T.MeshLambertMaterial({vertexColors:full});
 const fold=full?sculpt(new T.MeshLambertMaterial({vertexColors:true,flatShading:true}),true):lit;
 for(const i of full?detail:plain){
   const o=new T.InstancedMesh(full?inMetres(kit.get(shapes[i])):fallback[i],i<3?fold:lit,count[i]);
   if(full&&i===0)o.customDepthMaterial=sculpt(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}),false);
   o.receiveShadow=true;o.castShadow=i===0;
   o.instanceMatrix.setUsage(T.DynamicDrawUsage);
   o.name=(full?'':'Horizon_')+shapes[i];o.visible=false;o.count=0;
   // All fragments sit inside a small, fixed volume. Avoid the stale bound
   // of the first frame, when the whole bank is still underground.
   o.boundingSphere=new T.Sphere(new T.Vector3(area.x,2,area.z),9);
   parts[i]=o;parent.add(o);
 }
 return parts;
}
function moonDial(parent){
 const root=new T.Group();root.name='달빛에 떠오른 자국';parent.add(root);
 const rim=new T.TorusGeometry(.49,.014,5,32).rotateX(-Math.PI/2);
 const star=new T.OctahedronGeometry(.061),groups=[];
 for(const q of moonprints){
   const g=new T.Group(),ink=new T.MeshBasicMaterial({color:inks[eras.indexOf(q.era)][0]});
   const o=new T.Mesh(rim,ink);g.add(o);
   const pulse=new T.Mesh(star,ink);pulse.scale.y=1.96;g.add(pulse);
   g.position.set(q.x,BASE+H+.047,q.z);
   g.name='달빛 · '+q.era;groups.push({q,g,pulse});root.add(g);
 }
 root.visible=false;
 return (t,traces,quiet)=>{
   root.visible=traces.length>0;
   if(!root.visible)return;
   for(const {q,g,pulse} of groups){
     g.visible=traces.includes(q);
     pulse.position.y=.36+(quiet?0:.067*Math.sin(t*3.8+q.x));
   }
 };
}

export function snowRecords(parent,hill){
 const cells=[];
 for(const b of hill.columns)for(let i=0;i<b.full;i++){
   const frost=(b.c+3*b.r+i)%4;
   cells.push({b,i,k:1,frost,era:b.low+i,marks:[]});
 }
 for(const q of prints){
   const c=cells.find(c=>c.era===q.era&&Math.abs(q.x-c.b.x)<=W/2&&Math.abs(q.z-c.b.z)<=W/2);
   c?.marks.push(q);
 }
 const low=batch(parent,null),glimmer=moonDial(parent);
 let high,close=false,previous,seen=-1,nightBefore=false,resting=false,restMode;
 const quiet=matchMedia('(prefers-reduced-motion: reduce)');
 function draw(parts,id,colour,x,y,z,angle=0,w=1,h=1,d=1){
   const o=parts[id];
   pivot.set(x,y,z);scale.set(w,h,d);turn.setFromAxisAngle(up,angle);
   m.compose(pivot,turn,scale);
   o.setColorAt(o.count,dye.set(colour));o.setMatrixAt(o.count++,m);
 }
 function flush(parts){
   for(const o of parts){
     if(!o)continue;
     o.visible=o.count>0;
     if(o.visible){o.instanceMatrix.needsUpdate=true;o.instanceColor.needsUpdate=true}
   }
 }
 function layer(c){
   const {b,i,era,k,frost,drop}=c; // The four exposed faces are different.
   if(k<.015)return;
   const top=i===b.n-1,base=BASE+i*H+drop,wide=.7+k*.3,edge=b.r?0:Math.PI;
   const [body,mark]=inks[era];
   draw(previous,0,body,b.x,base,b.z,Math.PI*.5*frost,wide,k,wide);
   if(close){
     const n=(b.c*7+13*i+b.r*9)%11;
     if(top&&n%3!==1)draw(previous,1,0xe8fbff,b.x,base+.01,b.z,edge,wide*(.6+n*.035),k,wide);
     if(n%4===1)draw(previous,2,body,b.x+.023*(n-5),base+.025*(n-6),b.z,edge,wide*(.58+.036*n),k,wide);
   }
   if(!top||k<.88)return;
   for(const q of c.marks){
     const kind=q.kind==='boot'?3:q.kind==='wing'?4:5;
     draw(previous,kind,mark,q.x,base+H*k+.012,q.z,kind===3?q.a:0);
   }
 }
 let marks=[];
 function update(t,dt,rise,near,night,camera){
   const trail=night&&near<0&&hill.done;
   const dist=camera&&high?Math.hypot(camera.position.x-area.x,camera.position.z-area.z,camera.position.y-3)*lensDistance(camera):Infinity;
   const nearby=dist<(close?52:45),changed=close!==nearby||seen!==hill.seen.size||trail!==nightBefore;
   close=nearby;
   if(changed){
     marks=trail?hill.traces(true):[];
     nightBefore=trail;seen=hill.seen.size;
   }
   glimmer(t,marks,quiet.matches);
   const peel=near>=0&&near<14.65;
   const mode=peel?1:rise<4?2:0;
   if(!changed&&previous&&resting&&restMode===mode&&mode!==2&&revision===hill.revision)return;
   restMode=mode;revision=hill.revision;
   const parts=close?high:low;
   if(previous!==parts){
     if(previous)for(const o of previous)if(o)o.visible=false;
     previous=parts;
   }
   for(const o of parts)if(o)o.count=0;
   const both=smooth(1,3.1,rise),more=smooth(3.5,4,rise);
   const shake=!quiet.matches&&rise<4&&(rise>3.4||rise<3.1) ? .05*Math.sin(t*47):0;
   resting=true;
   for(const c of cells){
     const west=c.b.c<4;
     const on=c.i<c.b.n&&!(peel&&west&&c.i>0);
     c.drop=(both-1)*5.2+(west?(more-1)*H:0)+shake;
     // Start on the saved cut, never with a complete bank in front of the player.
     if(c.opened&&!quiet.matches)c.k=Math.max(0,Math.min(1,c.k+(on?dt*6:-dt*3.4)));
     else{c.k=on?1:0;c.opened=true}
     if(c.k!==Number(on))resting=false;
     layer(c);
   }
   for(const q of marks){
     const y=BASE+H+.036;
     if(q.era==='violet')draw(parts,4,0xba85ff,q.x,y,q.z,0,.71,1,.71);
     else for(const s of [-1,1])draw(parts,3,q.era==='red'?0xfb6758:0xf5ad44,q.x+.116*s,y,q.z+.1*s,q.era==='red' ? .43 : 2.97);
   }
   flush(parts);
 }
 let revision=-1;
 return {update,dress(kit){
   if(high||!shapes.every(name=>kit?.has(name)))return;
   high=batch(parent,kit);
 }};
}
