import * as T from 'three';
import {crossing,lookout} from './windMail.js';

const ink=0x183349,sea=0x16878b,foam=0x7ef5d6,red=0xed4736,orange=0xff934b,
 gold=0xffcf58,ivory=0xfff3cb,wood=0x854a31;
const {sin,cos}=Math;

// Folded paper, seams, knots and the painted markings share one atlas-free mesh.
function paper(){
 const xyz=[],colors=[],tint=new T.Color();
 function face(color,a,b,c,d){
   tint.setHex(color);
   xyz.push(...a,...b,...c);
   for(let i=0;i<3;i++)colors.push(tint.r,tint.g,tint.b);
   if(d)face(color,a,c,d);
 }
 function diamond(x,y,z,w,h,c){
   face(c,[x-w,y,z],[x,y+h,z],[x+w,y,z],[x,y-h,z]);
 }
 function mesh(name){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
   g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
   const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
   m.name=name;return m;
 }
 return {face,diamond,mesh};
}

function swallow(){
 const {face,diamond,mesh}=paper();
 for(const s of [-1,1]){
   const tip=[s*1.31,.57,-.11],wing=[s*.79,-.18,0],shoulder=[s*.23,.26,.03];
   const head=[0,.59,.1],chin=[0,.04,.18],chest=[0,-.61,.01],fork=[s*.54,-.91,0];
   face(ink,head,shoulder,chin);
   // Paint in the plane of each folded cheek so the eye stays attached in profile.
   const cheek=(x,y,lift)=>[s*x,y,.1+(.59-y)*(.08/.55)-x*(.118/.23)+lift];
   function eye(w,h,lift,color){
     face(color,cheek(.098-w,.31,lift),cheek(.098,.31+h,lift),
       cheek(.098+w,.31,lift),cheek(.098,.31-h,lift));
   }
   eye(.045,.048,.003,ivory);eye(.022,.028,.006,ink);
   face(gold,head,cheek(.084,.46,.003),[0,.46,.163]);
   face(sea,shoulder,tip,wing,chin);
   face(gold,shoulder,tip,[s*1.19,.41,-.08]);
   face(ink,chin,wing,fork);
   face(ivory,chin,fork,chest);
   face(red,chin,[s*.16,-.14,.14],[0,-.39,.09]);
   face(orange,wing,tip,[s*.89,-.18,-.015]);
   face(foam,shoulder,[s*.99,.32,-.032],[s*.57,.085,.032]);
   face(gold,wing,[s*.39,-.47,.06],fork);
   diamond(s*.61,.037,.099,.087,.132,ivory);
 }
 return mesh('MailSwallow');
}

function tails(){
 const {face,mesh}=paper();
 const y=(i)=>-.51-i*.28;
 for(const s of [-1,0,1]){
   const point=(i,edge)=>[s*(.36+i*.046)+edge*.092+.16*sin(i*.8),y(i),.1*sin(i*.7+s)];
   for(let i=0;i<10;i++){
     face(s?i%2?red:orange:i%2?sea:ink,point(i,-1),point(i,1),point(i+1,1),point(i+1,-1));
   }
   face(ivory,point(10,-1),point(10,1),point(11,0));
 }
 const ribbons=mesh('KiteRibbons');
 const stars=paper();
 for(const s of [-1,0,1])for(let i=1;i<=9;i++){
   const x=s*(.36+i*.046)+.16*sin(i*.8),z=.1*sin(i*.7+s)+.045;
   stars.diamond(x,y(i),z,.063,.134,gold);
   stars.diamond(x,y(i),z+.005,.115,.045,ivory);
   if(i===9&&s===1)stars.face(ivory,[x,y(i),z],[x+.045,y(i),z],[x+.23,y(i)+.41,z]);
 }
 // Each four-point star uses two diamonds. The last one has a trailing stroke.
 const lights=stars.mesh('TwentySevenStars');ribbons.add(lights);
 return {ribbons,lights};
}

