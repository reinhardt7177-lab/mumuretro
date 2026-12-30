// A real browser builds each island. No geometry fixtures authored by hand.
// Dance, weather, enemies and gliding have separate tests. Here each directed
// walk uses the game's dynamic collision shapes, inertia, ground and search.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const {session,sunny,story,ids}=require('./journey-fixture.cjs');
const parent=path.resolve('reports/2026-12-29/starlit-post'),out=path.join(parent,'trails-'+Date.now());
fs.mkdirSync(out);console.log(out);
async function snapshot(){
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--use-angle=d3d11','--ignore-gpu-blocklist']});
 const frames=[],errors=[],visits=[];
 try{
   for(const [kind,seed,cleared] of [
     ['dawn',{landed:true,signal:true},[]],
     ['winter',{...sunny,glacier:true},[]],
     ['spring',{...story,erased:[],berth:'dock'},ids],
     ['thaw',{...story,glacier:true,berth:'ice',erased:ids.slice(0,5),purified:ids},ids]
   ]){
     const p=await session(browser,{seed,cleared,errors,visits});
     await p.waitForFunction(()=>!preview.film&&!preview.flight);
     const values=await p.evaluate(()=>{
       const use=blocks=>blocks.map(({x,z,w,d,h,step,id})=>({x,z,w,d,h,step:!!step,id}));
       return {coast:use(preview.blocks),ice:use(preview.iceBlocks),mound:preview.hill.up};
     });
     frames.push({...values,kind});console.log(kind,values.coast.length,values.ice.length);
     await p.context().close();
   }
   assert.deepEqual(errors,[]);assert.equal(visits.length,frames.length);
 }finally{await require('./end-play.cjs')(browser)}
 fs.writeFileSync(path.join(out,'terrain.json'),JSON.stringify(frames));
 return frames;
}
async function survey(){
 const replay=process.argv[2];
 if(replay)assert.match(replay,/^trails-\d+$/);
 const frames=replay?JSON.parse(fs.readFileSync(path.join(parent,replay,'terrain.json'),'utf8')):await snapshot();
 const {footpaths,walkingAim}=await import('../src/v2/footpath.js');
 const {advance,explorer,blocked}=await import('../src/v2/travel.js');
 const {coastFloor,deckArea}=await import('../src/v2/duelDeck.js');
 const {atGate}=await import('../src/v2/ground.js');
 const {gates,dock,ridge,arena}=await import('../src/core/Journey.js');
 const {spots}=await import('../src/v2/mill.js');
 const {spots:pages}=await import('../src/v2/last.js');
 const {BERTHS}=await import('../src/v2/berths.js');
 const node=(id,x,z,r=1.4)=>({id,x,z,r}),gatePoints=[dock,ridge,...gates.slice(0,5)];
 const jobs=[],failures=[],seen=new Map();
 const round=x=>Math.round(x*100)/100;
 for(const f of frames){
   const ice=['winter','thaw'].includes(f.kind),blocks=ice?f.ice:f.coast;
   const floor=ice?()=>1.5:coastFloor,walk=footpaths(blocks,ice);
   const points=ice?
    [node('home',2.4,12,3.6),node('keeper',-5,-2,2.61),node('mane',3,-9,2.8),node('box',3,-19,2.65),{...gates[5],r:2.64}]:
    [node('harbour',0,94),node('ridgeUp',0,51),node('village',0,3),node('yeoul',...spots.yeoul,2.46),node('lift',...spots.lift,2),
     node('captain',...spots.captain,3.1),node('baker',-3.65,.2,2.61),{...arena,r:2.1},
     ...gatePoints.map(g=>({...g,r:g===dock?2.32:2.64}))];
   if(f.kind!=='winter'){
     const b=BERTHS[ice?'ice':'dock'].foot;points.push(node('board',b.x,b.z,1.9));
   }
   const starts=ice?[node('pier',3,12),{...atGate(gates[5]),id:'time'}]:
     [node('arrival',0,94),node('glider',0,51),node('village',0,2.6),node('ferry',3,2.3),node('lift',...spots.lift),
      ...gatePoints.map(g=>({...atGate(g),id:g.id}))];
   if(f.kind==='thaw'||f.kind==='spring'){
     if(ice)starts.push(node('spring',3,-4.6),node('heel',-1.5,-10));
     for(const v of pages.filter(p=>p.ice===ice&&!['lake','water','wind','fire'].includes(p.id)&&(!ids.includes(p.id)||f.kind==='thaw'))){
       points.push(node('page-'+v.id,v.x,v.z,1.6));
     }
   }
   for(const a of starts)for(const b of points){
     if(Math.hypot(a.x-b.x,a.z-b.z)<b.r)continue;
     const path=walk(a,b);
     for(const fps of [60,30]){
       const me={...explorer(),x:a.x,z:a.z,y:a.y??floor(a.x,a.z),kit:true},dt=1/fps;
       const gap=()=>Math.hypot(me.x-b.x,me.z-b.z);
       let yaw=NaN,metres=0,error='',frames=0,closest=gap(),last=-1,stuck=0;
       const ready=()=>gap()<b.r&&me.grounded&&!me.swim;
       if(!path.length)error='no path';
       if(blocked(me.x,me.z,me.y,blocks))error='bad origin';
       while(!error&&!ready()){
         const {aim,tip}=walkingAim(me,path);
         if(!aim){error='stopped short';break}
         if(last===tip)stuck++;else stuck=0;
         if(frames>fps*70||stuck>fps*1.2){error='stuck';break}
         last=tip;
         const angle=Math.atan2(aim.x-me.x,me.z-aim.z);
         if(!Number.isFinite(yaw))yaw=angle;
         const turn=angle-yaw;
         yaw+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-19*dt));
         const x=me.x,z=me.z;
         // Browser integration substeps at high speed. Use the same ground,
         // acceleration and axis collision, with the virtual F key held.
         const n=Math.ceil(dt*90);
         for(let i=0;i<n;i++)advance(me,{x:Math.sin(yaw),z:-Math.cos(yaw),run:fps===30},blocks,dt/n,ice?1.5:undefined,ice,false,!ice&&me.x< -9&&me.z>80?deckArea:null);
         closest=Math.min(closest,gap());metres+=Math.hypot(me.x-x,me.z-z);frames++;
         if(me.swim)error='water';
       }
       const row={at:f.kind,from:a.id,to:b.id,fps,n:path.length,metres:round(metres),seconds:round(frames/fps),x:round(me.x),z:round(me.z),gap:round(closest),error};
       jobs.push(row);
       if(error){failures.push(row);const key=[f.kind,error,b.id].join(' ');seen.set(key,(seen.get(key)||0)+1)}
     }
   }
 }
 const report={replay,jobs,failures};
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));
 console.log('fixed-step collision runs',jobs.length,'blocked',failures.length,Object.fromEntries(seen));
 assert.equal(failures.length,0,JSON.stringify(failures.slice(0,2)));
}
survey().catch(error=>{console.error(error);process.exitCode=1});
