import {craftLibrary,installCraft} from './planetCraft.js';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {palette,V,noise,pennant} from './paint.js';
import {smooth} from './ground.js';
import {turf,tiles} from './valley.js';
import {meadow} from './meadow.js';
import {grassBed} from './grassBed.js';
import {wildBeds} from './wildflowers.js';
import {bushes} from './shore.js';
import {dapple} from './sunbreak.js';
import {land,trail,feathers,PORT,BERTH,TREE,FIRE,BELL} from './field.js';
import {clearing as grove} from './seeds.js';
import {BERTHS} from './moor.js';
import {signboard,starCoast,transitDial} from './afar.js';
import {mailBoat} from './harbour.js';
import {loadFieldSpecimens} from '../world/FieldSpecimens.js';
import {loadFieldWildlife,createFieldTracks,createFieldBeast,poseFieldBeast} from '../world/FieldWildlife.js';
import {postKit,fixture} from './postalArt.js';
import {orchard,specimen} from './orchard.js';
import {loadKitchenCraft} from '../world/KitchenCraft.js';

const {sin,cos,hypot,PI}=Math;
const wood=0x7c4a2c,oak=0xc58a52,brass=0xffc45b,cream=0xfff0c9,stone=[0xd9c9a3,0xcdbb94,0xb9a988,0xa49677];

// 나루 가까이에 오면 미리 받아 둔다. 건너가는 순간에는 이미 와 있어야 한다.
let waiting;
export function fieldModels(){
 const model=name=>new GLTFLoader().loadAsync('assets/models/adventure/'+name+'.glb').then(a=>a.scene).catch(e=>{console.warn('별들판 모형',name,e.message);return null});
 return waiting??=Promise.all([loadFieldSpecimens(),loadKitchenCraft(),model('swallow-eaves-v01'),model('ridge-swallow-v01'),model('windridge-botanics-v01'),postKit('orchard'),loadFieldWildlife(),craftLibrary('wild')])
   .then(([specimens,kitchen,eaves,swallow,plants,kit,,craft])=>({specimens,kitchen,eaves,swallow,plants,kit,craft}));
}
// 1.0 모형의 꼭짓점 색은 그대로 쓰고, 빛을 받는 방식만 해안과 맞춘다.
const coats=new WeakMap();
function repaint(root){
 root?.traverse(o=>{
   if(!o.isMesh||o.material.isMeshLambertMaterial||o.material.isMeshBasicMaterial)return;
   const m=o.material;
   if(!coats.has(m))coats.set(m,new T.MeshLambertMaterial({vertexColors:!!o.geometry.attributes.color,map:m.map,color:m.color,side:m.side,alphaTest:m.alphaTest}));
   o.material=coats.get(m);
 });
 return root;
}

