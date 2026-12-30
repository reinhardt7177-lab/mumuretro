// Walk the chapter graph with real mill, stamp, journal and ferry conditions.
// Pure state checks. Collision and camera checks run separately in Chrome.
import assert from 'node:assert/strict';
import {journey,gates,dock,ridge,arena,WORLD_KEY} from '../src/core/Journey.js';
import {restore,operate} from '../src/v2/mill.js';
import {letters,conversation} from '../src/v2/letters.js';
import {chapterAt,chapters,chapterHeading,satchel} from '../src/v2/chapters.js';
import {farewell} from '../src/v2/last.js';
import {itinerary,whereNext} from '../src/v2/itinerary.js';

const ids=gates.map(g=>g.id),five=ids.slice(0,5),time=gates[5];
const base=()=>({
 p:{x:0,z:94,grounded:true,kit:false},mill:restore(),arrived:false,up:false,ice:false,wild:false,
 mail:letters({},restore(),false),won:false,crowned:false,found:[false,false,false],cleared:[],purified:new Set(),
 hill:{opened:false,done:false,string:0},last:{on:false,sent:false},berth:'dock',letterRead:false
});
const main=s=>itinerary(s).main;
const next=(s,pick)=>itinerary(s,pick).leg;
const expect=(s,k)=>assert.equal(next(s).key,k);
const village=()=>({...base(),arrived:true,mill:restore({met:true,open:true,fixed:true,sent:true})});
const winter=()=>({...village(),ice:true});
const post=()=>({...winter(),won:true,found:[true,true,true],mail:{bread:0,stamped:true,replied:true}});
const spring=()=>({...post(),crowned:true});
const control=()=>({...spring(),cleared:ids,hill:{opened:true,done:true,string:2},last:{sent:true},ice:false});

