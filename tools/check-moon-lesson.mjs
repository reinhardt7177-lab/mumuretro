import assert from 'node:assert/strict';
import {gale} from '../src/v2/gale.js';
import {HIGH} from '../src/v2/crown.js';
import {moonLesson,wallKey} from '../src/v2/moonLesson.js';
import {padText} from '../src/v2/pad.js';

// Read a suggested chord, turn the same way as input.direction and ask
// the actual wind field where that wall is. Test rising and sheltering.
const e={air:true,feathers:2,mode:'hover',x:3,z:-10};
const p={x:3,y:1.5,z:-5,grounded:true};
const arm={rounds:3,starlit:()=>false};
const a={queen:e,spell:0,arm};
const all=['↑','↗','→','↘','↓','↙','←','↖'];
for(let angle=-365;angle<366;angle+=2){
 const yaw=angle*Math.PI/180;
 for(const north of [false,true]){
   const chord=wallKey(yaw,north,false,false).split(' + Q')[0];
   const u=+chord.includes('D')-chord.includes('A');
   const v=+chord.includes('W')-chord.includes('S');
   const i=all.indexOf(wallKey(yaw,north,true,false)[0]);
   assert.equal(Math.sign(u),Math.round(Math.sin(i*Math.PI/4))+0);
   assert.equal(Math.sign(v),Math.round(Math.cos(i*Math.PI/4))+0);
   assert.equal(wallKey(yaw,north,false,true),'스틱'+all[i]+' + LB');
   const x=Math.sin(yaw)*v+Math.cos(yaw)*u;
   const z=Math.sin(yaw)*u-Math.cos(yaw)*v;
   const g=gale([]);g.step(true,2,e);
   const casting={...p,face:Math.atan2(x,z)};
   assert.equal(g.willCover(p,g.aim(casting)),north);
   assert.equal(g.cast(casting),'freeze');
   assert.equal(g.at(p.x,p.z,p.y).lift>.25,!north);
   assert.equal(g.canRise(p),!north);
   assert.equal(g.lee(p.x,p.z,p.y),north);
 }
}
const g=gale([]);
const lesson=(pad=false,plunge=false)=>moonLesson(a,p,g,0,false,pad,false,plunge);
p.z=-.35;assert.match(lesson().line,/5m/);
p.z=.4;a.blowing=true;e.mode='gust';
assert.equal(lesson().button,'frost');
p.x=8.7;assert.match(lesson().line,/5m/);
p.x=3;a.blowing=false;e.mode='hover';
p.z=-5;assert.equal(lesson().button,'frost');assert.match(lesson().line,/S \+ Q/);
g.cast({...p,face:0});assert.match(lesson().line,/기다리기/);
g.step(true,2,e);assert.equal(lesson().button,'leap');assert.match(padText(lesson(true).line),/· A/);
p.y=HIGH;p.grounded=false;
assert.equal(lesson().button,'gun');
arm.starlit=()=>true;
assert.equal(lesson().button,'spell');
arm.holding='spell';assert.equal(lesson(),undefined);
arm.holding=null;e.air=false;
assert.equal(lesson(false,true).button,'strike');
p.y=1.5;p.grounded=true;e.shield=true;
assert.equal(lesson().button,'spell');
a.spell=1;p.z=-7.65;
assert.match(lesson().line,/S · 5m/);
assert.match(lesson(true).line,/스틱↓/);
assert.match(moonLesson(a,p,g,Math.PI,true,false,true).line,/↑ · 5m/);
p.x=5;assert.match(lesson().line,/S\+D/);
p.x=3;p.z=-5;assert.match(lesson().line,/준비 중/);
e.mode='wind';e.timer=.98;assert.equal(lesson(),undefined);
a.spell=0;assert.match(lesson().line,/별똥별 · I/);
a.dash=.15;assert.equal(lesson(),undefined);
a.dash=0;e.timer=.31;assert.equal(lesson(),undefined);
e.shield=false;e.storm=true;e.mode='hover';
assert.match(lesson().line,/W \+ Q/);
a.wallSite=g.aim({...p,face:Math.PI});
assert.match(lesson().line,/· Q 한 번/);
assert.match(lesson(true).line,/· LB 한 번/);
assert.match(moonLesson(a,p,g,0,true,false,true).line,/· 눈벽 한 번/);
assert.equal(g.willCover(p,{melt:{}}),false);
assert.equal(g.willCover(p,{x:p.x+1.6,z:p.z-2}),false);
assert.equal(g.willCover(p,{x:p.x,z:p.z-4}),false);
g.cast({...p,face:Math.PI});assert.match(lesson().line,/닿지 않는다/);
a.hurt=.13;assert.equal(lesson(),undefined);
console.log('PASS camera-relative wall hints, real shelter and lift at 366 headings, keyboard, touch and gamepad');
