// Local, disposable browser. Only stage the walk to distant landmarks.
// Use the visible controls for entry, exit and the notebook.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const server=require('../server/app.cjs').createAppServer({allowReview:true});
const fs=require('node:fs');
const path=require('node:path');
const out=path.resolve(__dirname,'../tmp','one-planet-'+Date.now());
fs.mkdirSync(out,{recursive:true});

async function run(){
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const p=await browser.newPage({viewport:{width:1280,height:720},serviceWorkers:'block'});
    p.setDefaultTimeout(135000);
    let visits=0;
    const errors=[];
    const resources=[];
    p.on('request',r=>resources.push(new URL(r.url()).pathname));
    p.on('pageerror',e=>errors.push(e.message));
    p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
    await p.route('**/counter.js',r=>{visits++;return r.fulfill({contentType:'application/javascript',body:''})});
    const snap=name=>p.screenshot({path:path.join(out,name+'.jpg'),quality:88});
    const ready=()=>p.waitForFunction(()=>window.preview&&document.querySelector('#view')&&!document.querySelector('.passage'));
    const inside=mode=>p.waitForFunction(m=>window.game?.mode===m&&document.querySelector('#coast-return')&&!document.querySelector('.passage'),mode);
    async function position(id){
      await p.evaluate(async id=>{
        const {routes}=await import('./src/core/Journey.js');
        const {ground}=await import('./src/v2/ground.js');
        const g=routes.find(route=>route.id===id);
        const x=g.x,z=g.z+(id==='water'?.9:1.3);
        Object.assign(preview.p,{x,z,y:g.ice?1.5:ground(x,z),vx:0,vy:0,vz:0,grounded:true,swim:false});
      },id);
      await p.waitForFunction(id=>preview.paths.near(preview.p,preview.ice)?.id===id&&!document.querySelector('#use').hidden,id);
    }
    async function enter(id,mode='room'){
      const start=await p.evaluate(()=>[preview.p.x,preview.p.z]);
      if(id==='lab'){await p.keyboard.press('n');await p.click('#board')}
      else await p.keyboard.press('e');
      await inside(mode);
      if(mode==='room')assert.equal(await p.evaluate(()=>game.room.spec.id),id);
      assert.equal(await p.evaluate(()=>preview.book.door),id);
      await snap(id);
      if(id==='balance'){
        await p.keyboard.press('Escape');
        const z=await p.evaluate(()=>game.roomActor.position.z);
        await p.keyboard.down('w');
        await p.waitForFunction(z=>game.roomActor.position.z<z-.3,z);
        await p.keyboard.up('w');
      }
      if(id==='strata'){
        await p.reload();await inside('room');
        assert.deepEqual(await p.evaluate(()=>[game.room.spec.id,game.room.runTier,game.player.canGlide]),['strata',5,true]);
      }
      await p.click('#coast-return');await ready();
      const state=await p.evaluate(()=>[preview.book.inside,preview.book.ok,preview.p.x,preview.p.z]);
      assert.deepEqual(state,[false,true,...start]);
      console.log('PASS',id,mode,'round trip');
    }
    await p.goto('http://127.0.0.1:'+server.address().port+'/?audit');
    await ready();console.log(out);
    // A new traveller first sees the arrival scene. Leave it with the visible button.
    assert.equal(await p.evaluate(()=>preview.film?.id),'dawn');
    await p.click('#skip');
    await p.waitForFunction(()=>!preview.film);
    await snap('coast');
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
    await p.keyboard.down('w');await p.waitForFunction(()=>preview.p.z<87);await p.keyboard.up('w');
    await snap('approach');
    for(const id of ['balance','shadow','sift','water','fire','field','ridge']){
      await position(id);await enter(id,['field','ridge'].includes(id)?'planet':'room');
      if(id==='fire')assert(!resources.some(url=>url.endsWith('/mumu-field-specimens.glb')));
    }
    assert.equal(resources.filter(url=>url.endsWith('/mumu-field-specimens.glb')).length,1);
    assert.equal(resources.filter(url=>url.endsWith('/navigator-v02.glb')).length,1);
    await position('field');await enter('lab','lab');
    assert.equal(visits,1);
    // Separate fixture for the final gate. Do not mark unfinished puzzle
    // snapshots as completed or touch either of the original storage keys.
    await p.evaluate(()=>{
      const key='mumuplanet.journey.v2',state=JSON.parse(localStorage.getItem(key));
      const progress=state.expedition.progress;
      delete progress.shrineRuns;delete progress.waterRoom;
      progress.cleared=['balance','shadow','sift','water','fire'];
      Object.assign(state.coast,{met:true,open:true,fixed:true,sent:true,glacier:true,arrived:true,
        kit:true,anchor:null,cleared:[true,true,true]});
      localStorage.setItem(key,JSON.stringify(state));
    });
    await p.reload();await ready();
    assert(await p.evaluate(()=>preview.ice));
    await position('strata');await enter('strata');
    await p.keyboard.press('n');await snap('return');
    assert.equal(await p.evaluate(()=>localStorage.getItem('mumuplanet.progress.v1')),null);
    // A traveller who solved every shrine from the coast has never opened the ship's parcel.
    // After the snow hill the parcel is already open there, and it is never posted from the ship:
    // the traveller sends the new notebook from the ridge.
    await p.evaluate(()=>{
      const key='mumuplanet.journey.v2',state=JSON.parse(localStorage.getItem(key));
      state.expedition.progress.cleared.push('strata');
      Object.assign(state.expedition.progress.lab,{dials:[0,0,0],hasNote:false,read:false,open:false,done:false,sent:false});
      Object.assign(state.coast,{glacier:false,crowned:true,hill:{seen:[],string:2}});
      localStorage.setItem(key,JSON.stringify(state));
    });
    await p.reload();await ready();
    await position('field');await enter('lab','lab');
    assert.deepEqual(await p.evaluate(()=>{const {open,done,sent}=preview.book.progress.lab;return [open,done,sent]}),[true,false,false]);
    await p.evaluate(()=>{
      const key='mumuplanet.journey.v2',state=JSON.parse(localStorage.getItem(key));
      state.coast.last={pages:['hill','wheel','ridge'].map(at=>({at,text:'왜?'})),tied:true,sent:true};
      Object.assign(state,{inside:false,door:null});localStorage.setItem(key,JSON.stringify(state));
    });
    await p.reload();await ready();
    await position('field');await enter('lab','lab');
    assert.deepEqual(await p.evaluate(()=>{const {open,done,sent}=preview.book.progress.lab;return [open,done,sent]}),[true,true,true]);
    console.log('PASS the parcel is sent from the ridge, once');
    assert.equal(visits,5);
    assert.deepEqual(errors,[]);
    console.log('PASS one page per load, isolated saves, navigation, movement, journal and reload');
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
