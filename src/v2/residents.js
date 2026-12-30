import * as T from 'three';
import {V} from './paint.js';
import {joint,expeditionFit,insignia,atDistance} from './model.js';
import {hasKit,crown,equip,uniform} from './neighbours.js';
import {expression} from './expression.js';
import {blinkAt,hail} from './manners.js';
import {names} from './letters.js';
import {fixture,prop} from './postalArt.js';
import {readerBook} from './readerBook.js';
import {lensDistance} from './coastDetail.js';

const {sin,cos,PI}=Math;
const still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const cream=0xffedc7,gold=0xffb53a,red=0xc73821,navy=0x233c5c,teal=0x156268;
const skin=0xffbc89,leather=0x713b27,sole=0x41261f;
const coats={baker:0xd55127,fisher:teal,porter:navy,keeper:0xbd3628,next:0x2f8a83};

function portrait(body,id){
 const j=joint(body,V(0,1.35,0),'머리'),{ball,lock,lathe,beam,box}=j;
 const hair={baker:0x723222,fisher:0x77604f,porter:0x39211c,keeper:0x41302e,next:0x8a4526}[id];
 const streak={baker:0xa8502c,fisher:0xd2c5aa,porter:0x5b3021,keeper:0x75473b,next:0xb96a35}[id];
 ball(hair,0,1.65,-.05,.731,.71,.68);
 for(const s of [-1,1]){
   ball(skin,.32*s,1.552,.034,.105,.145,.093);
   ball(gold,.329*s,1.49,.067,.043,.05,.039);
   for(let i=0;i<4;i++){
     const z=.13-i*.088;
     lock(i===1?streak:hair,[[s*.25,1.8,z],[s*.315,1.635,z],[s*.34,1.52,z-.07],[s*.38,1.491,z-.11]],.061);
   }
   for(let i=0;i<3;i++){
     const q=i*.042;
     lock(i===1?streak:hair,[[-.068,1.928,.106],[s*(.082+q),1.858,.235-q],
       [s*(.172+q),1.762+q,.26-q],[s*.3,1.632+q,.097]],.062);
   }
 }
 lock(hair,[[-.112,1.93,.131],[-.063,1.832,.272],[.002,1.762,.313],[.112,1.727,.28]],.043);
 if(id==='baker'){
   // The cloth band holds the puffs of the baker's cap together.
   for(let i=0;i<8;i++){
     const a=i*PI/4;
     ball(cream,.244*sin(a),2.019+.034*sin(a),.208*cos(a)-.045,.39,.36,.363);
   }
   ball(cream,0,2.084,-.046,.59,.299,.522);
   lathe(cream,0,-.04,[[.351,1.81],[.373,1.87],[.372,1.949]]);
   ball(hair,0,1.844,.188,.488,.129,.229);
   lathe(red,0,-.04,[[.37,1.848],[.378,1.88]]);
   for(const s of [-1,1]){
     ball(hair,s*.315,1.446,-.183,.29,.28,.32);
     ball(red,s*.313,1.537,-.157,.232,.102,.28);
   }
   for(let i=0;i<6;i++)ball(cream,.263+.058*sin(i*PI/3),1.867+.058*cos(i*PI/3),.236,.069,.075,.066);
   ball(gold,.263,1.867,.268,.071,.074,.05);
 }else if(id==='fisher'){
   lathe(0xd99032,0,-.04,[[0,1.798],[.565,1.787],[.571,1.821],[.355,1.9],[.304,2.062],[0,2.09]]);
   lathe(teal,0,-.04,[[.369,1.899],[.345,1.959]]);
   lathe(cream,0,-.04,[[.57,1.798],[.575,1.819]]);
   for(const s of [-1,1]){
     lock(streak,[[s*.019,1.519,.348],[s*.103,1.512,.333],[s*.178,1.536,.288]],.024);
     beam(leather,V(s*.33,1.617,.098),V(s*.085,1.31,.226),.014);
   }
   ball(red,.289,1.952,.205,.09,.103,.083);
   lock(cream,[[.289,1.952,.205],[.379,2.045,.16],[.442,2.165,.101]],.039);
 }else if(id==='next'){
   // 아직 모자도 훈장도 없다. 삐친 머리와 별 머리핀, 뒤로 묶은 꽁지머리.
   for(let i=0;i<5;i++)lock(i%2?streak:hair,[[(i-2)*.07,1.94,-.08],[(i-2)*.13,2.06+.03*(i%2),-.12],[(i-2)*.19,2.1-.04*Math.abs(i-2),-.24]],.06);
   lock(hair,[[0,1.78,-.33],[.05,1.7,-.52],[.02,1.5,-.6],[.1,1.34,-.56]],.12);
   ball(red,.01,1.76,-.38,.17,.14,.12);
   for(let i=0;i<5;i++)ball(gold,-.27+.05*sin(i*PI*.4),1.83+.05*cos(i*PI*.4),.2,.05,.05,.04);
 }else if(id==='porter'){
   ball(navy,0,1.928,-.044,.85,.364,.758,0,0,.11);
   lathe(red,0,-.028,[[.367,1.823],[.389,1.912]]);
   ball(sole,0,1.831,.26,.66,.066,.431,-.12);
   box(cream,0,1.945,.357,.206,.124,.028);
   for(const s of [-1,1])beam(leather,V(.095*s,1.994,.373),V(0,1.933,.373),.013);
   ball(gold,0,1.935,.38,.045,.045,.028);
 }else{
   ball(teal,0,1.841,-.068,.791,.554,.739);
   lathe(cream,0,-.039,[[.368,1.798],[.399,1.829],[.389,1.904],[.343,1.93]]);
   for(let i=0;i<20;i++)box(red,.392*sin(i*PI/10),1.861,-.039+.392*cos(i*PI/10),.042,.042,.019,0,i*PI/10,.785);
   ball(cream,-.061,2.142,-.057,.204,.206,.21);
   for(const s of [-1,1]){
     ball(cream,.358*s,1.59,.011,.186,.339,.317);
     ball(red,.424*s,1.59,.011,.089,.22,.208);
   }
 }
 const head=j.finish(),anchor=new T.Group();
 anchor.position.y=-1.35;head.add(anchor);
 const paint=expression(anchor,id);
 paint(false,0,false,false);
 return {head,paint};
}

