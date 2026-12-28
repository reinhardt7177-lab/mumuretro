// Deterministic travel checks. Uses in-memory saves and the distributed
// meshes, without importing a renderer or a player's own browser storage.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {WORLD_KEY,TRAIL_KEY,journey,routes} from '../src/core/Journey.js';
import {vistas,sight,postcardBook} from '../src/v2/postcards.js';
import {plot,icon} from '../src/v2/atlas.js';
import {ground,paved,atGate} from '../src/v2/ground.js';
import {footpaths,walkingAim} from '../src/v2/footpath.js';
import {advance,explorer} from '../src/v2/travel.js';

assert.equal(new Set(vistas.map(s=>s.id)).size,3);
const cards=postcardBook([null,'ghost','__proto__']);
assert.equal(cards.count,0);
assert.equal(cards.record({id:vistas[0].id}),false);
for(const s of vistas){
 const {x,y,z}=s;
 assert.equal(y,ground(x,z));
 assert.equal(cards.near({x:x+.55,y,z}).site,s);
 assert.equal(cards.near({x:x+2.5,y,z}),undefined);
 assert.equal(cards.near({x,y:y+1.5,z}),undefined);
 assert.match(cards.near(s).label,/들여다보기/);
 const aim=sight(s);
 assert.notEqual(aim.status(),'초점 완료');
 aim.turn(-s.pan,-s.tilt);
 assert.equal(aim.status(),'초점 완료');
 assert.equal(s.bearing,aim.yaw);assert.equal(s.pitch,aim.pitch);
 aim.turn(10,-10);
 assert(aim.yaw-s.bearing<.5&&s.pitch-aim.pitch<.37);
 assert.notEqual(aim.status(),'초점 완료');
 aim.align();assert.equal(aim.status(),'초점 완료');
 assert(cards.record(s));assert(!cards.record(s));
 assert.match(cards.near(s).label,/다시 찍기/);
}
assert(cards.full);
assert.equal(postcardBook(['pier','pier','unknown']).count,1);
assert.equal(postcardBook('mill').count,0);
assert.deepEqual(postcardBook(cards.save()).save(),cards.save());
const existing={version:1,coast:{landed:true,kit:true,posts:[1],outfit:'dawn'},waypoint:'water',inside:false,expedition:null,door:null};
const mem=new Map([[WORLD_KEY,JSON.stringify(existing)],[TRAIL_KEY,'{"kit":false}']]);
const store=()=>({getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v)});
const book=()=>journey({local:store,tab:store});
const active=book(),stale=book();
assert(active.current&&stale.current);
assert.equal(postcardBook(active.coast.postcards).count,0);
assert(active.saveCoast({...active.coast,postcards:cards.save()}));
assert(active.current&&!stale.current);
assert.equal(book().waypoint.id,'water');assert(postcardBook(book().coast.postcards).full);
assert.equal(mem.get(TRAIL_KEY),'{"kit":false}');
assert.equal(stale.saveCoast(stale.coast),false);
assert.deepEqual(book().coast,{...existing.coast,postcards:cards.save()});
for(const g of routes){
 assert.doesNotMatch(icon(g.id),/undefined/);
 const [x,y]=plot(g.x,g.z,g.ice);
 assert(x>=4&&x<=96&&y>=6&&y<=98,g.id);
}
for(let z=-30,y=0;z<=130;z+=.25){
 const [u,v]=plot(0,z);assert(u===48&&v>=y&&v<=98);y=v;
}
const quay=routes.find(g=>g.id==='water'),peak={x:0,z:51},pier={x:0,z:2.6};
assert(paved(-4,80));assert(!paved(0,51));
assert.deepEqual(atGate(quay,1),{x:16,y:1.5,z:3});
// A correct graph by itself is insufficient. Following its turns at speed
// must not cut through the rail or drop off the lip of the raised quay.
const rail=[{x:22.85,z:40.8,w:.15,d:2.34,h:2.55}];
for(const z of [1.5,4.5])rail.push({x:15,z,w:.86,d:.86,h:4.7});
const dry=footpaths(rail);
for(const [start,end] of [[peak,vistas[2]],[vistas[2],quay],[quay,peak],[pier,peak],[peak,pier]]){
 const {x,z}=start;
 const p={...explorer(),x,z,y:ground(x,z)},path=dry(p,end);
 assert(path.length>10);
 for(let i=0;i<220&&Math.hypot(end.x-p.x,end.z-p.z)>1.8;i++){
   const next=walkingAim(p,path).aim??end;
   const a=Math.atan2(next.x-p.x,p.z-next.z);
   for(let j=0;j<11;j++)advance(p,{x:Math.sin(a),z:-Math.cos(a),run:true},rail,1/90);
   assert(!p.swim,'Route entered the water');
 }
 assert(Math.hypot(end.x-p.x,end.z-p.z)<2,'Could not reach '+(end.id||'dry land'));
}
assert(footpaths([],true)({x:3,z:12},routes.find(g=>g.ice)).every(p=>p.z<=4.6||p.x>.42&&p.x<5.58));
const read=name=>readFileSync(new URL('../assets/v2/'+name,import.meta.url));
const raw=read('wind-post.glb');
assert(raw.length<512*1024);
assert.equal(raw.toString('ascii',0,4),'glTF');
assert.equal(raw.readUInt32LE(8),raw.length);
const model=JSON.parse(raw.subarray(20,20+raw.readUInt32LE(12)));
for(const {id} of routes.filter(g=>g.glyph)){
 const node=model.nodes.find(n=>n.name.toLowerCase()==='relief'+id);
 const {attributes:a,indices}=model.meshes[node.mesh].primitives[0],pos=model.accessors[a.POSITION];
 assert(pos.min[1]>3.8&&pos.max[1]<6.25&&pos.max[2]<=.58,id);
 assert(pos.count===model.accessors[a.COLOR_0].count&&model.accessors[indices].count>150,id);
}
for(const name of ['Spyglass','Cosmos','Oats','Larkspur','Poppy','Reeds','Fern','Hazel','Holly','Beacon','SnowHood','TernBody','TernLeft','TernRight','DustFlask','SignalCrown','GearStand','WreathArc']){
 const node=model.nodes.find(n=>n.name===name);
 assert(node,name);
 const primitive=model.meshes[node.mesh].primitives[0],a=primitive.attributes;
 assert.equal(model.accessors[a.POSITION].count,model.accessors[a.COLOR_0].count,name);
 assert(model.accessors[primitive.indices].count>0,name);
}
for(const name of ['coast-atlas','wild-atlas','stations']){
 const a=read(name+'.webp');
 assert.equal(a.toString('ascii',8,12),'WEBP');assert(a.length<1024*1024,name);
}
const chamber=read('chambers.glb');
assert.equal(chamber.toString('ascii',0,4),'glTF');
assert.equal(chamber.readUInt32LE(8),chamber.length);
assert(chamber.length<750*1024);
const art=JSON.parse(chamber.subarray(20,20+chamber.readUInt32LE(12)));
for(const name of ['BasaltSpur','HoodooGrove','HoodooShelf','CopperSconce','FireBowl','FloatingLotus','MoonCress']){
 const node=art.nodes.find(n=>n.name===name);
 assert(node,name);
 const {attributes,indices}=art.meshes[node.mesh].primitives[0],pos=art.accessors[attributes.POSITION];
 assert(pos.min[1]>=-.055&&pos.min[1]<=.055&&pos.max[1]>.2,name+' ground frame');
 assert.equal(pos.count,art.accessors[attributes.COLOR_0].count,name);
 assert(art.accessors[indices].count>300,name);
}
const mountain=read('headwaters.glb');
assert.equal(mountain.readUInt32LE(8),mountain.length);
assert(mountain.length<150*1024);
const source=JSON.parse(mountain.subarray(20,20+mountain.readUInt32LE(12)));
for(const name of ['RidgeCedar','IceEaves','MossLedge']){
 const node=source.nodes.find(n=>n.name===name);
 assert(node,name);
 const {attributes,indices}=source.meshes[node.mesh].primitives[0],pos=source.accessors[attributes.POSITION];
 assert(Math.abs(pos.min[1])<.005&&pos.max[1]>=1,name+' ground frame');
 assert.equal(pos.count,source.accessors[attributes.COLOR_0].count,name);
 const tris=source.accessors[indices].count/3;
 assert(tris>20&&tris<(name==='RidgeCedar'?44:1100),name+' triangle count');
}
const wharf=read('wharf.glb');
assert.equal(wharf.readUInt32LE(8),wharf.length);
assert(wharf.length<220*1024);
const seals=JSON.parse(wharf.subarray(20,20+wharf.readUInt32LE(12)));
for(const name of ['StarPip','BakerySeal','RoseClock','WaterRose','SugarScallop']){
 const node=seals.nodes.find(n=>n.name===name);
 assert(node,name);
 const {attributes,indices}=seals.meshes[node.mesh].primitives[0],pos=seals.accessors[attributes.POSITION];
 assert(pos.min[1]>=-.001&&pos.min[1]<.01,name+' ground frame');
 assert.equal(pos.count,seals.accessors[attributes.COLOR_0].count,name);
 assert(seals.accessors[indices].count>550,name);
}
const grove=read('grove.glb');
assert.equal(grove.readUInt32LE(8),grove.length);
assert(grove.length<100*1024);
const trees=JSON.parse(grove.subarray(20,20+grove.readUInt32LE(12)));
for(const [i,kind] of ['ValleyOak','ValleyFir','RimeFir'].entries()){
 let full;
 for(const key of [kind,kind+'Far']){
   const node=trees.nodes.find(n=>n.name===key);
   assert(node,key);
   const {attributes,indices}=trees.meshes[node.mesh].primitives[0],pos=trees.accessors[attributes.POSITION];
   assert(pos.min[1]>=-.001&&pos.min[1]<.01&&pos.max[1]>=.98&&pos.max[1]<1.12,key+' ground frame');
   assert.equal(pos.count,trees.accessors[attributes.COLOR_0].count,key);
   assert.equal(pos.count,trees.accessors[attributes.NORMAL].count,key);
   const tris=trees.accessors[indices].count/3;
   if(key===kind){assert(tris<[1986,816,816][i],key);full=tris}
   else assert(tris<full*.5&&tris<[426,238,238][i],key);
 }
}
const crossings=read('crossings.glb');
assert.equal(crossings.readUInt32LE(8),crossings.length);
assert(crossings.length<260*1024);
const atlas=JSON.parse(crossings.subarray(20,20+crossings.readUInt32LE(12)));
for(const name of ['CompassPost','WindPavement','Meridian']){
 const node=atlas.nodes.find(n=>n.name===name);
 assert(node,name);
 const {attributes,indices}=atlas.meshes[node.mesh].primitives[0],pos=atlas.accessors[attributes.POSITION];
 assert(Math.abs(pos.min[1])<.005,name+' base');
 assert.equal(pos.count,atlas.accessors[attributes.COLOR_0].count,name);
 assert.equal(pos.count,atlas.accessors[attributes.NORMAL].count,name);
 assert(atlas.accessors[indices].count<=4500&&atlas.accessors[indices].count>1300);
 if(name==='WindPavement')assert(pos.max[1]<.12&&pos.max[0]<3.3&&pos.min[2]>-3.3);
 if(name==='CompassPost')assert(Math.abs(pos.max[1]-1.2)<.01);
}
const buds=read('buds.glb');
assert.equal(buds.readUInt32LE(8),buds.length);
assert(buds.length<214*1024);
const actors=JSON.parse(buds.subarray(20,20+buds.readUInt32LE(12)));
for(const name of ['PollenBud','PollenWing','PollenCrest','BrookBud','BrookWing','BrookCrest','BudEye','BudFoot']){
 const node=actors.nodes.find(n=>n.name===name);
 assert(node,name);
 assert(!node.translation&&!node.rotation&&!node.scale,name+' must be exported at the animation pivot');
 const {attributes,indices}=actors.meshes[node.mesh].primitives[0];
 const pos=actors.accessors[attributes.POSITION];
 assert.equal(pos.count,actors.accessors[attributes.COLOR_0].count,name);
 assert.equal(pos.count,actors.accessors[attributes.NORMAL].count,name);
 assert(actors.accessors[indices].count/3<=(name.endsWith('Bud')?3600:510),name);
 if(name.endsWith('Bud'))assert(pos.max[0]<.73&&pos.max[1]<1.26&&pos.min[1]>=0,name);
 if(name==='BudFoot')assert(Math.abs(pos.min[1]+.152)<.003,'Feet must meet the ground');
 if(name==='BudEye')assert(pos.max[1]>.09&&pos.min[1]<-.09,'Eye must blink about its centre');
}
// Animated pieces are exported at their joint, before the Blender scene is
// assembled. A transformed GLB root would put the tip and the visible hit apart.
function pivots(file,kib,limits){
 const b=read(file+'.glb');
 assert.equal(b.readUInt32LE(8),b.length);
 assert(b.length<kib*1024,file);
 const model=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));
 const bounds={};
 for(const [name,max] of Object.entries(limits)){
   const node=model.nodes.find(n=>n.name===name);
   assert(node&&!node.translation&&!node.rotation&&!node.scale&&!node.matrix,name);
   const {attributes,indices}=model.meshes[node.mesh].primitives[0];
   const pos=bounds[name]=model.accessors[attributes.POSITION];
   assert.equal(pos.count,model.accessors[attributes.COLOR_0].count,name);
   assert.equal(pos.count,model.accessors[attributes.NORMAL].count,name);
   const tris=model.accessors[indices].count/3;
   assert(tris>=24&&tris<=max,name+' triangle count');
 }
 return bounds;
}
const arms=pivots('armory',338,{TideSabre:1800,FlareWheel:440,FlareStock:1280,FlareBarrel:1220,FlareTrigger:146,OrbitHeart:200,OrbitPetal:280});
assert(arms.FlareTrigger.min[1]<-.046&&arms.FlareTrigger.max[1]<.02,'lever hangs from its pivot');
assert(arms.FlareTrigger.max[0]<.016&&arms.FlareTrigger.min[0]>-.016,'lever within the trigger guard');
assert(Math.abs(arms.TideSabre.max[2]-1.53)<.01&&arms.TideSabre.min[2]<-.17);
assert(arms.FlareBarrel.min[2]>.21&&Math.abs(arms.FlareBarrel.max[2]-.65)<.04);
assert(arms.FlareWheel.min[2]<-.09&&arms.FlareWheel.max[2]>.09);
assert(Math.abs(arms.OrbitPetal.min[1])<.005&&arms.OrbitPetal.max[1]>.31);
const rime=pivots('rime',325,{RimeBody:2200,RimeMask:3800,RimeBrow:120,RimeEye:380,RimeEar:120,
 RimeStar:100,RimeTail:290,RimePaw:620,RimeVane:540,RimeRampart:1400});
