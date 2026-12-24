import * as T from 'three';
import {V,noise,palette,pennant} from './paint.js';

const bark=0x64382c,wood=0x975332,honey=0xe29b54,brass=0xf3af38;
const rope=0xffcf83,cream=0xffefbf,teal=0x287471,iron=0x384952;
const orange=0xff7e16,red=0xe54b22,deck=1.76;

// Bake the curved planking and stitched fabric into one mesh per moving group.
function canvas(parent){
 const points=[],colors=[],ink=new T.Color();
 function face(c,a,b,d,e){
   ink.setHex(c);
   for(const p of e?[a,b,d,a,d,e]:[a,b,d]){
     points.push(p.x,p.y,p.z);
     colors.push(ink.r,ink.g,ink.b);
   }
 }
 function finish(){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(points,3));
   g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
   g.computeVertexNormals();
   const m=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
   m.castShadow=m.receiveShadow=true;
   parent.add(m);
 }
 return {face,finish};
}

function workshop(parent){
 const {face,finish}=canvas(parent),p=palette(parent);
 function line(a,b,sag,flags=false){
   const n=flags?9:6;
   let prev=a;
   for(let i=1;i<=n;i++){
     const f=i/n,next=a.clone().lerp(b,f);
     next.y-=4*sag*f*(1-f);
     p.beam(rope,prev,next,flags?.035:.075);
     if(flags){
       const tip=prev.clone().lerp(next,.54).add(V(.23,-.57-.09*Math.sin(i),.13));
       face([orange,cream,red,brass,teal][i%5],prev.clone().lerp(next,.08),tip,next.clone().lerp(prev,.08));
     }
     prev=next;
   }
 }
 return {face,line,beam:p.beam,put:p.put,finish(){finish();p.finish()}};
}

export const DECK={x:-7.05,y:1.84,z:93.75};
// 별들판을 오가는 배. 돛에 별가루가 차면 물을 떠나 난다. [나루에서 떨어진 거리, 뱃머리 방향, 떠오른 높이]
const rise=k=>{k=Math.max(0,Math.min(1,k));return k*k*(3-2*k)};
export const course={cross:t=>[24+7*t,Math.PI,8*rise((t-.3)/3.4)],home:t=>[52-7*t,0,8*rise((4.6-t)/3.4)]};
// 카메라가 들어가면 화면을 덮는 돛의 자리
export const canvasAt=(x,z,y)=>Math.abs(x-BOAT.x)<2.7&&z>BOAT.z-2.2&&z<BOAT.z+1.6&&y>2.3&&y<10;
// 갑판 앞쪽. 여기 서면 배를 띄울 수 있다.
export const helm=p=>Math.abs(p.x-BOAT.x)<1.7&&p.z>BOAT.z-5&&p.z<BOAT.z-.6&&p.y>1.5;
export function aboard(id,t){
 const [off,turn,lift]=course[id](t),s=Math.cos(turn);
 return {x:BOAT.x+s*(DECK.x-BOAT.x),y:DECK.y+lift,z:BOAT.z+off+s*(DECK.z-BOAT.z),face:Math.PI-turn};
}