function outfit(body,id){
 const j=joint(body),{ball,beam,box,lathe}=j;
 const coat=coats[id],snow=id==='keeper',baker=id==='baker';
 const trim=snow?cream:baker?gold:red;
 const hem=baker?.386:.301;
 lathe(coat,0,0,[[0,.451],[hem,.466],[hem,.509],[.265,.897],[.257,1.165],[.208,1.311],[0,1.332]],.83,.053);
 lathe(trim,0,0,[[hem+.007,.493],[hem,.531]],.84,.049);
 lathe(0xf0ca84,0,0,[[hem+.004,.541],[hem+.003,.553]],.84,.049);
 lathe(leather,0,0,[[.279,.849],[.282,.946]],.86);
 if(!baker)insignia(j,0,.894,.247,.053);
 for(let i=0;i<3;i++)ball(gold,.026,.999+.098*i,.218,.041,.041,.028);
 beam(skin,V(0,1.234,0),V(0,1.442,0),.189);
 if(baker){
   box(cream,0,1.042,.233,.328,.36,.054);
   box(cream,0,.699,.29,.432,.468,.057,.206);
   box(cream,0,.892,.226,.49,.067,.09);
   for(const s of [-1,1]){
     beam(cream,V(.158*s,1.295,.097),V(.123*s,1.132,.24),.072);
     ball(gold,.12*s,1.167,.267,.043,.044,.028);
     box(red,0,.58+.026*s,.351,.416,.014,.01,.206);
   }
   box(0xf2bb77,0,.753,.321,.214,.138,.04,.21);
   for(const s of [-1,1])beam(cream,V(0,.707,.355),V(.059*s,.792,.335),.012);
   insignia(j,0,.758,.344,.052);
 }else{
   ball(snow?teal:trim,0,1.281,0,.586,snow?.225:.137,.491);
   box(snow?teal:trim,-.139,1.131,.219,.141,.352,.082,.08,0,-.295);
   for(const s of [-1,1])box(cream,-.18,.997+.036*s,.271,.138,.019,.016,0,0,-.295);
   if(snow)for(let i=0;i<14;i++)ball(cream,.289*sin(i*PI/7),1.262,-.135+.21*cos(i*PI/7),.181,.21,.195);
 }
 const legs=[];
 for(const s of [-1,1]){
   const x=s*.129,leg=id==='porter'?joint(body,V(x,.621,0),'걸음'):j;
   leg.ball(id==='fisher'?navy:cream,x,.483,0,.245,.439,.274);
   leg.lathe(leather,x,0,[[.094,.114],[.099,.241],[.117,.349],[0,.354]]);
   leg.lathe(snow?cream:0xce843c,x,0,[[.113,.289],[.12,.35]]);
   leg.ball(leather,x,.119,.059,.229,.202,.356);
   leg.ball(sole,x,.041,.059,.234,.081,.369);
   leg.box(gold,x+s*.049,.264,.09,.048,.039,.025);
   if(leg!==j)legs.push(leg.finish());
 }
 j.finish();
 return legs;
}

