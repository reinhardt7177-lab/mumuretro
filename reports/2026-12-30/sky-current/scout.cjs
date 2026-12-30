const {chromium}=require('playwright'),{session}=require('../../../tools/journey-fixture.cjs');
(async()=>{
const b=await chromium.launch({channel:'chrome',args:['--mute-audio']});
try{
 const p=await session(b,{seed:{landed:true,kit:true,signal:true,rest:'ridge'}});
 console.log(await p.evaluate(async()=>{
 const {ground}=await import('/src/v2/ground.js');
 const {blocks,combat,p}=preview;
 const map=[];
 for(let z=80;z>=39;z--){
  let line=z+' ';
  for(let x=-17;x<=20;x++){
   let r=Math.min(...blocks.filter(b=>b.h>ground(x,z)+.3).map(b=>Math.max(Math.abs(x-b.x)-b.w/2,Math.abs(z-b.z)-b.d/2)));
   line+=r<.5?'#':r<1.8?'+':x===0?'|':'.';
  }
  map.push(line)
 }
 return [combat.foes.map(e=>[e.x,e.z]),p.x,p.z,map.join('\n')].join('\n');
 }));
 await p.context().close();
}finally{await require('../../../tools/end-play.cjs')(b)}
})();
