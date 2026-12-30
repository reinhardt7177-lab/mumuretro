// Move between benches in the isolated audit scene. Each control uses
// the real use button, collision query, validation, and save handler.
const assert=require('node:assert/strict');
module.exports=async function solve(p){
 const {solution}=await import('../src/v2/engine.js');
 const state=()=>p.evaluate(()=>preview.temple.state);
 const s=await state(),answer=solution(s.set);
 const use=async(x,z,times=1)=>{
   if(!times)return;
   await p.evaluate(([x,z])=>preview.temple.actor.setAt(x,z,-1),[x,z]);
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
   for(let n=0;n<times;n++){
     await p.waitForFunction(()=>preview.temple.prompt?.startsWith('E —')&&!document.querySelector('#use').hidden,null,{timeout:4000});
     await p.locator('#use').click({timeout:4000});
     await p.waitForFunction(()=>!!preview.temple.film||!preview.temple.talk.active);
   }
 };
 const lit=async i=>p.waitForFunction(i=>preview.temple.state.lit[i],i,{timeout:3500});
 if(!s.lit[0])for(let i=0;i<4;i++)if(s.jars[i]!==answer.jars[i])await use(-2.75+[-.93,-.31,.31,.93][i],8.55);
 await lit(0);
 if(!s.lit[1])await use(2.75+[-.82,0,.82][answer.cog],8.55);
 await lit(1);
 if(!s.lit[2]){
   await use(-2.8+Math.sign(answer.angle-s.angle)*.78,-.25,Math.abs(answer.angle-s.angle)/10);
   await use(-2.8,-.25);
 }
 await lit(2);
 if(!s.lit[3]){
   if(answer.flip!==s.flip)await use(5.03,-7.35);
   await use(3.47,-7.35,(answer.turn-(await state()).turn+4)%4);
   await use(4.25,-7.35);
 }
 await lit(3);
 if(!s.lit[4])for(let i=0;i<3;i++)await use([-1.45,0,1.45][i],-4.55,(answer.rings[i]-s.rings[i]+10)%10);
 await lit(4);
 assert.equal(await p.evaluate(()=>preview.last.sent),false);
 await use(3.35,-4.55);
 await p.waitForFunction(()=>preview.temple?.film?.id==='ignite');
};