function bun({ball},x,y,z){
 ball(0xb95319,x,y,z,.28,.16,.243);
 ball(0xf18b2c,x,y+.037,z,.262,.136,.235);
 for(let i=-1;i<=1;i++)ball(0xffdc87,x+.058*i,y+.094-.014*Math.abs(i),z,.031,.027,.117,0,.33,-i*.38);
}

function bakery(parent,stand){
 const root=new T.Group();root.position.set(stand.x,1.5,stand.z);parent.add(root);
 const j=joint(root),{box,ball}=j;
 for(const s of [-1,1])for(const k of [-1,1])box(leather,.419*s,.424,.217*k,.089,.848,.091);
 box(0xa85a31,0,.778,0,1.04,.149,.61);
 box(cream,0,.864,0,1.064,.047,.632);
 for(let i=-3;i<=3;i++){
   box(i%2?red:cream,i*.15,.753,.306,.151,.234,.041);
   ball(i%2?red:cream,i*.15,.635,.306,.151,.113,.041);
 }
 for(const x of [-.317,0,.317])for(const z of [-.139,.139])bun(j,x,.947,z);
 const counter=j.finish();
 // 흰솔의 답장. 전해 준 뒤에만 오븐 옆에 걸린다.
 const reply=joint(root,V(0,0,0),'흰솔의 답장');
 for(const s of [-1,1])reply.beam(leather,V(.5*s,.86,-.27),V(.5*s,1.72,-.27),.045);
 reply.beam(cream,V(-.5,1.68,-.27),V(.5,1.68,-.27),.016);
 for(let i=-1;i<=1;i++){
   reply.box(0xfffaf0,.3*i,1.48,-.255,.25,.34,.014,0,0,.07*i);
   reply.box(0x2f9fd0,.3*i+.07,1.38,-.243,.07,.07,.01,0,0,.785);
 }
 const letter=reply.finish();letter.visible=false;
 const steam=Array.from({length:5},()=>{
   const puff=new T.Mesh(new T.SphereGeometry(1,8,6),
     new T.MeshBasicMaterial({color:0xfff4df,transparent:true,depthWrite:false}));
   root.add(puff);return puff;
 });
 return Object.assign(t=>steam.forEach((puff,i)=>{
   const v=(t*.72+i*.2)%1;
   puff.position.set(.28*(i%3-1)+v*.094*sin(4*t+i),1.036+v*.618,.09*cos(i));
   puff.scale.set(.04+.047*v,.089+.05*v,.047);puff.material.opacity=.246*sin(v*PI);
 }),{letter,root,counter});
}

