import * as T from 'three';
import {V} from './paint.js';
import {spots} from './mill.js';
import {smooth} from './ground.js';
import {joint,expeditionFit,insignia,atDistance} from './model.js';
import {hasKit,crown,equip,uniform} from './neighbours.js';
import {fixture} from './postalArt.js';
import {expression} from './expression.js';
import {blinkAt} from './manners.js';

const skin=0xffbb88,red=0xd64321,gold=0xffbc46,cream=0xffebba,navy=0x273c5c;
function hairdo(body,captain){
 const j=joint(body,V(0,1.35,0),'머리'),{ball,beam,lock}=j;
 const hair=captain?0xc5b8a7:0x38201b,light=captain?0xf9e9d3:0x582f21;
 ball(hair,0,1.849,.144,.396,.173,.236);
 ball(hair,0,1.654,-.046,.726,.692,.648);
 for(const s of [-1,1]){
   ball(skin,s*.304,1.575,.024,.111,.145,.072);
   ball(0xe67b5a,s*.319,1.568,.056,.06,.072,.023);
   ball(gold,s*.318,1.51,.044,.046,.06,.046);
   for(let i=0;i<4;i++){
     const t=.035*i;
     lock(i%2?light:hair,[[s*.05,1.96,-.06-t],[s*.28,1.862,-.03-t],[s*.337,1.654,.04-t],[s*(.273+t),1.434,-.091]],.061);
   }
   lock(hair,[[s*.116,1.921,.163],[s*.246,1.791,.19],[s*.292,1.652,.176],[s*.275,1.516,.173]],.047);
 }
 if(captain){
   ball(light,.064,1.91,-.245,.449,.424,.424);
   for(let i=0;i<6;i++)ball(i%2?light:hair,.077+.127*Math.sin(i),1.957+.083*Math.cos(i),-.281,.211,.239,.312,.2,.1,i);
   beam(gold,V(-.219,1.845,-.214),V(.364,1.973,-.214),.035);
   ball(gold,.36,1.976,-.214,.126,.128,.114);
 }else{
   // Gathered floral kerchief, red ribbon ties, interlacing braids.
   ball(cream,0,1.788,-.081,.763,.541,.689);
   for(let i=0;i<22;i++){
     const a=i*Math.PI*.2,b=i<10?.45:i<20?.86:.14;
     const p=V(.384*Math.cos(a)*Math.sin(b),1.788+.272*Math.cos(b),-.081+.347*Math.sin(a)*Math.sin(b));
     for(let k=0;k<4;k++)ball(red,p.x+.017*Math.cos(k*1.57),p.y+.012*Math.sin(k*1.57),p.z+.014*Math.sin(k*1.57),.027,.024,.028);
     ball(gold,p.x,p.y+.009,p.z,.029,.028,.029);
   }
   for(const s of [-1,1]){
     for(let i=0;i<8;i++){
       const a=i%2?1:-1;
       ball(i%2?hair:0x43261e,s*(.266+i*.014+.013*a),1.539-i*.055,-.059+i*.009,.135-i*.005,.142-i*.005,.132,0,0,s*a*.61);
     }
     for(const k of [-1,1])ball(red,s*(.367+k*.049),1.111,.028,.102,.047,.061,0,0,k*.62);
     lock(hair,[[s*.365,1.102,.011],[s*.385,1.057,.014],[s*.435,1.015,.014]],.043);
   }
 }
 for(const s of [-1,1]){
   // Side-swept locks follow the curvature of the forehead, down to the ear.
   for(let i=0;i<4;i++){
     const q=.025*i;
     lock(i===1?light:hair,[[.036,1.925,.102],[s*(.076+q),1.866+.017*i,.229-q],
       [s*(.167+q),1.798+.018*i,.266-q],[s*(.272+q*.56),1.698+.013*i,.129-q]],.057,.82);
   }
   lock(light,[[s*.061,1.92,.16],[s*.149,1.836,.27],[s*.274,1.722,.19]],.009);
 }
 lock(hair,[[.073,1.91,.117],[.05,1.86,.244],[-.044,1.79,.308],[-.14,1.749,.265]],.039,.61);
 const head=j.finish(),faceAnchor=new T.Group();
 faceAnchor.position.y=-1.35;head.add(faceAnchor);
 return {head,paint:expression(faceAnchor,captain?'captain':'yeoul')};
}

