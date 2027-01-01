// Reproducible checks for the decisions a traveller can make after each shrine.
import assert from 'node:assert/strict';
import {gates,destinations} from '../src/core/Journey.js';
import * as atlas from '../src/v2/atlas.js';
const only=process.argv[2];
const check=key=>!only||only===key;
const shore=gates.slice(0,5).map(g=>g.id);
if(check('map')){
 assert.equal(typeof atlas.destinationStatus,'function');
 for(const gate of gates){
   const before=gate.ice?shore:[];
   const cleared=[...before,gate.id];
   const unseen=atlas.destinationStatus(gate,before,new Set());
   const taken=atlas.destinationStatus(gate,cleared,new Set());
   const released=atlas.destinationStatus(gate,cleared,new Set(cleared));
   assert.equal(unseen.phase,'unseen');
   assert.equal(taken.phase,'orb');
   assert.match(taken.label,/구슬 획득 · 정화 남음/);
   assert.match(taken.how,['balance','fire'].includes(gate.id)?/들어가면/:/수첩/);
   assert.equal(released.phase,'purified');
   assert.match(released.label,/여신 정화 완료/);
   for(const s of [unseen,taken,released])assert.equal(s.symbol,gate.id);
   assert.equal(atlas.destinationStatus(gate,before,new Set([gate.id])).phase,'unseen');
 }
 assert.equal(atlas.destinationStatus(gates[5],shore.slice(1),new Set()).symbol,'lock');
 for(const gate of destinations.filter(g=>!gates.includes(g))){
   const status=atlas.destinationStatus(gate,shore,new Set(shore),true);
   assert.equal(status.phase,gate.id==='tern'?'seal':'unseen');
   assert.equal(status.symbol,gate.id==='tern'?'done':gate.id);
 }
 // A returning visitor can have six orbs and a spring coast before
 // the first visit to the newly raised snowfield. Do not send them
 // backwards to an already completed encounter.
 const note=(crowned,hill={},last={},mail=false)=>atlas.finalNote(crowned,hill,last,mail);
 assert.match(note(false),/나비/);
 assert.match(note(true),/빙하.*다시/);
 assert.doesNotMatch(note(true),/나비/);
 assert.match(note(true,{opened:true}),/눈언덕/);
 assert.match(note(true,{opened:true,string:true}),/첫눈/);
 const given={opened:true,string:true,done:true};
 assert.match(note(true,given),/수첩/);
 assert.doesNotMatch(note(true,given),/흰 깃/,'do not imply a feather is required before any letter is found');
 assert.match(note(true,given,{waiting:true}),/바람고개/);
 assert.match(note(true,given,{flying:true}),/바람/);
 assert.match(note(true,given,{powering:true}),/기관/);
 assert.match(note(true,given,{sent:true}),/별바다/);
 assert.match(note(true,given,{sent:true},true),/종이배/);
 console.log('Map · six original marks in three states, both re-entry rules, time lock and tern seal OK');
}