// The header acknowledges the ending without disclosing the reply before it is opened.
const log={arrived:true,sent:true,replied:true,crowned:true,shrines:5,strata:true,sender:true};
assert.equal(chapterHeading(log),chapters[6]);
assert.match(chapterHeading({...log,sentOn:true}).no,/후일담/);
assert.doesNotMatch(chapterHeading({...log,sentOn:true}).title,/먼저 걷는 이/);
assert.match(chapterHeading({...log,sentOn:true,letterRead:true}).title,/먼저 걷는 이/);
assert.equal(satchel({}),'');
assert.match(satchel({bread:1,stamped:true}),/밤빵/);
assert.match(satchel({stamped:true,replied:false}),/흰솔/);
assert.doesNotMatch(satchel({replied:true,stamped:true}),/빵집|전하기/);
const newPlayer=base();
expect(newPlayer,'ridgeUp');
assert.equal(next(newPlayer,time).key,'balance','locked gate points to an open prerequisite');
assert.match(itinerary(newPlayer,time).reason,/사당|구슬/);
newPlayer.p.kit=true;expect(newPlayer,'village');
newPlayer.arrived=true;expect(newPlayer,'yeoul');
for(const leak of [false,true]){
 const s=base();s.arrived=true;
 operate(s.mill,'yeoul');expect(s,'liftUp');s.up=true;expect(s,'channel');
 if(leak){
   operate(s.mill,'ice');expect(s,'channel');
   assert.equal(operate(s.mill,'patch'),'wet');
   operate(s.mill,'ice');expect(s,'channel');
 }
 operate(s.mill,'patch');expect(s,'channel');
 operate(s.mill,'ice');expect(s,'liftDown');
 s.up=false;expect(s,'captain');
 assert.equal(operate(s.mill,'captain'),'sail');expect(s,'captain');
 operate(s.mill,'finish');expect(s,'outbound');
 assert.equal(s.mill.leaked,leak);
 assert.equal(chapters[1].recall(s.mill).includes('쏟아져'),leak);
 const ancient={...s,cleared:five};
 assert.equal(next(ancient,time).key,'outbound');
}
const beforeBoat={...newPlayer,cleared:five};
assert.equal(next(beforeBoat,time).key,'yeoul','no ferry before the repair');
assert.notEqual(next(beforeBoat,time).key,'strata');
const glacier=winter();
glacier.mail.bread=1;expect(glacier,'bread');glacier.mail.bread=2;
expect(glacier,'mane');glacier.won=true;expect(glacier,'mailbox');
const permutations=xs=>xs.length?xs.flatMap(x=>permutations(xs.filter(y=>y!==x)).map(row=>[x,...row])):[[]];
for(const row of permutations([0,1,2])){
 const s={...glacier,found:[false,false,false]};
 for(const i of row){
   const goal=main(s);
   assert.ok(['mailbox','roof','spire'].includes(goal.key));
   s.found[i]=true;
 }
 expect(s,'stamp');
 assert.ok(conversation('mailbox',s.mail,s.mill,true,3).choices.some(([,key])=>key==='stamp'));
}
// Waking the moth early still leaves a real delivery for the baker.
for(const crowned of [false,true]){
 const s={...post(),crowned,mail:{stamped:true,bread:0,replied:false}};
 expect(s,'home');s.ice=false;expect(s,'reply');
 assert.match(itinerary(s).reason,/소담/);
 s.mail.replied=true;
 if(!crowned){expect(s,'outbound');s.ice=true;expect(s,'moth')}
 else expect(s,'balance');
}
for(const row of permutations(five)){
 const s={...spring(),ice:false};
 for(const id of row){
   assert.equal(next(s).key,five.find(k=>!s.cleared.includes(k)));
   assert.notEqual(next(s,time).key,'strata');
   s.cleared.push(id);
 }
 expect(s,'outbound');s.ice=true;expect(s,'strata');
 s.cleared.push('strata');expect(s,'mound');
 s.hill.opened=true;expect(s,'knot');s.hill.string=1;expect(s,'seat');
}
const noDelivery={...spring(),mail:{replied:false,bread:0,stamped:true}};
assert.equal(main(noDelivery).key,'reply','delivery is still available after early spring');
assert.match(conversation('baker',noDelivery.mail,noDelivery.mill,true,3,true).text,/봄|꽃/);
assert.match(conversation('captain',{bread:0},noDelivery.mill,false).text,/흰솔|관측/);
assert.doesNotMatch(itinerary(spring()).reason,/도장의 뒷면/);
assert.match(itinerary(spring()).reason,/수첩/);
assert.match(itinerary({...winter(),won:true,found:[false,true,true]}).reason,/2 ?\/ ?3|한 장/);
const allFirst={...post(),cleared:ids};
expect(allFirst,'moth');
assert.doesNotMatch(itinerary(allFirst).reason,/자리의 주인|첫날의 너/);
assert.equal(chapterAt({arrived:true,sent:true,replied:true,crowned:false,shrines:5,strata:true}),3);
const late={...control(),ice:true};
late.last=farewell(null,()=>({sender:true,sheets:3,sent:true,crowned:true,found:new Set()}));
for(const key of ['hill','winter','wind']){
 assert.match(next(late).name,/수첩|물음/);
 assert.ok(late.last.write(key,'누가 왔을까?'));
}
expect(late,'home');late.ice=false;expect(late,'bind');
late.last.bind();expect(late,'gust');
assert.equal(itinerary(late).trail,null);
const coastMarkers=[dock,ridge,arena,...gates.slice(0,5)];
let plans=0;
for(let mask=0;mask<64;mask++){
 for(const zone of ['dock','ice','field'])for(const berth of ['dock','ice','field']){
   const s={...control(),purified:new Set(ids.filter((_,i)=>mask&1<<i)),berth,ice:zone==='ice',wild:zone==='field'};
   const road=itinerary(s),a=road.main,b=road.leg;
   assert.equal(a.key,mask===63?'letter':ids.find(k=>!s.purified.has(k)));
   assert.equal(a.optional,true);
   assert.equal(b.zone,zone,zone+' -> '+a.key+' via '+b.key);
   assert.equal(road.trail,itinerary(s).trail,'reusing an unmodified walking target must not restart the worker');
   if(mask===63){
     assert.equal(b.key,zone===berth?'letter':zone==='ice'?'home':zone==='field'?'fieldReturn':berth==='ice'?'outbound':'field');
     s.letterRead=true;
     assert.equal(main(s).key,'free');
     if(!s.wild)assert.equal(itinerary(s).trail,null);
   }
   for(const goal of [...coastMarkers,time]){
     const wish=itinerary(s,goal);
     assert.equal(wish.leg.zone,zone);
     if(zone==='ice'&&!goal.ice)assert.equal(wish.leg.key,'home');
     if(zone==='dock'&&goal.ice)assert.equal(wish.leg.key,'outbound');
     if(zone==='field'&&goal!==dock&&goal!==ridge)assert.equal(wish.leg.key,'fieldReturn');
     if(wish.trail)assert.equal(wish.trail.ice,s.ice);
     plans++;
   }
 }
}
const frozen={...winter(),up:false};
assert.equal(next(frozen,gates[0]).key,'home');
assert.equal(next({...village(),up:true},time).key,'liftDown');
assert.equal(itinerary(frozen,time).trail,itinerary(frozen,time).trail,'stable worker destination');
const report=whereNext(itinerary(frozen,gates[0]));
assert.match(report,/귀환선/);assert.match(report,/균형/);
const source=new Map(),local=()=>({setItem:(k,v)=>source.set(k,v),getItem:k=>source.get(k)??null});
const open=()=>journey({local,tab:local});
let book=open();book.saveCoast({arrived:true});
book.track('story');assert.ok(open().guiding);book.enter('balance');assert.ok(open().guiding);
book.returnHome();book.track('water');book.enter('balance');
assert.equal(open().waypoint?.id,'water','an unplanned detour must keep the pin');
book.returnHome();book.enter('water');assert.equal(open().waypoint,undefined);
assert.equal(JSON.parse(source.get(WORLD_KEY)).waypoint,null);
console.log('PASS | 2 repairs, 6 leaf orders, 120 shrine orders, '+plans+' manual routes, all six winds and 3 return ports');
