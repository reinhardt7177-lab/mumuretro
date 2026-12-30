import * as T from 'three';
import {noise,palette,V} from './paint.js';
import {smooth} from './ground.js';
import {packet,prop} from './postalArt.js';
import {rubbing} from './rubbing.js';
import {snowRecords} from './snowRecords.js';
import {BASE,H,W,area,seat,knot,trail,firstDispatch,throughSnow} from './layers.js';

// The layers module owns walkability. Snow records owns the visible surfaces.
const CORD=0xa8452c,GOLD=0xffc45b;
const geometry={box:new T.BoxGeometry(),disc:new T.CylinderGeometry(.5,.5,1,14),rock:new T.DodecahedronGeometry(.5)};

// 소품을 받지 못한 때에도 두 소포의 색은 구분한다.
export function bundle(dawn=false){
 const thread=dawn?0xfffdf1:CORD;
 const parcel=new T.Group(),pack=palette(parcel);
 pack.put('box',0xd9b88a,0,0,0,.72,.42,.56);
 for(const s of [-1,1])pack.put('box',thread,s*.2,0,0,.07,.44,.58);
 pack.put('box',thread,0,0,0,.74,.44,.07);pack.put('bud',thread,0,.25,0,.2,.12,.2);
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
 const root=new T.Group(),rng=noise(5150),bank=snowRecords(root,hill),leaf=rubbing(root,hill);
 let remembered,crown;
 parent.add(root);root.visible=false;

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
 let book,ash;
 const cursor=new T.Vector3(),route=u=>throughSnow(u,cursor);
 function cinders(){
   const m=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xff8458}),48);
   m.frustumCulled=false;m.visible=false;m.name='떠나던 날의 붉은 재';parent.add(m);
   return m;
 }

 const stars=starfield(parent,rng);

 // 끝난 뒤 새로 쌓인 눈 위에 찍힌 내 발자국.
 const mine=new T.Group(),step=palette(mine);
 for(let i=0;i<15;i++){
   const s=i%2?1:-1,x=trail.x-3.2+i*.46,z=trail.z+.35*Math.sin(i*.4),a=Math.PI/2-.3*Math.cos(i*.4);
   step.put('pole',0x8fb9cf,x+Math.sin(a)*.07-Math.cos(a)*s*.15,.02,z+Math.cos(a)*.07+Math.sin(a)*s*.15,.21,.03,.32,0,a);
   step.put('pole',0x8fb9cf,x-Math.sin(a)*.16-Math.cos(a)*s*.15,.02,z-Math.cos(a)*.16+Math.sin(a)*s*.15,.17,.03,.17);
 }
 step.finishLandmark();mine.position.y=BASE;mine.visible=false;parent.add(mine);


 return {dressSnow(kit){bank.dress(kit);leaf.dress(kit)},furnish(kit){
   const stool=prop(kit,'FirstSnowSeat');
   if(stool){
     rest.children[0].visible=false;rest.add(stool);stool.castShadow=stool.receiveShadow=true;stool.layers.enable(3);
   }
   crown=prop(kit,'HourCrown','lamp');
   if(crown){
     halo.visible=false;crown.visible=false;crown.position.set(0,2.43,-.66);
     spirit.add(crown);
   }
 },remember(figure){
   if(!figure||remembered)return;
   remembered=figure;
   for(const o of spirit.children)if(o!==halo)o.visible=false;
   figure.scale.setScalar(1.49);
   figure.position.set(0,.26,0);
   spirit.rotation.y=-.41;
   halo.position.set(0,2.44,-.58);
   spirit.add(figure);
   return spirit;
 },dress(kit){
   const old=packet(kit,false,'sky'),bow=prop(kit,'RedLoops');
   if(!old||!bow||cord.getObjectByName('RedLoops'))return;
   for(const o of cord.children)o.visible=false;
   bow.scale.multiplyScalar(1.36);cord.add(bow);
   parcel.children[0].visible=false;
   old.position.y=-.23;parcel.add(old);parcel.scale.setScalar(1.18);
   book=prop(kit,'WeatheredJournal','sky');
   if(book){
     book.visible=false;book.scale.multiplyScalar(1.62);book.position.copy(route(0));
     parent.add(book);ash=cinders();
   }
 },update(t,dt,film,target,hush,nightfall,camera,speaker,quiet){
   const rise=film?.id==='heave'?film.t:99,near=film?.id==='seat'?film.t:-1;
   root.visible=hill.up&&rise>.9;
   chunks.visible=film?.id==='heave'&&film.t<4.6;
   mine.visible=hill.up&&hill.done&&(near<0||near>14.4);
   spirit.visible=near>.5&&near<15;
   parcel.visible=dust.visible=near>=7.16&&near<11.4;
   if(book){
     book.visible=near>=3.6&&near<7.16;
     ash.visible=near>=3.6&&near<7.1;
     if(book.visible){
       book.position.y=route(0).y+.063*Math.sin((near-3.6)*1.76);
       book.rotation.set(.58,-.47+.157*(near-3.6),.18);
       for(let i=0;i<ash.count;i++){
         const phase=(i*.618+(near-3.6)*.31)%1;
         dummy.position.set(book.position.x+1.82*Math.sin(i*2.4+phase*.61),
           book.position.y+1.76-3*phase,book.position.z+1.31*Math.cos(i*5.5+phase*.82));
         dummy.rotation.set(i,near*1.33+i,near*.84);
         const width=(.012+.006*(i%3))*Math.sin(Math.PI*phase);
         dummy.scale.set(width,width*.46,width*.86);dummy.updateMatrix();ash.setMatrixAt(i,dummy.matrix);
       }
       ash.instanceMatrix.needsUpdate=true;
     }
   }
   stars.visible=hush>.02;stars.material.opacity=hush*(.86+.08*Math.sin(t*1.3));
   if(chunks.visible){
     flung.forEach((q,i)=>{
       const u=film.t-1-q.at,y=BASE+q.up*u-5.2*u*u,s=u<0||y<BASE-.4?0:q.s;
       dummy.position.set(q.x+q.vx*u,y,q.z+q.vz*u);dummy.rotation.set(u*3,q.x,u*2);dummy.scale.setScalar(s);dummy.updateMatrix();chunks.setMatrixAt(i,dummy.matrix);
     });
     chunks.instanceMatrix.needsUpdate=true;
   }
   if(!root.visible)return;
   bank.update(t,dt,rise,near,nightfall,camera);
   leaf.update(t,!film,speaker,camera,quiet);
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
   if(crown){
     crown.visible=glow>.02;crown.scale.setScalar((.22+.91*smooth(0,.89,glow))/4096);
     crown.rotation.z=-near*.123;
   }
   if(remembered){
     const u=remembered.material.uniforms;
     u.stamp.value=.62+.38*wake;u.veil.value=glow;
     remembered.position.y=.29+.042*Math.sin(t*1.55);
     remembered.rotation.y=.06*Math.sin((near-2)*.63);
   }else for(const e of eyes){e.scale.set(.17,.075*wake+.001,.05);e.visible=glow>.5}
   if(!parcel.visible)return;
   const u=firstDispatch(near);
   parcel.position.copy(route(u));parcel.rotation.set(.33+.32*u,-.43+.87*u,.083*Math.sin(t*1.6));
   for(let i=0;i<TRAIL;i++){
     const v=u-i*.0062;
     dummy.position.copy(route(Math.max(0,v))).add(aimless(i));dummy.rotation.set(i,t*2+i,0);
     dummy.scale.setScalar(v<0?0:.24*(1-i/TRAIL)*(.6+.4*Math.sin(t*9+i*2)));dummy.updateMatrix();dust.setMatrixAt(i,dummy.matrix);
   }
   dust.instanceMatrix.needsUpdate=true;
 }};
}
const drift=V(),aimless=i=>drift.set(.3*Math.sin(i*2.4)*(i/40),-.25*(i/40),.3*Math.cos(i*3.1)*(i/40));