function arms(body,id,model=false){
 const held=joint(body,V(-.205,1.207,0),'일손'),free=id==='porter'||id==='next'?held:joint(body,V(.205,1.207,0),'인사');
 const mitt=id==='keeper'?teal:skin,coat=coats[id];
 for(const s of [-1,1]){
   const {ball,beam}=s<0?held:free;
   const x=.357*s;
   ball(coat,.281*s,1.102,0,.241,.344,.241,0,0,.55*s);
   beam(id==='baker'?skin:coat,V(x,.983,0),V(x,1.014,.339),.146);
   ball(cream,x,1,id==='baker'?.065:.245,.192,.186,.116);
   ball(mitt,x,1.017,.341,.173,.181,.157);
   ball(mitt,x-s*.05,1.073,.38,.082,.095,.086);
   if(mitt===skin)for(let i=-1;i<=1;i++)ball(skin,x+s*.025,1.017+.037*i,.402,.106,.043,.045);
 }
 if(model)return {held:held.finish(),free:free===held?null:free.finish()};
 const {box,beam,ball}=held;
 if(id==='baker'){
   ball(leather,-.357,1.112,.359,.408,.053,.348);
   ball(cream,-.357,1.134,.359,.397,.035,.344);
   bun(held,-.357,1.207,.361);
 }else if(id==='porter'){
   box(0xe9b272,0,1.016,.393,.594,.394,.326);
   box(red,0,1.016,.393,.056,.404,.34);
   box(red,0,1.016,.393,.601,.046,.34);
   box(cream,.162,1.114,.561,.162,.092,.01,0,0,.13);
   for(const s of [-1,1])ball(red,.059*s,1.241,.414,.139,.062,.061,0,0,s*.46);
   ball(gold,0,1.017,.575,.094,.09,.032);
 }else if(id==='keeper'){
   box(leather,-.195,1.096,.409,.428,.337,.064,-.53,0,.08);
   box(cream,-.195,1.117,.379,.404,.299,.02,-.53,0,.08);
   box(gold,-.196,1.206,.48,.182,.042,.037,-.53,0,.08);
   for(let i=0;i<3;i++)box(cream,-.195,1.081,.451,.13,.015,.017,-.53,0,i*PI/3);
   free.beam(gold,V(.145,1.173,.355),V(.445,.916,.339),.034);
   free.beam(sole,V(.105,1.209,.357),V(.151,1.167,.355),.029);
 }else if(id!=='next'){
   beam(leather,V(-.314,.959,.19),V(-.445,1.143,.69),.056);
   beam(0xd4842c,V(-.445,1.143,.69),V(-.776,1.459,1.949),.038);
   beam(0xfcb743,V(-.776,1.459,1.949),V(-1,1.53,2.841),.024);
   beam(gold,V(-.47,1.027,.473),V(-.362,1.027,.473),.142);
   ball(red,-.472,1.027,.473,.059,.112,.112);
 }
 return {held:held.finish(),free:free===held?null:free.finish()};
}
function dressBakery(kit,shop,parent,state){
 const counter=fixture(kit,'ChestnutCart'),bundle=fixture(kit,'ForSol');
 const pages=fixture(kit,'LetterRack'),oven=fixture(kit,'StarOven'),fire=fixture(kit,'WarmHearth',false,'fire');
 if(!counter||!pages||!bundle||!oven||!fire)return;
 const old=shop.letter.children[0];
 shop.root.add(counter,bundle);shop.letter.add(pages);
 oven.position.set(-6.89,1.51,1.59);fire.position.set(-6.89,2.691,2.164);
 parent.add(oven,fire);
 const scale=fire.scale.y;
 return (t,camera)=>{
   const distance=shop.root.position.distanceTo(camera.position)*lensDistance(camera);
   const close=distance<33;
   shop.counter.visible=old.visible=!close;
   counter.visible=pages.visible=close;
   bundle.visible=close&&state.bread===0;
   fire.visible=distance<39;oven.visible=distance<82;
   if(fire.visible)fire.scale.y=scale*(.91+.072*sin(6*t)+.052*sin(9*t));
 };
}

