// Run via tools/play-isolated.cjs. Test the actual HUD in save-free rehearsals.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {origin}=require('./journey-fixture.cjs');
const out=path.resolve('tmp','combat-ui-'+Date.now());
fs.mkdirSync(out,{recursive:true});console.log(out);
const args=process.argv.slice(2),checks=[],errors=[];
const wide=[[1280,720],[1920,920],[1024,768],[761,481],[640,360],[512,384]];
const touch=[[390,844],[844,390],[768,1024],[1024,768],[384,512],[195,422],[422,195],[320,568],[568,320],[482,320],[740,340],[667,375]];
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--mute-audio']});
 try{
  for(const [id,mobile] of [['balance',false],['water',true],['field',false],['field',true],['moon',true],['moon',false],['shadow',true],['sift',false],['fire',true],['strata',false]]){
   if(args.length&&!args.includes(id))continue;
   const field=id==='field'||id==='moon',sizes=['balance','water','field','moon'].includes(id)?(mobile?touch:wide):[mobile?touch[0]:wide[0]];
   const p=await b.newPage({viewport:{width:sizes[0][0],height:sizes[0][1]},hasTouch:mobile,isMobile:mobile,serviceWorkers:'block'});
   try{
    p.on('pageerror',e=>errors.push(e.message));
    await p.route('**/counter.js',r=>r.fulfill({body:'',contentType:'application/javascript'}));
    await p.goto(origin+(id==='moon'?'/?boss':field?'/?spar=arsenal':'/?chapter=4&court='+id),{waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>document.getElementById('load').hidden,null,{timeout:90000});
    if(field){await p.waitForTimeout(600);await p.keyboard.press('e')}
    await p.locator('#tech').waitFor({state:'visible',timeout:45000});
    for(const [width,height] of sizes){
     const name=[id,mobile?'touch':'key',width,height].join('-');
     await p.setViewportSize({width,height});
     const result=await p.evaluate(async()=>{
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      const rect=e=>e.getBoundingClientRect(),seen=e=>rect(e).width>0;
      const buttons=Array.from(document.querySelectorAll('#tech button')).filter(seen);
      const others=Array.from(document.querySelectorAll('#stick,#leap,#frost,#meter,#use,#hud button')).filter(seen);
      const bad=[];
      const rows=buttons.map(btn=>{
       const box=rect(btn),label=btn.querySelector('.command'),icon=getComputedStyle(btn,'::before');
       const miss=why=>bad.push(btn.id+':'+why);
       if(box.left<-.5||box.top<0||box.right>innerWidth+.5||box.bottom>innerHeight+.5)miss('edge');
       if(box.width<43.99||box.height<43.99)miss('size');
       if(!btn.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)))miss('hit');
       if(!label)miss('caption');
       else{
        const a=rect(label);
        if(btn.id==='gun'&&a.bottom>=rect(btn.querySelector('i')).top)miss('ammo on caption');
        if(a.left<box.left||a.right>box.right||a.top<box.top||a.bottom>box.bottom||Math.abs(a.left+a.right-box.left-box.right)>2)miss('alignment');
        if(btn.scrollWidth>btn.clientWidth+1||btn.scrollHeight>btn.clientHeight+1)miss('clip');
       }
       if(parseFloat(icon.marginRight)!==0||icon.maskImage==='none')miss('icon');
       for(const other of [...buttons,...others]){
        if(other===btn)continue;
        const a=rect(other),gap=buttons.includes(other)?2:0;
        if(Math.min(a.right,box.right)-Math.max(a.left,box.left)>-gap+.1&&Math.min(a.bottom,box.bottom)-Math.max(a.top,box.top)>-gap+.1)miss('overlap '+other.id);
       }
       return [btn.id,btn.textContent,box.x,box.y,box.width,box.height];
      });
      return {bad,rows};
     });
     if(result.rows.length!==(field?6:4))result.bad.push('missing controls');
     checks.push({name,...result});
     if(result.bad.length)console.log(name,result.bad);
     await p.screenshot({path:path.join(out,name+'.jpg'),quality:94});
     if(width===1280||width===390){
      const t=await p.locator('#tech').boundingBox();
      if(t)await p.screenshot({path:path.join(out,name+'-controls.png'),clip:{x:t.x-8,y:t.y-8,width:t.width+16,height:t.height+16}});
     }
    }
   }finally{await p.context().close()}
  }
  assert.deepEqual(errors,[]);
  assert.ok(checks.length&&!checks.some(r=>r.bad.length));
  console.log('PASS',checks.length,'combat layouts');
 }finally{fs.writeFileSync(path.join(out,'layout.json'),JSON.stringify(checks,null,2));await require('./end-play.cjs')(b)}
})().catch(e=>{console.error(e);process.exitCode=1});
