// 음악. 악보가 박자에 맞고, 걸을 때는 조각만, 길동무와 마지막 비행에서만 전곡이 이어진다.
// 싸움은 바로 들어가고 다른 곡은 머문 뒤에 바뀐다. 기본은 켜짐, 끄는 단추는 늘 보인다.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PIECES,CADENCE,MOTIF,read,moodOf,conductor,score} from '../src/v2/score.js';

const KEYS={major:[2,4,6,7,9,11,1],minor:[2,4,5,7,9,10,0,1]};
for(const [name,piece] of Object.entries({...PIECES,cadence:{bar:15,phrases:[CADENCE],bpm:80}})){
 const scale=new Set(KEYS[['snow','moth','fight','mane'].includes(name)?'minor':'major']);
 for(const [i,phrase] of piece.phrases.entries()){
   const tracks=Object.entries(phrase).map(([kind,line])=>[kind,read(line,kind==='drum')]);
   for(const [kind,line] of tracks){
     assert.equal(line.length,tracks[0][1].length,`${name} ${i} ${kind} 길이가 어긋난다`);assert.equal(line.length%piece.bar,0,`${name} ${i} 박자가 안 맞는다`);
     for(const n of line)if(kind==='drum')assert(n===null||'ksh'.includes(n));
       else for(const note of n?.notes??[]){assert(note>=28&&note<=98,name+' 음역을 벗어남 '+note);assert(scale.has(note%12),`${name} ${i} ${kind} 조에서 벗어난 음 ${note}`)}
   }
   // 마디 첫 가락 음은 그 마디의 화음에 든다.
   const pad=tracks.find(t=>t[0]==='pad'),tune=tracks.find(t=>['piano','flute','bell'].includes(t[0]));
   if(pad&&tune)for(let at=0;at<pad[1].length;at+=piece.bar)if(tune[1][at]&&pad[1][at]){
     const chord=pad[1][at].notes.map(n=>n%12);assert(tune[1][at].notes.some(n=>chord.some(c=>[0,3,4,8,9,2,10].includes((n-c+12)%12))),`${name} ${i} 화음과 부딪힌다`);
   }
 }
}
// 전곡은 아껴 둔다.
const whole=Object.keys(MOTIF);
for(const name of ['ride','soar'])for(const k of whole)assert(PIECES[name].phrases.some(p=>p.flute===MOTIF[k]),name+'에 빠진 마디');
assert(PIECES.ride.order&&PIECES.ride.rest[1]===0);
assert(!PIECES.coast.order&&PIECES.coast.rest[0]>=2,'걸을 때 쉼이 없다');assert(PIECES.coast.phrases.length<whole.length);

assert.equal(moodOf({z:60}),'coast');assert.equal(moodOf({z:0}),'village');assert.equal(moodOf({z:0,ice:true}),'snow');assert.equal(moodOf({z:0,wild:true}),'meadow');
assert.equal(moodOf({z:60,riding:true}),'ride');assert.equal(moodOf({z:60,riding:true,foe:{}}),'fight');assert.equal(moodOf({ice:true,foe:{boss:true}}),'mane');
assert.equal(moodOf({trial:true,foe:{boss:true}}),'moth');assert.equal(moodOf({temple:{},foe:{}}),null);assert.equal(moodOf({soaring:true,z:0}),'soar');

{ // 마을 경계를 오가도 안 바뀌고, 싸움은 한 프레임에 바뀐다. 이기면 밝게 닫는다.
 const c=conductor(),dt=1/60,run=(m,t)=>{let got=null;for(let s=0;s<t;s+=dt)got=c.step(m,dt)??got;return got};
 run('coast',2);assert.equal(c.mood,'coast');
 for(let i=0;i<20;i++){assert.equal(run('village',.3),null,'경계에서 곡이 널뛴다');run('coast',.3)}assert.equal(c.mood,'coast');
 assert.equal(c.step('fight',dt)?.mood,'fight','싸움 곡이 늦다');assert.equal(run('coast',.5),null,'적이 잠깐 물러났는데 끊겼다');
 assert.equal(run('coast',2)?.won,true);assert.equal(c.mood,'coast');
}
{ // 실제로 음을 예약하는가. 끄면 하나도 안 내고, 수첩을 오래 열었다 닫아도 밀린 음이 쏟아지지 않는다.
 let now=0,made=0;const param=()=>new Proxy({value:0},{get:(o,k)=>k==='value'?0:()=>{},set:()=>true});
 const node=()=>new Proxy({},{get:(o,k)=>k==='connect'?x=>x:k==='context'?ctx:['gain','frequency','delayTime'].includes(k)?param():k==='start'?()=>{made++}:()=>{},set:()=>true});
 const ctx={state:'running',get currentTime(){return now},createGain:node,createOscillator:node,createDelay:node,createBiquadFilter:node};
 const s=score(()=>({ctx,mix:node()}),()=>.4),run=(mood,t)=>{made=0;for(let i=0;i<t*60;i++){s.update(mood,1/60);now+=1/60}return made};
 run('coast',2);const calm=run('coast',40),fight=run('fight',40);assert(calm>10,'해안이 조용하다 '+calm);assert(fight>calm*3,'싸움이 안 붐빈다');
 now+=60;made=0;s.update('fight',1/60);assert(made<30,'밀린 음이 쏟아졌다 '+made);
 s.on=false;assert.equal(run('ride',5),0,'껐는데 난다');s.on=true;assert(run('ride',5)>20,'다시 켜도 조용하다');
 ctx.state='suspended';assert.equal(run('ride',5),0);
}
const [play,html,css]=await Promise.all(['src/v2/play.js','index.html','assets/v2/play.css'].map(f=>readFile(new URL('../'+f,import.meta.url),'utf8')));
assert(/music\.on=localStorage\.getItem\(MUSIC_KEY\)!=='off'/.test(play),'기본이 켜짐이 아니다');
assert(html.includes('id="hush"')&&/hush:hushAll/.test(play)&&!/#hush[^{}]*\{[^}]*display:none/.test(css.replace(/#hush \.cut,#hush\.off \.wave\{display:none\}/,'')),'소리 단추가 안 보인다');
console.log('PASS 악보 '+Object.keys(PIECES).length+'곡 · 조각과 전곡 · 싸움은 바로 · 경계에서 안 널뜀 · 끄면 조용');
