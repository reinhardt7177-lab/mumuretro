import * as T from 'three';
import {V,noise,palette} from './paint.js';
import {ground,smooth} from './ground.js';
import {lumira} from './lumira.js';
import {heights} from './heights.js';
import {bundle,starfield} from './outcrop.js';
import {newcomer} from './residents.js';
import {spots,perch,gusts,path} from './last.js';
import {packet,prop} from './postalArt.js';
import {inMetres} from './coastDetail.js';
import {freshBook} from './readerBook.js';

const GOLD=0xffc45b,PAPER=0xfff4d2,INK=0x4c5a66,MOTES=130,LAMPS=72;
// 새 수첩의 빈 장. 적을 수 있는 자리마다 한 장씩 떠서 기다린다.
function sheet(parent,s){
 const g=new T.Group(),{put,finishLandmark}=palette(g);
 for(const k of [-1,1]){
   put('box',PAPER,k*.22,0,0,.42,.03,.58,0,0,k*.16);put('box',0x9d5b35,k*.22,-.035,0,.46,.03,.63,0,0,k*.16);
   for(let i=0;i<4;i++)put('box',0xd9c79c,k*.22,.024,-.18+i*.12,.28,.012,.018,0,0,k*.16);
 }
 // 깃펜은 비스듬히 서서 멀리서도 눈에 띈다.
 put('taper',INK,.34,.24,.1,.035,.62,.035,.2,0,-.5);
 for(let i=0;i<5;i++)for(const k of [-1,1])put('blade',i%2?0xfff1c4:GOLD,.46+i*.045,.42+i*.085,.12+k*.045,.1,.2,.05,.2,0,-.5-k*.5);
 finishLandmark();
 g.children[0].material.emissive=new T.Color(0x5a4520);g.rotation.x=.5;
 const spot=new T.Group(),glow=new T.Mesh(new T.RingGeometry(.62,.72,40).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0xffe08a,transparent:true,opacity:.7,depthWrite:false}));
 glow.position.y=.06;spot.add(g,glow);spot.position.set(s.x,s.y,s.z);spot.visible=false;parent.add(spot);
 return {s,spot,g,glow};
}
function lamps(parent){
 const rng=noise(1224),body=new T.InstancedMesh(new T.CylinderGeometry(.34,.24,.62,8),new T.MeshBasicMaterial({color:0xffb65a}),LAMPS),rim=new T.InstancedMesh(new T.CylinderGeometry(.37,.37,.07,8),new T.MeshBasicMaterial({color:0xfff0b8}),LAMPS);
 // 마을에서, 고개에서, 들판에서, 나루에서. 바람 하나를 탈 때마다 한 무리씩 오른다.
 const from=[[0,-3,15,6],[0,52,9,4],[4,70,12,9],[0,92,7,7]],q=Array.from({length:LAMPS},(_,i)=>{
   const [x,z,w,d]=from[i%4],a=rng()*6.283,r=Math.sqrt(rng()),u=x+Math.cos(a)*r*w,v=z+Math.sin(a)*r*d;
   return {x:u,z:v,y:Math.max(0,ground(u,v))+1,band:i%4,wait:rng()*5,up:1.5+rng()*1.3,sway:rng()*6.283,s:.8+rng()*.7};
 });
 for(const m of [body,rim]){m.frustumCulled=false;m.visible=false;parent.add(m)}
 const m4=new T.Matrix4(),since=[-1,-1,-1,-1];
 let paper=false;
 function draw(t,dt,stage){
   for(let i=0;i<4;i++)since[i]=i<stage?Math.max(0,since[i])+dt:-1;
   body.visible=stage>0;rim.visible=!paper&&body.visible;
   if(!stage)return;
   let count=0;
   for(const l of q){
     const u=since[l.band]-l.wait,h=u<0?0:46*(1-Math.exp(-u*l.up/46)),s=u<0?0:l.s*smooth(0,1.2,u);
     if(s<.002)continue;
     const x=l.x+1.4*Math.sin(t*.35+l.sway)*smooth(0,9,h),z=l.z+h*.24+1.1*Math.cos(t*.29+l.sway)*smooth(0,9,h);
     body.setMatrixAt(count,m4.makeScale(s,s,s).setPosition(x,l.y+h,z));
     if(!paper)rim.setMatrixAt(count,m4.setPosition(x,l.y+h-.31*s,z));
     count++;
   }
   body.count=rim.count=count;
   body.instanceMatrix.needsUpdate=true;
   if(!paper)rim.instanceMatrix.needsUpdate=true;
 }
 draw.dress=kit=>{
   const geo=inMetres(kit?.get('PaperLight'));
   if(!geo)return;
   paper=true;body.name='마을에서 띄운 종이등';
   body.geometry=geo;body.material.color.set(0xffffff);body.material.vertexColors=true;body.material.needsUpdate=true;
   rim.visible=false;
 };
 return draw;
}