function costume(body,captain){
 const j=joint(body),{ball,box,beam,lathe}=j;
 const cloth=captain?0x155963:navy;
 for(const s of [-1,1]){
   const x=s*.127;
   ball(cream,x,.525,0,.246,.436,.267);
   lathe(captain?0x553027:0x47472d,x,0,[[.086,.082],[.09,.195],[.109,.345],[.11,.365],[0,.366]]);
   lathe(captain?0xb67638:0xd1933d,x,0,[[.111,.313],[.113,.345]]);
   ball(0x633829,x,.118,.047,.219,.199,.349);
   ball(0x37201b,x,.043,.047,.234,.085,.363);
   for(let i=0;i<3;i++)box(0xcb8d48,x,.176+.026*i,.123-.016*i,.108,.012,.02,0,0,.15*s);
   box(gold,x+.076*s,.305,.069,.04,.045,.02);
 }
 lathe(cloth,0,0,[[0,.463],[.343,.46],[.344,.498],[.252,.85],[.202,1.05],[0,1.06]],.804,.064);
 lathe(captain?gold:0x52718d,0,0,[[.343,.485],[.337,.51]],.81,.061);
 ball(captain?cloth:0xffaa19,0,1.123,0,.535,.558,.414);
 beam(skin,V(0,1.206,0),V(0,1.414,0),.196);
 lathe(captain?red:0xa85722,0,0,[[.247,.936],[.262,.978],[.252,1.007]],.854);
 for(const s of [-1,1]){
   box(cream,s*.072,1.301,.133,.143,.14,.061,0,0,s*.66);
   beam(captain?cream:cloth,V(s*.17,1.317,.076),V(s*.123,1.061,.19),.069);
   ball(gold,s*.131,1.162,.205,.045,.045,.029);
 }
 if(captain){
   for(let i=0;i<3;i++)ball(gold,.084,.636+i*.113,.245,.045,.045,.045);
   beam(0x753620,V(.18,1.323,.101),V(-.22,.841,.23),.074);
   box(0x743622,-.231,.735,.151,.251,.247,.161,0,0,-.19);
   insignia(j,-.22,.758,.242,.059);
 }else{
   box(cloth,0,1.102,.182,.354,.175,.062);
   box(0x385074,-.11,.754,.226,.195,.158,.063,.19,.02,-.08);
   beam(gold,V(-.138,.811,.235),V(-.112,.919,.235),.033);
   for(const s of [-1,1])beam(gold,V(-.112,.919,.235),V(-.106+.028*s,.957,.232),.019);
   for(let i=0;i<9;i++)ball(0xe2b871,-.19+i*.021,.695,.25,.01,.009,.009);
   insignia(j,.018,.976,.222,.05);
   for(const s of [-1,1])beam(cream,V(.043,.976,.222),V(.081+s*.035,.77,.263),.02);
 }
 j.finish();
}