function reel(){
 const {face,diamond,mesh}=paper();
 function band(y,h,r,c){
   for(let i=0;i<8;i++){
     const a=i*Math.PI/4,b=a+Math.PI/4;
     const p=(a,y)=>[r*cos(a),y,r*sin(a)];
     face(i%2?c:new T.Color(c).multiplyScalar(.74).getHex(),p(a,y),p(a,y+h),p(b,y+h),p(b,y));
     face(c,p(a,y+h),[0,y+h,0],p(b,y+h));
   }
 }
 band(-.32,1.24,.07,wood);band(.83,.08,.24,ink);band(.91,.24,.18,gold);
 band(.99,.09,.185,red);band(1.15,.07,.24,ink);band(1.22,.07,.09,gold);
 for(const s of [-1,1])face(red,[0,1.2,0],[.4*s,1.31,0],[.37*s,1.05,0]);
 diamond(0,1.2,.035,.092,.092,ivory);
 return mesh('MailReel');
}

function envelope(){
 const {face,diamond,mesh}=paper();
 face(wood,[-.32,.81,0],[.32,.81,0],[.32,.4,0],[-.32,.4,0]);
 face(ivory,[-.3,.8,.01],[.3,.8,.01],[.3,.42,.01],[-.3,.42,.01]);
 face(gold,[-.3,.8,.02],[.3,.8,.02],[0,.52,.02]);
 diamond(0,.58,.036,.077,.078,red);
 return mesh('MailReply');
}

function moonStamp(){
 const {face,mesh}=paper();
 const rim=(a,r,z)=>[.167+r*cos(a),.475+r*sin(a),z];
 for(let i=0;i<12;i++){
   const a=i*Math.PI/12,b=(i+1)*Math.PI/12;
   face(sea,rim(0,0,.033),rim(a,.108,.033),rim(b,.108,.033));
   face(ivory,rim(0,0,.037),rim(a,.084,.037),rim(b,.084,.037));
   face(red,rim(0,0,.041),rim(a,.061,.041),rim(b,.061,.041));
 }
 return mesh('HarborStamp');
}

export function mailKite(parent,mail,harbor){
 const group=new T.Group(),base=reel(),second=base.clone(),letter=envelope(),bird=swallow();
 const stamp=moonStamp();letter.add(stamp);
 const {ribbons,lights}=tails();
 const thread=new T.BufferGeometry(),points=new T.BufferAttribute(new Float32Array(13*3),3);
 thread.setAttribute('position',points);
 const string=new T.Line(thread,new T.LineBasicMaterial({color:ivory}));
 string.frustumCulled=false;
 base.position.set(crossing.x,crossing.y,crossing.z);
 second.position.set(lookout.x,lookout.y,lookout.z);
 group.name='WindMail';bird.add(ribbons);group.add(base,second,letter,bird,string);parent.add(group);
 const state=mail.state;
 return (clock,p,still,show)=>{
   const at=mail.where(),cliff=at===lookout,t=still?0:clock;
   group.visible=show&&Math.hypot(p.x-23,p.z-30)<68;
   if(!group.visible)return;
   const flying=!!state.route;
   second.visible=cliff;
   letter.visible=flying;
   if(flying){
     stamp.visible=!!harbor?.after.includes('porter');
     letter.position.set(at.x,at.y+.46,at.z);
     letter.rotation.set(.06*sin(t*3),cliff?.25:1.25,.1*cos(t*3));
     letter.translateZ(.25);
   }
   bird.visible=!state.free||flying;
   string.visible=bird.visible;
   if(!bird.visible)return;
   lights.visible=state.ink||state.stars;
   lights.geometry.setDrawRange(0,state.stars?Infinity:26*12);
   const far=T.MathUtils.smoothstep(Math.hypot(at.x-p.x,at.z-p.z),2.8,10);
   ribbons.scale.y=flying?.73+.27*far:.33;
   ribbons.rotation.z=sin(t*2)*.14;
   const dx=flying?(cliff?1.1:-2.4)+sin(t*.87)*.65:-.13;
   const dy=flying?(cliff?2.35:3.15)+2.6*far+cos(t*1.2)*.22:1.28;
   const dz=flying?-3.4+sin(t*.7)*.72:-.32;
   bird.position.set(at.x+dx,at.y+1.18+dy,at.z+dz);
   bird.rotation.set(flying?-.32:.05,flying?.36:1.05,(flying?0:-.48)+.11*sin(t*2),'YXZ');
   bird.scale.setScalar(flying?.93+.34*far:.84);
   for(let i=0;i<=12;i++){
     const u=i/12;
     points.setXYZ(i,at.x+dx*u,at.y+1.18+dy*u-(flying?1.9:.4)*u*(1-u),at.z+dz*u);
   }
   points.needsUpdate=true;
 };
}
