import * as T from 'three';
import {V,palette,pennant} from './paint.js';
import {current,splash} from './current.js';
import {smooth} from './ground.js';

const wood=0x854733, oak=0xc77a3e, dark=0x542f29, iron=0x385152;
const cream=0xffefc8, gold=0xffb039, brass=0xcd7723, cord=0xffbd62, red=0xd63e23;
const Z=8.5, rise=6.1, grade=rise/13, rail=x=>(x-5)*grade-1.38;
const sides=[-1,1], halfPi=Math.PI/2;

function group(parent,name){
 const g=new T.Group();
 g.name=name;parent.add(g);return g;
}

// Cross sections from transom to stem. The keel narrows and lifts under both ends.
export function mailBoat(boat){
 const stations=[[-1.94,.49,.35],[-1.59,.81,.12],[-.94,.96,.03],[0,1,0],
   [.7,.94,.05],[1.35,.7,.2],[1.83,.31,.41],[2.14,.03,.68]];
 const bands=[[-.38,.28,0x71362c],[-.15,.68,0xa22e20],[.03,.82,0xf09e32],
   [.11,.85,red],[.31,.95,0xb7321c],[.34,.96,0xe95528],[.53,1,0x9c3720],
   [.56,1.03,cream],[.69,1.03,cream],[.69,.9,oak],[.45,.87,0xa85b35]];
 const vertices=[],colors=[];
 function quad(a,b,c,d,tint){
   const col=new T.Color(tint);
   for(const p of [a,b,c,a,c,d]){
     vertices.push(p.x,p.y,p.z);
     colors.push(col.r,col.g,col.b);
   }
 }
 function point(i,j,side){
   const [x,w,lift]=stations[i],[y,k]=bands[j];
   return V(x*(.88+.12*Math.min(1,(y+.38)/.94)),y+lift,w*k*side);
 }
 const last=stations.length-1, top=bands.length-1;
 for(let j=0;j<top;j++){
   for(const s of sides)for(let i=0;i<last;i++){
     quad(point(i,j,s),point(i+1,j,s),point(i+1,j+1,s),point(i,j+1,s),bands[j][2]);
   }
   for(const i of [0,last])quad(point(i,j,1),point(i,j,-1),point(i,j+1,-1),point(i,j+1,1),bands[j][2]);
 }
 for(let i=0;i<last;i++)for(const j of [0,top]){
   quad(point(i,j,1),point(i+1,j,1),point(i+1,j,-1),point(i,j,-1),j?oak:dark);
 }
 const hull=new T.BufferGeometry();
 hull.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 hull.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 hull.computeVertexNormals();
 const skin=new T.Mesh(hull,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
 skin.castShadow=skin.receiveShadow=true;boat.add(skin);
 const {put,beam,finish}=palette(boat);
 for(const s of sides){
   // Enamel envelope with a folded flap and a little sealing-wax button.
   put('box',dark,0,.35,s*1.02,.9,.52,.105);
   put('box',cream,0,.35,s*1.078,.84,.46,.032);
   for(const k of sides)beam(red,V(k*.4,.55,s*1.105),V(0,.29,s*1.105),.044);
   put('pole',red,0,.3,s*1.115,.135,.04,.135,halfPi);
   for(const x of [-1.02,1.02])put('bud',gold,x,.46,s*(x<0?.96:.84),.13,.13,.12);
 }
 put('pole',wood,-1.24,1.69,.56,.118,2.39,.118);
 put('pole',brass,-1.24,.84,.56,.19,.47,.19);
 put('round',gold,-1.24,2.9,.56,.25,.25,.25);
 put('box',wood,-1.26,.82,0,.38,.11,1.61);
 put('box',oak,-1.24,.89,0,.4,.055,1.65);
 put('pole',brass,1.69,1.05,0,.112,.47,.112);
 put('round',gold,1.69,1.3,0,.22,.22,.22);
 // A ribboned parcel large enough to read from the quay.
 put('box',0xffdea0,.2,.94,0,1.22,.91,1.08);
 put('box',cream,.2,1.32,0,1.27,.24,1.14);
 const ribbon=0xfa5d12;
 put('box',ribbon,.2,.97,0,.14,.98,1.16);
 put('box',ribbon,.2,.97,0,1.3,.98,.14);
 for(const s of sides){
   let p=V(.2,1.48,0);
   for(let i=1;i<=12;i++){
     const a=i*Math.PI/6;
     const q=V(.2+s*.19*(1-Math.cos(a)),1.48+.093*(1-Math.cos(a))+.106*Math.sin(a),s*.059*Math.sin(a));
     beam(ribbon,p,q,.048,.074);p=q;
   }
 }
 put('bud',red,.2,1.515,0,.19,.15,.2);
 finish();
 const mast=group(boat,'주황 우편기');
 mast.position.set(-1.24,2.8,.56);mast.rotation.y=Math.PI;
 return pennant(mast,0,0,0,1.11,0xff680d);
}

function slipway(parent,blocks){
 const {put,beam,finish}=palette(parent);
 const start=3.82,end=19.19;
 for(const s of sides){
   const z=Z+s*1.12;
   for(const [h,w,c] of [[-.47,.33,wood],[-.16,.17,iron],[-.053,.095,gold]]){
     beam(c,V(start,rail(start)+h,z),V(end,rail(end)+h,z),w);
   }
   let prev;
   for(const x of [9,12,15,18]){
     const y=rail(x)-.47;
     put('box',wood,x,(y-.46)/2,z,.34,y+.46,.33);
     put('box',0xc59b6c,x,-.23,z,.83,1.06,.83);
     put('box',cream,x,.29,z,.74,.25,.74);
     put('box',oak,x,y,z,.62,.5,.58);
     put('pole',gold,x,y,z+s*.31,.2,.08,.2,halfPi);
     if(prev)beam(oak,V(prev,.15,z),V(x,y-.22,z),.26);
     prev=x;
   }
 }
 for(let i=0;i<=25;i++){
   const x=start+(end-start)*i/25;
   put('box',i%2?oak:0xb16b3e,x,rail(x)-.286,Z,.27,.15,3.04,0,0,Math.atan(grade));
 }
 // Only the trestle and wet rails obstruct swimmers. Leave the quay edge open.
 for(let x=5;x<=17;x+=2)blocks.push({x,z:Z,w:2,d:2.86,h:Math.max(.15,rail(x+1))});
 finish();
}

function carriage(parent){
 const cradle=group(parent,'수평 선대');
 const {put,beam,finish}=palette(cradle);
 for(const s of sides){
   const z=s*1.12;
   put('box',oak,0,-.29,z,3.06,.25,.24);
   for(const x of [-1,1]){
     const h=-1.06+x*grade;
     put('box',wood,x,(h-.26)/2,z,.25,-.26-h,.24);
     put('box',wood,x,-.42,0,.26,.18,2.35);
     put('pole',iron,x,h,z,.57,.26,.57,halfPi);
     put('pole',brass,x,h,1.29*s,.47,.1,.47,halfPi);
     put('pole',gold,x,h,1.36*s,.235,.09,.235,halfPi);
     beam(wood,V(x,-.42,s*.56),V(x,.01,s*.88),.15);
     put('box',oak,x,.02,z,.18,.55,.19);
     put('box',gold,x,.285,z,.2,.1,.22);
   }
   beam(oak,V(-1,-1.42,z),V(.58,-.33,z),.17);
 }
 put('box',wood,.89,-.18,-1.39,.22,.28,.78);
 put('pole',brass,.89,.056,-1.71,.18,.6,.18);
 put('round',gold,.89,.33,-1.71,.26,.26,.26);
 finish();
 return cradle;
}

function aqueduct(parent,blocks){
 const {put,beam,finish}=palette(parent);
 // Segmental arches keep headroom over the entire walking route, including its shoulders.
 const arch=new T.Shape();
 arch.moveTo(-4.4,2.37);
 for(let i=1;i<=20;i++){
   const a=i*Math.PI/20;arch.lineTo(-4.4*Math.cos(a),2.37+2.46*Math.sin(a));
 }
 arch.lineTo(4.4,5.41);arch.lineTo(-4.4,5.41);
 const stone=new T.ExtrudeGeometry(arch,{depth:3.22,bevelEnabled:false});
 const masonry=new T.MeshLambertMaterial({color:0xf3d59d});
 for(const x of [23.65,32.45]){
   const span=new T.Mesh(stone,masonry);
   span.position.set(x,0,Z-1.61);span.castShadow=span.receiveShadow=true;parent.add(span);
   for(const s of sides){
     for(let i=0;i<14;i++){
       const a=i*Math.PI/14,b=(i+1)*Math.PI/14;
       beam(i%3?cream:0xe1bc82,V(x-4.38*Math.cos(a),2.37+2.46*Math.sin(a),Z+s*1.62),
         V(x-4.38*Math.cos(b),2.37+2.46*Math.sin(b),Z+s*1.62),.29,.16);
     }
     for(let j=0;j<8;j++){
       put('box',j%3?cream:0xffe1aa,x+(j-3.5)*1.1,5.85,Z+s*1.57,1.09,.94,.42);
       put('box',0xe8b977,x+(j-3.5)*1.1,6.31,Z+s*1.57,1.097,.13,.54);
     }
   }
 }
 for(const x of [19.25,28.05,36.85]){
   put('box',0xe7bd86,x,.83,Z,1.13,6,3.27);
   put('box',cream,x,2.39,Z,1.43,.35,3.54);
   put('box',0xc18e60,x,2.17,Z,1.31,.16,3.37);
   blocks.push({x,z:Z,w:1.15,d:3.34,h:6.35});
 }
 put('box',0x30b7b8,27.6,5.74,Z,18.55,.72,2.8);
 // Reinforced sill at the head of the slipway, just below the keel.
 put('box',wood,18.32,5.42,Z,.34,.25,3.18);
 for(const s of sides){
   put('box',wood,18.78,5.85,Z+1.56*s,1,.88,.36);
   put('box',oak,18.78,6.3,Z+1.56*s,1.04,.12,.42);
   put('box',brass,18.35,5.91,Z+1.56*s,.2,1,.42);
   put('pole',gold,18.35,6.06,Z+1.79*s,.12,.07,.12,halfPi);
 }
 // Small landing and mooring posts at the far end.
 put('box',wood,35.5,6.13,Z,2.72,.49,3.72);
 for(let i=0;i<8;i++)put('box',oak,34.31+i*.34,6.415,Z,.321,.11,3.72);
 for(const s of sides){
   put('pole',wood,34.33,6.53,Z+1.44*s,.28,1.22,.28);
   put('pole',gold,34.33,7.12,Z+1.44*s,.34,.14,.34);
 }
 finish();
}

function hoist(parent,blocks){
 const drum=group(parent,'물레축 감개');
 drum.position.set(11,6.62,-.15);
 const spool=palette(drum);
 for(const z of [0,.92])spool.put('pole',brass,0,0,z,1.42,.18,1.42,halfPi);
 for(let i=0;i<7;i++)spool.put('pole',i%2?cord:0xd28833,0,0,.1+i*.12,1.08,.124,1.08,halfPi);
 spool.put('pole',dark,0,0,1.06,.69,.18,.69,halfPi);
 spool.put('box',gold,0,0,1.17,1.12,.11,.09);
 spool.put('pole',gold,0,0,1.24,.34,.13,.34,halfPi);
 spool.finish();
 const {put,beam,finish}=palette(parent);
 const x=18.8,z=6.79;
 put('box',wood,x,4.8,z-.36,.4,10.8,.38);
 blocks.push({x,z:z-.36,w:.4,d:.38,h:10.2});
 put('round',gold,x,10.23,z-.36,.44,.44,.44);
 // Guide above the deck turns the rope towards the sheave behind the boat.
 put('box',oak,x,7.63,3.63,.37,.32,6.36);
 beam(wood,V(x,5.78,6.43),V(x,7.64,3.52),.25);
 put('pole',iron,x,7.24,.93,.81,.25,.81);
 put('pole',gold,x,7.38,.93,.9,.11,.9);
 put('pole',wood,x,7.48,.93,.21,.37,.21);
 beam(cord,V(11,7.15,.54),V(x,7.24,.54),.094,.094,'pole');
 beam(cord,V(x+.37,7.24,.93),V(x+.37,7.24,z),.094,.094,'pole');
 put('pole',wood,x,7.26,z-.07,.94,.55,.94,halfPi);
 put('pole',brass,x,7.26,z+.2,1.01,.1,1.01,halfPi);
 put('pole',gold,x,7.26,z+.3,.43,.19,.43,halfPi);
 finish();
 const axle=group(parent,'물레축');
 axle.position.set(11,6.62,1.13);
 const pin=palette(axle);
 pin.put('box',dark,0,0,0,.319,.065,.06);pin.finish();
 const flag=group(parent,'첫 출항 신호기');
 const wave=pennant(flag,x,0,z-.36,2.41,0xffd30e);
 const line=new T.Mesh(new T.CylinderGeometry(.052,.052,1,8),new T.MeshLambertMaterial({color:cord}));
 parent.add(line);
 const up=V(0,1,0),fixed=V(x-.35,7.5,z),delta=V();
 return (t,seconds,angle,lift)=>{
   // The drum engages only for the haul. Its axle keeps turning when released.
   const full=Math.hypot(5.89-fixed.x,.33-fixed.y);
   drum.rotation.z=(full-Math.hypot(5.89+13*lift-fixed.x,.33+rise*lift-fixed.y))/.54;
   axle.rotation.z=angle;
   flag.position.y=7.5+2.54*smooth(8,8.86,seconds);flag.visible=seconds>=8;
   wave(t);
   delta.set(5.89+13*lift,.33+rise*lift,z).sub(fixed);
   line.position.copy(fixed).addScaledVector(delta,.5);
   line.scale.y=delta.length();
   line.quaternion.setFromUnitVectors(up,delta.normalize());
 };
}

export function buildLaunch(parent){
 const blocks=[];
 slipway(parent,blocks);aqueduct(parent,blocks);
 const crank=hoist(parent,blocks),cradle=carriage(parent);
 const boat=group(parent,'물돌마을 우편배'),wave=mailBoat(boat);
 const canal=current(parent,18.28,rise+.046,Z,2.76,15.9);
 const floatOff=splash(parent,18.58,rise+.09,Z,1.32,.37,38);
 const cargo={x:5.08,z:Z,w:4.02,d:2.13,h:1.72};
 const mast={x:3.76,z:Z+.56,w:.16,d:.16,h:3.02};
 blocks.push(cargo,mast);
 function update(t,seconds,angle){
   const lift=smooth(2,8,seconds),sail=smooth(8,12,seconds);
   const afloat=1-smooth(2,3,seconds)+smooth(8,8.66,seconds);
   cradle.position.set(5+13*lift,rise*lift,Z);
   // Only the moored boat is reachable. The empty rails remain solid.
   cargo.h=seconds<2?1.72:-Infinity;
   mast.h=seconds<2?3.02:-Infinity;
   boat.position.copy(cradle.position);
   boat.position.x+=14*sail;
   boat.position.y+=afloat*.043*Math.sin(2.64*t);
   boat.rotation.x=afloat*.042*Math.sin(2.1*t);
   boat.rotation.z=afloat*.018*Math.sin(2*t)+.054*Math.sin(Math.PI*sail);
   canal(t,1,seconds>=8&&seconds<12?boat.position.x-18.28:-10).rotation.y=halfPi;
   floatOff(t,seconds>8&&seconds<8.84);
   crank(t,seconds,angle,lift);wave(t);
 }
 update(0,-1,0);
 return {blocks,update,boat};
}