if(check('voyage')){
 const E=await import('../src/v2/engine.js');
 const {itinerary,shipLead}=await import('../src/v2/itinerary.js');
 const travel={mill:{sent:true},won:true,crowned:true,mail:{stamped:true,replied:true},p:{x:0,z:65},ice:false,up:false,wild:false,last:{},hill:{},purified:new Set(),cleared:[]};
 for(const port of ['dock','field','ice']){
   const leg=shipLead(port);
   assert.equal(itinerary(travel,leg).leg.key,{dock:'service',field:'field',ice:'outbound'}[port]);
   assert.equal(itinerary({...travel,ice:port==='ice',wild:port==='field'},leg).leg.key,'service');
 }
 const {farewell}=await import('../src/v2/last.js');
 assert.equal(typeof E.deckPower,'function');
 const early={},regular={maintenance:true},last={powering:true};
 const pages=['ridge','wheel','hill'].map(at=>({at,text:'무엇이 달라졌을까?'}));
 const set=[2,2,1,0,1];
 for(let mask=0;mask<32;mask++){
   const lit=Array.from({length:5},(_,i)=>!!(mask>>i&1));
   const seed={set,lit,rings:[1,4,7],jars:[1,1,0,0],angle:40,turn:3,flip:1,cog:0,print:{turn:1,flip:0}};
   const kept=E.deckPower(regular,seed);
   assert.deepEqual(kept.lit,lit);
   for(const name of Object.keys(seed))assert.deepEqual(kept[name],seed[name],name);
   assert.equal(E.readyToSail(regular,kept),true);
   assert.equal(E.readyToSail(last,kept),mask===31);
   assert.equal(E.canSetCourse(regular,kept),false);
   assert.equal(E.canSetCourse(last,kept),!lit[4]&&lit.slice(0,4).every(Boolean));
   const final=E.deckPower(last,JSON.parse(JSON.stringify(kept)));
   assert.deepEqual(final,kept);
   const parcel=farewell({pages,tied:true,powering:true},()=>({sender:true}));
   assert.equal(parcel.release(final),mask===31);
   assert.equal(E.repairs(final),lit.slice(0,4).filter(Boolean).length);
 }
 const first=E.deckPower(null,{set,crank:1});
 assert.equal(first.crank,1);assert.equal(first.book,false);
 assert.ok(E.awake(E.deckPower(early,{set})));
 assert.equal(E.repairs(E.deckPower(regular,{set})),0);
 assert.equal(E.repairs({lit:'broken'}),0);
 assert.equal(E.repairs({lit:[true,1,true,true]}),0);
 assert.equal(E.canSetCourse(null,E.restorePower({set})),true);
 assert.equal(E.restorePower({set,print:{turn:9,flip:'no'}}).print,null);
 assert.deepEqual(E.restorePower({set,lit:[false,false,false,true,false],turn:3,flip:1}).print,E.seal({set}));
 console.log('Voyage · 32 save states, all four benches in transit, last dial, partial and old decks OK');
}

