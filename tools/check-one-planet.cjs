// Local, disposable browser. Only stage the walk to distant landmarks.
// Use the visible controls for entry, exit and the notebook.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const server=require('../server/app.cjs').createAppServer({allowReview:true});
const fs=require('node:fs');
const path=require('node:path');
const out=path.resolve(__dirname,'../tmp','one-planet-'+Date.now());
fs.mkdirSync(out,{recursive:true});

// `coast` or `last` runs one half; both by default.
const part=process.argv[2];
async function run(){
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist','--mute-audio']});
  try{
    const p=await browser.newPage({viewport:{width:1280,height:720},serviceWorkers:'block'});
    p.setDefaultTimeout(90000);
    let visits=0;
    const errors=[];
    const resources=[];
    p.on('request',r=>resources.push(new URL(r.url()).pathname));
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,450))});
    p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
    await p.route('**/counter.js',r=>{visits++;return r.fulfill({contentType:'application/javascript',body:''})});
    const snap=name=>p.screenshot({path:path.join(out,name+'.jpg'),quality:88});
    const ready=()=>p.waitForFunction(()=>window.preview&&document.querySelector('#load').hidden&&!preview.flight&&!preview.temple);
    async function position(id){
      await p.evaluate(async id=>{
        const {routes}=await import('./src/core/Journey.js');
        const { atGate }=await import('./src/v2/ground.js');
        const g=routes.find(route=>route.id===id);
        Object.assign(preview.p,atGate(g),{vx:0,vy:0,vz:0,grounded:true,swim:false});
      },id);
      await p.waitForFunction(id=>preview.paths.near(preview.p,preview.ice)?.id===id&&!document.querySelector('#use').hidden,id);
    }
    const within=id=>p.waitForFunction(id=>window.preview?.temple?.room.spec.id===id&&!preview.flight,id);
    async function shrine(id){
      const start=await p.evaluate(()=>[preview.p.x,preview.p.z]);
      await p.keyboard.press('e');await within(id);
      assert.equal(await p.evaluate(()=>preview.book.door),id);
      await snap(id);
      if(id==='balance'){
        const z=await p.evaluate(()=>preview.temple.actor.position.z);
        await p.keyboard.down('w');
        await p.waitForFunction(z=>preview.temple.actor.position.z<z-.3,z);
        await p.keyboard.up('w');
      }
      // Closing the window inside a shrine resumes there, without the opening film.
      if(id==='strata'){await p.reload();await within(id);assert(!await p.evaluate(()=>preview.film))}
      await p.keyboard.press('n');await p.click('#start');await ready();
      const state=await p.evaluate(()=>[preview.book.inside,preview.book.ok,preview.p.x,preview.p.z]);
      assert.deepEqual(state.slice(0,2),[false,true]);
      assert(Math.hypot(state[2]-start[0],state[3]-start[1])<1.5,id+' returns to its gate '+state);
      console.log('PASS',id,'round trip');
    }
    async function field(id){
      await p.keyboard.press('e');await p.waitForFunction(()=>preview.wild&&!preview.flight);
      await snap(id);
      if(id==='field'){
        const checkDial=async()=>{
          const info=await p.evaluate(async()=>{
            const {PORT}=await import('./src/v2/field.js'),{p,scene,camera}=preview;
            const distance=Math.hypot(PORT.x-p.x,PORT.z-p.z);
            const at=(x,y,z)=>camera.position.clone().set(x,y,z).project(camera);
            const main=at(p.x,p.y,p.z),dial=at(PORT.x,p.y+1,PORT.z);
            return [distance<2.2,Math.abs(main.x-dial.x)*innerWidth*.5>60,
              scene.getObjectByName('푸른 별의 자오환')!==undefined];
          });
          assert.deepEqual(info,[true,true,true],'return dial remains accessible and clear of the player');
        };
        await checkDial();await p.reload();
        await p.waitForFunction(()=>window.preview?.wild&&!preview.flight&&document.querySelector('#load').hidden);
        assert(!await p.evaluate(()=>preview.film));
        await checkDial();
      }else await p.evaluate(async()=>{const {PORT}=await import('./src/v2/field.js');Object.assign(preview.p,{x:PORT.x,z:PORT.z-1.2})});
      await p.waitForFunction(()=>document.querySelector('#use').textContent.includes('별돛나루'));
      await p.keyboard.press('e');await p.waitForFunction(()=>!preview.wild&&!preview.flight&&!preview.film);
      console.log('PASS',id,'round trip');
    }
    await p.goto('http://127.0.0.1:'+server.address().port+'/?audit');
    // A new traveller starts aboard the space ship (check-voyage.cjs plays it through). Here we go straight down.
    await p.waitForFunction(()=>window.preview&&document.querySelector('#load').hidden);
    assert.equal(await p.evaluate(()=>preview.temple?.ship),true);
    await p.locator('#signalStart button').click();
    await p.waitForFunction(()=>!document.querySelector('#signalStart'));
    await p.evaluate(()=>{preview.temple.leave()});
    await ready();console.log(out);
    assert.equal(await p.evaluate(()=>preview.film?.id),'dawn');
    await p.click('#skip');
    await p.waitForFunction(()=>!preview.film);
    // Nothing may stand on the straight way off the gangplank: a box met head-on never lets you slide past.
    const way=await p.evaluate(()=>preview.blocks.filter(b=>b.h>2.4&&b.x+b.w/2+.34>-4.2&&b.x-b.w/2-.34<0&&Math.abs(b.z-92.6)<b.d/2+.34).map(b=>[b.x,b.z]));
    assert.deepEqual(way,[],'something blocks the gangplank');
    await snap('coast');
    if(part!=='last'){
    await p.keyboard.press('n');
    for(const [width,height] of [[1280,720],[1024,768],[768,1024],[390,844],[844,390],[640,360],[320,284]]){
      await p.setViewportSize({width,height});
      await p.evaluate(()=>document.querySelector('#destinations').scrollIntoView({block:'center'}));
      assert(await p.evaluate(()=>{
        const note=document.querySelector('#note');
        return note.scrollWidth<=note.clientWidth+1&&document.documentElement.scrollWidth<=innerWidth+1
          &&[...document.querySelectorAll('#destinations button')].every(b=>b.getBoundingClientRect().height>=44);
      }));
      await snap('note-'+width);
    }
    await p.setViewportSize({width:1280,height:720});
    await p.locator('#destinations button').filter({hasText:'균형의 사당'}).click();
    await p.waitForFunction(()=>document.querySelector('#goal').textContent==='균형의 사당');
    await p.evaluate(()=>{Object.assign(preview.p,{x:0,z:90,y:1.76});preview.look(0)});
    await p.keyboard.down('w');await p.waitForFunction(()=>preview.p.z<87);await p.keyboard.up('w');
    await snap('approach');
    // check-shrine-solves.cjs <id> v2 enters, solves and leaves each of the six.
    for(const id of ['balance','water']){await position(id);await shrine(id)}
    for(const id of ['field','ridge']){await position(id);await field(id)}
    assert.equal(resources.filter(url=>/\/navigator-v04\.(?:bin|glb)$/.test(url)).length,2); // one per page load
    assert.equal(visits,2);
    }
    if(part!=='coast'){
    // Separate fixture for the final gate. Do not mark unfinished puzzle
    // snapshots as completed or touch either of the original storage keys.
    await p.evaluate(()=>{
      const key='mumuplanet.journey.v2',state=JSON.parse(localStorage.getItem(key));
      state.expedition??={version:1,savedAt:1,progress:{mode:'planet',inShrine:false,position:[0,60,0],heading:[0,0,-1],cleared:[],lab:{version:1,dials:[0,0,0]},forage:{version:1},map:{version:1},notebook:{version:1},kitchen:{version:1}}};
      const progress=state.expedition.progress;
      delete progress.shrineRuns;delete progress.waterRoom;
      progress.cleared=['balance','shadow','sift','water','fire'];
      Object.assign(state.coast,{met:true,open:true,fixed:true,sent:true,glacier:true,arrived:true,
        kit:true,anchor:null,stirred:['balance','shadow','sift','water','fire'],cleared:[true,true,true]});
      localStorage.setItem(key,JSON.stringify(state));
    });
    await p.reload();await ready();
    assert(await p.evaluate(()=>preview.ice));
    await position('strata');await shrine('strata');
    assert.equal(await p.evaluate(()=>localStorage.getItem('mumuplanet.progress.v1')),null);
    }
    assert.deepEqual(errors,[]);
    console.log('PASS one page per load, isolated saves, navigation, movement, journal and reload');
  }finally{await require('./end-play.cjs')(browser)}
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
