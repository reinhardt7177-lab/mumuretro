import * as T from 'three';
import {noise,palette,pennant,V} from './paint.js';
import {ground,smooth} from './ground.js';
import {gates} from '../core/Journey.js';
import {sites,order,lever,marks,dial,lode,bell,iron,shiny,vents,stack,forge,cells,gate,steps,shade,TOP} from './stir.js';
import {reveal,nearInstrument,digSite,banks} from './afterglow.js';
import {warmInstrument,whenReady,swap,setPiece,retire,reactivePaint} from './awakened.js';

// 깨어난 다섯 자리를 그린다. 규칙은 stir.js에만 있고 여기는 그 상태를 옮길 뿐이다.
const GOLD=0xffc45b,TEAL=0x345452,IVORY=0xffe7ae;
const ink=Object.fromEntries(gates.map(g=>[g.id,g.color]));
// Keep the lattice math integer-valued and below the single-precision
// exact limit. A large multiplier on sin(dot(...)) amplified tiny GPU
// rounding differences into sharp horizontal breaks on moving lava.
const NOISE=`float rand(vec2 p){
   vec2 a=mod(p,251.);
   float q=a.x*(17.*a.x+31.*a.y+53.)+a.y*(53.*a.y+47.);
   return fract(q*(1./251.));
 }
 float noise(vec2 p){vec2 f=fract(p);f=f*f*(3.-2.*f);vec2 a=floor(p);
  return mix(mix(rand(a),rand(a+vec2(1.,0.)),f.x),mix(rand(a+vec2(0.,1.)),rand(a+1.),f.x),f.y);}`;