if(check('trail')){
 const {itinerary}=await import('../src/v2/itinerary.js');
 const {stir,paperSites}=await import('../src/v2/stir.js');
 assert.deepEqual(Object.keys(paperSites),shore);
 assert.match(paperSites.sift,/울리는 종/);
 assert.match(paperSites.water,/연꽃/);
 assert.match(paperSites.fire,/돌문 안/);
 assert.match(paperSites.shadow,/해시계/);
 const {sideTrails,thirdLeaf}=await import('../src/v2/shoreNotes.js');
 const travel={mill:{sent:true},won:true,crowned:true,mail:{stamped:true,replied:true},
   p:{x:0,z:65},ice:false,up:false,wild:false,last:{},hill:{},purified:new Set()};
 const mail={state:{}},fog={state:{heard:[]}},bells={heard:new Set()};
 // The action line already gives the direction. A hand-picked unopened
 // gate shows its own question in the journal, never a solution or a
 // preview of a locked time chamber.
 const {NOTES}=await import('../src/shrine/dialogue.js');
 for(const gate of gates){
   const start=gate.ice?shore:[];
   const state={...travel,cleared:start};
   const pin=itinerary(state,gate);
   assert.ok(pin.reason.includes(NOTES[gate.id].q),'missing notebook question for '+gate.id);
   assert.ok(!pin.reason.includes(NOTES[gate.id].a));
   assert.doesNotMatch(pin.reason,/표지를 찾아보자/);
   assert.equal(pin.goal.key,gate.id);
   const cleared=[...start,gate.id];
   assert.match(itinerary({...state,cleared},gate).reason,/구슬.*여신/);
   assert.match(itinerary({...state,cleared,purified:new Set([gate.id])},gate).reason,/목소리/);
 }
 assert.ok(!itinerary({...travel,cleared:[]},gates[5]).reason.includes(NOTES.strata.q));
 function* permutations(left,path=[]){
   if(!left.length)yield path;
   for(const id of left)yield* permutations(left.filter(x=>x!==id),[...path,id]);
 }
 let n=0;
 for(const sequence of permutations(shore)){
   const cleared=[],places=stir([],()=>cleared,[]);
   const branch=sideTrails({places,mail,fog,bells});
   assert.deepEqual(branch.available(),[]);
   assert.equal(branch.select('fog'),false);
   const pin=gates[4];
   for(const key of sequence){
     cleared.push(key);const fresh=places.wake();
     branch.arrive(fresh);
     assert.equal(branch.first,key);
     assert.equal(branch.available().length,cleared.length);
     assert.equal(branch.available()[0].key,key);
     if(cleared.length===5){
       assert.equal(branch.active,null);
       assert.equal(itinerary({...travel,cleared}).main.key,'strata');
     }
     assert.equal(branch.select(key),true);
     const goal=branch.active;
     assert.ok(goal&&Number.isFinite(goal.x+goal.z)&&!goal.ice);
     assert.equal(branch.active,goal,'retain worker endpoint');
     const plan=itinerary({...travel,cleared},branch.route(pin));
     assert.ok(plan.manual&&plan.goal.target===goal);
     assert.equal(plan.reason,goal.clue);
     assert.equal(itinerary({...travel,cleared,ice:true},goal).leg.key,'home');
     const copy=sideTrails({places,mail,fog,bells,saved:JSON.parse(JSON.stringify(branch.save()))});
     assert.equal(copy.active.id,goal.id);
     assert.equal(copy.select(key),true);
     assert.equal(copy.route(pin),pin);
     n++;
   }
   places.found.add(sequence[4]);
   assert.equal(branch.route(pin),pin);
   assert.equal(branch.select(sequence[4]),false);
   assert.equal(branch.available().length,4);
 }
 assert.equal(n,600);
 const {marks}=await import('../src/v2/stir.js');
 const {atGate}=await import('../src/v2/ground.js');
 const trial=stir([],()=>['shadow'],[]);trial.wake();
 const away=sideTrails({places:trial,mail,fog,bells});
 away.select('shadow');
 const a=atGate(gates[1]),b=away.active,m=marks[0];
 const run=Math.hypot(b.x-a.x,b.z-a.z);
 const clearance=Math.abs((b.x-a.x)*(m.z-a.z)-(b.z-a.z)*(m.x-a.x))/run;
 assert.ok(clearance>.72,'a straight walk from the gate should not solve the shadow');
 trial.state.marks[0].lit=true;
 assert.notEqual(away.active,b,'the aim moves on after a successful match');
 assert.doesNotMatch(thirdLeaf(false),/종이|연필|다섯/);
 assert.match(thirdLeaf(true),/연필/);
 const places=stir([],()=>[],[]);
 const branch=sideTrails({places,mail,fog,bells,saved:{key:'bogus',recent:['shadow','tori']}});
 assert.equal(branch.active,null);
 mail.state.asked=true;assert.equal(branch.select('tori'),true);assert.match(branch.active.name,/제비연/);
 fog.state.heard.push('baker');assert.equal(branch.select('fog'),true);assert.match(branch.active.name,/가마/);
 const {fogHarbor,nextHarborStop}=await import('../src/v2/fogHarbor.js');
 for(const [id,place,entry] of [['fisher','well',/우물/],['yeoul','well',/우물/],['baker','oven',/가마/],
   ['porter','door',/돌문/],['captain','friend',/잔물/],['keeper','oven',/가마/]]){
   const memory=fogHarbor();
   const quest=sideTrails({places,mail:{state:{}},fog:memory,bells});
   assert.deepEqual(quest.available(),[]);
   memory.choose(id,'fogStory');assert.equal(quest.select('fog'),true);
   assert.equal(nextHarborStop(memory.state),place);
   assert.match(quest.active.name,entry);assert.match(memory.notes()[0],entry);
   if(place==='friend')memory.choose('fisher','fogStory');
   if(place==='door')memory.inspect('fogArch');
   if(place==='well'||place==='friend'){
     assert.equal(nextHarborStop(memory.state),'well');
     memory.choose('baker','fogStory');
     const renewed=fogHarbor(JSON.parse(JSON.stringify(memory.state)));
     assert.equal(nextHarborStop(renewed.state),'well','keep first actionable voice after reload');
     memory.choose('earWell','lake');
   }
   assert.equal(nextHarborStop(memory.state),'oven');
   memory.choose('oldOven','flour');
   if(!memory.state.well){
     assert.equal(nextHarborStop(memory.state),'well');
     memory.choose('earWell','lake');
   }
   assert.equal(nextHarborStop(memory.state),'arch');
   for(const at of ['fishPost','fishPost','moonPost'])memory.strike(at);
   assert.equal(nextHarborStop(memory.state),'fisher');
   memory.choose('fisher','fogStory');memory.choose('fisher','answerFog');
   assert.equal(quest.active,null);
 }
 fog.state.home=true;assert.equal(branch.active,null);
 console.log('Side trails · 120 orders, 600 arrivals, persistent pins, fifth gate and hidden rumours OK');
}