function sleeve(body,captain,s,model){
 const j=joint(body,V(s*.203,1.218,0),s>0?'도구를 든 팔':'인사하는 팔');
 const {ball,box,beam,lathe}=j,shirt=captain?0x17626a:0xf8a01e;
 const x=s*.354,y=s===1?1.113:1.016;
 ball(shirt,s*.283,1.12,0,.211,.327,.228,0,0,s*.53);
 beam(skin,V(x,.989,.023),V(x,y,.318),.113);
 ball(cream,x,1,.066,.201,.21,.179);
 ball(skin,x,y,.31,.153,.156,.142);
 if(s<0&&captain){
   box(cream,-.218,1.114,.302,.37,.329,.276);
   box(red,-.218,1.114,.302,.034,.338,.287);
   box(red,-.218,1.114,.302,.38,.039,.287);
   ball(gold,-.218,1.114,.452,.065,.066,.026);
 }else if(s>0&&captain&&!model){
   beam(0x713321,V(.374,1,.324),V(.374,1.221,.324),.074);
   lathe(gold,.374,.324,[[0,.813],[.143,.819],[.151,.841],[.116,.865],[.079,.989],[.032,1.013]]);
   lathe(0xc56614,.374,.324,[[.132,.853],[.112,.876]]);
   ball(gold,.374,.791,.324,.079,.08,.079);
 }else if(s>0&&!model){
   for(let i=-2;i<=2;i++){
     const q=i*.148;
     box(i%2?0xb22d1c:0xcd3921,.328+.266*q+.22*q*q,1.17+q,.305,.231,.163,.084,0,0,-.26-.4*q);
     box(0xf57a33,.239+.266*q+.22*q*q,1.17+q,.351,.014,.149,.012,0,0,-.26-.4*q);
   }
   for(const q of [-.287,.271]){
     const a=.328+.266*q+.22*q*q;
     box(0xe79d38,a,1.17+q,.305,.249,.054,.107,0,0,-.26-.4*q);
     for(const k of [-1,1])ball(gold,a+.074*k,1.17+q-(.26+.4*q)*.074*k,.365,.029,.029,.02);
   }
 }
 for(let i=0;i<3;i++)ball(skin,x+s*.032,y+.034*(i-1),.365,.097,.044,.052,0,0,.14*s);
 ball(skin,x-s*.042,y+.043,.369,.071,.078,.054);
 return j.finish();
}
function person(parent,captain,kit){
 const body=new T.Group(),[x,z]=spots[captain?'captain':'yeoul'];
 body.position.set(x,1.5,z);body.name=captain?'모래 선장':'여울';parent.add(body);
 const id=captain?'captain':'yeoul',model=hasKit(kit,id);
 const suit=uniform(body,id,kit);
 if(!suit)costume(body,captain);
 const {head,paint}=model?crown(body,id,kit):hairdo(body,captain);
 const tool=suit?.held??sleeve(body,captain,1,model),free=suit?.free??sleeve(body,captain,-1,model);
 expeditionFit(body,head,captain,!!suit);
 equip(kit,id,tool,free);
 atDistance(body,fixture(kit,'Across_'+id));
 const home=captain?-2.36:-.85;
 body.rotation.y=home;
 return {block:{x,z,w:.55,d:.55,h:3.5},update(t,p,film,dt){
   const a=p.x-x,b=p.z-z,near=Math.hypot(a,b)<5;
   const f=film?.t??0,sail=film?.id==='sail',meet=film?.id==='meet';
   const portrait=captain?sail&&f<1.94:meet;
   const talking=portrait&&(captain?f<1.75:f<2.15||f>2.77&&f<5.21);
   const cheer=sail&&f>2||film?.id==='flow'&&f>2.3;
   const target=portrait?(captain?-2.8:film.dialogue?-.28:-.42):sail?Math.atan2(5+13*smooth(2,8,f)-x,8.5-z):near?Math.atan2(a,b):home;
   const delta=target-body.rotation.y;
   body.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*(portrait?1:1-Math.exp(-9*dt));
   const beat=film?.dialogue?t:f;
   const speaking=talking&&(!film.dialogue||film.mouth>0);
   const nod=speaking?.044*Math.sin(beat*7):0;
   head.rotation.set(nod+.022*Math.sin(t*3)-(cheer?.18:0),.048*Math.sin(t*1.75),
     portrait?(film.dialogue?.054:.105)*Math.cos(beat*1.62):.025*Math.sin(t*2));
   head.position.y=1.35+.007*Math.sin(3*t);
   const lift=portrait?smooth(.14,.71,f)*smooth(captain?2:5.42,captain?1.26:4.77,f):0;
   tool.rotation.x=-(captain?.93:.13)*lift-.04*Math.sin(3*t);
   tool.rotation.z=lift*(captain?.49+(film?.dialogue?.023:.119)*Math.sin(beat*(film?.dialogue?3:15)):film?.dialogue?-.24:.25);
   const wave=!captain&&(cheer||meet&&f>2.6)?smooth(2.6,3.25,f)*(meet?smooth(5.49,4.8,f):1):0;
   if(suit&&!captain){
     free.rotation.z=-.184-(.623+.215*Math.sin(t*8))*wave;
     free.rotation.x=1.07-(near||portrait?.27:0)-1.89*wave-.034*Math.cos(2*t);
   }else{
     free.rotation.z=-(1.53+.23*Math.sin(t*8))*wave-.029*Math.cos(2*t);
     free.rotation.x=-.42*wave;
   }
   if((head.visible||portrait)&&(near||portrait||cheer||t<.1)){
     const blink=blinkAt(id,t);
     const mouth=film?.dialogue?film.mouth:talking?Math.round(1.48+1.46*Math.sin(16*beat)):cheer?2:0;
     paint(blink,mouth,meet&&f<2.59,cheer,portrait||near?0:captain?-1:1);
   }
 }};
}
export function crew(parent,kit){
 const people=[person(parent,false,kit),person(parent,true,kit)];
 return {blocks:people.map(n=>n.block),update(t,p,film,dt){people.forEach(n=>n.update(t,p,film,dt))}};
}
