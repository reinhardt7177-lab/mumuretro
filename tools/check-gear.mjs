// 옷·필살기·탈것. 필살기는 별빛이 차야 쓰고 규칙을 건너뛰지 않는다. 어린 서리갈기는 달려가면 달아나고,
// 물에 들어가거나 뛰면 내려서 얼리기·활공으로 푸는 길을 대신해 주지 않는다.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {duel,SWING} from '../src/v2/duel.js';
import {OUTFITS,RACK,wardrobe} from '../src/v2/wardrobe.js';
import {steed,HAUNTS,PACE} from '../src/v2/steed.js';
import {advance,explorer} from '../src/v2/travel.js';
import {ground} from '../src/v2/ground.js';
import {routes} from '../src/core/Journey.js';
import {lode,bell} from '../src/v2/stir.js';
import {land as meadow,fieldwork} from '../src/v2/field.js';

const dt=1/60;
{ // 옷장: 얻은 옷만 입고, 저장에서 되살리고, 옷걸이 넷에 모두 걸어서 닿는다.
 const state={stamped:false,song:false,crowned:false},c=wardrobe('moth',()=>state);
 assert.equal(c.worn.id,'navy','못 얻은 옷을 입고 시작했다');
 assert.equal(c.near({x:RACK[1].x,z:RACK[1].z+.75}),null,'빈 걸이에 누를 것이 있다');
 Object.assign(state,{stamped:true,song:true,crowned:true});
 for(const [i,o] of OUTFITS.entries()){
   const at={x:RACK[i].x,z:RACK[i].z+.75};
   if(i)assert.equal(c.near(at),o,o.name+' 앞에서 못 고른다');
   assert(ground(at.x,at.z)>.2&&ground(at.x,at.z+3)>.2,o.name+' 앞이 물이다');
   c.wear(o);assert.equal(c.near(at),null,'입은 옷을 또 입으라 한다');
   assert.equal(wardrobe(c.save(),()=>state).worn.id,o.id);assert(SWING[o.combo]?.blow>=5);
 }
 assert.equal(new Set(OUTFITS.map(o=>o.combo)).size,OUTFITS.length);
}
function bout(which=0,region=false){
 const log=[],a=duel({cleared:[]},event=>log.push(event)),e=typeof which==='number'?a.foes[which]:which(a);
 const floor=region==='field'?meadow:region?()=>1.5:ground;
 const p={x:e.homeX+1.9,z:e.homeZ,grounded:true,swim:false,face:0};p.y=floor(p.x,p.z);
 const step=(s,each)=>{for(let t=0;t<s;t+=dt){each?.();a.update(p,region,dt,floor,()=>false)}};
 step(.1);return {a,e,p,log,step};
}
{ // 별빛은 닿은 칼에서만 찬다. 가득 차기 전에는 못 쓰고, 쓰면 비고, 튕기면 남는다.
 const g=bout();g.e.hp=g.e.max=200;const calm=()=>{g.e.mode='rest';g.e.timer=9};
 calm();assert(!g.a.unleash(g.p,4),'빈 별빛으로 썼다');
 let cuts=0;while(g.a.zeal<1&&cuts<40){calm();g.p.x=g.e.x+1.9;g.p.z=g.e.z;if(g.a.attack(g.p))cuts++;g.step(.9,calm)}
 assert(cuts>=6&&cuts<=12,'별빛이 차는 데 칼질 '+cuts+'번');
 for(const {combo} of OUTFITS){
   g.a.zeal=1;g.e.stun=0;g.p.x=g.e.x+1.9;g.p.z=g.e.z;calm();const was=g.e.hp;
   assert(g.a.unleash(g.p,combo));assert(!g.a.unleash(g.p,combo),'휘두르는 중에 또 썼다');g.step(SWING[combo].long+.05,calm);
   assert(was-g.e.hp>=SWING[combo].blow,combo+' 안 닿았다');assert.equal(g.a.zeal,0);assert.equal(g.a.swing,0);
 }
 const m=bout(2,true);Object.assign(m.p,{x:3,z:-6.5,y:1.5});m.step(.1);m.a.zeal=1;assert(m.e.armor);
 assert(m.a.unleash(m.p,4));m.step(1.05,()=>{m.e.mode='rest';m.e.timer=9;m.e.armor=true});
 assert.equal(m.e.hp,m.e.max,'갑옷을 뚫었다');assert.equal(m.a.zeal,1,'튕겼는데 별빛을 빼앗았다');
}
{ // 별빛을 늘 채워 줘도 필살기 연타로는 갑옷 입은 서리갈기를 못 이긴다.
 for(const {combo} of OUTFITS){
   const g=bout(2,true);Object.assign(g.p,{x:3,z:-5.5,y:1.5});
   g.step(40,()=>{g.a.zeal=1;if(!g.a.unleash(g.p,combo))g.a.attack(g.p)});
   assert.equal(g.e.hp,g.e.max,combo+' 연타로 갑옷 위를 벴다');
 }
}
{ // 별들판 방울이: 해안·빙하와 섞이지 않고, 채집 자리와 떨어져 있고, 멀리 갔다 와야 다시 나온다.
 const g=bout(a=>a.foes.find(e=>e.land==='field'),'field'),wild=g.a.foes.filter(e=>e.land==='field'),f=fieldwork({},{});
 assert.equal(g.a.foe,g.e);assert.equal(g.a.save().cleared.length,3,'저장 모양이 바뀌었다');
 for(const e of wild){
   assert(meadow(e.homeX,e.homeZ)>1,e.name+'가 물에 있다');
   for(const s of f.sites)assert(Math.hypot(s.x-e.homeX,s.z-e.homeZ)>9,e.name+'가 채집 자리에 붙어 있다');
 }
 g.e.dead=true;g.e.timer=0;g.step(40);assert(g.e.dead,'눈앞에서 되살아났다');
 Object.assign(g.p,{x:0,z:57});g.step(31);assert(!g.e.dead,'영영 안 나온다');
 const c=bout(0);Object.assign(c.p,{x:wild[0].homeX,z:wild[0].homeZ,y:ground(wild[0].homeX,wild[0].homeZ)});c.step(.2);assert.notEqual(c.a.foe,wild[0],'해안에 별들판 적이 나왔다');
}
const dry=(x,z)=>ground(x,z)>-.3;
function approach(run){ // 실제 걸음으로 다가간다
 const s=steed(false),p={...explorer(),x:HAUNTS[0].x,z:HAUNTS[0].z+13};p.y=ground(p.x,p.z);let fled=0;
 for(let t=0;t<14;t+=dt){
   const dx=s.x-p.x,dz=s.z-p.z,d=Math.hypot(dx,dz);if(s.near(p))return {ok:true,fled,s,p};
   advance(p,{x:dx/d,z:dz/d,run},[],dt);if(s.step(p,'coast',dt,dry)==='fled')fled++;
 }
 return {ok:false,fled,s,p};
}
{ // 걸어가면 만나고, 달려가면 달아난다.
 for(const h of HAUNTS){
   assert(ground(h.x,h.z)>.5,'물 위에 서 있다');
   for(const g of [...routes.filter(g=>!g.ice),lode,bell])assert(Math.hypot(g.x-h.x,g.z-h.z)>5.2,'다른 E 자리와 겹친다 '+[h.x,h.z]);
 }
 const walk=approach(false),run=approach(true);
 assert(walk.ok&&walk.fled===0,'걸어갔는데 달아났다');assert(run.fled>=2,'달려가도 가만히 있다');
 const {s,p}=walk;assert.equal(s.near(p),'greet');s.greet();assert.equal(s.near(p),'ride');s.mount(p);
 let top=0;for(let t=0;t<2;t+=dt){advance(p,{x:0,z:1,run:true},[],dt);s.step(p,'coast',dt,dry);top=Math.max(top,Math.hypot(p.vx,p.vz))}
 assert(top>PACE.run*.93&&top>7.7*1.5,'타도 안 빠르다 '+top);
 // 내리면 걸음 속도로 돌아온다. 달리던 힘으로 멀리 뛰어 물을 건너지 못한다.
 Object.assign(p,{vx:0,vz:-PACE.run});s.dismount(p,()=>false);assert(!p.riding&&Math.hypot(p.vx,p.vz)<=7.71,'내리고도 속도가 남았다');
 // 어디서 불러도 달려온다. 다른 땅에서도.
 Object.assign(p,{x:0,z:64,y:ground(0,64),vx:0,vz:0,grounded:true});assert(s.call(p,'coast',dry));
 let t=0;for(;t<9&&s.mode==='come';t+=dt)s.step(p,'coast',dt,dry);
 assert(Math.hypot(s.x-p.x,s.z-p.z)<2.5,'불러도 안 온다');assert(t>.3&&t<6);
 // 언덕에 막혀도 곁에 온다.
 Object.assign(s,{x:20,z:64});assert(s.call(p,'coast',dry));for(t=0;t<2.6;t+=dt)s.step(p,'coast',dt,x=>x<6||x>12);
 assert(Math.hypot(s.x-p.x,s.z-p.z)<2.5,'막히면 안 온다');
 assert(s.call({...p,x:0,z:40},'field',(x,z)=>meadow(x,z)>0));assert.equal(s.land,'field');
 assert.equal(steed(s.save()).tamed,true);assert(!steed(undefined).tamed);
}
{ // Both delivery paths must contain the same articulated animal.
 const model=new URL('../assets/models/frost-mane/frostmane.glb',import.meta.url);
 const raw=await readFile(model),packed=await readFile(new URL(model.href+'.gz'));
 assert.deepEqual(gunzipSync(packed),raw,'서리갈기 압축본과 편집 결과가 다르다');
 assert.equal(raw.toString('ascii',0,4),'glTF');assert.equal(raw.readUInt32LE(8),raw.length);
 const gltf=JSON.parse(raw.subarray(20,20+raw.readUInt32LE(12)));
 const backup=await readFile(new URL('../assets/v2/reserve/frostmane.bin',import.meta.url));
 const light=JSON.parse(backup.subarray(20,20+backup.readUInt32LE(12)));
 const hierarchy=doc=>doc.nodes.map(node=>({
   name:node.name,t:node.translation,r:node.rotation,s:node.scale,
   children:(node.children??[]).map(i=>doc.nodes[i].name).sort()
 })).sort((a,b)=>a.name.localeCompare(b.name));
 for(const doc of [gltf,light]){
   assert.match(doc.asset.generator,/Blender/);
   assert.equal(doc.nodes.length,20);
   for(const node of doc.nodes)for(const prim of doc.meshes[node.mesh].primitives){
     assert(prim.attributes.COLOR_0!==undefined&&doc.accessors[prim.indices].count>0,node.name);
   }
 }
 assert.deepEqual(hierarchy(light),hierarchy(gltf),'경량 서리갈기의 관절 위치가 원본과 다르다');
 for(const name of ['motions-v01.json','action-contract-v01.json','actions-v01.glb']){
   const a=await readFile(new URL('../assets/characters/sky-navigator/'+name,import.meta.url));
   const b=await readFile(new URL('../assets/v2/reserve/'+name.split('.')[0]+'.bin',import.meta.url));
   if(name.endsWith('.json'))assert.deepEqual(JSON.parse(a),JSON.parse(b));
   else assert(a.equals(b),name+' 백업이 오래됐다');
 }
 const part=name=>{const index=gltf.nodes.findIndex(n=>n.name===name);assert(index>=0,name);return index};
 function chain(...names){
   for(let i=1;i<names.length;i++)assert(gltf.nodes[part(names[i-1])].children.includes(part(names[i])),names.join(' → '));
 }
 for(const leg of ['ForeL','ForeR','HindL','HindR'])chain('Barrel',leg,leg+'Shin',leg+'Hoof');
 for(const head of ['EarR','EarL','Eyes'])chain('Barrel','Crest','Poll',head);
 chain('Barrel','Crest','Ruff');chain('Barrel','Plume');
 const pony=steed(true),p={...explorer(),grounded:true};
 pony.mount(p);const {x,z}=p;
 pony.dismount(p,()=>false);
 for(let i=0;i<28;i++)pony.step(p,'coast',1/60,()=>true);
 assert.deepEqual([p.x,p.z],[x,z]);assert(Math.hypot(pony.x-x,pony.z-z)>1);
 for(const side of [-1,1]){
   const horse=steed(true),pilot=explorer();
   horse.mount(pilot);
   const origin=pilot.x;
   horse.dismount(pilot,()=>false,side);
   for(let i=0;i<28;i++)horse.step(pilot,'coast',1/60,()=>true);
   assert((horse.x-origin)*side<-1,'점프 직후 말이 카메라 앞을 막는다');
   horse.mount(pilot);
   horse.dismount(pilot,()=>true,side);
   assert((pilot.x-horse.x)*side>1,'내릴 때 주인공이 말 뒤로 숨는다');
 }
 console.log('PASS 서리갈기 모델과 관절 연결, 점프 하차 공간 확보');
}
{ // 게임에 이어진 자리: 뛰거나 물에 들면 내리고, 타는 동안 방울이는 안 덤빈다. 태블릿에도 단추가 있다.
 const [play,html,css]=await Promise.all(['src/v2/play.js','index.html','assets/v2/play.css'].map(f=>readFile(new URL('../'+f,import.meta.url),'utf8')));
// 글자 간격이나 크기가 움직이면 글자마다 픽셀에 따로 맞춰져 부들거린다.
assert(!/@keyframes[^{]*\{(?:[^{}]*\{[^{}]*\})*?[^{}]*\{[^{}]*(?:letter-spacing|font-size)/.test(css),'움직이는 글자 간격은 글자를 떨게 한다');
 assert(/pony\.riding&&\(input\.jump\|\|p\.swim/.test(play),'타고 물길을 건넌다');
 assert(/pony\.mount\(p\);Object\.assign\(p,\{y:floorAt/.test(play),'비탈에서 올라타면 떨어지며 내린다');
 for(const id of ['art','call']){assert(html.includes(`id="${id}"`));assert(new RegExp(`[,{]${id}:(ultimate|whistle)`).test(play),id+' 단추가 안 이어졌다')}
 assert(!/battling[^{}]*#art[^{}]*\{\s*display:\s*none/.test(css));
}
console.log('PASS 옷 '+OUTFITS.length+'벌 · 별빛은 닿아야 참 · 필살기로도 갑옷은 못 뚫음 · 별들판 방울이 · 걸어가야 친해짐 · 물길은 두 발로');