assert(rime.RimeBody.min[1]>.15&&Math.abs(rime.RimePaw.min[1]+.493)<.005);
assert(Math.abs(rime.RimeEye.min[1]+rime.RimeEye.max[1])<.003);
assert(rime.RimeVane.min[0]>-.12&&rime.RimeVane.max[0]<1.3);
const wildlife=pivots('wildlife',360,{GleamEye:520,MossBody:1580,MossFoot:290,MossHelm:1240,MossGarden:875,
 MossCaps:920,MossTail:330,SkyVest:1350,SkyHood:2130,SkyWing:660,SkyFinger:440,SkyTrain:380,
 Pool:505,PoolLotus:1100,PoolFish:780,PoolFin:320,PoolSmile:365,PoolIce:180});
assert(Math.abs(wildlife.MossFoot.min[1]+.158)<.003);
assert(wildlife.SkyFinger.max[0]>.66&&wildlife.PoolIce.max[1]<.93);
assert(wildlife.MossTail.min[2]<-.52&&wildlife.PoolLotus.min[1]>-.02);
const fencer=pivots('tern',462,{TernArm:250,TernBill:70,TernBoot:400,TernBrow:80,TernCoat:3200,TernCrest:300,
 TernDial:2300,TernEye:1450,TernHand:450,TernHead:3210,TernKey:550,TernLeg:160,TernLens:170,TernNeedle:410,
 TernPlume:270,TernPouch:571,TernSabre:1150,TernSash:200,TernShoulder:596,TernSleeve:337,TernTail:640,TernWing:1690});
