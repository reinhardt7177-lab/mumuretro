import {Vector3,Color} from 'three';
import {REACH,halfAngle} from './fencing.js';
import {PARRY,LANDING} from './dispatch.js';

const {PI,cos,sin,min}=Math,tau=PI*2;
const V=()=>new Vector3();
const ember=new Color(0xff4524),ink=new Color(0x501126),berry=new Color(0xe3518e);
const cap=17,lifetime=.143;

// Use the same stream as the player's weapons. No extra renderer, texture,
// screen layer or particle object per mark. Point coordinates come from the
// moving rig, while the floor sector is fixed to the announced heading.
export function fencingPaint({v,arc,chip,stroke,ellipse,flare,x,y,view,butter,ice,gold,water,snow,violet,rose}){
 const A=V(),B=V(),C=V(),D=V(),o=V(),up=new Vector3(0,1,0),forward=V(),side=V(),hilt=V(),tip=V();
 const cuts=Array.from({length:cap},()=>({tip:V(),heel:V(),age:9}));
 let count=0;
 function polar(to,r,a){
   return to.copy(o).addScaledVector(forward,cos(a)*r).addScaledVector(side,sin(a)*r);
 }
 function telegraph(e,actor,low){
   const half=halfAngle(e),progress=1-e.timer/e.delay;
   const bright=e.timer<=.24;
   const danger=bright?butter:ember;
   const segments=e.intent==='sweep'?37:20;
   o.set(e.x,e.y+.052,e.z);
   forward.set(sin(e.face),0,cos(e.face));
   side.set(cos(e.face),0,-sin(e.face));
   // Warm lacquer on the timber. The white edge is the outer limit.
   for(let k=0;k<=segments;k++){
     const f=k/segments,angle=half*(2*f-1);
     polar(A,.06,angle);polar(B,REACH,angle);
     if(k){v(C,ink,.19);v(D,ember,.47);v(B,ember,.47);v(A,ink,.19)}
     C.copy(A);D.copy(B);
   }
   arc(o,forward,side,REACH-.041,.041,-half,2*half,ink,.94,segments);
   arc(o,forward,side,REACH-.028,.023,-half,2*half,bright?snow:butter,1,segments);
   arc(o,forward,side,REACH*progress,.067,-half,2*half,danger,.94,segments);
   for(const sign of [-1,1]){
     polar(A,.14,half*sign);polar(B,REACH,half*sign);
     stroke(A,B,up,.021,.042,danger,snow,1);
   }
   const marks=e.intent==='drive'?3:e.intent==='high'?2:1;
   for(let k=0;k<marks;k++){
     polar(A,REACH-.248-.316*k,0);
     for(const s of [-1,1]){
       B.copy(A).addScaledVector(side,s*.163).addScaledVector(forward,-.146);
       stroke(A,B,up,.063,.013,snow,danger,1);
     }
   }
   actor.pointAt(tip);
   if(!low&&e.timer<.43)flare(tip,.31+.3*sin(PI*e.timer/.43),bright?ice:butter,.92,.042);
 }
 function sword(e,actor,dt,low){
   if(low){count=0;return}
   for(let i=0;i<count;i++)cuts[i].age+=dt;
   while(count&&cuts[0].age>=lifetime){cuts.push(cuts.shift());count--}
   if((e.mode==='wind'&&e.timer<.185)||e.impact>.339){
     actor.trace(hilt,tip);
     if(!count||cuts[count-1].tip.distanceToSquared(tip)>.00008){
       if(count===cap){cuts.push(cuts.shift());count--}
       const mark=cuts[count++];
       mark.tip.copy(tip);mark.heel.lerpVectors(hilt,tip,.42);mark.age=0;
     }
   }
   for(let i=1;i<count;i++){
     const a=cuts[i-1],b=cuts[i];
     const f=1-a.age/lifetime,g=1-b.age/lifetime;
     A.lerpVectors(a.tip,a.heel,f);B.lerpVectors(b.tip,b.heel,g);
     C.lerpVectors(a.tip,a.heel,-.061*f);D.lerpVectors(b.tip,b.heel,-.061*g);
     v(a.tip,ember,.91*f);v(A,berry,0);v(B,berry,0);v(b.tip,ember,.91*g);
     v(a.tip,snow,f);v(C,butter,f);v(D,butter,g);v(b.tip,snow,g);
   }
 }
 function shield(e,actor,t,low){
   actor.dialFrame(o,side,upPlane);
   if(e.guard==='dial'){
     for(let i=0;i<3;i++){
       actor.lens(i,A);
       const lit=i<e.lights,next=e.lights===i;
       const color=lit?butter:next?ice:water;
       const pulse=next&&!low?.125*cos(7.1*t):0;
       arc(A,side,upPlane,.143+pulse*.16,.012,0,tau,color,lit||next?1:.62,16);
       ellipse(A,x,y,.32+pulse,.32+pulse,color,lit?.68:next?.41:.07);
       if(lit||next)flare(A,lit?.161:.092+min(.067,pulse*.41),color,1,.07);
     }
   }
   if(e.guard==='veil'){
     const turn=low?0:t*.37;
     const opening=low?1:min(1,e.mode==='salute'?(1.12-e.timer)*3.2:1);
     const r=opening*(.966+(low?0:.052*sin(t*4.52)));
     arc(o,side,upPlane,.39*r,.024,turn,tau,rose,.86,42);
     for(let i=0;i<6;i++){
       const a=tau*i/6+turn;
       function petal(to,radius,off){
         to.copy(o).addScaledVector(side,r*radius*cos(a+off)).addScaledVector(upPlane,r*radius*sin(a+off));
       }
       petal(A,.139,0);petal(B,.647,-.373);petal(C,1,0);petal(D,.647,.373);
       v(A,violet,.07);v(B,violet,.68);v(C,rose,.64);v(D,violet,.68);
       stroke(B,C,view,.018,.007,rose,snow,.96);
       stroke(D,C,view,.017,.007,rose,snow,.92);
       stroke(A,C,view,.003,.024,violet,rose,.21,.66);
       chip(C,side,upPlane,.076*r,.036*r,a,snow,1,rose);
     }
     ellipse(o,x,y,.5*r,.46*r,rose,.48);
     flare(o,.127*r,rose,.967,turn);
   }
   if(e.deflect>.001&&!low){
     const f=min(1,e.deflect/.192);
     arc(o,side,upPlane,.19+.63*(1-f),.027,0,tau,snow,f,32);
   }
 }
 const upPlane=V();
 function unlock(e){
   const f=1-e.flash/.56;
   const tint=e.opened==='spell'?rose:e.opened==='gun'?butter:ice;
   o.set(e.x,e.y+1.34,e.z).addScaledVector(view,.65);
   for(let j=0;j<12;j++){
     const a=tau*j/12+.233,r=(.48+(1-(1-f)**3)*(.742+.46*sin(7*j)));
     A.copy(o).addScaledVector(x,r*cos(a)).addScaledVector(y,r*sin(a)+.71*f-1.27*f*f);
     chip(A,x,y,(.175+.047*cos(3*j))*(1-f),.063*(1-f),a+j*f*.61,tint,.927*(1-f*f),snow);
     if(j%3===1)flare(A,.19*(1-f),tint,1-f,-.37);
   }
 }
 const drift=Array.from({length:18},V);
 const east=new Vector3(1,0,0),north=new Vector3(0,0,1);
 const mark=V();
 let trail=0,head=-1,tracking=null;
 function parcel(e,actor,t,low){
   const mail=actor.mail;
   if(!mail?.root.visible){trail=0;return}
   const m=e.letter,back=e.mode==='redirect',held=e.mode==='held'||e.mode==='woven';
   const f=1-e.timer/e.delay;
   const warn=e.mode==='inbound'&&e.timer<=PARRY;
   const col=back?ice:held?rose:warn?water:m?.open?butter:ember;
   if(e.mode==='inbound'){
     mark.set(m.tx,e.y+.048,m.tz);
     arc(mark,east,north,LANDING,.064,0,tau,ink,.92,42);
     arc(mark,east,north,LANDING,.026,0,tau,snow,.92,42);
     arc(mark,east,north,LANDING-.109,.066,-PI/2,tau*f,col,.96,44);
     if(!low)ellipse(mark,east,north,1.89,1.89,ember,.29);
   }
   mail.center(o);
   if(!m||m!==tracking){tracking=m;trail=0}
   if(!low&&!held&&m){
     if(!trail||drift[head].distanceToSquared(o)>.0036){
       head=(head+1)%drift.length;
       drift[head].copy(o);
       trail=min(drift.length,trail+1);
     }
     const side=back?water:ember;
     for(let i=1;i<trail;i++){
       const k=1-i/trail;
       const a=drift[(head-i+1+drift.length)%drift.length];
       const b=drift[(head-i+drift.length)%drift.length];
       stroke(a,b,view,.09*k,.09*k,col,side,.81*k,.63*k);
       stroke(a,b,view,.022*k,.022*k,snow,col,k,k);
       if(i%3===0){
         A.copy(b);A.y-=.31*(1-k);
         chip(A,x,y,.09*k,.027*k,3*i+t*4,col,k,snow);
       }
     }
   }
   if(!m)return;
   if(!back&&!held&&(m.open||warn)){
     o.addScaledVector(view,.049);
     const r=warn?.243:.359;
     for(let i=0;i<4;i++){
       const a=i*PI/2;
       arc(o,x,y,r,.052,a-.38,.76,ink,.89,7);
       arc(o,x,y,r,.024,a-.38,.76,col,1,7);
       A.copy(o).addScaledVector(x,r*cos(a)).addScaledVector(y,r*sin(a));
       chip(A,x,y,.062,.034,a,snow,1,col);
     }
   }
   if(back&&f<.41&&(!low||f<.14)){
     arc(o,x,y,.142+1.24*f,.04,0,tau,snow,1-f*2.39,26);
     flare(o,.61*(1-f*2.39),ice,1-f*2.39,.47);
   }
   if(held)ellipse(o,x,y,.42,.42,rose,.27);
 }
 function draw(e,actor,t,dt,low){
   if(!e?.tern||!actor){count=0;return}
   if(e.mode==='wind')telegraph(e,actor,low);
   if(e.guard==='post')parcel(e,actor,t,low);
   sword(e,actor,dt,low);
   if(e.guard)shield(e,actor,t,low);
   if(!low&&e.flash>0)unlock(e);
 }
 return {draw,reset(){count=0}};
}