// A shrine can be visited before either of the harbour introductions.
// The same lead must be resumed as soon as the tool becomes available.
if(check('gear')){
 const {itinerary}=await import('../src/v2/itinerary.js');
 const {nextAction}=await import('../src/v2/travelNotes.js');
 const {sideTrails}=await import('../src/v2/shoreNotes.js');
 const {stir}=await import('../src/v2/stir.js');
 const places=stir([],()=>shore,[]);places.wake();
 const side=sideTrails({places,mail:{state:{}},fog:{state:{heard:[]}},bells:{heard:new Set()}});
 const before={arrived:true,p:{x:10,z:6},mill:{met:false},cleared:shore,purified:new Set(),last:{}};
 const pin=gates[2];
 for(const id of ['fire','water','shadow','balance','sift']){
   side.clear();assert.ok(side.select(id));
   for(const met of [false,true])for(const kit of [false,true]){
     const s={...before,p:{...before.p,kit},mill:{met}};
     const leg=itinerary(s,side.route(pin)),needs=(!kit&&id==='water')?'ridgeUp':
       !met&&(id==='water'||id==='fire')?'yeoul':'detour-'+id;
     assert.equal(leg.leg.key,needs,id+' kit='+kit+' met='+met);
     assert.equal(leg.goal.key,'detour-'+id);
     assert.equal(leg.reason,side.active.clue,'the clue belongs below the equipment directions');
     assert.equal(leg.remote,leg.leg!==leg.goal);
     if(needs==='yeoul')assert.match(nextAction(leg,s.mill,shore,s.purified),/여울.*팔찌/);
     if(needs==='ridgeUp')assert.match(nextAction(leg,s.mill,shore,s.purified),/활공막/);
     assert.equal(leg.trail,itinerary(s,side.route(pin)).trail);
     assert.equal(side.save().key,id);
     assert.equal(itinerary({...s,up:true},side.active).leg.key,'liftDown');
     assert.equal(itinerary({...s,ice:true},side.active).leg.key,'home');
   }
   if(id==='shadow'){
     for(const q of places.state.marks.slice(0,2))q.lit=true;
     assert.equal(itinerary({...before,p:{...before.p,kit:false}},side.active).leg.key,'ridgeUp');
   }
   side.clear();assert.equal(side.route(pin),pin);
 }
 console.log('Equipment · before and after glider and bracelet, five coast paths OK');
}