for(const id of ['TernArm','TernSleeve','TernLeg'])assert(Math.abs(fencer[id].max[1]-1)<.001&&Math.abs(fencer[id].min[1])<.001,id);
assert(Math.abs(fencer.TernSabre.max[1]-1.781)<.002);
assert(Math.abs(fencer.TernBoot.min[1]+.141)<.001);
const moth=pivots('lumira',472,{LumiAmber:320,LumiBody:710,LumiBoot:380,LumiCollar:1700,LumiEye:490,LumiFern:1450,
 LumiFore:4730,LumiHead:2310,LumiHind:6130,LumiLid:230,LumiPaw:290,LumiSocket:750});
assert(moth.LumiFore.max[0]>3.73&&moth.LumiHind.min[1]<-2.13);
assert(moth.LumiLid.max[1]<.006&&moth.LumiEye.max[2]>.108);
assert(Math.abs(moth.LumiAmber.max[1]-.55)<.005&&Math.abs(moth.LumiAmber.min[1]+.509)<.006);
const lodge=pivots('lodge',398,{LodgeFrame:920,LodgeRoof:3920,LodgeDoor:2050,LodgeWings:1600,
 LodgePane:1120,LodgeSide:3310,LodgeChimney:480});
assert(Math.abs(lodge.LodgeFrame.min[1])<.001);
assert(lodge.LodgeRoof.max[1]>=5.95&&lodge.LodgeRoof.max[1]<6.25);
assert(lodge.LodgeRoof.max[0]<3.75&&lodge.LodgeRoof.min[0]>-.085);
assert(lodge.LodgeSide.max[0]<2.48&&lodge.LodgeDoor.min[1]>=0);
const thaw=pivots('thaw',205,{ThawPost:5900,ThawHatch:850,ThawBell:620,ThawFern:150,
 ThawFernFar:26,ThawAdonis:356,ThawAdonisFar:40});
