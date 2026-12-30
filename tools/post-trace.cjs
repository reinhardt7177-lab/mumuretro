// Insert only in the local diagnostic response. No hooks in production.
const fs=require('node:fs'),assert=require('node:assert/strict');
function auditPlay(){
 let source=fs.readFileSync('src/v2/play.js','utf8');
 const at=source.indexOf('function tick(ms,boot=false){'),end=source.indexOf('if(cue&&!film',at);
 assert.ok(at>0&&end>at);
 let frame=source.slice(at,end);
 const stages=[
   ['function tick(ms,boot=false){','begin'],['controls.pad.poll();','controls'],
   ['if(previous)keepPace((ms-previous)/1000);','resolution'],
   ['const scoring=audioStory.sync(signalTime(temple,film),music.on);','sound'],
   ['riding:pony.riding,wild,ice,z:p.z}),dt);','music'],
   ['if(!flight||flight.landed)stepTemple(dt);','step'],
   ['lightPilot(temple.ship?\'sail\':temple.inside);','lighting'],
   ['avatar.userData.breeze?.(passenger,relaxed,dt,clock,reducedMotion.matches);','avatar'],
   ['templeHud();sky.material.uniforms.twilight.value=temple.dusk();','labels'],
   ['else renderer.render(temple.scene,camera);','draw']
 ];
 for(const [needle,name] of stages){
   assert.equal(frame.split(needle).length,2,needle);
   frame=frame.replace(needle,needle+"window.mumuWatch?.('"+name+"');");
 }
 return source.slice(0,at)+frame+source.slice(end);
}
module.exports=auditPlay;
