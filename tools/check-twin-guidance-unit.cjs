// Run actual guidance/trial methods in Node; model/rendering are not exercised.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),ctx=vm.createContext({console,Math});
async function moduleAt(file,deps={}){const m=new vm.SourceTextModule(fs.readFileSync(path.join(root,file),'utf8'),{context:ctx});await m.link(s=>deps[s]);await m.evaluate();return m;}
async function stub(values){const m=new vm.SyntheticModule(Object.keys(values),function(){for(const [k,v]of Object.entries(values))this.setExport(k,v);},{context:ctx});await m.link(()=>{});await m.evaluate();return m;}
(async()=>{
 const three=await moduleAt('vendor/three/build/three.module.js');
 const trials=await moduleAt('src/shrine/BalanceTrials.js',{'three':three,'../util/rand.js':await stub({shuffle:a=>a}),'./Signboard.js':await stub({labelFont(){}}),'./BalanceTemple.js':await stub({templePart:()=>null}),'./BalanceOrderHomes.js':await stub({mixedHomeRanks:()=>[]})});
 const quest=await moduleAt('src/ui/QuestGuide.js',{'three':three,'../data/starsail.js':await stub({STARSAIL:{}}),'../core/Journey.js':await stub({expedition:{active:false}})});
 const {Vector3}=three.namespace,{TwinBalance}=trials.namespace,{currentQuest}=quest.namespace;
 const d=Object.create(TwinBalance.prototype);d.seg={z0:-32,z1:-16};d.cells=[-3.6,-2.4,2.4,3.6].map(x=>({x,z:-27}));
 d.stock=[1,2,3,4].map((w,i)=>({w,at:-1,mesh:{visible:true,position:new Vector3((i-1.5)*1.9,0,-20.4)}}));d.held=null;d.instruction='各 판 두 칸';
 const actor={position:new Vector3(0,0,-22)},order={solved:true,gate:{seg:{z0:-12}}},twin={room:'r2',gate:d,solved:false};
 const g={mode:'room',room:{spec:{id:'balance'},gates:[order,twin],goals:{r2:'두 판',shrine:'지렛대'},final:{},prize:{drop:-1},dungeon:{rectOf:()=>({x0:-7,x1:7,z1:-36})}},roomActor:actor};
 function set(at){d.stock.forEach((b,i)=>b.at=at[i]);d.held=at.indexOf(-2);if(d.held<0)d.held=null;d.check();twin.solved=d.solved;}
 const results=[];function check(name,fn){try{fn();results.push({name,pass:true});}catch(e){results.push({name,pass:false,error:e.message});}console.log(`${results.at(-1).pass?'PASS':'FAIL'} ${name}`);}
 set([-1,-1,-1,-1]);check('empty pans need four occupied slots',()=>assert.match(d.prompt(actor.position),/왼쪽 0\/2.*오른쪽 0\/2/));
 set([-2,-1,-1,-1]);check('carrying points to a nearest empty cell',()=>{const q=currentQuest(g);assert.equal(q.id,'balance-twin-place');assert(q.target.z<-25);});
 check('guide approach has a small interaction tolerance',()=>{const q=currentQuest(g);assert.equal(d.near(new Vector3(q.target.x,0,q.target.z+.1))?.kind,'cell');});
 set([0,1,2,3]);check('wrong full layout explains heavier side and retry',()=>{assert.equal(currentQuest(g).id,'balance-twin-retry');assert.match(d.prompt(actor.position),/오른쪽.*무겁/);assert.match(currentQuest(g).hint,/다시/);});
 set([0,2,3,1]);check('solved points past second door',()=>{assert.equal(currentQuest(g).id,'balance-twin-exit');assert.equal(currentQuest(g).target.z,-34);});
 actor.position.z=-35;check('crossed door resumes lever guidance',()=>assert.equal(currentQuest(g).id,'balance-final'));
 set([-2,0,2,-1]);actor.position.set(3,0,-24);check('held box excluded from two per-pan counts',()=>assert.match(currentQuest(g).text,/왼쪽 1\/2.*오른쪽 1\/2/));
 check('near placement keeps touch action prefix',()=>assert.match(d.prompt(new Vector3(-2.4,0,-25.8)),/^E\s/));
 check('guidance is read-only',()=>{const before=JSON.stringify(d.state());currentQuest(g);d.prompt(actor.position);assert.equal(JSON.stringify(d.state()),before);});
 check('existing codec validity and solve requirements',()=>{assert(d.valid(d.state()));assert(!d.valid({at:[-1,-1,-1,-1],solved:true}));assert(!d.valid({at:[0,1,2,3],solved:true}));set([0,2,3,1]);assert(d.valid(d.state()));});
 check('nearest empty choice does not use box weights',()=>{set([-2,0,2,-1]);const a=currentQuest(g).target.toArray().join(',');d.stock.reverse();assert.equal(currentQuest(g).target.toArray().join(','),a);d.stock.reverse();});
 if(results.some(r=>!r.pass))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
