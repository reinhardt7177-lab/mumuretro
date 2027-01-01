import {installCraft} from './planetCraft.js';
import * as T from 'three';
import {V,palette,pennant} from './paint.js';
import {current,splash,glaze} from './current.js';
import {running} from './mill.js';
import {millworks} from './waterworks.js';
import {smooth} from './ground.js';

export const walkY=12.06;
export function buildRace(parent,m){
 const wood=0x824126,oak=0xc48141,rope=0x693920,brass=0xf7af29,white=0xfff5cc;
 const group=(name,x,y,z,host=parent)=>{
   const g=new T.Group();g.name=name;g.position.set(x,y,z);host.add(g);return g;
 };
 const blocks=[],deck=palette(parent);
 // Lift and catwalk share an edge. Their floor is active only while upstairs.
 for(let i=0;i<20;i++)deck.put('box',i%3?0xc47a41:0xd6964c,3.83,walkY-.11,-7.7-i*.48,3.17,.22,.47);
 for(const x of [2.36,5.22]){
   deck.put('box',wood,x,walkY-.32,-12.26,.22,.33,9.66);
   for(const z of [-7.56,-12.22,-16.84]){
     deck.put('box',wood,x,7.21,z,.219,11.46,.219);
     deck.put('pole',brass,x,12.97,z,.31,.109,.31);
     blocks.push({x,z,w:.22,d:.22,h:13.02});
   }
 }
 for(const h of [.42,.86]){
   deck.beam(oak,V(2.36,walkY+h,-7.56),V(2.36,walkY+h,-16.84),.104);
   deck.beam(oak,V(2.36,walkY+h,-16.84),V(5.22,walkY+h,-16.84),.104);
 }
 const lift=group('수리용 승강기',3.65,1.5,-6.25),cage=palette(lift);
 for(let i=0;i<7;i++)cage.put('box',i%2?brass:0xffcc4e,-1.08+i*.36,-.12,0,.352,.236,2.43);
 for(const x of [-1.17,1.17]){
   cage.put('box',wood,x,.405,0,.148,.91,2.38);
   cage.put('box',brass,x,.932,0,.155,.162,2.45);
   for(const z of [-1.04,1.04]){
     deck.put('pole',rope,x+3.65,9.22,z-6.25,.073,15.49,.073);
     cage.put('pole',white,x,.49,z,.182,1.2,.182);
   }
   deck.put('box',wood,x+3.65,16.92,-6.25,.27,.24,2.57);
 }
 deck.put('box',wood,3.65,16.91,-7.46,2.79,.22,.31);
 // Uprights support the hoist. Gold chevrons identify it at street level.
 for(const x of [2.36,5.22]){
   deck.put('box',wood,x,14.96,-7.56,.217,3.98,.217);
   deck.put('box',wood,x,9.21,-5.13,.219,15.49,.219);
   blocks.push({x,z:-5.13,w:.22,d:.22,h:16.95});
   deck.put('box',brass,x,2.48,-5.13,.254,1.87,.254);
 }
 const sign=new T.Group(),plate=palette(sign);parent.add(sign);
 plate.put('box',0x196063,5.22,3.94,-4.96,1.2,.88,.155);
 for(const s of [-1,1])plate.beam(brass,V(5.22,4.18,-4.85),V(5.22+s*.36,3.8,-4.85),.137);
 plate.finish();installCraft(parent,'coast',[['LiftPlaque',5.22,3.94,-4.96]],[sign],47);
 deck.put('box',wood,3.77,16.88,-5.14,3.1,.29,.25);
 const flag=pennant(parent,5.21,4.86,-5.11,1.52);
 cage.finish();deck.finish();
 const race=group('물레 갈림 수로',6.72,12.57,-11);
 race.rotation.set(.02,.08,0,'YXZ');
 const patch=group('빠진 홈통',0,0,1.45,race),plain=group('먼 홈통',0,0,0,patch),piece=palette(plain);
 piece.put('box',oak,0,0,-1.05,2.08,.29,2.1);
 for(const s of [-1,1]){
   piece.put('box',0xdb873d,s*.98,.42,-1.05,.18,.69,2.1);
   for(const z of [-.31,-1.85]){
     piece.put('box',brass,s*.98,.35,z,.235,.826,.16);
     piece.put('round',white,s*1.1,.53,z,.076,.081,.081);
   }
 }
 piece.finish();
 const arch=group('먼 수문',0,0,0,race),gate=palette(arch);
 for(const x of [-1,1]){
   gate.put('box',wood,x,1,-4.43,.26,2.67,.29);
   gate.put('pole',brass,x,1.89,-4.43,.38,.3,.38);
 }
 gate.put('box',wood,0,2.36,-4.43,2.55,.24,.38);
 gate.put('box',brass,0,2.31,-4.43,.45,.52,.45,Math.PI/4);
 gate.finish();
 const ice=group('첫서리',0,.173,-4.45,race),crystal=palette(ice);
 for(let j=0;j<15;j++){
   const x=j%5*.394-.788,z=(Math.floor(j/5)-1)*.459;
   const h=1.16+.55*Math.cos(j*2.24)+.37*(1-Math.abs(x));
   crystal.put('rock',[0x52b8ea,0x93eaff,0x6bd2ff][j%3],x,h*.38,z,.81,h,.834,.11,j,.13*x);
   crystal.put('cone',0xe4fbff,x,h*.79,z,.47,h*.37,.48,0,.25,.16*x);
 }
 crystal.finish(true,true);glaze(ice);
 const cover=group('수문 덮개',0,.89,-4.43,race),lid=palette(cover);
 for(let i=-3;i<=3;i++)lid.put('box',0xad6935,i*.25,0,0,.24,.143,1.27);
 for(const z of [-.45,.45])lid.put('box',brass,0,.092,z,1.779,.055,.111);
 lid.finish();
 const source=current(race,0,.483,-9.28,1.79,4.81);
 const first=current(race,0,.483,-4.47,1.79,3.83);
 const last=current(race,0,.483,-.65,1.79,9.97);
 const leak=current(parent,6.669,13.04,-11.65,1.78,11.52,11.52,1.12);
 const pour=current(parent,7.47,12.87,-1.73,1.74,2.7,2.72,.89);
 const puddle=splash(parent,6.68,1.54,-10.51,1.98,.75);
 const spray=splash(parent,7.02,10.76,-.74,1.65,.74,100);
 const foam=splash(parent,8.65,1.48,-.73,4.3,1.3,115);
 const gateSpray=splash(race,0,.444,-4.17,1.4,.82);
 let flowTime=m.open?9:0,fit=m.fixed?1:0,thaw=m.open?1:0;
 const finish=millworks({parent,race,hinge:patch,plain,gate:arch,lift});
 return {blocks,detail(camera,angle,departure,night,quiet){
   finish(camera,fit,thaw,m.fixed?flowTime:0,angle,departure,night,quiet);
 },update(t,dt,height){
   flag(t);lift.position.y=height;
   flowTime=m.open?flowTime+dt:0;
   fit=Math.min(1,fit+(m.fixed?dt*1.41:0));
   thaw=Math.max(0,Math.min(1,thaw+(m.open?1:-1)*dt*1.86));
   ice.visible=thaw<1;ice.scale.y=Math.max(.001,1-thaw);
   cover.visible=running(m);
   patch.rotation.x=(-1.23+(m.open?.071*Math.sin(16*t):0))*(1-smooth(0,1,fit));
   source(t);first(t,smooth(.2,.84,flowTime));last(t,m.fixed?smooth(.84,1.94,flowTime):0);
   const powered=m.fixed&&flowTime>1.99;
   leak(t,m.fixed?0:smooth(.79,1.72,flowTime));
   pour(t,m.fixed?smooth(1.9,2.31,flowTime):0);
   puddle(t,!m.fixed&&flowTime>1.71);
   gateSpray(t,flowTime>0&&flowTime<.77||thaw>.03&&thaw<1);
   foam(t,powered);spray(t,powered&&flowTime>2.21);
   return powered;
 }};
}