export function buildField(parent,f,art,models,flora,dial){
 const root=new T.Group();root.name='별들판';parent.add(root);
 const random=noise(7741),{put,beam,finish}=palette(root),{specimens,kitchen,eaves,swallow,plants,kit}=models;
 const blocks=[],near=(x,z,r)=>f.sites.some(s=>hypot(s.x-x,s.z-z)<(s.trap?r+2.4:r));
 // 별씨가 숨은 빈터와, 우주 범선에서 내려서는 자리는 비운다.
 const {foot,step}=BERTHS.field,clearing=(x,z,r=0)=>grove(x,z,r)||hypot(x-foot.x,z-foot.z)<r+5||hypot(x-step.x,z-step.z)<r+7.5;
 const open=(x,z,r)=>trail(x,z)>r&&!near(x,z,r+3)&&hypot(x-PORT.x,z-PORT.z)>r+4&&hypot(x-TREE.x,z-TREE.z)>r+6&&hypot(x-FIRE.x,z-FIRE.z)>r*2.4+4&&hypot(x-BELL.x,z-BELL.z)>r*2.4+2;

 // 땅 ------------------------------------------------------------------
 const N=200,terrain=new T.PlaneGeometry(160,160,N,N);terrain.rotateX(-PI/2);
 const pos=terrain.attributes.position,colors=[],dirt=[];
 const green=new T.Color(0xadc5a4),sand=new T.Color(0xe6ac61),rock=new T.Color(0xa89b83),snow=new T.Color(0xe8f4ff),damp=new T.Color(0x4f8c78),ash=new T.Color(0x8d7466),c=new T.Color();
 for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),z=pos.getZ(i),y=land(x,z);pos.setY(i,y);
   const steep=hypot(land(x+.5,z)-land(x-.5,z),land(x,z+.5)-land(x,z-.5));
   const path=smooth(2,1.1,trail(x,z)+random()*.42-.2),shore=smooth(1.25,.4,y)*smooth(24,30,hypot(x-37,z+3));
   const crag=smooth(.95,1.55,steep+.25*random()),cap=smooth(19.5,23,y+random()),pit=smooth(6.4,3.6,hypot(x-13,z+59));
   dirt.push(Math.max(path,shore,crag,cap,pit));
   c.copy(green).multiplyScalar(.9+.13*sin(x*.52+z*.35)+.11*cos(z*.53-x*.14)).lerp(damp,smooth(2.2,.6,y)*(1-shore)*.6)
     .lerp(sand,path*(1-cap)).lerp(rock,Math.max(shore*.5,crag)).lerp(ash,pit).lerp(snow,cap).multiplyScalar(.83+random()*.26);
   colors.push(c.r,c.g,c.b);
 }
 terrain.computeVertexNormals();
 const tint=new T.Float32BufferAttribute(colors,3);
 terrain.setAttribute('color',tint);terrain.setAttribute('dirt',new T.Float32BufferAttribute(dirt,1));
 function shadeRoot(x,z,r){
   const at=v=>Math.round((v+80)*N/160),k=Math.ceil(r*N/160);
   for(let j=Math.max(0,at(z)-k);j<=Math.min(N,at(z)+k);j++)for(let i=Math.max(0,at(x)-k);i<=Math.min(N,at(x)+k);i++){
     const a=j*(N+1)+i,d=.5*smooth(r,0,hypot(pos.getX(a)-x,pos.getZ(a)-z));
     tint.setXYZ(a,tint.getX(a)*(1-d),tint.getY(a)*(1-.78*d),tint.getZ(a)*(1-.35*d));
   }
 }

 // 나무와 바위 -----------------------------------------------------------
 const woods=art?.grove(root),clumps=[];
 function tree(kind,x,z,h,close=true){
   if(clearing(x,z))return;
   const y=land(x,z);
   if(woods)woods.add(kind,x,y-.2,z,h,close);
   else{put('taper',wood,x,y+h*.25,z,h*.07,h*.5,h*.07);put('crown',kind?0x3f8050:0x82ab3b,x,y+h*.65,z,h*.6,h*.6,h*.6)}
   shadeRoot(x,z,h*.42);
   if(h<16)blocks.push({x,z,w:h*.07,d:h*.07,h:y+h*.55,canopy:!!woods});
 }
 tree(0,TREE.x,TREE.z,24);
 for(let i=0,n=0;i<1500&&n<132;i++){
   const a=random()*PI*2,r=69*Math.sqrt(random()),x=r*cos(a),z=r*sin(a),y=land(x,z);
   if(y<1.7||y>17||!open(x,z,2.6)||near(x,z,10))continue;
   // 숲은 숲답게 뭉치고 들판은 비운다.
   if(sin(x*.085+1.3)*cos(z*.1-.6)+.35*sin(x*.2-z*.16)<.12&&random()>.05)continue;
   tree(y>8||z<-30&&random()<.6?1:random()<.24?1:0,x,z,5.6+random()*4.4,hypot(x,z)<52);n++;
 }
 woods?.finish();
 for(let i=0;i<760;i++){
   const a=random()*PI*2,r=71*Math.sqrt(random()),x=r*cos(a),z=r*sin(a),y=land(x,z);
   const steep=hypot(land(x+.6,z)-land(x-.6,z),land(x,z+.6)-land(x,z-.6)),crag=steep>.85||y>15;
   if(!crag&&random()<.5)continue;
   let w=.25+random()**3*(crag?4.4:trail(x,z)>4?2.2:.5);if(y<-.7||!open(x,z,1.1+w*.5))continue;
   const bush=!crag&&y>1&&random()<.6;if(bush)w=Math.min(w,.95);
   // 난수 차례는 그대로 쓰고 놓지만 않는다. 나머지 풍경이 바뀌지 않는다.
   const taken=w>.5&&clearing(x,z,w*.4);if(w>.7&&!taken)shadeRoot(x,z,w*.9);
   const tint=bush?(random()<.5?0x819b36:0x507d3a):y>19?0xd9e6ee:stone[2+(i%2)];
   const lean=random()*.5,spin=random()*6;
   if(!taken&&bush&&flora&&hypot(x,z)<57)clumps.push([x,y-.07,z,.56*w,spin]);
   else if(!taken)put(bush?'crown':y>19||w<.6?'rock':'boulder',tint,x,y-.06,z,w,w*(crag?.95:.72),w*.8,lean,spin);
   if(w>.8&&!bush&&!taken)blocks.push({x,z,w:w*.74,d:w*.62,h:y+w*.42});
 }
 // 들꽃은 몇 군데에 확실하게 핀다.
 const flowers=flora&&wildBeds(root,flora);
 bushes(root,flora,clumps);
 const beds=[[-7,33,0xffc32d],[9,46,0xfff4d9],[-10,3,0xb48cff],[12,27,0xff8551],[-22,-22,0xfff4d9],[24,-20,0xffdf42],[5,-28,0xb48cff],[-34,36,0xff8551],[28,33,0xfffaf0],[-44,-6,0xffdf42],[8,-48,0xffc32d]];
 for(const [bx,bz,color] of beds)for(let i=0;i<150;i++){
   const a=random()*PI*2,r=7.5*Math.sqrt(random()),x=bx+r*cos(a),z=bz+r*sin(a),y=land(x,z);
   if(trail(x,z)<1.6||y<1.5||near(x,z,2.4))continue;
   const h=.24+random()*.3,s=.15+random()*.09,tone=random()<.2?0xfffaf0:color;
   const lean=random()*.5;
   if(flowers)flowers.plant(x,y,z,h,a,tone);
   else{
     put('blade',0x5f8a2c,x,y+h*.45,z,.03,h,.03);put('bud',tone,x,y+h,z,s,s*.6,s,lean,a);put('bud',0xf6a21c,x,y+h+s*.26,z,s*.4,s*.3,s*.4);
   }
 }

 // 나루의 돌마당 -----------------------------------------------------------
 let spin;
 {
   const {x,z}=PORT,y=land(x,z);
   if(dial){
     const pier=new T.Group();
     pier.position.set(x,y,z);root.add(pier);
     spin=transitDial(pier,dial,true);
   }else{
     put('pole',stone[3],x,y-.2,z,6.6,.46,6.6);put('pole',stone[0],x,y+.045,z,6.2,.05,6.2);put('pole',brass,x,y+.055,z,4.3,.05,4.3);put('pole',0x1c5a58,x,y+.062,z,4.1,.05,4.1);
     for(let i=0;i<8;i++){const a=i*PI/4;put('box',i%2?cream:brass,x+sin(a)*1.15,y+.095,z+cos(a)*1.15,i%2?.1:.2,.02,i%2?1:1.7,0,a)}
     put('taper',stone[1],x,y+.55,z,.62,1,.62);put('box',brass,x,y+1.06,z,.7,.09,.7);
   }
   blocks.push({x,z,w:.5,d:.5,h:y+1.2});
   for(const s of [-1,1]){
     const px=x+s*3,pz=z-2.4,py=land(px,pz);
     put('taper',wood,px,py+2,pz,.2,4.2,.2);
     blocks.push({x:px,z:pz,w:.2,d:.2,h:py+4});
   }
 }
 installCraft(root,'coast',[-1,1].map(s=>['Finial',PORT.x+s*3,land(PORT.x+s*3,PORT.z-2.4)+4.04,PORT.z-2.4,0,1.14]),[],53);
 const flags=[-1,1].map(s=>pennant(root,PORT.x+s*3,land(PORT.x+s*3,PORT.z-2.4)+3.9,PORT.z-2.4,1.9,s<0?0xff8a2b:0x2ba6a0));
 const gem=!spin&&new T.Mesh(new T.OctahedronGeometry(.34),new T.MeshLambertMaterial({color:0x59f0dc,emissive:0x18776d}));
 if(gem){gem.position.set(PORT.x,land(PORT.x,PORT.z)+1.62,PORT.z);root.add(gem)}
 // 도착하는 장면을 가리지 않게 돌마당 밖에 세운다.
 const px=PORT.x+4.6,pz=PORT.z-2.6,py=land(px,pz);
 signboard(root,'별돛나루',px,py+2.75,pz);blocks.push({x:px,z:pz,w:1.1,d:.16,h:py+3});
 const across=new T.Group();across.name='바다 건너 별돛나루';root.add(across);starCoast(across);
 // 타고 온 배가 바닷가에서 기다린다.
 const berth=new T.Group();berth.position.set(BERTH.x+3.9,0,BERTH.z+4);berth.rotation.y=PI/2;root.add(berth);
 const moored=mailBoat(berth,{x:0,z:0});blocks.push({x:BERTH.x+3.9,z:BERTH.z+4,w:10.4,d:3.7,h:3});
 // 갈림길의 깃대
 for(const [x,z,turn,symbol] of [[6,23,-.6,'Pot'],[-6.2,-3,.4,'Frost'],[4.6,33,0,'Wing']]){
   const y=land(x,z),post=fixture(kit,'Sign'+symbol);
   if(post){post.position.set(x,y,z);post.rotation.y=turn;root.add(post)}
   else{
     put('taper',wood,x,y+.95,z,.17,1.95,.17);put('box',oak,x+.42*cos(turn),y+1.62,z-.42*sin(turn),1.05,.28,.07,0,turn);put('bud',brass,x,y+1.98,z,.22,.22,.22);
   }
   blocks.push({x,z,w:.16,d:.16,h:y+1.9});
 }
 const drawTree=orchard(root,f,kit);
 // 저속 통신에서도 별나무와 길잡이 등은 남아 있어야 한다.
 if(!drawTree){
   const y=land(TREE.x,TREE.z);
   for(let i=0;i<9;i++){const a=i*.698+.2,r=1.7+(i%3)*.5;beam(0x6b4a30,V(TREE.x+sin(a)*.9,y+1.5,TREE.z+cos(a)*.9),V(TREE.x+sin(a)*(r+1.6),y-.15,TREE.z+cos(a)*(r+1.6)),.62-.05*(i%3),.5,'taper')}
   for(let i=0;i<9;i++){const a=i*2.4,r=3.2+(i%4)*1.1,h=y+6.4+(i*1.7)%3;
     beam(0x8a7b5c,V(TREE.x+sin(a)*r,h+1.7,TREE.z+cos(a)*r),V(TREE.x+sin(a)*r,h,TREE.z+cos(a)*r),.02);
     put('rock',i%2?0xffe08a:0x8ff2e4,TREE.x+sin(a)*r,h-.13,TREE.z+cos(a)*r,.3,.36,.3)}
 }
 // 이끼 골을 덮은 돌 홍예
 {
   const s=f.sites.find(q=>q.kind==='nightmoss');
   for(let i=0;i<13;i++){const a=PI*i/12,x=s.x+4.4*cos(a),y=s.y+3.9*sin(a);put('boulder',stone[2+(i%2)],x,y,s.z-2.1+.4*sin(i*2.2),2.1,1.8,2.4,.25*sin(i*3),i*2.1);if(i%3===0)put('bud',0x3f7f4c,x,y+.8,s.z-2,1.5,.4,1.7)}
   for(const [k,h] of [[-4.4,1.4],[4.4,1.4]])blocks.push({x:s.x+k,z:s.z-2.1,w:1.7,d:2,h:s.y+h});
 }
 // 쪽지: 자리마다 말뚝에 꽂힌 종이 한 장
 const notes=[],rough=new T.Group(),posts=palette(rough);root.add(rough);
 for(const s of f.sites)if(s.cands&&s.cands.length>1||s.trap){
   const a=Math.atan2(TREE.x-s.x,TREE.z-s.z),r=s.trap?4.6:3.3,x=s.x+sin(a)*r,z=s.z+cos(a)*r,y=land(x,z);
   notes.push(['SurveyNote',x,y,z,a]);
   posts.put('taper',wood,x,y+.55,z,.13,1.15,.13);
   posts.put('box',cream,x,y+1.12,z,.72,.56,.07,-.16,a);
   blocks.push({x,z,w:.14,d:.14,h:y+1.2});
 }
 posts.finish();installCraft(root,'wild',notes,[rough],120);
 tiles(root,terrain,turf(art,14,14),N,N,40,40);
 finish();

 // 부엌과 바람종 ----------------------------------------------------------
 const hearth=new T.Group();hearth.position.set(FIRE.x,land(FIRE.x,FIRE.z),FIRE.z);root.add(hearth);
 const drop=(x,z)=>land(FIRE.x+x,FIRE.z+z)-hearth.position.y;
 const dishes=f.plates.map((q,i)=>{
   const ring=new T.Mesh(new T.TorusGeometry(.38,.04,5,18).rotateX(-PI/2),new T.MeshBasicMaterial({color:0xffd27a}));
   const item=new T.Mesh(new T.DodecahedronGeometry(.16),new T.MeshLambertMaterial({color:0xd98b4a}));
   const p={i:i+1,x:q.x-FIRE.x,z:q.z-FIRE.z,key:null,ring,item};
   ring.position.set(p.x,drop(p.x,p.z)+.13,p.z);item.position.set(p.x,drop(p.x,p.z)+.3,p.z);item.visible=ring.visible=false;hearth.add(ring,item);return p;
 });
 const broth=new T.Mesh(new T.CircleGeometry(.38,12).rotateX(-PI/2),new T.MeshBasicMaterial({color:0x6b4a2e}));broth.position.y=1.25;hearth.add(broth);
 // Keep the original cubic clue in the mineral puzzle. Use a small cluster
 // of cut crystals on plates and bait stands.
 const servings=new Map(specimens),crystal=models.craft?.get('SaltCluster');
 if(crystal){
   const salt=new T.Mesh(crystal,new T.MeshLambertMaterial({vertexColors:true}));
   salt.name='Craft/SaltCluster';servings.set('shard_cube',salt);
 }
 const craft=kitchen?.attach({group:hearth,plates:dishes,fallback:[],broth,groundY:drop,specimens:servings});
 repaint(hearth);
 if(!craft){const p=palette(hearth);p.put('taper',0x3a3230,0,.9,0,.9,.6,.9);p.put('cone',0xffa64a,0,.35,0,.5,.7,.5);for(const q of dishes)p.put('pole',stone[1],q.x,drop(q.x,q.z)+.06,q.z,.85,.12,.85);p.finish()}
 // 둘러앉는 통나무
 {
   const p=palette(root);
   for(const [a,l] of [[2.2,2.1],[-2.3,2],[3.14,1.7]]){
     const x=FIRE.x+sin(a)*3.1,z=FIRE.z+cos(a)*3.1,log=fixture(kit,'CampLog');
     if(log){log.position.set(x,land(x,z)+.259,z);log.rotation.y=a;log.scale.x*=l*.5;root.add(log)}
     else p.put('pole',wood,x,land(x,z)+.24,z,.5,l,.5,new T.Quaternion().setFromUnitVectors(V(0,1,0),V(cos(a),0,-sin(a))));
   }
   p.finish();
 }
 let gate=null;
 if(eaves){gate=repaint(eaves.clone(true));gate.position.set(BELL.x,land(BELL.x,BELL.z)-.55,BELL.z);gate.rotation.y=.5;gate.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});root.add(gate)}
 else{const p=palette(root),y=land(BELL.x,BELL.z);for(const s of [-1,1])p.put('taper',0xb24a2c,BELL.x+s*1.9,y+1.9,BELL.z,.3,3.8,.3);p.put('box',brass,BELL.x,y+3.8,BELL.z,4.4,.25,.5);p.finish()}

 // 채집 자리 -------------------------------------------------------------
 const single=name=>{const m=specimens?.get(name);return m?repaint(m.clone()):null};
 const stand=(g,mesh,x,y,z,turn=0)=>{mesh.position.set(x,y,z);mesh.rotation.y=turn;mesh.castShadow=mesh.receiveShadow=true;g.add(mesh);return mesh};
 function plain(look){
   const g=new T.Group(),p=palette(g);
   if(look.startsWith('fruit'))p.put('rock',look==='fruit_ripe'?0xb8402c:0x9fbe5a,0,0,0,look==='fruit_ripe'?.55:.36,.5,.5);
   else if(look.startsWith('mushroom')){p.put('taper',cream,0,.3,0,.18,.6,.18);if(look.endsWith('ring'))p.put('pole',cream,0,.42,0,.4,.06,.4);p.put(look.includes('umbrella')?'cone':'peak',0xb9663f,0,.75,0,.85,.35,.85,look.includes('umbrella')?0:PI)}
   else if(look.startsWith('herb')){p.put('taper',0x4c7a3e,0,.5,0,.08,1,.08);for(let i=0;i<3;i++)for(const s of look.includes('paired')?[-1,1]:[i%2?1:-1])p.put(look.endsWith('toothed')?'rock':'bud',0x6f9c52,s*.26,.34+i*.24,0,.44,.06,.2)}
   p.finish();return g;
 }
 function legendary(kind){
   const g=new T.Group(),p=palette(g),glow={icebloom:0xbfeeff,nightmoss:0x6dffae,starstone:0xd9a8ff}[kind];
   if(kind!=='nightmoss')p.put('rock',kind==='icebloom'?0xaebdc9:0x4a4152,0,.3,0,1.5,1,1.4);
   p.finish();
   const q=palette(g);
   for(let i=0;i<9;i++){const a=i*2.4,r=kind==='nightmoss'?.25+.11*i:.12+.05*i;
     if(kind==='nightmoss')q.put('bud',glow,r*sin(a),.09,r*cos(a),.42,.22,.42);
     else q.put('cone',glow,r*sin(a),.86,r*cos(a),.2,.75-.04*i,.2,cos(a)*.6,0,-sin(a)*.6)}
   const before=g.children.length;q.finish(false);
   for(const m of g.children.slice(before))m.material=new T.MeshBasicMaterial();
   g.userData.glow=glow;return g;
 }
 function crate(s){
   const g=new T.Group(),lid=new T.Group(),p=palette(g),q=palette(lid);
   g.position.set(s.trap.x,land(s.trap.x,s.trap.z),s.trap.z);g.rotation.y=s.turn;
   p.put('pole',stone[2],0,.08,0,2.3,.18,2.3);p.put('pole',0x2b231c,0,.18,-.05,1.5,.02,1.5);p.finish();
   installCraft(g,'wild',[['TrapBed']],g.children.slice(),38);
   lid.position.set(0,.18,.75);g.add(lid);
   q.put('box',oak,0,.62,-.75,1.56,.12,1.56);for(const x of [-.72,.72])q.put('box',0xb07a44,x,.3,-.75,.1,.6,1.5);
   for(const z of [-1.45,-.05])q.put('box',0xb07a44,0,z<-1?.3:.52,z,1.5,z<-1?.6:.16,.1);
   for(const z of [-1.2,-.75,-.3])q.put('box',wood,0,.69,z,1.62,.05,.09);for(const x of [-.6,.6])q.put('box',brass,x,.7,-.75,.1,.05,1.6);q.finish();
   const stick=new T.Group(),w=palette(stick);w.put('box',wood,0,.42,0,.1,.95,.1);w.finish();stick.position.set(0,.16,-.62);g.add(stick);root.add(g);
   installCraft(lid,'wild',[['SnareBox']],lid.children.slice(),35);
   installCraft(stick,'wild',[['SnareHook']],stick.children.slice(),31);
   const bait=new T.Group();bait.name='덫에 놓은 미끼';bait.position.set(0,.204,.1);g.add(bait);
   return {lid,stick,bait};
 }
 const shades={fruit:0xb8402c,mushroom:0xb9663f,herb:0x6f9c52,salt:0xcfe3ea};
 const views=f.sites.map(s=>{
   const v={s,rev:-1,g:new T.Group()};root.add(v.g);
   if(s.trap){
     const tracks=createFieldTracks(s.beast.id,s.turn,(x,z)=>land(s.x+x,s.z+z));
     if(tracks){tracks.position.set(s.x,0,s.z);v.g.add(repaint(tracks))}
     v.beast=createFieldBeast(s.beast.id);if(v.beast){v.beast.scale.setScalar(1.35);v.g.add(repaint(v.beast))}
     Object.assign(v,crate(s));
     const stands=new T.Group(),p=palette(stands);v.g.add(stands);
     const trays=s.dishes.map(d=>{
       const y=land(d.x,d.z);p.put('taper',stone[1],d.x,y+.23,d.z,.66,.53,.66);
       return ['BaitTray',d.x,y,d.z];
     });
     p.finish();installCraft(v.g,'wild',trays,[stands],39);
     v.marks=s.dishes.map(d=>{
       const name={fruit:'fruit_ripe',mushroom:'mushroom_umbrella_ring',herb:'herb_paired_toothed',salt:'shard_cube'}[d.key],m=repaint(servings.get(name)?.clone())??new T.Mesh(new T.DodecahedronGeometry(.17),new T.MeshLambertMaterial({color:shades[d.key]}));
       m.scale.setScalar(servings.has(name)?{fruit:.7,mushroom:.42,herb:.4,salt:1.3}[d.key]:1);
       return stand(v.g,m,d.x,land(d.x,d.z)+(d.key==='fruit'||d.key==='salt'?.67:.5),d.z);
     });
   }else if(s.kind==='fruit'){const m=single('orchard_crown');if(m){stand(v.g,m,s.x,s.y,s.z);shadeRoot(s.x,s.z,2.4)}}
   return v;
 });
 function deal(v){
   v.rev=v.s.rev;v.picks?.forEach(m=>m.removeFromParent());const {s}=v;
   v.picks=s.cands.map((c,i)=>{
     const g=new T.Group();g.position.set(s.x+c.x,land(s.x+c.x,s.z+c.z),s.z+c.z);v.g.add(g);
     if(s.kind==='salt'){
       const m=single('salt_outcrop');if(m)stand(g,m,0,0,0,i*2.1);else{const p=palette(g);p.put('rock',stone[3],0,.45,0,1.4,1.1,1.3);p.finish()}
       for(let n=0;n<5;n++){const a=n/5*PI*2+.3,k=single('shard_'+c.look)??new T.Mesh(c.look==='cube'?new T.BoxGeometry(.22,.22,.22):c.look==='hex'?new T.CylinderGeometry(.14,.14,.32,6):new T.IcosahedronGeometry(.17),new T.MeshLambertMaterial({color:0xcfe3ea}));
         k.scale.setScalar(1.5);stand(g,k,sin(a)*.98,.17,cos(a)*.98,a);if(c.look!=='cube')k.rotation.set(n*1.3,a,n*2.1)}
     }else if(!s.cands[1]){
       const plant=specimen(kit,c.look)??legendary(c.look);g.add(plant);
       // Keep the light in the field, even when its pickup disappears.
       if(!v.glow){
         v.glow=new T.PointLight(0xffffff,0,11,1.7);
         v.glow.name='채집물 불빛';root.add(v.glow);
       }
       v.glow.color.setHex(plant.userData.glow);
       v.glow.position.copy(g.position);v.glow.position.y+=1.2;
     }
     else{const m=single(c.look)??plain(c.look);stand(g,m,0,s.kind==='fruit'?c.ok?1.5:2.45+(i%2)*.22:0,0,i*1.7);if(s.kind!=='fruit')m.scale.setScalar(1.25)}
     return g;
   });
 }

 // 제비깃과 제비 -----------------------------------------------------------
 const quill=plants?.getObjectByName('SunQuill');
 const halo=new T.MeshBasicMaterial({color:0xffe39a,transparent:true,opacity:.75,depthWrite:false});
 const plumes=feathers.map(q=>{
   const g=new T.Group();g.position.set(q.x,q.y,q.z);
   const m=quill?repaint(quill.clone(true)):new T.Mesh(new T.ConeGeometry(.2,1.4,4),new T.MeshLambertMaterial({color:0xffc23d,emissive:0x7a4a00}));
   m.position.set(0,0,0);m.scale.setScalar(1.25);
   const ring=new T.Mesh(new T.TorusGeometry(1.35,.05,6,40),halo);g.add(m,ring);root.add(g);return {g,m,ring};
 });
 const birds=[];
 if(swallow)for(let i=0;i<7;i++){const b=repaint(swallow.clone(true));b.scale.setScalar(1.5);b.visible=false;root.add(b);birds.push(b)}
 // 풀밭 -----------------------------------------------------------------
 const trapSites=f.sites.filter(s=>s.trap);
 const nearTrap=(x,z)=>trapSites.some(({trap})=>(trap.x-x)**2+(trap.z-z)**2<1.43**2);
 const sward=grassBed(root,terrain,(x,z)=>nearTrap(x,z)||hypot(x-PORT.x,z-PORT.z)<3.5||
   hypot(x-TREE.x,z-TREE.z)<2.15||hypot(x-FIRE.x,z-FIRE.z)<3||hypot(x-13,z+59)<6.5);
 const sway=meadow(root,{count:15000,height:land,
   root:r=>{const a=r()*PI*2,d=66*Math.sqrt(r());return [d*cos(a),d*sin(a)]},
   bare:(x,z,y)=>nearTrap(x,z)||y<1.35||y>17||trail(x,z)<1.7||hypot(x-PORT.x,z-PORT.z)<4||hypot(x-FIRE.x,z-FIRE.z)<3.4||hypot(x-TREE.x,z-TREE.z)<3.2||hypot(x-13,z+59)<6.5});
 const swayFlowers=flowers?.finish();
 if(art)dapple(root,art);

 let served=null;
 f.blocks.push(...blocks);
 return {root,get views(){return views},
   detach(){
     const own=new Set(blocks);
     for(let i=f.blocks.length-1;i>=0;i--)if(own.has(f.blocks[i]))f.blocks.splice(i,1);
     waiting=null;
   },
   update(t,dt,p,light,camera,hit,reading=false){
     drawTree?.(t,camera,reading);
     sward(t,p,light,hit,camera);
     swayFlowers?.(t,p);
     // Fold the dial into the post when it comes between the lens and the pilot.
     if(spin){
       const dx=camera.position.x-p.x,dz=camera.position.z-p.z;
       const rx=PORT.x-p.x,rz=PORT.z-p.z;
       const k=Math.min(1,Math.max(0,(rx*dx+rz*dz)/(.001+dx*dx+dz*dz)));
       const clearance=hypot(rx-k*dx,rz-k*dz);
       spin(t,false,smooth(.36,.96,clearance));
     }else{
       gem.visible=hypot(p.x-PORT.x,p.z-PORT.z)>2.55;
       gem.rotation.y=t*.8;gem.position.y=land(PORT.x,PORT.z)+1.62+.08*sin(t*1.7);
     }
     moored(t);sway(t,p);flags.forEach(q=>q(t));
     if(craft){craft.flame.scale.set(1+.08*sin(t*11),1+.16*sin(t*8.3),1+.08*cos(t*9));craft.heart.scale.y=1+.2*sin(t*13)}
     dishes.forEach((q,i)=>{q.key=f.plates[i].key;if(!craft)q.item.visible=!!q.key});
     craft?.sync(served);
     for(const v of views){
       const {s}=v;
       if(s.cands){
         const hide=!s.cands[1]&&!f.open();v.g.visible=!hide;
         if(v.rev!==s.rev||!v.picks)deal(v);
         s.cands.forEach((c,i)=>{v.picks[i].visible=!(c.ok&&s.rest)});
         if(v.glow)v.glow.intensity=!hide&&v.picks[0].visible?9:0;
         continue;
       }
       const q=s.trap,k=f.coming(s);
       v.lid.rotation.x+=((q.done?0:.75)-v.lid.rotation.x)*(1-Math.exp(-dt*(q.done?16:7)));
       v.lid.rotation.z=q.caught?.045*sin(t*5.5):0;
       v.stick.rotation.z=q.done?1.4:0;v.stick.position.x=q.done?.95:0;
       v.bait.visible=!!q.bait&&!q.done;
       if(v.bait.visible&&v.bait.userData.food!==q.bait){
         const source=v.marks[s.dishes.findIndex(d=>d.key===q.bait)];
         if(source){
           const food=source.clone();food.visible=true;food.position.set(0,['fruit','salt'].includes(q.bait)?.16:0,0);
           v.bait.clear();v.bait.add(food);v.bait.userData.food=q.bait;
         }
       }
       v.marks.forEach((m,i)=>{m.visible=q.bait!==s.dishes[i].key});
       if(v.beast){
         v.beast.visible=k!==null;
         if(k!==null){const at=s.at(-6+k*8.7,0);v.beast.position.set(at.x,land(at.x,at.z)+.04+Math.abs(sin(k*15))*(s.beast.id==='rabbit'?.24:.07),at.z);v.beast.rotation.y=s.turn+PI;poseFieldBeast(v.beast,k)}
       }
     }
     plumes.forEach((q,i)=>{q.g.visible=!(f.feathers>>i&1);q.g.position.y=feathers[i].y+.18*sin(t*1.6+i);q.m.rotation.y=t*.9;q.ring.lookAt(p.x,p.y+1.5,p.z)});
     birds.forEach((b,i)=>{b.visible=f.song;const a=t*(.5+.05*i)+i*.9,r=8+i*1.1;b.position.set(TREE.x+r*cos(a),land(TREE.x,TREE.z)+9.5+1.6*sin(a*1.7+i),TREE.z+r*sin(a));b.rotation.set(0,-a+PI,.35)});
   },
   serve(dish){served=dish}
 };
}
