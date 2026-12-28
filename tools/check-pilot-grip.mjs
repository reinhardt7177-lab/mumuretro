// Exercise the exported geometry used by the renderer, with no browser, audio
// or personal save. A second instance models the journal's inspection scene.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const code=new WebAssembly.Module(readFileSync(process.argv[2]??'assets/v2/landscape.wasm'));
const make=()=>new WebAssembly.Instance(code).exports;
const field=make(),photo=make();
assert.equal(typeof field.motion_held,'function','weapon-specific glove animation missing');
const base=(dt,mode)=>[0,dt,mode,0,0,0,0,0,0,0,0,0,0];
function sample(api,mode,style=0,amount=0,follow=0,dt=1/60){
 const ptr=api.motion_held(...base(dt,mode),style,amount,follow);
 return [...new Float32Array(api.memory.buffer,ptr,40)];
}
function tips(api,side){
 const data=new Float32Array(api.memory.buffer,api.glove_vertices(side),api.glove_capacity()*9);
 // 17 palm rings, 3 inlay fans; 13 rings plus a nail per finger, 9 rings
 // on the thumb. The centre of the last ring is the actual fingertip.
 const hand=[];
 for(let digit=0;digit<5;digit++){
   const first=17*12+3*9+digit*(13*12+13)+(digit===4?8:12)*12;
   const point=[0,0,0];
   for(let j=0;j<12;j++)for(let k=0;k<3;k++)point[k]+=data[(j+first)*9+k]/12;
   assert.ok(point.every(Number.isFinite));
   assert.ok(point[2]>.032&&point[2]<.173,'finger outside hand '+point);
   hand.push(point);
 }
 return hand;
}
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const span=(a,b)=>Math.max(...a.map((v,i)=>dist(v,b[i])));
const atRest=api=>[api.glove_revision(0),api.glove_revision(1)];
const atlas=api=>[tips(api,0),tips(api,1)];
function pose(mode,style,amount=0,follow=0){
 sample(field,5);
 for(let j=0;j<12;j++)sample(field,mode,style,amount,follow,.04);
 const settled=atRest(field);
 sample(field,mode,style,amount,follow,.04);
 assert.deepEqual(atRest(field),settled,'settled hand still uploading');
 return atlas(field);
}
const closed=pose(1,0),sword=pose(1,3),aim=pose(1,1),press=pose(1,1,1),load=pose(1,1,0,1);
for(const [grip] of [sword,aim]){
 assert.ok(grip[3][2]-closed[0][3][2]>.016,'fifth finger still folds through the handle');
 assert.ok(grip[4][2]<.071&&grip[4][1]<-.059,'thumb not opposed to the gripping fingers');
}
const seed=pose(3,2),bud=pose(3,2,.45),bloom=pose(3,2,1),cast=pose(3,2,1,1);
assert.ok(aim[0][0][2]>sword[0][0][2]+.021,'trigger finger still wrapped round the sword');
assert.ok(press[0][0][2]<aim[0][0][2]-.013,'no trigger travel');
assert.ok(span(press[0].slice(1),aim[0].slice(1))<.0001,'other fingers slip on recoil');
assert.ok(aim[1][1][2]<sword[1][1][2]-.008,'off hand not taking the stock');
assert.ok(load[1][1][2]>aim[1][1][2]+.009&&load[0][0][2]>aim[0][0][2]+.009,
 'reload should release the cradle and the trigger');
for(const hand of [0,1])for(const digit of [0,1,2,3]){
 assert.ok(seed[hand][digit][2]>bud[hand][digit][2]&&bud[hand][digit][2]>bloom[hand][digit][2],
   'fingers should gather around the bud in order');
}
assert.ok(dist(cast[0][0],cast[0][3])>dist(bloom[0][0],bloom[0][3])+.022,'no finger spread on release');

// Inactive and zero-delta calls must never advance paused gloves.
const saved=atlas(field),revisions=atRest(field);
for(let j=0;j<30;j++){
 sample(field,1,1,1,1,0);sample(photo,1,1,0,1);
}
assert.deepEqual(atlas(field),saved);
assert.deepEqual(atRest(field),revisions);
assert.ok(span(tips(photo,0),saved[0])>.01);
let reference;
for(const fps of [30,60,120,144]){
 sample(field,5);sample(photo,5);
 for(let j=0;j<Math.round(.5*fps);j++){
   const pts=sample(field,1,1,.7,0,1/fps);
   const ptr=photo.motion(...base(1/fps,1));
   assert.deepEqual(pts,[...new Float32Array(photo.memory.buffer,ptr,40)],'glove changed a body joint');
 }
 const hand=tips(field,0);
 if(reference)assert.ok(span(hand,reference)<.0003,'gesture depends on frame rate');
 reference=hand;
 for(let j=0;j<fps;j++){
   sample(field,0,0,0,0,1/fps);
   photo.motion(...base(1/fps,0));
 }
 assert.deepEqual(atlas(field),atlas(photo),'hand state leaks into travel');
}
console.log('PASS · independent gloves, 30–144 Hz, trigger, reload, charge and release',{
 triggerMm:+(dist(aim[0][0],press[0][0])*1000).toFixed(2),
 openMm:+(dist(cast[0][0],cast[0][3])*1000).toFixed(2)
});