export function lantern(town,snow,avatar,last,camera){
 const quiet=matchMedia('(prefers-reduced-motion: reduce)'),sheets=spots.map(s=>sheet(s.ice?snow:town,s));
 const air=new T.Group();town.add(air);
 const stars=starfield(air);stars.position.z=60;
 const drawLamps=lamps(air),drawSky=heights(air);
 // 바람기둥은 뜬 금빛 가루로만 보인다. 땅에서 꼭대기까지 감아 오른다.
 const motes=new T.InstancedMesh(new T.OctahedronGeometry(.5),new T.MeshBasicMaterial({color:0xffe9a8,transparent:true,opacity:.86,depthWrite:false}),MOTES),dummy=new T.Object3D(),rng=noise(77);
 const mote=Array.from({length:MOTES},()=>({a:rng()*6.283,r:.7+2*Math.sqrt(rng()),u:rng(),v:.8+rng()*.6}));
 motes.frustumCulled=false;motes.visible=false;air.add(motes);
 const ring=new T.Mesh(new T.TorusGeometry(2.7,.06,6,56).rotateX(Math.PI/2),new T.MeshBasicMaterial({color:0xffdf8a,transparent:true,opacity:.8,depthWrite:false}));
 ring.visible=false;air.add(ring);
 // 등에 멘 소포와, 손을 떠난 소포.
 const worn=bundle(true);worn.scale.setScalar(.62);worn.position.set(0,1.02,-.34);worn.rotation.x=.12;worn.visible=false;avatar.add(worn);
 const free=bundle(true);free.visible=false;air.add(free);
 let seal,thread,trace,normalSize=1;
 const TRAIL=80,dust=new T.InstancedMesh(new T.OctahedronGeometry(.5),new T.MeshBasicMaterial({color:0xffdf8a,transparent:true,opacity:.85,depthWrite:false}),TRAIL);
 dust.frustumCulled=false;dust.visible=false;air.add(dust);
 // 고개로 돌아온 루미라. 싸우던 때의 문양과 그림자는 쓰지 않는다.
 let wings=null,lead={x:0,z:1};
 const roost=new T.Group();air.add(roost);
 const queen={x:0,z:0,face:0,calm:'travel',mode:'',air:true,storm:true,impact:0,hurt:0,feathers:0,phase:1,timer:0,delay:1},acting={queen,trial:false,hp:5,blowing:false};
 const butterfly=(t,dt)=>{
   if(!wings){wings=lumira(roost);roost.traverse(o=>{if(o.geometry?.type==='CircleGeometry')o.visible=false;o.layers.enable(3)})}
   wings(acting,t,dt);
 };
 // 다음 여행자. 같은 나루에 내려 새 수첩을 펴 든다.
 let next=null,pagesArt,brass;
 function traveller(){
   next=newcomer(air,pagesArt,brass);next.body.position.set(0,1.76,94);
   const box=seal?.clone()??bundle(true);box.position.set(.95,seal?.04:.26,.1);box.rotation.y=.5;box.scale.setScalar(.95);next.body.add(box);
 }
 let shown=0;
 return {
  prepare(kit,beam,parts,renderer,camera,scene,sky,reader){
    pagesArt=reader;brass=kit;
    drawLamps.dress(sky);drawSky.dress(sky);
    const arch=inMetres(sky?.get('SilkCurrent'));
    if(arch){
      ring.name='루미라의 비단길';ring.geometry=arch;
      ring.material.color.set(0xffffff);ring.material.vertexColors=true;ring.material.needsUpdate=true;
    }
    trace=beam?.(air);
    if(!wings)wings=lumira(roost);
    wings.dress(parts);
    roost.traverse(o=>{if(o.geometry?.type==='CircleGeometry')o.visible=false;o.layers.enable(3)});
    const model=packet(kit,true,'sky');
    if(model)this.useLetter(model);
    if(reader?.has('QuestionBook')&&reader.has('BlankQuill')){
      const blank=freshBook(reader),nib=prop(reader,'BlankQuill','sky');
      blank.scale.setScalar(1.46);
      for(const {g} of sheets){
        g.clear();g.add(blank.clone(),nib.clone());
      }
    }
    // Compile the epilogue with coast lighting before the final gust.
    return renderer.compileAsync(air,camera,scene).catch(error=>console.warn('종장 준비',error.message));
  },
  useLetter(model){
    if(seal||!model)return;
    // Do not reparent the original or inherit its open-lid pose from the deck.
    seal=model.clone();seal.visible=true;seal.position.set(0,0,0);seal.rotation.set(0,0,0);
    seal.scale.setScalar(.78);seal.children[1].rotation.x=0;
    seal.traverse(o=>{o.castShadow=o.receiveShadow=false});
    free.children[0].visible=false;free.add(seal);
    const carried=seal.clone();carried.scale.setScalar(.9);carried.position.set(0,-.18,-.1);
    worn.children[0].visible=false;worn.add(carried);
    thread=seal.getObjectByName('SilkFeather');
    if(thread)normalSize=thread.scale.x;
  },
  update(t,dt,film,ice,p,hush,writing){
   const blanks=last.blanks(ice);
   for(const {s,spot,g,glow} of sheets){
     spot.visible=!writing&&!film&&blanks.includes(s);
     if(!spot.visible)continue;
     g.position.y=1.25+1.28*smooth(2.1,.45,Math.hypot(s.x-p.x,s.z-p.z))+.1*Math.sin(t*2+s.x);g.rotation.y=quiet.matches?.4:t*.6;glow.scale.setScalar(1+.08*Math.sin(t*3));
   }
   const id=film?.id,send=id==='send'?film.t:-1,tied=last.flying||id==='bind'&&film.t>4.4;
   worn.visible=tied&&id!=='bind';
   trace?.update(send,film?.from,camera);
   stars.visible=!ice&&hush>.02;stars.material.opacity=hush*(.88+.08*Math.sin(t*1.3));
   air.visible=!ice;
   if(ice)return;
   const night=last.flying||send>=0&&send<14;
   drawLamps(t,dt,night?send>=0?4:last.step+1:0);
   drawSky(t,dt,night||id==='bind'&&film.t>4.4,send>=0?4:last.step,send>=0?film.from:p,camera.position,send);
   const g=last.gust();
   motes.visible=ring.visible=last.flying&&!film;
   if(motes.visible){
     const floor=Math.max(-.4,ground(g.x,g.z));
     mote.forEach((m,i)=>{
       const u=(m.u+t*.13*m.v)%1,a=m.a+t*1.5+u*5,k=smooth(0,.08,u)*smooth(1,.93,u);
       dummy.position.set(g.x+Math.cos(a)*m.r,floor+(g.top-floor)*u,g.z+Math.sin(a)*m.r);dummy.rotation.set(0,-a,.5);
       dummy.scale.set(.1*k,.62*k,.1*k);dummy.updateMatrix();motes.setMatrixAt(i,dummy.matrix);
     });
     motes.instanceMatrix.needsUpdate=true;
     ring.position.set(g.x,g.top,g.z);
     ring.rotation.y=quiet.matches?0:t*.18;
     ring.scale.setScalar(quiet.matches?1:1+.025*Math.sin(t*4));
   }
   // 다음 바람이 솟을 꼭대기에서 날갯짓하며 기다린다. 그림은 발밑 1.5m를 땅으로 친다.
   const here=last.waiting&&!film||id==='bind'&&film.t<5.6,away=last.flying&&!film||id==='bind'&&film.t>=5.6||send>=0&&send<14;
   roost.visible=here||away;
   if(roost.visible){
     const d=Math.hypot(g.x-p.x,g.z-p.z);
     // 다음 바람 너머에서, 나는 이의 눈높이보다 조금 위로 앞장선다.
     if(d>3.4)lead={x:(g.x-p.x)/d,z:(g.z-p.z)/d};
     const outgoing=send>=0;
     const sail=outgoing?smooth(1,5,send):0;
     roost.scale.setScalar(outgoing?.74:1);
     const at=here?perch:outgoing?{x:film.from.x-1.83-6.1*sail,y:film.from.y+.38+3.4*sail,z:film.from.z+13.65+4.4*sail}:{x:g.x+lead.x*7,y:Math.min(g.top+1,p.y+2.4),z:g.z+lead.z*7},k=shown?1-Math.exp(-dt*1.6):1;
     roost.position.lerp(V(at.x,at.y-1.5,at.z),outgoing?1:k);shown=1;
     const face=Math.atan2(p.x-roost.position.x,p.z-roost.position.z);
     if(outgoing)queen.face=face;
     else queen.face+=Math.atan2(Math.sin(face-queen.face),Math.cos(face-queen.face))*(1-Math.exp(-dt*3));
     acting.blowing=away;butterfly(t,dt);
     // 보는 이의 코앞을 날개로 가리지 않는다.
     roost.visible=send<8.4&&(!!film||camera.position.distanceTo(roost.position)>9);
   }else shown=0;
   const u=send<0?-1:send/13;
   const wrapping=id==='bind'&&film.t<5.65;
   if(thread){
     const wrap=wrapping?smooth(2.67,4.65,film.t):1;
     thread.scale.setScalar(Math.max(.0001,wrap)*normalSize);
     thread.rotation.y=(1-wrap)*2.2;
   }
   free.visible=wrapping||u>=0&&u<1;
   dust.visible=u>=0&&u<1;
   if(wrapping){
     free.position.set(0,14.34+.08*Math.sin(t),49.52);
     free.rotation.set(-.24,2.65+.08*Math.cos(t),.04);
     free.scale.setScalar(1.6-.91*smooth(4.95,5.65,film.t));
   }else if(free.visible){
     free.position.copy(path(film.from,u));free.rotation.set(-.46+.08*Math.sin(t*2),3.62+u*1.3,.09*Math.sin(t*1.6));free.scale.setScalar(1.54+.57*smooth(3.36,4.72,send));
     for(let i=0;i<TRAIL;i++){
       const v=u-i*.0035;
       dummy.position.copy(path(film.from,Math.max(0,v))).add(V(.3*Math.sin(i*2.4)*i/40,-.25*i/40,.3*Math.cos(i*3.1)*i/40));dummy.rotation.set(i,t*2+i,0);
       dummy.scale.setScalar(v<0?0:.24*(1-i/TRAIL)*(.6+.4*Math.sin(t*9+i*2)));dummy.updateMatrix();dust.setMatrixAt(i,dummy.matrix);
     }
     dust.instanceMatrix.needsUpdate=true;
   }
   if(send>=14&&!next)traveller();
   if(next){
     next.body.visible=send>=14;
     const read=smooth(23.1,24.3,send);
     next.body.rotation.y=Math.PI*(1-read);next.update(t,read,false,film?.page);
   }
 }};
}