export function buildHarbour(scene){
 const pier=new T.Group();
 pier.name='별돛나루';
 scene.add(pier);
 const {put,beam,line,finish}=workshop(pier);
 const box=(...a)=>put('box',...a);
 const post=(c,x,y,z,w,h)=>put('pole',c,x,y,z,w,h,w);
 const rand=noise(411),pick=arr=>arr[Math.floor(rand()*arr.length)];
 const blocks=[];
 const solid=(x,z,w,d,h)=>blocks.push({x,z,w,d,h});
 box(bark,0,1.48,94,9.95,.32,17.96);
 for(let j=0;j<36;j++){
   const z=85.25+j*.5;
   for(let a=-5;a<5;){
     let b=a+3+rand()*2;
     if(b>3.3)b=5;
     const c=pick([0xd69a5f,0xe5a969,0xdba267,0xca905a,0xe0a66e]);
     box(c,(a+b)/2,1.685,z,b-a-.019,.15,.484);
     for(const x of [a+.113,b-.113])post(wood,x,1.758,z,.056,.008);
     for(let i=0;i<2;i++){
       const w=(b-a)*(.1+.38*rand());
       box(new T.Color(c).multiplyScalar(i?.87:1.13),a+.16+w/2+rand()*(b-a-w-.32),
         1.759,z+rand()*.37-.185,w,.004,.014+rand()*.021);
     }
     a=b;
   }
 }

 function lamp(x,y,z){
   post(iron,x,y-.28,z,.47,.13);
   post(brass,x,y-.2,z,.41,.08);
   post(0xffed97,x,y,z,.37,.39);
   for(const s of [-1,1])for(const t of [-1,1])post(wood,x+.135*s,y,z+.135*t,.043,.41);
   post(brass,x,y+.2,z,.48,.076);
   put('cone',teal,x,y+.34,z,.62,.28,.62);
   put('rock',brass,x,y+.5,z,.16,.17,.16);
 }
 for(const s of [-1,1]){
   const x=4.8*s;
   box(wood,x,1.19,94,.39,.42,18);
   for(let i=0;i<=6;i++){
     const z=85.4+2.86*i;
     post(wood,x,.91,z,.48,3.7);
     post(honey,x,2.76,z,.44,.045);
     post(bark,x,.3,z,.51,1.2);
     for(let k=0;k<3;k++)post(rope,x,2.26+k*.093,z,.53,.081);
     if(i>0&&i!==(s<0?3:5))line(V(x,2.36,z-2.86),V(x,2.36,z),.39);
     solid(x,z,.48,.48,i===6?3.69:2.79);
     if(i===6)lamp(x,3.12,z);
   }
   // 난간은 배로 건너는 널판 자리만 비운다. 오른쪽은 우주 범선이라 밧줄만 걷었다.
   if(s>0)solid(x,94,.1,17.2,2.36);
   else{solid(x,88.6,.1,5.9,2.36);solid(x,98.3,.1,8.6,2.36)}
   for(const z of [85.4,102.56]){
     for(const u of [0,2.4])post(bark,u*s,.19,z,.44,2.5);
     beam(wood,V(x,.05,z),V(x-s*1.65,1.34,z),.21);
   }
   const u=s*3.8,z=s>0?89:87.6;
   post(wood,u,3.55,z,.23,3.6);
   post(teal,u,2.3,z,.29,1.08);
   for(const y of [2.75,4.84,5.29])post(brass,u,y,z,.34,.109);
   lamp(u,5.66,z);
   solid(u,z,.36,.36,6.23);
   post(wood,x,4.05,96.84,.18,3.6);
   post(brass,x,5.83,96.84,.26,.17);
   solid(x,96.84,.2,.2,5.92);
   line(V(u,5.1,z),V(x,5.69,96.84),.95,true);
 }
 function barrel(x,z){
   solid(x,z,1,1,deck+1.2);
   for(const s of [-1,1]){
     put('taper',0xb46a37,x,deck+.6+s*.3,z,1.07,.6,1.07,s>0?0:Math.PI);
     for(const h of [.22,.51])post(iron,x,deck+.6+s*h,z,1.1-h*.49,.087);
   }
   post(honey,x,deck+1.2,z,.73,.025);
   for(let j=-1;j<=1;j++)post(rope,x,deck+.6+.068*j,z,1.09,.054);
 }
 function crate(x,z,count=1){
   solid(x,z,1.1,1.1,deck+1.08*count);
   for(let i=0;i<count;i++)crateModel(x,z,deck+1.08*i);
 }
 function crateModel(x,z,y){
   box(wood,x,y+.54,z,1,1,1);
   for(const s of [-1,1]){
     box(honey,x,y+.54+s*.455,z,1.08,.14,1.08);
     box(honey,x+s*.45,y+.54,z,.13,.85,1.06);
     box(honey,x,y+.54,z+s*.506,1.16,.14,.05,0,0,.785);
     box(honey,x+s*.506,y+.54,z,.05,.14,1.16,.785);
   }
   box(cream,x-.15,y+.64,z+.54,.32,.22,.025,0,0,.11);
   put('rock',red,x-.13,y+.61,z+.56,.1,.105,.05);
 }
 function bouquet(x,z){
   solid(x,z,.82,.82,deck+.8);
   put('taper',teal,x,deck+.25,z,.81,.5,.81,Math.PI);
   post(brass,x,deck+.48,z,.84,.075);
   for(let i=0;i<12;i++){
     const a=i*2.4,u=x+.32*Math.cos(a),v=z+.32*Math.sin(a);
     put('rock',pick([0x86bb37,0x489348,0xacc941]),u,deck+.64,v,.56,.43,.51);
     const y=deck+.83+.27*rand(),c=pick([cream,0xff6761,brass]);
     for(let j=0;j<5;j++)put('rock',c,u+.093*Math.cos(j*1.257),y+.08*Math.sin(j*1.257),v,.16,.15,.14);
     put('rock',orange,u,y,v+.058,.126,.12,.106);
   }
 }
 crate(-3.4,89.1,2);
 barrel(-3.87,90.38);bouquet(-3.8,98.2);
 barrel(3.35,90.25);crate(3.86,91.48);bouquet(3.26,92.48);
 crate(3.39,99.8);barrel(3.67,101.13);bouquet(-3.77,100.9);
 finish();
 // 갑판은 딛고 설 수 있다. 물 위에서는 뱃전에 막힌다.
 const B=BOAT,at=(x,z,w,d,h)=>solid(B.x+x,B.z+z,w,d,h),step=(x,z,w,d,h)=>blocks.push({x:B.x+x,z:B.z+z,w,d,h,step:true});
 at(0,0,3.7,10.4,1.2);
 step(0,-.6,3.1,7.3,DECK.y);step(0,-4.55,1.6,.9,DECK.y+.16);
 step(2.08,-3.9,1.75,.62,DECK.y-.02);
 at(1.96,.2,.1,7.1,2.6);at(-1.96,-.6,.1,7.6,2.6);at(.95,-5.25,1.5,.1,2.7);at(-.95,-5.05,1.4,.1,2.7);
 at(0,-.35,3.4,.9,2.76);
 const update=mailBoat(scene);
 return {blocks,update};
}