if(check('wind')){
 const {itinerary}=await import('../src/v2/itinerary.js');
 const {sideTrails}=await import('../src/v2/shoreNotes.js');
 const {stir}=await import('../src/v2/stir.js');
 const {farewell}=await import('../src/v2/last.js');
 const cleared=gates.map(g=>g.id),places=stir([],()=>cleared,[]);places.wake();
 const side=sideTrails({places,mail:{state:{}},fog:{state:{heard:[]}},bells:{heard:new Set()}});
 side.select('shadow');
 const pages=['ridge','wheel','hill'].map((at,i)=>({at,text:['저쪽의 호수도 같은 색일까?','물레는 밤에도 돌까?','몇 번째 눈이 제일 차가울까?'][i]}));
 const last=farewell({pages},()=>({sender:true}));
 const s={mill:{met:true,sent:true},p:{x:0,z:51,kit:true},cleared,mail:{replied:true,stamped:true},won:true,crowned:true,
    hill:{opened:true,string:true,done:true},purified:new Set(),last};
 const pin=gates[2],leg=()=>itinerary(s,side.route(pin));
 assert.equal(leg().leg.key,'detour-shadow');assert.ok(last.bind());
 for(const paused of [side.active,pin,{name:'관측경',site:{},x:4,z:9},null]){
   const plan=itinerary(s,paused);
   assert.equal(plan.leg.key,'gust','final wind takes priority during flight');
   assert.equal(plan.manual,false);assert.equal(plan.trail,null);
   assert.equal(plan.paused,paused);
   assert.equal(itinerary({...s,ice:true},paused).leg.key,'home');
 }
 const reload=()=>({...s,last:farewell(last.save(),()=>({sender:true}))});
 assert.equal(itinerary(reload(),side.active).leg.key,'gust');
 for(let i=0;i<4;i++){
   const g=last.gust();
   if(i<3)assert.ok(leg().reason.includes(pages[i].text),'the player’s own question '+(i+1)+' should travel with the parcel');
   else assert.match(leg().reason,/흰 실/);
   Object.assign(s.p,{x:g.x,y:g.top-.3,z:g.z,grounded:false,swim:false,gliding:true,vx:0,vy:0,vz:0});
   assert.equal(leg().leg.key,'gust');last.blow(s.p,.025);
 }
 assert.match(leg().leg.name,/범선/);
 assert.ok(last.board(s.p));assert.ok(last.disembark());
 assert.equal(leg().leg.key,'gust');
 assert.ok(last.board(s.p));assert.ok(last.release({lit:Array(5).fill(true)}));
 assert.equal(leg().leg.key,'detour-shadow');
 assert.equal(itinerary(reload(),side.active).leg.key,'detour-shadow');
 side.clear();assert.equal(leg().leg.key,pin.id);
 console.log('Flight · binding, parked trail, four winds, disembark, delivery, return and reload OK');
}

if(check('lesson')){
 const {storyCoach}=await import('../src/v2/moonLesson.js');
 const {gale}=await import('../src/v2/gale.js');
 const {HIGH}=await import('../src/v2/crown.js');
 const {padText}=await import('../src/v2/pad.js');
 assert.equal(typeof storyCoach,'function');
 const e={id:2,boss:true,lane:true,armor:true,mode:'wind',timer:1,x:3,z:-10};
 const coach=storyCoach(),p={x:3,y:1.5,z:-5,grounded:true};
 const arm={rounds:3,starlit:()=>false},a={foe:e,hp:5,arm,wall:'ready',spell:0,bow:0,wallSite:{x:3,z:-7}};
 const g=gale([]),read=(touch=false,pad=false,danger=false)=>coach.read(a,p,g,0,touch,pad,true,danger);
 assert.equal(read().button,'frost');assert.match(read().line,/Q/);
 assert.match(read(true).line,/눈벽/);assert.match(padText(read(false,true).line),/LB/);
 a.wall='away';assert.equal(read(),undefined);
 a.wall='ready';e.timer=.1;assert.equal(read(),undefined);
 e.timer=1;assert.equal(read(false,false,true),undefined);
 coach.event('crash',e);assert.equal(read(),undefined);
 Object.assign(e,{id:3,royal:true,lane:false,mode:'hover',air:true,feathers:2});a.queen=e;
 a.wallSite=null;
 assert.equal(read().button,'frost');assert.match(read().line,/S \+ Q/);
 g.cast({...p,face:0});g.step(true,2,e);assert.equal(read().button,'leap');
 p.y=HIGH;p.grounded=false;
 assert.equal(read().button,'bow');assert.match(read(true).line,/활/);
 a.bow=.3;assert.equal(read().button,'gun');assert.match(read().line,/3/);
 e.facets=1;assert.match(read().line,/2/);
 e.mode='wind';assert.equal(read(),undefined);e.mode='hover';
 a.shot={};assert.equal(read(),undefined);a.shot=null;
 a.hurt=.1;assert.equal(read(),undefined);a.hurt=0;
 e.air=false;e.shield=true;
 assert.equal(read(),undefined);
 coach.event('deflect',e);assert.equal(read().button,'spell');
 a.spell=1;assert.ok(!read()?.button);a.spell=0;
 a.shot={art:'spell'};assert.equal(read(),undefined);a.shot=null;
 arm.holding='spell';assert.equal(read(),undefined);arm.holding=null;
 e.mode='wind';assert.equal(read(),undefined);e.mode='hover';
 coach.event('break',e);assert.equal(read(),undefined);
 console.log('Story fights · first wall, updraft, arrow/gun, shield, cooldown, timing and priority OK');
}

