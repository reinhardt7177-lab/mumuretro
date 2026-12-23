import * as T from 'three';
import {lumira} from './lumira.js';
import {starArts} from './starlight.js';
import {joint} from './model.js';
import {V,palette} from './paint.js';
import {smooth} from './ground.js';
import {HIGH} from './duel.js';

// 갈기에 앉은 얼음 갑옷. 들이받으면 벗겨지고 머리 위로 별이 돈다.
function frostShell(model){
 const g=new T.Group(),{put,finishLandmark}=palette(g);
 for(let row=0;row<3;row++)for(let i=0;i<11;i++){
   const a=(i-5)*.29,r=.62+row*.13,h=.62-row*.09;
   put('taper',row%2?0x9fe6fb:0xdcfbff,Math.sin(a)*r,.72+Math.cos(a)*r*.86,.24-row*.3,.2,h,.2,-.5-row*.32,0,-a);
 }
 for(const s of [-1,1])put('taper',0xc4f4ff,s*.34,.98,.6,.16,.42,.13,1.1,0,s*.5);
 finishLandmark();
 g.traverse(o=>{if(o.material){o.material=o.material.clone();o.material.emissive=new T.Color(0x1c5f86);o.material.emissiveIntensity=.55}});
 const stars=new T.Group(),gem=new T.OctahedronGeometry(.1),gold=new T.MeshBasicMaterial({color:0xffd766});
 for(let i=0;i<4;i++){const m=new T.Mesh(gem,gold),a=i*Math.PI/2;m.position.set(Math.cos(a)*.62,0,Math.sin(a)*.62);stars.add(m)}
 stars.position.y=1.92;model.add(g,stars);return {ice:g,stars};
}
function spirit(parent,boss,id){
 const unit=new T.Group();parent.add(unit);
 unit.name=boss?'서리갈기':'방울이';
 const j=joint(unit),{ball,beam,lock}=j;
 const coat=boss?0x36519b:id?0x177e84:0xee7525,white=0xfff1ca,gold=0xffb32e;
 const pale=boss?0xb9f5ff:0xf9dd86,ink=0x172848;
 ball(coat,0,.621,0,1.32,1.15,1.18);
 ball(ink,0,.696,.331,1.079,.742,.65);
 for(const s of [-1,1]){
   ball(white,s*.201,.721,.621,.116,.213,.091);
   ball(gold,s*.232,.601,.615,.098,.033,.046);
   ball(ink,s*.406,.184,.166,.431,.321,.584);
   ball(coat,s*.602,.471,.174,.288,.387,.328,.13,0,s*.36);
   if(boss){
     for(let i=0;i<5;i++){
       const u=i*.174;
       lock(i%2?0x4076ab:0x4bb5d2,[[s*.49,.69,.12],[s*.8,1.12-u,.06],
         [s*(1.19-u*.28),1.35-u,-.26]],.113,.66);
     }
     for(let i=0;i<3;i++){
       const y=1.31+.054*i;
       ball(i%2?ink:gold,s*(.534+.091*i),y,.016,.081,.277,.321,0,0,-s*.49);
     }
     for(let i=0;i<4;i++){
       const u=i*.48;
       lock(i%2?0x8bdde9:0xc2faff,[[s*.394,.668,.23],[s*(.52+.146*Math.sin(u)),.86-i*.099,.198],
         [s*(.77+.164*Math.sin(u)),1.12-i*.25,-.102]],.162);
     }
     lock(0x2b3358,[[s*.236,1.039,.005],[s*.491,1.341,.023],[s*.721,1.457,.009],[s*.72,1.743,-.15]],.162);
     ball(gold,s*.392,1.251,.036,.323,.104,.349,0,0,-.84*s);
     ball(white,s*.23,.876,.602,.327,.076,.096,0,0,s*.314);
   }else{
     lock(s===1?0x77b53b:0xb9c433,[[0,1.071,0],[s*.16,1.359,0],[s*.494,1.382,-.019]],.112,.57);
     for(let i=0;i<3;i++)lock(id?0x5ddfcf:0xffcb4d,[[s*.46,.65,.13],[s*.62,.72-i*.11,.27],
       [s*(.81-i*.037),.93-i*.19,.11]],.081,.57);
     ball(0xff8d5b,s*.321,.59,.604,.116,.051,.048);
     ball(0xffffe4,s*.217,.765,.668,.049,.056,.05);
   }
 }
 if(!boss){
   for(let i=0;i<6;i++){
     const a=i*Math.PI/3;
     ball(white,.12*Math.cos(a),1.124+.088*Math.sin(a),.245,.145,.145,.116);
   }
   ball(gold,0,1.124,.321,.15,.15,.079);
 }else{
   for(let i=0;i<7;i++)ball(pale,(i-3)*.159,.403+.035*Math.abs(i-3),.466,.283,.241,.318);
   j.box(gold,0,1.006,.53,.223,.223,.138,0,0,.79);
   j.box(0x168db1,0,1.003,.614,.121,.121,.058,0,0,.79);
   beam(gold,V(-.16,.34,.624),V(.16,.34,.624),.054);
   ball(gold,0,.247,.631,.247,.231,.193);
 }
 const model=j.finish(),mat=model.children[0].material.clone();
 const shell=boss?frostShell(model):null;
 model.children[0].material=mat;
 const footprint=new T.Mesh(new T.CircleGeometry(.601,24).rotateX(-Math.PI/2),new T.MeshBasicMaterial({
   color:0x192344,transparent:true,opacity:.26,depthWrite:false}));
 unit.add(footprint);
 return {unit,model,mat,footprint,shell};
}
function ring(scene,color,opacity,inner=0,arc=Math.PI*2){
 const m=new T.Mesh(new T.RingGeometry(inner,1,72,1,0,arc).rotateX(-Math.PI/2),
   new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,side:T.DoubleSide}));
 scene.add(m);m.visible=false;return m;
}
export function battleView(scene,a,art){
 const queen=lumira(scene),arts=starArts(scene,art);
 const cast=a.foes.map(e=>spirit(scene,e.boss,e.id));
 const zone=ring(scene,0xe13328,.24),edge=ring(scene,0xff4821,.96,.952),timer=ring(scene,0xffce43,.87,.935);
 const swing=ring(scene,0x80fcfa,.93,.76,3.12),inner=ring(scene,0xfff6c8,.96,.93,3.07);
 const wave=ring(scene,0xd8faff,.96,.84),trail=ring(scene,0x7ce9fc,.93,.87);
 const sparks=new T.InstancedMesh(new T.OctahedronGeometry(.079),new T.MeshBasicMaterial({color:0xffdf87}),22);
 sparks.visible=false;sparks.frustumCulled=false;scene.add(sparks);
 const matrix=new T.Matrix4(),start=V();
 let age=1;
 return {
   effect(e,artId=a.art,p,heavy){
     if(art){
       const melee=artId==='sword';
       const reach=(e.boss?.94:.54)/Math.max(1,Math.hypot(p.x-e.x,p.z-e.z));
       art.effects.contact(melee?(heavy?2:1):4,e.x+(p.x-e.x)*reach,
         e.y+(e.royal?p.y>=HIGH?3.9:1.66:e.boss?1.27:.85),e.z+(p.z-e.z)*reach);
       if(!melee)arts.burst(e,artId);
       return;
     }
     age=0;start.set(e.x,e.y+(e.royal?(e.air?3.4:2):e.boss?1.4:.8),e.z);
     if(artId==='spell')arts.burst(e);
   },
   update(p,ice,t,dt,avatar,ground,active,yaw=0){
     const floor=ice?()=>1.5:ground;
     const pose=active&&a.hp?a.patterns?.sample(a.foe):null;
     for(const e of a.foes){
       const {unit,model,mat,footprint,shell}=cast[e.id];
       unit.visible=e.boss===ice&&(!e.dead||e.timer>0||!!e.calm);
       if(!unit.visible)continue;
       const wind=e.mode==='wind'?1-e.timer/e.delay:0;
       const squat=wind*.21,scale=(e.boss?2.02:.98)*(e.dead&&!e.calm?smooth(0,.6,e.timer):1);
       const seat=e.calm||e;
       unit.position.set(seat.x,floor(seat.x,seat.z)+.025,seat.z);
       unit.rotation.y=e.calm?.25:e.face;
       const hopping=Math.abs(Math.sin(t*(e.mode==='chase'?6.8:3.1)+e.id));
       model.position.y=.049+(e.mode==='chase'?.238:.124)*hopping*(e.calm?.35:1)+(e.dead&&!e.calm?1-e.timer:0);
       const recoil=art?.effects.recoil(e.hurt)??e.hurt*4;
       const drive=e===a.foe&&pose?pose[4]:0;
       model.position.z=-.23*recoil+(e.pattern===3?drive:0);
       if(e.pattern!==3)model.position.y+=drive;
       model.rotation.x=wind*.21-.36*recoil;
       model.rotation.z=.12*recoil+(1-wind)*Math.sin(t*(e.mode==='chase'?6.8:2.6))*(e.boss?.041:.102);
       if(shell){
         const dizzy=!e.armor&&e.mode==='rest';
         shell.ice.visible=e.armor&&!e.calm&&!e.dead;shell.stars.visible=dizzy;shell.stars.rotation.y=t*4;
         if(dizzy){model.rotation.z+=.17*Math.sin(t*5);model.rotation.x+=.16}
         if(e.mode==='rush')model.rotation.x+=.42;
         // 돌진하기 전에 발을 구르며 떤다.
         if(e.mode==='wind'&&e.lane)model.position.x=.05*Math.sin(t*46)*wind;else model.position.x=0;
       }
       model.scale.set((1+squat)*scale,(1-squat)*scale,scale);
       mat.emissive.setRGB(2.7*e.hurt+wind*.55,e.hurt*1.5,e.hurt);
       footprint.scale.setScalar(scale);
     }
     const e=a.foe;
     for(const r of [zone,edge,timer,wave,swing,inner,trail])r.visible=false;
     if(!a.patterns&&(e?.mode==='wind'||e?.mode==='rest'&&!e.royal)){
       const wind=e.mode==='wind';
       for(const r of wind?[zone,edge,timer]:[wave]){
         const f=wind?1-e.timer/e.delay:(e.boss?.96:1.32)-e.timer;
         r.visible=wind||f<.31;
         r.position.set(e.mark.x,floor(e.mark.x,e.mark.z)+.049,e.mark.z);
         r.scale.setScalar(e.radius*(r===timer?f:r===wave?.38+2.64*f:1));
         if(!ice&&r.visible){
           const pos=r.geometry.attributes.position;
           for(let i=0;i<pos.count;i++){
             const x=r.position.x+pos.getX(i)*r.scale.x,z=r.position.z+pos.getZ(i)*r.scale.z;
             pos.setY(i,(floor(x,z)+.064-r.position.y)/Math.max(.001,r.scale.y));
           }
           pos.needsUpdate=true;
         }else if(ice&&r.userData.terrain){
           const pos=r.geometry.attributes.position;
           for(let i=0;i<pos.count;i++)pos.setY(i,0);
           pos.needsUpdate=true;
         }
         r.userData.terrain=!ice;
         if(r===wave)r.material.opacity=Math.max(0,.98-f*3);
       }
     }
     if(active&&a.swing>0&&!avatar.userData.sockets?.motion){
       const f=1-a.swing/(a.combo===3?.51:.33);
       avatar.rotation.y=a.angle;
       if(!avatar.userData.navigator)avatar.userData.armR.rotation.x=-1.43*Math.sin(Math.PI*f);
       for(const r of [swing,inner]){
         r.visible=true;r.position.set(p.x,p.y+.67,p.z);
         r.rotation.set(.113*Math.sin(5*f),a.angle-Math.PI+(f-.5)*(a.combo===2?-2:2),.146);
         r.scale.setScalar((r===inner?.81:.95)*(.8+Math.sin(f*2.06)*(a.combo===3?3.69:3.14)));
         r.material.opacity=.84*Math.sin(f*Math.PI);
       }
     }
     if(!art&&active&&a.dash>0){
       trail.visible=true;trail.position.set(p.x,p.y+.12,p.z);
       trail.scale.setScalar(1.45-a.dash*3.2);trail.material.opacity=3.16*a.dash;
       avatar.rotation.z=.42*Math.sin(12*a.dash);
     }else avatar.rotation.z=0;
     queen(a,t,dt,art?.effects.recoil(a.queen.hurt),a.trial?pose:null);arts.draw(a,p,t,dt,avatar,active,yaw);
     age+=dt;sparks.visible=active&&age<.43;
     if(sparks.visible){
       for(let i=0;i<sparks.count;i++){
         const u=age/.43,s=1-u;
         matrix.makeScale(s,s*1.71,s).setPosition(start.x+u*1.38*Math.sin(i*26),
           start.y+u*(2.46+Math.cos(i*17))-2.88*u*u,start.z+u*1.38*Math.cos(i*26));
         sparks.setMatrixAt(i,matrix);
       }
       sparks.instanceMatrix.needsUpdate=true;
     }
   }
 };
}