const BOAT={x:-7.43,z:96.45};
export function mailBoat(scene,at=BOAT){
 const boat=new T.Group();
 boat.name='별돛 우편배';
 scene.add(boat);
 boat.position.set(at.x,0,at.z);
 const {face,put,beam,line,finish}=workshop(boat),waves=[];
 // Keel to gunwale. Width and sheer are interpolated independently at each station.
 const stations=[[-5.72,.02,.77],[-4.73,1.06,.35],[-3.47,1.72,.14],[-2,1.97,.03],
   [0,2,0],[2.8,1.94,.1],[4.52,1.58,.35],[5.2,1.25,.47]];
 const bands=[[-.66,.5,bark],[.23,.82,wood],[.64,.93,honey],[.77,.95,cream],
   [1.52,1,teal],[1.69,1.01,brass],[1.79,1.02]];
 const hull=(s,i,k)=>{
   const [z,w,lift]=stations[i],[y,r]=bands[k];
   return V(s*w*r,y+lift*r,z);
 };
 for(let i=0;i<stations.length;i++){
   for(let k=0;k<6;k++){
     const c=bands[k][2];
     if(i===0||i===stations.length-1)face(c,hull(-1,i,k),hull(1,i,k),hull(1,i,k+1),hull(-1,i,k+1));
     if(i)for(const s of [-1,1])face(c,hull(s,i-1,k),hull(s,i,k),hull(s,i,k+1),hull(s,i-1,k+1));
   }
   if(!i)continue;
   face(honey,hull(-1,i-1,6),hull(-1,i,6),hull(1,i,6),hull(1,i-1,6));
   for(const s of [-1,1]){
     beam(wood,hull(s,i-1,6),hull(s,i,6),.14);
     const p=hull(s,i,3).lerp(hull(s,i,4),.5);
     if(i>1&&i<7){
       put('pole',brass,p.x,p.y,p.z,.51,.13,.51,0,0,Math.PI/2);
       put('pole',iron,p.x+s*.04,p.y,p.z,.35,.14,.35,0,0,Math.PI/2);
     }
   }
 }
 put('box',wood,0,2.47,3.51,2.45,1.18,2.27);
 put('box',teal,0,3.11,3.51,2.8,.19,2.64);
 for(const s of [-1,1])for(const z of [2.91,3.53,4.15]){
   put('box',brass,1.23*s,2.62,z,.07,.57,.51);
   put('box',iron,1.27*s,2.62,z,.06,.45,.39);
 }
 beam(wood,V(0,2,-4.3),V(0,3,-6.71),.17);
 for(const [z,top,w] of [[.75,10.2,5.7],[-4.22,7.84,4.48]]){
   put('pole',wood,0,(top+1.76)/2,z,.22,top-1.68,.22);
   put('rock',brass,0,top,z,.37,.38,.37);
   waves.push(pennant(boat,0,top-.12,z,2.24,orange));
   const sail=(u,v)=>V(
     (u-.5)*w*(1-.25*v)+.24,
     2.94+(top-3.98)*v+.21*u,
     z-.27-(u-.5)*w*.58-1.07*Math.sin(Math.PI*v)*(.82+.18*Math.cos(6.28*u)));
   for(let i=0;i<10;i++)for(let j=0;j<12;j++){
     const u=i/10,v=j/12;
     const c=j===0||j===11?cream:j===1?brass:i%2?orange:0xff921c;
     face(c,sail(u,v),sail(u+.1,v),sail(u+.1,v+1/12),sail(u,v+1/12));
   }
   for(const v of [0,1]){
     beam(wood,sail(-.04,v),sail(1.04,v),.126);
     beam(brass,V(0,sail(.5,v).y,z),sail(.5,v),.16);
   }
   for(const s of [-1,1])line(V(0,top-.84,z),V(s*1.61,1.89,z+.86),.05);
 }
 // 뱃전 밧줄. 널판 자리(z -3.9)만 비운다.
 for(const s of [-1,1]){
   let last=null;
   for(const z of [-4.75,-3.35,-1.9,-.4]){
     const p=V(s*(z<-4?1.18:z<-3?1.72:1.9),2.42,z);
     put('pole',wood,p.x,2.12,z,.13,.72,.13);put('rock',brass,p.x,2.52,z,.19,.17,.19);
     if(last&&!(s>0&&z===-3.35))line(last,p,.12);
     last=p;
   }
 }
 // 돛대 앞에 묶어 둔 짐
 for(const [x,w,c] of [[-1.12,1,wood],[0,1.1,0x9b5a35],[1.12,1,wood]]){
   put('box',c,x,2.27,-.35,w,.94,.86);
   for(const y of [1.92,2.66])put('box',honey,x,y,-.35,w+.07,.12,.94);
   put('box',cream,x,2.3,-.8,.32,.24,.03);
 }
 line(V(0,7.1,-4.22),V(0,3,-6.71),.08);
 line(V(0,9.55,.75),V(0,2.3,5.12),.28,true);
 finish();
 // 널판은 배가 멎은 뒤에 걸친다.
 const plank=new T.Group();plank.name='널판';scene.add(plank);
 {
   const p=palette(plank);
   for(let i=0;i<7;i++)p.put('box',i%2?0xd69a5f:0xc58a52,-1.33+i*.33,0,0,.31,.075,.86);
   for(const s of [-1,1]){p.put('box',wood,-.34,-.07,s*.34,2.4,.1,.09);p.put('box',brass,-.34,.03,s*.44,2.4,.06,.05)}
   p.finishLandmark();
 }
 // 나는 동안 고물 뒤로 흐르는 별가루
 const dust=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xffe9a0,transparent:true,opacity:.92,depthWrite:false}),90),speck=new T.Matrix4();
 const rand=noise(77),grains=Array.from({length:90},()=>[rand(),rand(),rand()]);
 dust.name='별가루';dust.frustumCulled=false;dust.visible=false;boat.add(dust);
 const fly=t=>{
   for(let i=0;i<90;i++){
     const [a,b,c]=grains[i],age=(t*.42+a)%1,r=(.3+1.5*b)*(.6+age*1.7),s=.16*(1-age)*(.5+c);
     speck.makeScale(s,s*1.5,s).setPosition(r*Math.cos(c*50),.2+.75*r*Math.sin(c*50)-age*2.6,4.4+age*17);dust.setMatrixAt(i,speck);
   }
   dust.instanceMatrix.needsUpdate=true;
 };
 return (t,sail=null)=>{
   const off=sail?.[0]??0;
   const lift=sail?.[2]??0;dust.visible=lift>.4;if(dust.visible)fly(t);
   boat.position.z=at.z+off;boat.rotation.y=sail?.[1]??0;
   plank.position.set(at.x+2.42,1.78,at.z-3.9);plank.visible=!sail;
   boat.position.y=lift+(off>1?.11:.035)*Math.sin(t*1.45);
   boat.rotation.z=.016*Math.sin(t*1.19+.53);
   boat.rotation.x=.009*Math.sin(t*1.41);
   for(const wave of waves)wave(t);
 };
}
