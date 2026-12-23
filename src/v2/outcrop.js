import * as T from 'three';
import {noise,palette,V} from './paint.js';
import {smooth} from './ground.js';
import {BASE,H,W,area,eras,prints,seat,knot,trail} from './layers.js';

// 줄무늬 눈언덕과 그 위의 자국, 그리고 시간의 지킴이. 규칙은 layers.js에만 있다.
// body·bit는 벽, top은 드러난 윗면, mark는 자국의 색이다.
const look={
 blue:{body:0x86cdee,bit:0x4d9fd2,top:0xa9dff6,mark:0x2f6f9f},
 yellow:{body:0xf7e3a4,bit:0xe0a93c,top:0xfcefc4,mark:0xa8762a},
 violet:{body:0xcdc0f0,bit:0x8e76cc,top:0xe0d7fa,mark:0x6c53ad},
 red:{body:0xe6a797,bit:0xb4574a,top:0xf0c0b3,mark:0x85352f},
 white:{body:0xf7fcff,bit:0xb9d9ea,top:0xffffff,mark:0x7fa6bd}
};
const CORD=0xa8452c,GOLD=0xffc45b;
const geometry={box:new T.BoxGeometry(),disc:new T.CylinderGeometry(.5,.5,1,14),rock:new T.DodecahedronGeometry(.5)};
const place=(x,y,z,w,h,d,ry=0,rx=0,rz=0)=>new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),V(w,h,d));
// 자리마다 정해진 어긋남. 맞닿은 기둥끼리 같은 값을 읽으므로 벽이 갈라지지 않는다.
const hash=(x,y,z)=>{const v=Math.sin(x*12.9898+y*78.233+z*37.719)*43758.5453;return v-Math.floor(v)};
const key=v=>Math.round(v*40)/40;

// 한 층짜리 눈덩이. 상자를 잘게 나눠 울퉁불퉁하게 밀고, 삼각형마다 색을 조금씩 달리한다.
function lump(cell,out,colors){
 const box=new T.BoxGeometry(W,H,W,4,4,4).toNonIndexed(),p=box.attributes.position,{b,i}=cell,{body,bit,top}=look[eras[cell.era]];
 const c=new T.Color(),deep=new T.Color(bit),plain=new T.Color(body),cap=new T.Color(top);
 for(let n=0;n<p.count;n+=3){
   let up=0,mid=0;
   for(let k=n;k<n+3;k++){
     const x=p.getX(k),y=p.getY(k)+H/2,z=p.getZ(k),u=key(b.x+x),v=key(i*H+y),w=key(b.z+z),rim=Math.max(Math.abs(x),Math.abs(z))>W/2-.01;
     up+=y>H-.01;mid+=y/H/3;
     p.setXYZ(k,x+(hash(u,v,w)-.5)*.17,y>H-.01?H-(rim?.05:.012*hash(w,u,v)):y+(hash(w,u,v)-.5)*.1,z+(hash(v,w,u)-.5)*.17);
   }
   // 층의 밑바닥에 그날의 가루가 짙게 가라앉는다.
   const q=hash(n,cell.era,b.x+b.z*7);
   if(up===3)c.copy(cap).lerp(plain,q*.35);
   else c.copy(plain).lerp(deep,Math.max(0,.62-mid*1.5)+(q>.8?.38:q*.16));
   for(let k=0;k<3;k++)c.toArray(colors,colors.length);
 }
 out.push(...p.array);
}