if(check('world')){
 const {parts,reveal,nearInstrument,almanac,clockScene,clearOfRelief}=await import('../src/v2/afterglow.js');
 const {bookmark,recoverScene}=await import('../src/v2/sceneMemory.js');
 const {marks,shade,sites,stir}=await import('../src/v2/stir.js');
 const all=gates.map(g=>g.id);
 assert.deepEqual(Object.keys(parts),all);
 // The shadow site spans both the pass and a lake far from the dial.
 // The full wing must be ready as the water site's fountain rises.
 assert.ok(nearInstrument('shadow',gates[3]),'the lake relief is in view from the water gate');
 assert.ok(nearInstrument('shadow',marks[0]));
 assert.ok(!nearInstrument('shadow',{x:81,z:95}));
 assert.ok(!nearInstrument('fire',gates[3]));
 for(const id of all.slice(0,5))assert.ok(nearInstrument(id,sites[id]));
 const incoming=[],read=almanac(async name=>{
   incoming.push(name);
   if(name==='awaken-water')throw new Error('offline');
   const id=name.slice(7);
   return {getObjectByName(key){
     if(!parts[id].some(k=>id+'_'+k===key)||key==='fire_Kiln')return;
     return {name:key,isMesh:true,geometry:{getAttribute:k=>['color','uv','position','normal'].includes(k)}};
   }};
 });
 assert.deepEqual(incoming,[]);
 const taken=[],blocks=[];
 const coast=stir(blocks,()=>taken);
 for(const id of all){
   const before=blocks.length;
   taken.push(id);
   assert.deepEqual(coast.wake(),id==='strata'?[]:[id]);
   if(sites[id])assert.ok(blocks.length>before);
   const [a,b]=await Promise.all([read(id),read(id)]);
   assert.equal(a,b,'two callers share one scene');
   if(['fire','water'].includes(id))assert.equal(a,null);
   else assert.ok(a.Courier&&Object.keys(a).length===parts[id].length);
   assert.equal(incoming.length,taken.length,'no eager loading or duplicate transfer');
   assert.equal(reveal(id,null),1);
   if(id==='strata')continue;
   const film={id:'stir',site:id,next:all.filter(k=>k!==id)};
   for(const k of film.next)if(sites[k])assert.equal(reveal(k,film),0);
   assert.equal(reveal(id,{...film,t:0}),0);
   assert.equal(reveal(id,{...film,t:2.1}),1);
 }
 assert.equal(await read('unknown'),null);
 assert.equal(incoming.length,6);
 for(const m of marks.slice(0,2)){
   assert.ok(!clearOfRelief(m.x+.85*shade.x,m.z+.85*shade.z));
   assert.ok(clearOfRelief(m.x+4,m.z+3));
 }
 assert.ok(clearOfRelief(7,29));
 assert.equal(clockScene(shore,false,false,false),null);
 assert.equal(clockScene(all,false,false,false),'orbits');
 assert.equal(clockScene(all,false,false,true),null);
 assert.equal(clockScene(all,true,false,true),'heave');
 assert.equal(clockScene(all,true,true,false),null);
 const early={landed:true,ice:true,up:false,mill:{sent:true},cleared:all,crowned:false,hill:{opened:false}};
 const cut=bookmark({id:'orbits',t:2.6});
 assert.deepEqual(cut,{id:'orbits'});
 assert.deepEqual(recoverScene(cut,early),cut);
 const thawed=bookmark({id:'heave',remembered:true,t:1.4});
 assert.deepEqual(thawed,{id:'heave',remembered:true});
 assert.deepEqual(recoverScene(thawed,{...early,crowned:true,hill:{opened:true}}),thawed);
 assert.deepEqual(recoverScene({id:'heave',remembered:'no'},{...early,crowned:true,hill:{opened:true}}),{id:'heave'});
 assert.deepEqual(bookmark({id:'heave'}),{id:'heave'});
 const {clockRise}=await import('../src/v2/afterglow.js');
 assert.equal(clockRise({...thawed,t:0},false),1);
 assert.equal(clockRise({id:'orbits',t:0},false),0);
 assert.equal(clockRise({id:'heave',t:0},true),1);
 assert.equal(clockRise({id:'heave',t:0},false),0);
 assert.equal(clockRise(null,false),1);
 for(const patch of [{cleared:shore},{ice:false},{crowned:true},{inside:true},{away:true}])
   assert.equal(recoverScene(cut,{...early,...patch}),null);
 console.log('Afterglow · five physical sites, six deliveries, missing mesh, offline, reverse-time preview and shelf OK');
}