function angling(body,held){
 const tip=V(),a=V(-1,1.53,2.841).sub(held.position),b=V(-1.28,-1.45,3.228);
 const cord=new T.Line(new T.BufferGeometry().setFromPoints([a,b]),new T.LineBasicMaterial({color:0x59382f}));
 cord.frustumCulled=false;body.add(cord);
 const j=joint(body);
 j.ball(red,0,0,0,.154,.236,.154);
 j.beam(cream,V(0,.058,0),V(0,.169,0),.092);
 const float=j.finish();
 return t=>{
   const tug=Math.max(0,sin(1.53*t))**18;
   held.rotation.x=.035*sin(2*t)-.128*tug;
   tip.copy(a).applyQuaternion(held.quaternion).add(held.position);
   b.y=-1.445+.034*cos(t*4)-.092*tug;
   float.position.copy(b);
   const pos=cord.geometry.attributes.position;
   pos.setXYZ(0,tip.x,tip.y,tip.z);pos.setXYZ(1,b.x,b.y,b.z);pos.needsUpdate=true;
 };
}

function inhabitant(parent,id,x,z,phase,kit,state){
 const body=new T.Group(),block={id,x,z,w:.6,d:.6,h:3.5};
 body.position.set(x,1.5,z);body.name=names[id];parent.add(body);
 const model=hasKit(kit,id),suit=uniform(body,id,kit),legs=suit?.legs??outfit(body,id);
 const {head,paint}=model?crown(body,id,kit):portrait(body,id),{held,free}=suit??arms(body,id,model);
 expeditionFit(body,head,id==='fisher'||id==='baker',!!suit);
 const fishing=id==='fisher'?angling(body,held):null;
 const mark=equip(kit,id,held,free);
 atDistance(body,fixture(kit,'Across_'+id));
 let direction=-1,pace=0,rest=0,attention=0,greeting=0,away=.9;
 if(id==='porter')body.rotation.y=PI;
 return {block,update(t,p,active,dt,mouth){
   if(mark)mark.visible=!!state?.replied;
   const dx=p.x-x,dz=p.z-block.z,near=Math.hypot(dx,dz)<2.75,talk=active===id;
   const time=t+phase,breath=sin(time*2.96),greet=near||talk;
   // Greet a visitor once, then settle into the conversation. Stay near
   // the paper with the quill. Stepping over the boundary cannot loop the wave.
   if(greet&&away>.72)greeting=0;
   away=greet?0:away+dt;
   greeting+=dt;
   attention+=((greet?1:0)-attention)*(1-Math.exp(-7*dt));
   let home=0;
   if(id==='porter'){
     if(!greet)rest=Math.max(0,rest-dt);
     const step=greet||rest>0?0:dt*.88;
     pace+=step*8;
     block.z=T.MathUtils.clamp(block.z+step*direction,-11,-5);
     if(step&&block.z===(direction<0?-11:-5)){direction*=-1;rest=1.3}
     body.position.z=block.z;
     home=direction<0?PI:0;
     const stride=step?sin(pace):0;
     legs[0].rotation.x=.341*stride;legs[1].rotation.x=-.341*stride;
     body.position.y=1.5+.034*Math.abs(stride);
     held.rotation.x=-.071*Math.abs(stride)+.022*breath;
   }else if(fishing)fishing(t);
   else if(id==='baker'){
     home=-.34+.32*cos(time);
     held.rotation.x=-.153*attention+.054*breath;
   }else{
     home=.63;
     held.rotation.x=-.078*breath*(1-attention);
   }
   const look=Math.atan2(dx,dz);
   const yaw=talk||fishing?0:near?look:home;
   const diff=yaw-body.rotation.y;
   body.rotation.y+=Math.atan2(sin(diff),cos(diff))*(talk?1:1-Math.exp(-8*dt));
   const study=id==='keeper'?.316:fishing?.134:.081;
   head.rotation.set(study*(1-attention)+.029*breath+(talk&&mouth?.044*sin(7*time):0),
     fishing&&near&&!talk?T.MathUtils.clamp(look,-1.1,1.1):.077*sin(time*1.6),
     (talk?.064:.053)*cos(time*2.21));
   head.position.y=1.35+.011*breath;
   if(free){
     const write=id==='keeper'?(1-attention):0;
     const wave=still?.matches?0:attention*hail(id,greeting),show=id==='keeper'?.38:.16;
     free.rotation.y=write*(-.55+.08*cos(time*6));
     if(suit&&id!=='keeper'){
       // The fingers extend along the forearm. Turn at the shoulder
       // so the palm faces the visitor only for the short greeting.
       free.rotation.z=.173+wave*(.57+.21*sin(greeting*9));
       free.rotation.x=1.16-.25*attention-1.99*wave+.054*breath;
     }else{
       free.rotation.z=attention*show+wave*(1.18+.19*sin(greeting*8))-write*.32;
       free.rotation.x=-.35*wave+.054*breath-.12*attention;
     }
   }
   if(head.visible||talk)paint(blinkAt(id,t),talk?mouth:0,near&&!talk,
     near&&!talk&&greeting>.38&&greeting<.78,!greet&&(fishing||id==='keeper')?-1:0);
 }};
}