// 빨간 끈으로 묶은 소포. 제5장의 회상과 종장이 같은 것을 쓴다.
export function bundle(){
 const parcel=new T.Group(),pack=palette(parcel);
 pack.put('box',0xd9b88a,0,0,0,.72,.42,.56);
 for(const s of [-1,1])pack.put('box',CORD,s*.2,0,0,.07,.44,.58);
 pack.put('box',CORD,0,0,0,.74,.44,.07);pack.put('bud',CORD,0,.25,0,.2,.12,.2);
 pack.finishLandmark();parcel.children[0].material.emissive=new T.Color(0x8a6230);
 return parcel;
}
const roundDot=()=>{
 const c=Object.assign(document.createElement('canvas'),{width:32,height:32}),g=c.getContext('2d'),r=g.createRadialGradient(16,16,0,16,16,16);
 r.addColorStop(0,'#fff');r.addColorStop(.35,'#fff');r.addColorStop(1,'#fff0');g.fillStyle=r;g.fillRect(0,0,32,32);
 return new T.CanvasTexture(c);
};
// 별바다. 밤에만 뜬다.
export function starfield(parent,rng=noise(515)){
 const sky=new Float32Array(420*3);
 for(let i=0;i<420;i++){const a=rng()*Math.PI*2,y=.12+.88*rng(),r=Math.sqrt(1-y*y);sky.set([r*Math.cos(a)*190,y*190,r*Math.sin(a)*190],i*3)}
 const stars=new T.Points(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(sky,3)),new T.PointsMaterial({color:0xfff3cf,size:1.9,map:roundDot(),transparent:true,opacity:0,depthWrite:false,fog:false}));
 parent.add(stars);return stars;
}
export function outcrop(parent,hill){
 const root=new T.Group(),rng=noise(5150),pieces={box:[],disc:[],rock:[]},shape=[],paint=[];
 parent.add(root);root.visible=false;
 // 한 조각은 (기둥, 층)에 묶인다. 층이 녹으면 함께 줄고, 자국은 그 층이 맨 위로 드러났을 때만 보인다.
 const cells=[];
 for(const b of hill.columns)for(let i=0;i<b.full;i++){
   const cell={b,i,era:b.low+i,k:1,mark:0,parts:[],from:shape.length};
   lump(cell,shape,paint);cell.to=shape.length;cells.push(cell);
 }
 const rest0=Float32Array.from(shape),wall=new T.BufferGeometry();
 wall.setAttribute('position',new T.BufferAttribute(new Float32Array(shape),3));
 wall.setAttribute('color',new T.BufferAttribute(Float32Array.from(paint),3));
 const bank=new T.Mesh(wall,new T.MeshLambertMaterial({vertexColors:true,flatShading:true}));
 bank.castShadow=bank.receiveShadow=true;bank.frustumCulled=false;root.add(bank);
 const cellAt=q=>cells.find(c=>c.era===q.era&&Math.abs(q.x-c.b.x)<=W/2&&Math.abs(q.z-c.b.z)<=W/2);
 const add=(cell,shape,color,matrix,mark=false)=>{cell.parts.push({shape,n:pieces[shape].length,matrix,mark});pieces[shape].push(color)};
 // 바깥면에 드문드문 박힌 얼음덩이.
 for(const cell of cells){
   const {body,bit}=look[eras[cell.era]],{c,r}=cell.b,face=r?1:-1,tone=new T.Color(body).lerp(new T.Color(bit),.3).getHex();
   for(let j=0;j<2;j++)if(rng()<.62)add(cell,'rock',tone,place((rng()-.5)*1.3,.2+rng()*.55,face*(W/2-.05),.3+rng()*.5,.16+rng()*.26,.2+rng()*.14,(rng()-.5)*.5,0,(rng()-.5)*.6));
   for(const s of [-1,1])if((c===0||c===4)&&s<0||(c===3||c>=4)&&s>0)
     if(rng()<.7)add(cell,'rock',tone,place(s*(W/2-.05),.2+rng()*.55,(rng()-.5)*1.2,.2+rng()*.14,.16+rng()*.26,.3+rng()*.5));
 }
 const boot=(q,cell)=>{
   const [x,z]=[q.x-cell.b.x,q.z-cell.b.z],{mark}=look[eras[q.era]],s=Math.sin(q.a),c=Math.cos(q.a);
   add(cell,'disc',mark,place(x+s*.07,H+.012,z+c*.07,.2,.03,.3,q.a),true);
   add(cell,'disc',mark,place(x-s*.15,H+.012,z-c*.15,.16,.03,.16),true);
 };
 for(const q of prints){
   const cell=cellAt(q);
   if(!cell)continue;
   if(q.kind==='boot'){boot(q,cell);continue}
   const x=q.x-cell.b.x,z=q.z-cell.b.z,{mark,top}=look[eras[q.era]];
   // 눈밭에 내려앉은 나비 한 마리만 한 날개 자국. 머리는 걸어간 쪽을 향한다.
   if(q.kind==='wing'){
     for(const s of [-1,1])for(const [u,v,w,d,a] of [[-.13,.34,.44,.62,.5],[.24,.26,.32,.42,-.55]]){
       add(cell,'disc',mark,place(x+u,H+.01,z+s*v,w,.026,d,s*a),true);
       add(cell,'disc',top,place(x+u,H+.015,z+s*v*1.06,w*.5,.028,d*.52,s*a),true);
     }
     add(cell,'disc',mark,place(x+.03,H+.013,z,.62,.03,.1),true);
   }
   // 둥근 테두리 안의 모래시계. 시간의 문 위에 새겨진 무늬와 같다.
   else{
     add(cell,'disc',mark,place(x,H+.01,z,1.24,.026,1.24),true);
     add(cell,'disc',top,place(x,H+.016,z,1.02,.028,1.02),true);
     for(const s of [-1,1]){
       add(cell,'box',mark,place(x,H+.024,z+s*.25,.5,.03,.085),true);
       add(cell,'box',mark,place(x,H+.024,z,.085,.03,.68,s*.74),true);
     }
   }
 }
 const meshes=Object.fromEntries(Object.entries(pieces).map(([shape,colors])=>{
   const m=new T.InstancedMesh(geometry[shape],new T.MeshLambertMaterial({flatShading:shape==='rock'}),colors.length),tint=new T.Color();
   colors.forEach((c,i)=>m.setColorAt(i,tint.set(c)));
   m.castShadow=shape==='rock';m.receiveShadow=true;m.frustumCulled=false;root.add(m);return [shape,m];
 }));
 const origin=new T.Matrix4(),out=new T.Matrix4(),none=new T.Matrix4().makeScale(0,0,0);
 function lay(cell,drop){
   const {b,i,k,mark,from,to}=cell,wide=k?.7+.3*k:0,y=BASE+i*H+drop,a=wall.attributes.position.array;
   for(let n=from;n<to;n+=3){a[n]=b.x+rest0[n]*wide;a[n+1]=y+rest0[n+1]*k;a[n+2]=b.z+rest0[n+2]*wide}
   wall.attributes.position.needsUpdate=true;
   origin.makeScale(wide,Math.max(.001,k),wide).setPosition(b.x,y,b.z);
   for(const p of cell.parts){
     const on=p.mark?mark:k;
     meshes[p.shape].setMatrixAt(p.n,on<.02?none:out.multiplyMatrices(origin,p.matrix));
     meshes[p.shape].instanceMatrix.needsUpdate=true;
   }
 }

 // 언덕 밑동의 눈더미와 솟을 때 흩어지는 덩이.
 const skirt=palette(root);
 for(let i=0;i<46;i++){
   const side=i%2?1:-1,long=i<36,x=long?area.x-area.w/2+(i>>1)*area.w/17:area.x+side*(area.w/2+.1),z=long?area.z+side*(area.d/2+.12):area.z-1.3+(i-36)*.28;
   skirt.put('rock',i%3?0xf4fbff:0xd5eaf4,x,BASE+.02,z,.8+rng()*.4,.26+rng()*.2,.5+rng()*.3,0,rng()*3);
 }
 skirt.finishLandmark();
 const chunks=new T.InstancedMesh(geometry.rock,new T.MeshLambertMaterial({color:0xf6fcff}),46),dummy=new T.Object3D();
 chunks.frustumCulled=false;chunks.visible=false;parent.add(chunks);
 const flung=Array.from({length:46},()=>({x:area.x+(rng()-.5)*area.w,z:area.z+(rng()-.5)*(area.d+1),vx:(rng()-.5)*4.5,vz:(rng()-.35)*5,up:4+rng()*5,at:rng()*1.7,s:.25+rng()*.6}));

 // 앉은 돌.
 const rest=new T.Group(),{put,beam,finishLandmark}=palette(rest);
 put('pole',0x345452,0,seat.h/2,0,.86,seat.h,.86);
 for(const y of [.05,seat.h-.06])put('pole',GOLD,0,y,0,.93,.07,.93);
 put('pole',0x46706c,0,seat.h+.005,0,.76,.03,.76);
 for(const s of [-1,1]){put('box',0xffe7ae,0,seat.h+.03,s*.2,.4,.03,.065);put('box',0xffe7ae,0,seat.h+.03,0,.065,.03,.54,0,s*.74)}
 finishLandmark();rest.position.set(seat.x,BASE+H,seat.z);root.add(rest);

 // 소포에서 풀린 끈. 나비매듭 하나와 흐트러진 두 가닥.
 const cord=new T.Group(),twine=new T.MeshLambertMaterial({color:CORD});
 const strand=(points,closed)=>{const m=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(q=>V(...q)),closed),closed?40:26,.026,6,closed),twine);m.castShadow=true;cord.add(m)};
 strand([[0,.05,0],[.2,.13,-.16],[.36,.06,-.05],[.2,.03,.08],[0,.06,0],[-.2,.03,.08],[-.36,.06,-.05],[-.2,.13,-.16]],true);
 strand([[0,.05,0],[.1,.03,.2],[.3,.03,.26],[.42,.03,.44],[.62,.03,.4]]);strand([[0,.05,0],[-.13,.03,.17],[-.08,.03,.36],[-.3,.03,.46],[-.26,.03,.62]]);
 const tie=new T.Mesh(new T.SphereGeometry(.055,8,6),twine);tie.position.y=.07;cord.add(tie);root.add(cord);

 // 녹일 층의 테두리. 무엇이 녹는지 누르기 전에 보여 준다.
 const frame=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(W+.08,H+.04,W+.08)),new T.LineBasicMaterial({color:0x1d8fd0,transparent:true,opacity:.9}));
 const tint=new T.Mesh(new T.BoxGeometry(W+.07,H+.03,W+.07),new T.MeshBasicMaterial({color:0x4fc3ff,transparent:true,opacity:.2,depthWrite:false}));
 frame.add(tint);root.add(frame);

 // 시간의 지킴이. 사당 안의 거인과 같은 몸이지만, 그때는 아직 작았다.
 // 가장자리만 밝게 빛나는 몸. 속은 비쳐 보이고 겹친 덩어리는 가려진다.
 const light=new T.ShaderMaterial({uniforms:{glow:{value:0}},transparent:true,
  vertexShader:`varying vec3 n,v;varying float up;void main(){n=normalize(normalMatrix*normal);up=position.y;vec4 q=modelViewMatrix*vec4(position,1.);v=normalize(-q.xyz);gl_Position=projectionMatrix*q;}`,
  fragmentShader:`uniform float glow;varying vec3 n,v;varying float up;
   void main(){float rim=pow(1.-abs(dot(normalize(n),normalize(v))),1.6);
    gl_FragColor=vec4(mix(vec3(.95,.55,.14),vec3(1.,.93,.66),rim+.12*up),glow*(.5+.5*rim));
    #include <colorspace_fragment>
   }`});
 const spirit=new T.Group(),bodyArt=palette(spirit),B=bodyArt.put;
 // 무릎 위에 두 손을 얹고 앉은 긴 옷과 뾰족한 두건.
 for(const s of [-1,1]){
   B('crown',0,s*.36,.62,.5,.56,.5,.72);B('taper',0,s*.36,.24,.62,.6,.8,.5);
   B('taper',0,s*.72,1.3,.06,.44,.86,.46,-.12,0,s*.3);B('taper',0,s*.7,.86,.38,.34,.7,.34,1.05,0,-s*.24);B('bud',0,s*.42,.92,.72,.3,.2,.32);
 }
 B('taper',0,0,1.14,-.06,1.36,1.6,1.06);B('crown',0,0,1.72,-.02,1.72,.42,1.06);
 B('crown',0,0,2.34,-.1,1.04,1.18,.94);B('cone',0,0,3.0,-.16,.66,.62,.6,-.14);
 bodyArt.finishLandmark();spirit.children[0].material=light;spirit.children[0].castShadow=spirit.children[0].receiveShadow=false;
 // 두건 속은 별이 뜬 밤이다. 그 안에서 눈 둘이 뜬다.
 const plain=color=>new T.MeshBasicMaterial({color,transparent:true,opacity:0});
 const night=plain(0x141a3a),gilt=plain(0xf2b84b),dots=plain(0xfff3cf);
 const face=new T.Mesh(new T.SphereGeometry(.5,18,12),night);face.scale.set(.72,.94,.36);face.position.set(0,2.32,.27);spirit.add(face);
 const brim=new T.Mesh(new T.TorusGeometry(.5,.045,6,28),gilt);brim.scale.set(.76,.99,1);brim.position.set(0,2.32,.31);spirit.add(brim);
 const halo=new T.Mesh(new T.TorusGeometry(1,.028,6,44),gilt);halo.position.set(0,2.4,-.46);spirit.add(halo);
 const twinkle=new T.InstancedMesh(new T.OctahedronGeometry(.5),dots,22);
 for(let i=0;i<22;i++){const a=rng()*6.283,r=.4*Math.sqrt(rng()),x=Math.cos(a)*r*.8,y=Math.sin(a)*r*1.1;
   dummy.rotation.set(0,0,0);dummy.position.set(x,2.32+y,.29+.17*Math.sqrt(Math.max(0,1-(x/.36)**2-(y/.47)**2)));dummy.scale.setScalar(.016+.02*rng());dummy.updateMatrix();twinkle.setMatrixAt(i,dummy.matrix)}
 spirit.add(twinkle);
 const eyes=[-1,1].map(s=>{const m=new T.Mesh(geometry.box,new T.MeshBasicMaterial({color:0xffd76a}));m.position.set(s*.16,2.36,.47);spirit.add(m);return m});
 spirit.position.set(seat.x,BASE+H+seat.h-.28,seat.z);spirit.visible=false;parent.add(spirit);

 // 별바다로 떠나는 소포.
 const parcel=bundle();parcel.visible=false;parcel.scale.setScalar(1.7);parent.add(parcel);
 const TRAIL=70,dust=new T.InstancedMesh(new T.OctahedronGeometry(.5),new T.MeshBasicMaterial({color:0xffdf8a,transparent:true,opacity:.85,depthWrite:false}),TRAIL);
 dust.frustumCulled=false;dust.visible=false;parent.add(dust);
 const route=u=>V(seat.x+1.1*Math.sin(u*5)+3*u,BASE+2+15*u*u+3*u,seat.z+1.4-5*u);

 const stars=starfield(parent,rng);

 // 끝난 뒤 새로 쌓인 눈 위에 찍힌 내 발자국.
 const mine=new T.Group(),step=palette(mine);
 for(let i=0;i<15;i++){
   const s=i%2?1:-1,x=trail.x-3.2+i*.46,z=trail.z+.35*Math.sin(i*.4),a=Math.PI/2-.3*Math.cos(i*.4);
   step.put('pole',0x8fb9cf,x+Math.sin(a)*.07-Math.cos(a)*s*.15,.02,z+Math.cos(a)*.07+Math.sin(a)*s*.15,.21,.03,.32,0,a);
   step.put('pole',0x8fb9cf,x-Math.sin(a)*.16-Math.cos(a)*s*.15,.02,z-Math.cos(a)*.16+Math.sin(a)*s*.15,.17,.03,.17);
 }
 step.finishLandmark();mine.position.y=BASE;mine.visible=false;parent.add(mine);


 return {update(t,dt,film,target,hush){
   const rise=film?.id==='heave'?film.t:99,near=film?.id==='seat'?film.t:-1;
   root.visible=hill.up&&rise>.9;
   chunks.visible=film?.id==='heave'&&film.t<4.6;
   mine.visible=hill.up&&hill.done&&(near<0||near>14.4);
   spirit.visible=near>.5&&near<15;parcel.visible=dust.visible=near>7&&near<11.4;
   stars.visible=hush>.02;stars.material.opacity=hush*(.86+.08*Math.sin(t*1.3));
   if(chunks.visible){
     flung.forEach((q,i)=>{
       const u=film.t-1-q.at,y=BASE+q.up*u-5.2*u*u,s=u<0||y<BASE-.4?0:q.s;
       dummy.position.set(q.x+q.vx*u,y,q.z+q.vz*u);dummy.rotation.set(u*3,q.x,u*2);dummy.scale.setScalar(s);dummy.updateMatrix();chunks.setMatrixAt(i,dummy.matrix);
     });
     chunks.instanceMatrix.needsUpdate=true;
   }
   if(!root.visible)return;
   // 두 쪽이 함께 솟다가 서쪽이 한 번 더 밀려 올라와 줄이 어긋난다.
   const both=smooth(1,3.1,rise),more=smooth(3.5,4,rise),shake=rise<4?.05*Math.sin(t*47)*(rise>3.4||rise<3.1?1:0):0;
   for(const cell of cells){
     const on=cell.i<cell.b.n,open=on&&cell.i===cell.b.n-1;
     const drop=(both-1)*5.2+(cell.b.c<4?(more-1)*H:0)+shake,k=Math.max(0,Math.min(1,cell.k+(on?dt*6:-dt*3.4))),mark=open?1:0;
     if(k===cell.k&&mark===cell.mark&&drop===cell.drop)continue;
     Object.assign(cell,{k,mark,drop});lay(cell,drop);
   }
   rest.visible=hill.bare;
   cord.visible=hill.string!==1&&rise>4;
   if(hill.string===2)cord.position.set(seat.x,BASE+H+seat.h+.03,seat.z);
   else cord.position.set(knot.x,hill.knotY+.03,knot.z);
   frame.visible=!!target&&!film;
   if(target){frame.position.set(target.x,target.h-H/2,target.z);frame.material.opacity=.7+.3*Math.sin(t*4);tint.material.opacity=.2+.08*Math.sin(t*4)}
   if(near<0)return;
   const glow=smooth(.5,2.2,near)*smooth(15,14,near),wake=smooth(1.5,2.7,near);
   light.uniforms.glow.value=glow*(.95+.05*Math.sin(t*1.7));
   night.opacity=.94*glow;gilt.opacity=dots.opacity=glow;
   for(const e of eyes){e.scale.set(.17,.075*wake+.001,.05);e.visible=glow>.5}
   if(!parcel.visible)return;
   const u=smooth(7,11.4,near)*.6+(near-7)/4.4*.4;
   parcel.position.copy(route(u));parcel.rotation.set(.16*Math.sin(t*2),t*.9,.12*Math.sin(t*1.6));
   for(let i=0;i<TRAIL;i++){
     const v=u-i*.0062;
     dummy.position.copy(route(Math.max(0,v))).add(aimless(i));dummy.rotation.set(i,t*2+i,0);
     dummy.scale.setScalar(v<0?0:.24*(1-i/TRAIL)*(.6+.4*Math.sin(t*9+i*2)));dummy.updateMatrix();dust.setMatrixAt(i,dummy.matrix);
   }
   dust.instanceMatrix.needsUpdate=true;
 }};
}
const drift=V(),aimless=i=>drift.set(.3*Math.sin(i*2.4)*(i/40),-.25*(i/40),.3*Math.cos(i*3.1)*(i/40));