if(check('world')){
 const {parts,digSite,clearOfRelief,flowerBeds,returnPreview}=await import('../src/v2/afterglow.js');
 for(const x of [null,0,2,3,5,6,'4'])assert.equal(returnPreview(x,'shadow'),null);
 assert.equal(returnPreview(4,'__proto__'),null);
 assert.equal(returnPreview(4,'fire',true),null);
 for(const [step,g] of gates.entries()){
   const plan=returnPreview(4,g.id);
   assert.deepEqual(plan.cleared,gates.slice(0,step+1).map(q=>q.id));
   assert.deepEqual(plan.data.stirred,plan.cleared.slice(0,-1));
   assert.equal(plan.data.glacier,g.ice);
   assert.ok(Math.hypot(plan.data.anchor.x-g.x,plan.data.anchor.z-g.z)<2);
 }
 const {ground}=await import('../src/v2/ground.js');
 const {iron,shiny,forge,sites,steps,stir,cells,gate}=await import('../src/v2/stir.js');
 // The kiln's last step cuts into the hillside. No meadow blade may
 // poke through the molten channel or the floor under the letter.
 for(let x=28.1;x<33;x+=.1)for(const z of [58.97,59.6,60,61.03])
   assert.ok(!clearOfRelief(x,z),'grass on the channel '+x+','+z);
 assert.ok(clearOfRelief(29,56.9),'keep the turf beside the stairs');
 assert.ok(clearOfRelief(32.6,63.2),'do not clear the entire hill');
 // The old 5 m forecourt stopped short of the chest. The last tile
 // intersected the grassy hill by 29 cm inside the actual play camera.
 for(let x=forge.mouth;x<=forge.back+.01;x+=.05)for(const z of [59.14,60,60.86]){
   assert.ok(ground(x,z)<forge.y-.019,'turf through the hearth '+x+','+z);
   assert.ok(sites.fire.solid.some(b=>b.step&&Math.abs(x-b.x)<=b.w*.5&&Math.abs(z-b.z)<=b.d*.5&&b.h===forge.y),'no floor below the last tile');
 }
 for(let i=0;i<3;i++)assert.ok((steps[i+1]?.h??forge.h)-steps[i].h<1.12);
 const lock=stir([],()=>['fire'],[]);
 lock.wake();
 const box=sites.fire.box,pose={x:31.75,y:forge.y,z:60,grounded:true};
 assert.ok(box.y>forge.y+.94&&box.y<forge.y+1.21,'the letter sits on its shelf');
 assert.equal(lock.near(pose)?.at,undefined,'no looting the shelf before cooling the last tile');
 const foot={x:27.65,y:forge.y,z:60,grounded:true,face:Math.PI*.5};
 const hand={...gate,grounded:true};
 assert.equal(lock.cast(foot),'freeze');
 assert.ok(Number.isFinite(cells[0].cool)&&cells[0].cool>0);
 lock.use(hand,'gate');
 assert.equal(cells[0].cool,Infinity,'closing the supply sets a live crust to solid');
 for(const c of cells.slice(1))lock.cast({...foot,x:c.x-.48});
 assert.equal(lock.near(pose).at,'fire','shelf reachable from the cooled floor');
 lock.use(hand,'gate');
 assert.ok(cells.every(c=>Number.isFinite(c.cool)&&c.cool>0),'opening the sluice restarts the melt');
 for(let n=0;n<144;n++)lock.step(foot,1/60,[]);
 assert.equal(lock.opened('fire'),false);
 assert.ok(cells.every(c=>c.cool===0),'even a formerly stable slab must melt');
 assert.ok(!lock.near(pose));
 // An ice plate is safe to stand on for a moment, but never safe to
 // return to after it melts. Holding still must cause just one retreat.
 for(const hz of [15,30,60,120]){
   const notes=[],warm=stir([],()=>['fire'],[],event=>notes.push(event));
   warm.wake();const walker={...foot};warm.step(walker,1/hz);
   assert.equal(warm.cast(walker),'freeze');walker.x=28.73;
   for(let n=0;n<hz;n++)warm.step(walker,1/hz);
   assert.equal(walker.x,28.73);
   for(let n=0;n<2*hz;n++)warm.step(walker,1/hz);
   assert.equal(walker.x,foot.x,'a melted tile is not a respawn point');
   assert.equal(notes.filter(e=>e==='hot').length,1);
   assert.equal(warm.aim(walker)?.cool,cells[0]);
   assert.equal(warm.cast(walker),'freeze','retry immediately from the safe side');
 }
 const fallback=stir([],()=>['fire'],[]);
 fallback.wake();
 const onFire={...pose};fallback.step(onFire,1/60);
 assert.ok(onFire.x<cells[0].x&&onFire.x>=26.5&&onFire.y===forge.y,'no earlier safe footprint on load');
 console.log('Kiln · stone floor, readable chest, climbable ledges and locked letter OK');
 for(const piece of ['Iron','Trinket'])assert.ok(parts.sift.includes(piece),'missing bell piece '+piece);
 for(const q of [...iron,...shiny]){
   assert.equal(typeof digSite,'function');
   const centre=digSite(q,0,0);
   assert.ok(!clearOfRelief(q.x+.27,q.z-.21),'wildflowers across a sand pocket');
   const hollow=digSite(q,0,0,true);
   assert.ok(hollow>q.y&&hollow<centre-.14,'distinct hollow after lifting a weight');
   assert.equal(digSite(q,.85,0,true),digSite(q,.85,0),'do not change the bank edge');
   assert.ok(centre>q.y+.16&&centre<q.y+.36);
   for(let i=0;i<24;i++){
     const a=i*Math.PI/12,x=Math.cos(a)*.85,z=Math.sin(a)*.85;
     assert.ok(digSite(q,x,z)<ground(q.x+x,q.z+z),'soil rim must touch turf');
   }
 }
 for(const g of gates){
   assert.ok(parts[g.id].includes('Blossom'));
   const place=flowerBeds(g);
   assert.ok(place.length>=6&&place.length<=24);
   for(const [x,y,z,size] of place){
     assert.ok([x,y,z,size].every(Number.isFinite)&&size>0);
     assert.ok(Math.hypot(x-g.x,z-g.z)>2.18);
     assert.ok(Math.abs((g.ice?1.5:ground(x,z))-y)<.12);
   }
 }
 console.log('Afterglow · soil follows eight slopes, every gate flowers outside the walking lane OK');
}