assert(Math.abs(thaw.ThawPost.min[1])<.001&&Math.abs(thaw.ThawPost.max[1]-3.06)<.015);
assert(thaw.ThawHatch.min[0]>0&&thaw.ThawHatch.max[0]<1.16);
assert(thaw.ThawBell.max[1]<.001&&thaw.ThawBell.min[1]>-.42);
for(const level of ['','Far']){
 const stem=thaw['ThawFern'+level],petal=thaw['ThawAdonis'+level];
 assert(Math.abs(stem.min[1])<.005&&Math.abs(stem.max[1]-.316)<.004);
 assert(petal.max[0]<.17&&petal.max[1]<.13);
}
const mail=pivots('dispatch',128,{LetterCase:1000,LetterSeal:720,LetterWing:380,LetterTail:340});
assert(Math.abs(mail.LetterWing.max[0]-.511)<.004);
assert(mail.LetterTail.min[2]<-.586);
const duelDeck=pivots('duelling-deck',552,{TideFloor:8100,TideRail:1360,TideEnd:400,TidePlank:5540});
assert(Math.abs(duelDeck.TideFloor.max[0]-9.48)<.005);
assert(Math.abs(duelDeck.TidePlank.min[2]+15.22)<.28);
for(const name of ['arsenal','rime','duelling','lumira']){
 const bytes=read(name+'-fx.mp3');
 assert.equal(bytes.toString('ascii',0,3),'ID3',name);
 assert(bytes.length<90*1024&&bytes.length>40*1024,name);
}
const shelf=rime.RimeRampart;
assert(Math.abs(shelf.min[1])<.004&&Math.abs(shelf.max[1]-1.15)<.004);
assert(Math.abs(shelf.max[0]-1.35)<.02&&Math.abs(shelf.max[2]-.45)<.03);
console.log('PASS 3 lenses, journal, isolated saves, walking directions, map, 146 Blender meshes and 3 paintings');