// 다음 여행자. read가 0에서 1로 갈수록 수첩으로 고개를 숙인다.
export function newcomer(parent,art,post){
 const body=new T.Group();body.name='다음 여행자';parent.add(body);
 outfit(body,'next');
 const {head,paint}=portrait(body,'next'),{held}=arms(body,'next');
 expeditionFit(body,head,false);
 const sleeves=prop(art,'ReadersSleeves','sky');
 if(sleeves){
   held.children[0].visible=false;held.add(sleeves);
   sleeves.castShadow=true;sleeves.receiveShadow=true;
 }
 const journal=readerBook(held,art,post);
 const pin=prop(art,'StarBarrette','sky'),bag=prop(art,'TravellersSatchel','sky');
 if(pin){pin.position.set(-.229,.48,.214);pin.rotation.y=-.5;head.add(pin)}
 if(bag)body.add(bag);
 const behind=body.children.filter(o=>o!==held);
 return {body,journal,update(t,read,close=false,page){
   const breath=sin(t*2.96);
   head.rotation.set(.34*read+.029*breath,.07*sin(t*1.3)*(1-read),.05*cos(t*2.2));
   head.position.y=1.35+.011*breath;
   // Hands belong to the traveller even before the parcel is opened.
   // The insert is a first-person view, so the hair is behind the lens.
   for(const part of behind)part.visible=!close;
   held.rotation.x=.78*(1-read)+.016*breath;
   journal.book.visible=read>.02;
   if(page)journal.write(page);
   paint(blinkAt('next',t),0,read<.9,false);
 }};
}
export function residents(village,glacier,kit,state){
 const stand={x:-4.58,z:.24,w:1.04,d:.61,h:2.57},steam=bakery(village,stand);
 const people=[inhabitant(village,'baker',-3.65,.2,.5,kit,state),inhabitant(village,'fisher',-11,3.71,1.58,kit,state),
   inhabitant(village,'porter',-2.6,-5,2.9,kit,state),inhabitant(glacier,'keeper',-5,-2,2.12,kit,state)];
 let dress;
 return {town:people.slice(0,3).map(n=>n.block),ice:[people[3].block],props:[stand],reply:steam.letter,
   dress(kit,state){dress??=dressBakery(kit,steam,village,state)},
   update(t,p,id,dt,camera,mouth){
     steam(t);dress?.(t,camera);
     for(const n of people)n.update(t,p,id,dt,mouth);
   }};
}