// 김과 연기. 자리는 모두 셰이더가 정하므로 매 프레임 할 일이 없다.
function plume(parent,x,y,z,count,color,wide=.5){
 const seed=new Float32Array(count),geo=new T.BufferGeometry();
 for(let i=0;i<count;i++)seed[i]=i/count;
 geo.setAttribute('position',new T.BufferAttribute(new Float32Array(count*3),3));
 geo.setAttribute('seed',new T.BufferAttribute(seed,1));
 geo.boundingSphere=new T.Sphere(V(0,6,0),9);
 const u={time:{value:0},force:{value:0},reach:{value:TOP},wide:{value:wide},tint:{value:new T.Color(color)},px:{value:innerHeight}};
 const mesh=new T.Points(geo,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,
  vertexShader:`attribute float seed;uniform float time,force,reach,wide,px;varying float a;
   void main(){
    float k=fract(time*mix(.24,.7,force)+seed*7.31),h=k*mix(2.3,reach,force),s=seed*41.;
    float r=wide*(.35+k*mix(.7,1.5,force));
    vec4 v=modelViewMatrix*vec4(cos(s+time*.4)*r,h,sin(s*1.7+time*.3)*r,1.);
    a=sin(3.1416*min(1.,k*1.15))*mix(.23,.5,force);
    gl_PointSize=px*mix(.5+k*.7,.9+k*1.1,force)*wide*1.7/-v.z;gl_Position=projectionMatrix*v;}`,
  fragmentShader:`uniform vec3 tint;varying float a;
   void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(tint,a*smoothstep(1.,.1,d));
    #include <colorspace_fragment>
   }`}));
 mesh.position.set(x,y,z);parent.add(mesh);
 // 창 높이를 매 프레임 물으면 그때마다 화면 배치를 다시 계산한다.
 const size=()=>u.px.value=innerHeight*Math.min(devicePixelRatio,1.65);size();addEventListener('resize',size);
 return (t,force,shut=false)=>{mesh.visible=!shut;u.time.value=t;u.force.value=force};
}
// Three states the player can read without relying on colour. Liquid has
// moving striations. A broken ring shrinks while the slab is still hot.
// A sealed star means the flow has stopped and the deck is safe.
function lava(parent,w,d,flow){
 const u={time:{value:0},crust:{value:0},flow:{value:new T.Vector2(...flow)},plate:{value:w<1.6?1:0}};
 const geo=new T.PlaneGeometry(w,d,1,1),mesh=new T.Mesh(geo,new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,
  vertexShader:`varying vec2 p,vTile;
    void main(){p=position.xy;vTile=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 p,vTile;
   uniform float time,crust,plate;
   uniform vec2 flow;
   ${NOISE}
   float stroke(float x,float w){return 1.-smoothstep(w,w+.012,abs(x));}
   void main(){
     bool falling=flow.y<-.5;
     vec2 uv=falling?p.yx:p;
     float drift=flow.x+flow.y;
     vec2 c=vec2(uv.x-time*drift,uv.y);
     float side=falling?abs(vTile.x-.5):abs(vTile.y-.5);
     float border=smoothstep(.461,.5,side);
     float rag=noise(c*vec2(2.7,5.2)+1.12);
     float seam=uv.y+.057*rag+.046*sin(uv.x*3.8-drift*time*2.31+1.5*rag);
     float river=noise(vec2(c.x*(falling?.98:2.5),seam*6.71))*.72+rag*.28;
     float braid=sin(seam*28.+2.6*river+1.25*rag);
     vec3 hot=mix(vec3(.24,.009,.009),vec3(.91,.074,.011),smoothstep(.19,.42,river));
     hot=mix(hot,vec3(1.,.428,.021),smoothstep(.37,.73,river));
     float glow=smoothstep(.68,.96,braid)*smoothstep(.215,.684,river);
     hot=mix(hot,vec3(1.,.885,.395),glow*.86+smoothstep(.752,.841,river)*.25);
     float band=stroke(river-.32,.012)*.31+stroke(river-.62,.018)*.57;
     hot+=band*vec3(.48,.208,.054);
     hot=mix(hot,vec3(1.,.491,.061),border*.62);
     vec3 col=hot;
     if(crust>.0){
       vec2 k=p*2.72;
       float salt=noise(k*5.4);
       float pattern=noise(k+.17*salt);
       float grains=floor((pattern*.76+.24*salt)*5.)/5.;
       vec3 stone=mix(vec3(.039,.027,.054),vec3(.119,.114,.153),grains);
       float line=stroke(pattern-.508,.013)*smoothstep(.2,.62,salt);
       bool setCold=crust>=.999;
       stone+=line*(setCold?vec3(.034,.025,.013):vec3(1.,.217,.015));
       if(plate>.5){
         float r=length(p);
         float ring=stroke(r-.339,.014);
         float outside=stroke(r-.398,.008);
         float fade=clamp((crust-.54)*4.76,0.,1.);
         float unsealed=step(max(.02,abs(p.x)),abs(p.y))*step(r,.46);
         float mark=setCold?ring+.49*outside:unsealed*ring*.55+outside*smoothstep(-.026,.026,(fade-.5)*.86-p.y);
         vec2 ab=abs(p);
         float arm=min(ab.x,ab.y)*3.47+max(ab.x,ab.y);
         float star=1.-smoothstep(.281,.301,arm);
         if(setCold)mark=max(mark,max(star,stroke(ab.x+ab.y-.141,.016)));
         vec3 tint=setCold?vec3(.345,.84,.886):vec3(1.,.413,.079);
         stone=mix(stone,tint,clamp(mark,0.,1.)*.89);
         float edge=stroke(max(abs(vTile.x-.5),abs(vTile.y-.5))-.44,.002);
         stone=mix(stone,vec3(.9,.565,.218),edge*.29);
       }
       col=mix(hot,stone,smoothstep(.38,.58,crust));
     }
     gl_FragColor=vec4(col,1.);
     #include <colorspace_fragment>
   }`}));
 parent.add(mesh);
 return {mesh,set(t,crust=0){u.time.value=t;u.crust.value=crust}};
}
function chest(parent,x,y,z,turn,id){
 const color=ink[id];
 const g=new T.Group();g.position.set(x,y,z);g.rotation.y=turn;parent.add(g);
 const a=palette(g);
 a.put('box',TEAL,0,.24,0,.86,.48,.56);
 for(const s of [-1,0,1])a.put('box',GOLD,s*.36,.24,0,.075,.5,.6);
 a.put('box',GOLD,0,.03,0,.92,.07,.62);a.finishLandmark();
 const lid=new T.Group();lid.position.set(0,.48,-.28);g.add(lid);
 const b=palette(lid);
 b.put('pole',TEAL,0,0,.28,.56,.84,.56,0,0,Math.PI/2);b.put('box',color,0,.24,.28,.5,.1,.2);
 for(const s of [-1,0,1])b.put('pole',GOLD,s*.36,0,.28,.61,.075,.61,0,0,Math.PI/2);
 b.put('bud',IVORY,0,.02,.6,.17,.17,.1);b.finishLandmark();
 whenReady(id,kit=>{
   swap(g.children[0],kit.Chest);swap(lid.children[0],kit.Cover);
 });
 let k=0;
 return (open,dt)=>{k+=((open?1:0)-k)*(1-Math.exp(-dt*5));lid.rotation.x=-1.9*k;return g};
}
// 새긴 모습. 사람 하나, 또는 날개를 편 사람.
function carving(wing){
 const c=document.createElement('canvas');c.width=c.height=256;
 const g=c.getContext('2d');g.fillStyle='#a5936c';g.fillRect(0,0,256,256);
 g.strokeStyle='#7d6c4a';g.lineWidth=7;g.strokeRect(9,9,238,238);
 // 밝은 돌을 박은 모습. 제 그림자가 덮으면 어두워지므로 맞았는지가 눈에 보인다.
 g.fillStyle=g.strokeStyle='#fff2c4';g.lineCap=g.lineJoin='round';
 if(wing){
   g.beginPath();g.moveTo(24,150);g.quadraticCurveTo(70,62,128,74);g.quadraticCurveTo(186,62,232,150);
   g.quadraticCurveTo(176,122,128,140);g.quadraticCurveTo(80,122,24,150);g.fill();
   g.lineWidth=17;g.beginPath();g.moveTo(128,112);g.lineTo(128,186);g.moveTo(128,184);g.lineTo(112,218);g.moveTo(128,184);g.lineTo(144,218);g.stroke();
 }else{
   g.beginPath();g.arc(128,58,27,0,7);g.fill();g.fillRect(94,33,68,16);
   g.lineWidth=52;g.beginPath();g.moveTo(128,112);g.lineTo(128,150);g.stroke();
   g.lineWidth=19;g.beginPath();g.moveTo(104,104);g.lineTo(78,160);g.moveTo(152,104);g.lineTo(178,160);g.stroke();
   g.lineWidth=23;g.beginPath();g.moveTo(114,170);g.lineTo(110,240);g.moveTo(142,170);g.lineTo(146,240);g.stroke();
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
}
function plate(parent,w,d,wing){
 const m=new T.Group();parent.add(m);
 let mat=new T.MeshLambertMaterial({map:carving(wing),emissive:0xffb54a,emissiveIntensity:0});
 mat.emissiveMap=mat.map;
 const flat=new T.Mesh(new T.PlaneGeometry(w,d).rotateX(-Math.PI/2),mat);flat.receiveShadow=true;m.add(flat);
 let k=0;
 return {m,
   dress(kit){
     retire(flat);mat.map.dispose();mat.dispose();mat=reactivePaint();
     setPiece(m,wing?kit.Lake:kit.Tablet);
     setPiece(m,wing?kit.Sail:kit.Traveller,0,0,0,mat);
     mat.emissiveIntensity=k*.63;
   },
   glow(on,hold,dt){k+=((on?1:hold)-k)*(1-Math.exp(-dt*6));mat.emissiveIntensity=.63*k}
 };
}
const toShade=Math.atan2(-shade.x,-shade.z);

function drawLever(g,st,open){
 const rng=noise(88),{put,finishLandmark,finish}=palette(g),y=lever.y,z0=lever.z+.7;
 put('box',0x6f7a6d,lever.x,y-1.02,z0,4.3,1.9,9.9);
 for(let i=0;i<4;i++)for(let j=0;j<9;j++)
   put('box',[0xb9b79d,0xa7a88f,0xc6c0a2,0x9aa08c][(i*3+j*5+(i*j))%4],lever.x-1.62+i*1.08,y-.05,z0-4.4+j*1.1,1.02,.1,1.04,0,.02*Math.sin(i*7+j*3));
 for(let i=0;i<44;i++){
   const side=i%2?1:-1,end=i%5===0,u=(rng()-.5)*9.6,x=end?lever.x+(rng()-.5)*4.2:lever.x+side*2.16,z=end?z0+side*4.95:z0+u;
   put('rock',[0x8b9282,0x77806f,0xa0a18b][i%3],x,y-.5-.5*rng(),z,.75+.5*rng(),.8+.5*rng(),.75+.4*rng(),rng(),rng()*6,rng());
 }
 // 받침돌이 앉는 홈 셋.
 for(const s of lever.slots)for(const e of [-1,1])put('box',GOLD,lever.x+e*1.05,y+.012,lever.z-s,.34,.03,.12);
 const pavement=finishLandmark();
 const wedge=new T.Group(),beam=new T.Group(),slab=new T.Group();beam.add(slab);g.add(wedge,beam);
 const a=palette(wedge);
 a.put('box',0x2d7d80,0,.16,0,1.5,.62,.62,Math.PI/4);for(const e of [-.62,.62])a.put('box',GOLD,e,.165,0,.12,.65,.65,Math.PI/4);a.finishLandmark();
 const b=palette(slab),len=lever.half*2;
 b.put('box',0xc9bd97,0,-.12,0,1.06,.22,len);b.put('box',0xa99a72,0,-.13,0,1.16,.12,len-.1);
 for(const e of [-1,1]){b.put('box',GOLD,0,-.115,e*(lever.half-.16),1.13,.255,.16);b.put('box',TEAL,0,-.115,e*(lever.half-.42),1.11,.245,.12)}
 for(let i=-3;i<=3;i++)b.put('box',0x8c7f5d,0,-.006,i*.82,.62,.012,.05);
 b.finishLandmark();
 const ball=new T.Group(),q=palette(ball);g.add(ball);
 q.put('crown',0x8d9486,0,0,0,2.5,2.25,2.4,.3,1,0);q.put('rock',0xa4a893,.2,.32,-.1,2.05,1.7,2,.5,2,.2);q.put('rock',0x747c70,-.25,-.3,.15,2.1,1.6,2.1,1,.4,.6);
 for(let i=0;i<9;i++)q.put('crown',[0x769a3e,0x5f8536][i%2],Math.cos(i*2.4)*.4*(i%3),1.1-.1*(i%3)**2,Math.sin(i*2.4)*.4*(i%3),.8,.34,.72,0,i,0);
 q.finishLandmark();
 const lid=chest(g,lever.x,y,lever.z+4.65,Math.PI,'balance');
 whenReady('balance',kit=>{
   swap(pavement,kit.Pavement,lever.x,y,lever.z);
   swap(wedge.children[0],kit.Fulcrum);
   swap(slab.children[0],kit.Beam);
   swap(ball.children[0],kit.Boulder);
 });
 let angle=st.lever.a,shift=lever.slots[st.lever.slot],roll=st.lever.done?9:0;
 return (t,dt)=>{
   const L=st.lever,k=1-Math.exp(-dt*9);
   shift+=(lever.slots[L.slot]-shift)*k;angle+=(L.a-angle)*(1-Math.exp(-dt*40));
   wedge.position.set(lever.x,y,lever.z-shift);beam.position.set(lever.x,y+lever.rise,lever.z-shift);
   beam.rotation.x=angle;slab.position.z=shift;
   // 바위는 비탈을 굴러 호수로 떨어진다.
   roll=L.done?Math.min(9,roll+dt):0;
   const run=roll*roll*2.1,z=lever.z+4.65+run,land=Math.max(ground(lever.x,z),-2);
   ball.visible=roll<4;ball.position.set(lever.x,run<1.6?y+1.02-.25*run:Math.max(land+1,-3)+.16*Math.abs(Math.sin(run*1.7)),z);
   ball.rotation.x=run*.86;
   lid(open('balance'),dt);
 };
}
function drawShadow(g,st,open){
 const rng=noise(31),{put,finishLandmark}=palette(g),plates=[],s=marks[1].stone;
 marks.forEach((m,i)=>{
   if(m.wing){
     put('pole',0x9b8c67,m.x,.06,m.z,6,.42,6);put('pole',TEAL,m.x,.2,m.z,6.15,.16,6.15);put('pole',0xd9c9a0,m.x,.262,m.z,5.7,.05,5.7);
     for(let k=0;k<6;k++){
       const a=k*1.047+.5,x=m.x+Math.cos(a)*2.86,z=m.z+Math.sin(a)*2.86;
       put('pole',0x7a5535,x,.5,z,.2,.75,.2);put('bud',GOLD,x,.95,z,.3,.3,.3);
     }
     const p=plate(g,4.1,4.1,true);p.m.position.set(m.x,.3,m.z);p.m.rotation.y=toShade;plates.push(p);return;
   }
   const x=m.x+shade.x*.85,z=m.z+shade.z*.85;
   put('box',0x8c8468,x,m.y-.42,z,1.72,.84,2.2,0,toShade,0);put('box',TEAL,x,m.y-.05,z,1.82,.07,2.3,0,toShade,0);
   const p=plate(g,1.6,2.08);p.m.position.set(x,m.y+.012,z);p.m.rotation.y=toShade;plates.push(p);
 });
 const bases=finishLandmark();
 // 올라서는 바위. 가운데가 평평하다.
 put('pole',0x9a9d8b,s.x,s.h-.62,s.z,1.66,1.24,1.66);put('pole',0xb8b69c,s.x,s.h-.02,s.z,1.5,.05,1.5);
 for(let i=0;i<9;i++){const a=i*.7;put('rock',[0x8b9080,0xa3a48f,0x767d6f][i%3],s.x+Math.cos(a)*.74,s.h-.62-.3*rng(),s.z+Math.sin(a)*.74,.6,.9+.3*rng(),.55,.2*rng(),a,.2)}
 const step=finishLandmark();
 put('pole',TEAL,dial.x,dial.y+.3,dial.z,1.15,.75,1.15);put('pole',GOLD,dial.x,dial.y+.7,dial.z,1.3,.1,1.3);put('pole',IVORY,dial.x,dial.y+.76,dial.z,1.12,.04,1.12);
 for(let i=0;i<12;i++)put('box',ink.shadow,dial.x+Math.cos(i*.5236)*.47,dial.y+.785,dial.z+Math.sin(i*.5236)*.47,.09,.02,.035,0,-i*.5236,0);
 const plinth=finishLandmark();
 whenReady('shadow',kit=>{
   plates.forEach(o=>o.dress(kit));
   swap(plinth,kit.Sundial,dial.x,dial.y,dial.z);
   swap(step,kit.Sunstone,s.x,s.h,s.z).rotation.y=toShade;
   retire(bases);
 });
 const gems=marks.map((m,i)=>{
   const a=i*2.094+.6,gem=new T.Mesh(new T.OctahedronGeometry(.13),new T.MeshStandardMaterial({color:ink.shadow,emissive:0xffb54a,emissiveIntensity:0}));
   gem.position.set(dial.x+Math.cos(a)*.76,dial.y+.86,dial.z+Math.sin(a)*.76);g.add(gem);return gem;
 });
 const pin=new T.Group(),k=palette(pin);k.put('blade',GOLD,0,.34,0,.3,.72,.1,.35,0,0);k.finishLandmark();g.add(pin);pin.position.set(dial.x,dial.y+.78,dial.z);
 const lid=chest(g,dial.x,dial.y+.78,dial.z,2.4,'shadow');let up=0;
 return (t,dt)=>{
   st.marks.forEach((q,i)=>{plates[i].glow(q.lit,Math.min(1,q.hold/(marks[i].wing?.12:.7)),dt);gems[i].material.emissiveIntensity=q.lit?1.1+.25*Math.sin(t*3+i):.05;gems[i].rotation.y=t*.9});
   up+=((st.marks.every(q=>q.lit)?1:0)-up)*(1-Math.exp(-dt*2.4));
   const box=lid(open('shadow'),dt);box.visible=up>.02;box.scale.setScalar(Math.max(.01,up));pin.scale.y=Math.max(.01,1-up);
 };
}
// Conform to the same surface a player walks on. No extra collision discs.
// Batch the eight piles into one draw, including the flecks of mineral.
function sandbanks(g,rng,put){
 const geo=new T.BufferGeometry(),pos=[],tints=[],tris=[],pits=[];
 const ochre=new T.Color(0xcca46a),sand=new T.Color(0xf1d69c),rim=new T.Color(0x785238),c=new T.Color();
 const n=16,loops=[.043,.16,.29,.412,.515,.638,.744,.88];
 for(const [i,q] of banks.entries()){
   const start=pos.length/3,phase=i*1.61;
   const scoop=[];
   if(i<iron.length)pits.push(scoop);
   for(let k=0;k<loops.length;k++){
     for(let j=0;j<n;j++){
       const t=(j+.15*Math.sin(k*2.52))*Math.PI*2/n;
       const radius=loops[k]*(.974+.041*rng()+(k===7?0:.091*Math.sin(t*3+phase)+.06*Math.cos(t*5+q.x)));
       const x=radius*Math.cos(t),z=radius*Math.sin(t);
       if(i<iron.length&&radius<.415)scoop.push([pos.length/3,digSite(q,x,z,true),.37+.6*smooth(.05,.401,radius)]);
       pos.push(q.x+x,digSite(q,x,z),q.z+z);
       c.copy(sand).lerp(ochre,k*.113).lerp(rim,smooth(4,7,k)*.66).multiplyScalar(.86+rng()*.174+(k%2?.12:0));
       tints.push(c.r,c.g,c.b);
       if(k>0){
         const a=start+(k-1)*n+j,b=start+(k-1)*n+(j+1)%n;
         tris.push(a,b,a+n,b,b+n,a+n);
       }else if(j>1)tris.push(start,start+j,start+j-1);
     }
   }
   // The gravel follows the undisturbed perimeter, never the moving centre.
   for(let j=0;j<20;j++){
     const a=j*2.403+q.x,r=.439+.397*rng(),x=r*Math.cos(a),z=r*Math.sin(a);
     const h=Math.max(digSite(q,x,z),ground(q.x+x,q.z+z)),w=.038+.096*rng();
     put('bud',[0xb39165,0xfde9c3,0x705143,0xd3b27b][j%4],q.x+x,h+.003,q.z+z,w,w*.68,w*.76,0,a,0);
   }
 }
 const points=new T.Float32BufferAttribute(pos,3),colors=new T.Float32BufferAttribute(tints,3);
 geo.setAttribute('position',points);geo.setAttribute('color',colors);
 geo.setIndex(tris);geo.computeVertexNormals();
 const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true}));
 mesh.name='모래 여덟 자리';mesh.receiveShadow=true;g.add(mesh);
 return got=>{
   let changed=false;
   for(let i=0;i<pits.length;i++)if(got[i]&&pits[i]){
     for(const [j,h,m] of pits[i]){
       points.setY(j,h);
       colors.setXYZ(j,colors.getX(j)*m,colors.getY(j)*m,colors.getZ(j)*m);
     }
     pits[i]=null;changed=true;
   }
   // At most four uploads in the entire visit, none while walking past.
   if(changed){
     points.needsUpdate=colors.needsUpdate=true;
     geo.computeVertexNormals();
   }
 };
}
function drawSift(g,st,open){
 const rng=noise(5),{put,beam,finishLandmark}=palette(g);
 put('pole',0x7b5a3c,lode.x,lode.y+.3,lode.z,.74,.95,.74);put('pole',0xc49a63,lode.x,lode.y+.78,lode.z,.72,.04,.72);put('pole',GOLD,lode.x,lode.y+.55,lode.z,.8,.09,.8);
 const stand=finishLandmark();
 const excavate=sandbanks(g,rng,put);
 finishLandmark();
 for(const s of [-1,1]){
   const z=bell.z+s*1.15;
   put('pole',0x7c4b32,bell.x,bell.y+1.6,z,.3,3.4,.3);put('box',0x9aa08c,bell.x,bell.y+.12,z,.72,.4,.72);put('pole',GOLD,bell.x,bell.y+2.7,z,.38,.12,.38);
   beam(0x8f5738,V(bell.x,bell.y+2.45,z),V(bell.x,bell.y+3.2,z-s*.72),.17);
   put('box',ink.sift,bell.x,bell.y+3.72,bell.z+s*.86,.95,.12,1.95,s*.4,0,0);
 }
 put('box',0x8f5738,bell.x,bell.y+3.26,bell.z,.3,.26,3);put('box',GOLD,bell.x,bell.y+4.08,bell.z,1.05,.12,.26);
 const frame=finishLandmark();
 // 반짝이는 것들. 눈에는 이쪽이 먼저 들어온다.
 const glint=shiny.map((q,i)=>{
   const m=new T.Mesh(new T.OctahedronGeometry(.15),new T.MeshStandardMaterial({color:i%2?0xff9a52:0x7fe3ff,emissive:i%2?0xc24a12:0x1f8fb5,metalness:.4,roughness:.25}));
   m.position.set(q.x+.12,digSite(q,.12,0)+.094,q.z);m.rotation.set(.5,i,.4);g.add(m);return m;
 });
 const swing=new T.Group(),b=palette(swing);swing.position.set(bell.x,bell.y+3.14,bell.z);g.add(swing);
 b.put('taper',0xe0a33c,0,-.62,0,1.15,.95,1.15);b.put('pole',0xffd27a,0,-1.1,0,1.24,.13,1.24);b.put('round',0xe0a33c,0,-.2,0,.84,.5,.84);b.put('box',0x7c4b32,0,-.02,0,.2,.2,.3);b.finishLandmark();
 const tongue=new T.Group(),c=palette(tongue);tongue.position.y=-.5;swing.add(tongue);
 c.put('pole',0x39404a,0,-.35,0,.09,.8,.09);c.put('crown',0x4a5561,0,-.8,0,.34,.36,.34);c.finishLandmark();
 const magnet=new T.Group(),m=palette(magnet);g.add(magnet);
 m.put('rock',0x2b2f3a,0,0,0,.52,.44,.46,.3,.2,0);m.put('rock',0x3d4453,.05,.07,0,.4,.36,.36,1,.2,.5);m.finishLandmark();
 // 수염은 +z로 뻗은 한 뭉치다. 통째로 돌리고 늘인다.
 const beard=new T.Group(),h=palette(beard);magnet.add(beard);
 for(let i=0;i<34;i++){
   const a=i*2.4,r=.21*Math.sqrt(i/34),lean=.95*Math.sqrt(i/34);
   const d=V(Math.cos(a)*Math.sin(lean),Math.sin(a)*Math.sin(lean),Math.cos(lean));
   h.put('blade',i%3?0x1d2027:0x596274,Math.cos(a)*r+d.x*.2,Math.sin(a)*r+d.y*.2,.12+d.z*.2,.05,.42,.05,new T.Quaternion().setFromUnitVectors(V(0,1,0),d));
 }
 h.finishLandmark();
 const bits=iron.map((q,i)=>{const f=new T.Group(),k=palette(f);g.add(f);k.put('box',0x4a5561,0,0,0,.34,.13,.2,0,0,.3);k.put('pole',0x6a7785,.1,.05,0,.12,.3,.12,0,0,1.1);k.finishLandmark();return f});
 const lid=chest(g,sites.sift.box.x,sites.sift.box.y-.02,sites.sift.box.z,-Math.PI/2,'sift');
 let dressed=false;
 whenReady('sift',kit=>{
   swap(stand,kit.Stand,lode.x,lode.y,lode.z);
   swap(frame,kit.Belfry,bell.x,bell.y,bell.z);
   swap(swing.children[0],kit.Bell);
   swap(tongue.children[0],kit.Tongue);
   swap(magnet.children[0],kit.Magnet);
   for(const f of bits)swap(f.children[0],kit.Iron);
   for(const [i,gem] of glint.entries()){
     const material=reactivePaint();
     material.emissive.setHex(i%2?0xab3510:0x125b8c);
     const p=gem.position;glint[i]=setPiece(g,kit.Trinket,p.x,p.y,p.z,material);
     glint[i].rotation.set(-.62,i*.95,-.24+i*.14);
     retire(gem);gem.material.dispose();
   }
   dressed=true;
 });
 const at=V(lode.x,lode.y+1.02,lode.z),want=V(0,0,0);let ring=0,was=st.lode.rung,face=0,long=.3,up=was?1:0;
 return (time,dt,p,yaw,pull,quiet)=>{
   const t=quiet?0:time;
   const L=st.lode,k=1-Math.exp(-dt*11);
   excavate(L.got);
   // 들고 있는 동안은 오른쪽 어깨 앞에 떠 있어 등 뒤에서도 수염이 보인다.
   if(L.held)want.set(p.x+Math.cos(yaw)*.82+Math.sin(yaw)*.2,p.y+1.62+.04*Math.sin(t*2),p.z+Math.sin(yaw)*.82-Math.cos(yaw)*.2);
   else want.set(lode.x,lode.y+1.02,lode.z);
   at.lerp(want,k);magnet.position.copy(at);magnet.visible=!L.rung;
   const q=L.rung?null:pull(L.held?p:lode),shake=q?q.k*.09*Math.sin(t*31):0;
   if(q){const d=Math.atan2(q.x,q.z)-face;face+=Math.atan2(Math.sin(d),Math.cos(d))*(1-Math.exp(-dt*7))}
   long+=((q?.35+1.5*q.k:.35)-long)*(1-Math.exp(-dt*6));
   beard.rotation.y=face+shake;beard.scale.set(1.25-.25*long,1.25-.25*long,long);
   // Four sections remain visible after the final interaction. Their
   // pivots meet on the clapper instead of orbiting the pilot forever.
   bits.forEach((f,i)=>{
     f.visible=L.got[i];
     if(!f.visible){f.position.set(iron[i].x,iron[i].y+.09,iron[i].z);return}
     const a=i*Math.PI/2;
     if(L.rung){
       if(f.parent!==tongue){
         tongue.add(f);
         f.position.set(0,-.795,0);f.rotation.set(0,a,0);
       }
       if(!dressed)f.visible=false;
       return;
     }
     const angle=a+t*.57,spacing=dressed?(L.got.every(Boolean)?.005:.164):.31;
     want.set(at.x+spacing*Math.sin(angle),at.y+.037,at.z+spacing*Math.cos(angle));
     f.position.lerp(want,1-Math.exp(-dt*8));f.rotation.y=angle;
   });
   glint.forEach((m,i)=>{
     m.rotation.y=.91*i+.32*Math.sin(t*.94+i);
     m.material.emissiveIntensity=.62+.32*Math.sin(t*2.4+i*2);
   });
   if(L.rung&&(!was||L.again))ring=1;was=L.rung;L.again=false;
   ring=quiet?0:ring*Math.exp(-dt*.42);swing.rotation.x=.5*ring*Math.sin(t*4.4);tongue.rotation.x=-.8*ring*Math.sin(t*4.4+.6);tongue.visible=L.rung;
   up+=((L.rung?1:0)-up)*(1-Math.exp(-dt*2.4));
   const box=lid(open('sift'),dt);box.visible=up>.02;box.scale.setScalar(Math.max(.01,up));
 };
}
function drawWater(g,st,open){
 const rng=noise(77),{put,finishLandmark}=palette(g),{x,z,h}=stack;
 put('taper',0x8f978c,x,h/2-1.1,z,3.4,h+1.7,3.4);
 for(let i=0;i<46;i++){
   const y=-1+h*Math.pow(rng(),.8),a=i*2.4,r=1.12+.34*(1-y/h);
   put('rock',[0xa6ab9d,0x8a9389,0xbdbdaa,0x747f79][i%4],x+Math.cos(a)*r,y,z+Math.sin(a)*r,1+.5*rng(),1.4+.9*rng(),.85+.4*rng(),.25*rng(),a,.2*rng());
 }
 for(let i=0;i<9;i++)put('rock',0x55696a,x+Math.cos(i*.7)*1.95,-.05,z+Math.sin(i*.7)*1.95,1.1,.7,1,rng(),i,0);
 put('crown',0x6f9a3a,x,h-.2,z,3.2,.42,3.2,0,x,0);put('crown',0x8db34c,x,h-.13,z,2.4,.3,2.4,0,z,0);
 for(let i=0;i<120;i++){const a=rng()*6.28,r=1.36*Math.sqrt(rng()),t=.16+.26*rng();put('blade',[0x9fc455,0x7ea33f,0xb6d168,0x688f36][i%4],x+Math.cos(a)*r,h+t*.36,z+Math.sin(a)*r,.05,t,.03,.5*(rng()-.5),a,.5*(rng()-.5))}
 for(let i=0;i<7;i++){const a=i*.9+.3;for(let k=0;k<4;k++)put('blade',0x5f9440,x+Math.cos(a)*(1.4-.02*k),h-.5-k*.55,z+Math.sin(a)*(1.4-.02*k),.2,.62,.1,Math.PI,a,0)}
 for(const v of vents)for(let i=0;i<11;i++){
   const a=i*.571,r=1.62+.2*Math.sin(i*2.6);
   put('rock',i%3?0x6d5a52:0x8d6a55,v.x+Math.cos(a)*r,-.06+.05*(i%2),v.z+Math.sin(a)*r,.72,.42+.2*rng(),.6,rng()*.4,a,rng()*.4);
 }
 const shore=finishLandmark();
 // 뜨거운 바닥이 비쳐 보이는 물빛.
 const glow=vents.map(v=>{
   const m=new T.Mesh(new T.CircleGeometry(1.5,20).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0xd9fff4,transparent:true,opacity:.3,depthWrite:false}));
   m.position.set(v.x,.03,v.z);g.add(m);return m;
 });
 const clouds=vents.map(v=>plume(g,v.x,.05,v.z,46,0xf6fdff,.62)),lid=chest(g,x,h-.02,z,Math.PI,'water'),flag=pennant(g,x-.9,h+2.1,z-.5,1.1,0x219ecd);
 const pole=palette(g);pole.put('pole',0x7d5533,x-.92,h+1.05,z-.5,.08,2.2,.08);pole.finishLandmark();
 const force=vents.map(()=>0);
 let wheel,spin=0;
 whenReady('water',kit=>{
   swap(shore,kit.Fountain,x,0,z);
   for(const v of vents)setPiece(g,kit.Spring,v.x,0,v.z);
   wheel=setPiece(g,kit.Wheel,x,5.108,z);
 });
 return (t,dt,p,yaw,pull,quiet)=>{
   if(wheel)wheel.rotation.y=spin+=(quiet?0:dt)*(.22+2.2*Math.max(force[0],force[1]));
   vents.forEach((v,i)=>{
     // 얼음에 덮인 동안은 김이 새지 못하고, 터지기 직전에 틈으로 비집고 나온다.
     const to=Math.min(1,v.burst*1.4);force[i]+=(to-force[i])*(1-Math.exp(-dt*(v.burst?9:3)));
     clouds[i](t+i*9,force[i],v.heat>0);glow[i].material.opacity=v.heat?0:.2+.1*Math.sin(t*3+i*2)+.4*force[i];glow[i].scale.setScalar(1+.05*Math.sin(t*2.3+i));
   });
   flag(t);lid(open('water'),dt);
 };
}
function drawFire(g,st,open,light){
 const rng=noise(63),{put,finishLandmark}=palette(g),y=forge.y,h=forge.h,DARK=[0x4d454b,0x625659,0x3c373e,0x756563];
 // 앞마당. 용암이 앉을 자리는 비워 둔다.
 put('box',0x5b5455,29,y-1.05,60,4.9,2,4.9);
 for(let i=0;i<5;i++)for(let j=0;j<5;j++){
   const u=27+i,v=58+j;if(i>0&&Math.abs(v-60)<1.2)continue;
   put('box',[0x8f8076,0x7d7069,0xa08f80][(i*2+j)%3],u,y-.05,v,.95,.1,.95,0,.03*Math.sin(i*5+j),0);
 }
 for(const e of [-1,1])put('box',0x3c373e,29.5,y+.02,60+e*1.34,3,.16,.22);
 for(let i=0;i<26;i++){const a=i*.2417,sx=Math.cos(a),sz=Math.sin(a),k=2.5/Math.max(Math.abs(sx),Math.abs(sz));if(sx>.8&&Math.abs(sz)<.6)continue;put('rock',DARK[i%4],29+sx*k,y-.55-.35*rng(),60+sz*k,.95,1.05+.4*rng(),.9,rng(),a,rng())}
 // 바위산. 굴 하나를 남기고 쌓는다.
 for(const [x,z,w,d] of [[32.6,58,4.4,2.2],[32.6,61.8,4.4,1.8],[34.046,60,2.058,1.8]])put('box',0x4d454b,x,h/2-.6,z,w-.1,h+1.1,d-.05);
 put('box',0x4d454b,31.5,h-.36,60,2.3,.66,1.9);
 for(let i=0;i<60;i++){
   const side=i%4,u=rng()*2-1,yy=y-.9+(h-y+.55)*rng(),s=.85+.75*rng();
   const at=side===0?[32.6+u*2.1,56.95]:side===1?[32.6+u*2.1,62.65]:side===2?[34.8,60+u*2.5]:[30.42,u<0?57.1+rng()*1.35:61.75+rng()*.8];
   put('rock',DARK[(i*7)%4],at[0],yy,at[1],s,s*1.1,s*.9,rng(),rng()*6,rng());
 }
 for(let i=0;i<16;i++){const x=30.8+3.7*rng(),z=57.2+5.2*rng();if(Math.abs(z-60)<1&&x<34.2)continue;put('crown',DARK[i%4],x,h-.1,z,1.5,.2,1.4,0,i,0)}
 for(const e of [-1,1])put('rock',0x8b7468,30.35,h-.05,60+e*1.05,.75,.62,.6,.4,e,.2);
 for(const s of steps){
   put('pole',0x6b5f61,s.x,s.h-1.5,s.z,s.w*1.05,3,s.d*1.05);put('pole',0x8f8076,s.x,s.h-.02,s.z,s.w*.92,.05,s.d*.92);
   for(let i=0;i<8;i++){const a=i*.785;put('rock',DARK[i%4],s.x+Math.cos(a)*s.w*.46,s.h-.62-.5*rng(),s.z+Math.sin(a)*s.d*.46,.7,1,.65,rng()*.3,a,.2)}
 }
 // 불이 솟는 우물.
 for(let i=0;i<9;i++)put('rock',DARK[i%4],34.1+Math.cos(i*.7)*.72,h+.2,60+Math.sin(i*.7)*.72,.55,.7,.5,rng(),i,rng());
 // On a failed model request the altar and the last tile still need
 // an end wall behind them, a solid floor and the same shelf height.
 put('box',0x4d4049,32.03,y-.128,60,1.43,.21,1.88);
 put('box',0x665059,32.66,y+.49,sites.fire.box.z,.837,.989,1.13);
 put('box',GOLD,32.66,y+1.037,sites.fire.box.z,.85,.086,1.15);
 const rockwork=finishLandmark();
 const pool=cells.map(c=>{const L=lava(g,1.46,c.x<forge.mouth-1?2.36:c.x<forge.mouth?2.36:1.8,[.12,0]);L.mesh.rotation.x=-Math.PI/2;L.mesh.position.set(c.x+.725,y+.015,60);return L});
 const top=lava(g,3.8,.72,[-.5,0]);top.mesh.rotation.x=-Math.PI/2;top.mesh.position.set(32.3,h+.05,60);
 const veil=lava(g,1.86,h-y-.1,[0,-1.25]);veil.mesh.rotation.y=-Math.PI/2;veil.mesh.position.set(30.28,(h+y)/2,60);
 const door=new T.Group(),d=palette(door);g.add(door);door.position.set(32.9,h,60);
 d.put('box',TEAL,0,.42,0,.24,.95,.96);d.put('box',GOLD,0,.86,0,.3,.1,1.02);d.put('box',ink.fire,-.13,.45,0,.03,.34,.34,Math.PI/4);d.finishLandmark();
 const f=palette(g);for(const e of [-1,1])f.put('box',0x8f8076,32.9,h+.55,60+e*.58,.36,1.3,.18);f.put('box',GOLD,32.9,h+1.2,60,.4,.12,1.36);
 f.put('pole',0x7c4b32,gate.x,h+.35,gate.z+.45,.12,.8,.12);f.put('box',GOLD,gate.x,h+.76,gate.z+.45,.5,.1,.14);const pillar=f.finishLandmark();
 const smoke=plume(g,34.1,h+.3,60,20,0x8f8285,.5),box=sites.fire.box;
 const lid=chest(g,box.x,box.y,box.z,-Math.PI/2,'fire');
 let winch;
 whenReady('fire',kit=>{
   swap(rockwork,kit.Kiln,forge.x,y,forge.z);
   swap(door.children[0],kit.Shutter);
   winch=swap(pillar,kit.Winch,gate.x,h+.76,gate.z+.431);
 });

 let fall=st.forge.open?1:0;
 return (clock,dt,_p,_yaw,_pull,quiet)=>{
   const t=quiet?2.28:clock;
   fall+=((st.forge.open?1:0)-fall)*(1-Math.exp(-dt*4));
   if(winch)winch.rotation.y=fall*Math.PI*1.52;
   veil.mesh.visible=fall>.03;veil.mesh.scale.y=Math.max(.03,fall);veil.mesh.position.y=y+(h-y)*fall/2;
   veil.set(t);top.set(t,1-fall);door.position.y=h+.95*fall-.02;
   cells.forEach((c,i)=>pool[i].set(t,c.cool===Infinity?1:c.cool?.55+.2*Math.min(1,c.cool):0));
   light.intensity=(cells.some(c=>!c.cool)||fall>.1?9:2.8)*(1+.12*Math.sin(t*7)*Math.sin(t*3.1));
   smoke(t,.12*fall,quiet);lid(open('fire'),dt);
 };
}
const drawers={balance:drawLever,shadow:drawShadow,sift:drawSift,water:drawWater,fire:drawFire};
export function stirred(parent,places){
 const built={},open=id=>places.found.has(id);
 const forgeLight=new T.PointLight(0xff6a20,0,11,1.7);
 forgeLight.position.set(29.4,forge.y+1.4,60);forgeLight.layers.enable(3);parent.add(forgeLight);
 // 물에 비친 활공막의 그림자. 물결 셰이더는 그림자를 받지 않는다.
 const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),r=x.createRadialGradient(32,32,2,32,32,31);
 r.addColorStop(0,'#fff');r.addColorStop(.6,'#ffffffb0');r.addColorStop(1,'#ffffff00');x.fillStyle=r;x.fillRect(0,0,64,64);
 const blot=new T.Mesh(new T.PlaneGeometry(4.4,2).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),color:0x06202c,transparent:true,opacity:.5,depthWrite:false}));
 blot.visible=false;parent.add(blot);
 // 지킴이의 빛. 가장자리와 위쪽으로 갈수록 스러진다.
 const beamLight={tint:{value:new T.Color()},power:{value:0}};
 const pillar=new T.Mesh(new T.CylinderGeometry(1.5,2.6,24,28,1,true).translate(0,12,0),new T.ShaderMaterial({uniforms:beamLight,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
  vertexShader:`varying float h,e;void main(){vec4 v=modelViewMatrix*vec4(position,1.);h=uv.y;e=abs(dot(normalize(normalMatrix*normal),normalize(-v.xyz)));gl_Position=projectionMatrix*v;}`,
  fragmentShader:`uniform vec3 tint;uniform float power;varying float h,e;void main(){gl_FragColor=vec4(tint,power*pow(e,2.4)*(1.-h)*(1.-h)*smoothstep(0.,.07,h));}`}));
 pillar.visible=false;parent.add(pillar);
 return (t,dt,p,yaw,film,quiet)=>{
   const showing=film?.id==='stir'?film.site:null;
   for(const id of order){
     if(!places.woken.has(id))continue;
     const up=reveal(id,film);
     if(showing===id||up>0&&nearInstrument(id,p))warmInstrument(id);
     if(!built[id]){
       const g=new T.Group();g.name='이변 · '+id;parent.add(g);
       built[id]={g,draw:drawers[id](g,places.state,open,forgeLight)};
     }
     const {g,draw}=built[id];
     g.visible=up>0;g.position.y=(up-1)*(id==='water'?10.5:id==='sift'?5.2:id==='fire'?5:3.4);
     if(g.visible)draw(t,dt,p,yaw,places.pull,quiet);
     if(id==='fire'){
       forgeLight.position.y=forge.y+1.4+g.position.y;
       if(!g.visible)forgeLight.intensity=0;
     }
   }
   pillar.visible=!!showing&&film.t<4.6;
   if(pillar.visible){const s=sites[showing];pillar.position.set(s.x,s.y-2,s.z);beamLight.tint.value.setHex(ink[showing]).lerp(new T.Color(0xfff1c4),.5);beamLight.power.value=.55*smooth(.2,1.2,film.t)*smooth(4.6,2.6,film.t)}
   const sx=p.x+p.y*shade.k*shade.x,sz=p.z+p.y*shade.k*shade.z;
   blot.visible=places.woken.has('shadow')&&!film&&p.gliding&&ground(sx,sz)<-.3;
   if(blot.visible){blot.position.set(sx,.05,sz);blot.rotation.y=p.face}
 };
}
