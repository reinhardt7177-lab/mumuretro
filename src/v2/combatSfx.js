// Small mono sound sheets. Fetch the ice encounter only on the crossing.
// The synthesised attack layer also works before a sample has decoded.
const bank=new URL('../../assets/v2/arsenal-fx.mp3',import.meta.url);
const snow=new URL('../../assets/v2/rime-fx.mp3',import.meta.url);
const steel=new URL('../../assets/v2/duelling-fx.mp3',import.meta.url);
const moth=new URL('../../assets/v2/lumira-fx.mp3',import.meta.url);
const cuts={
 gale:[.081,1.91,3],crack:[2.186,.51,3],amber:[3.537,2.25,3],powder:[6.347,2.15,3],
 clang:[0,1.21,2],plank:[1.25,.27,2],flutter:[1.55,.72,2],air:[2.30,.49,2],
 petals:[2.82,.82,2],block:[3.70,1.14,2],wing:[4.90,1.46,2],
 spark:[0,.46],lock:[.5,.67],edge:[1.25,.68],weight:[2,1.02],glass:[3.1,1.9],
 paw:[0,.655,1],scratch:[.7,1.109,1],snort:[1.85,1.07,1],roar:[3,.597,1],ice:[3.65,1.222,1]
};
export function combatSfx(ctx,mix,tone,rasp){
 const buffers=[];
 let coil=null,iceRequested=false,mothRequested=false,hoof=0,step=0;
 function load(url,index,length){
   fetch(url).then(res=>{
     if(!res.ok)throw Error('fx '+res.status);
     return res.arrayBuffer();
   }).then(bytes=>ctx.decodeAudioData(bytes)).then(decoded=>{
     if(decoded.duration>=length)buffers[index]=decoded;
   }).catch(()=>{});
 }
 load(bank,0,5);load(steel,2,6.36);
 function crossing(){
   if(!iceRequested){iceRequested=true;load(snow,1,4.87)}
 }
 function play(key,gain,rate=1,delay=0){
   const [at,span,index=0]=cuts[key],buffer=buffers[index];
   if(!buffer)return;
   const source=ctx.createBufferSource(),volume=ctx.createGain();
   source.buffer=buffer;source.playbackRate.value=rate;volume.gain.value=gain;
   source.connect(volume).connect(mix);
   source.start(ctx.currentTime+delay,at,span);
 }
 // Two slightly beating overtones follow the hand, with a short release even
 // on dodge, menu, lost capture, mute, loss of focus or loss of the target.
 function charge(age){
   if(age<.05){
     if(!coil)return;
     const now=ctx.currentTime;
     coil.out.gain.setTargetAtTime(0,now,.022);
     for(const part of coil.parts)part.stop(now+.125);
     coil=null;return;
   }
   if(!coil){
     const out=ctx.createGain();out.gain.value=0;out.connect(mix);
     const parts=[ctx.createOscillator(),ctx.createOscillator()];
     for(const part of parts){part.connect(out);part.start()}
     coil={parts,out};
   }
   const now=ctx.currentTime,k=Math.min(1,age/.8),f=192+216*k;
   coil.out.gain.setTargetAtTime(.009+.018*k,now,.035);
   coil.parts[0].frequency.setTargetAtTime(f,now,.034);
   coil.parts[1].frequency.setTargetAtTime(f*2.018,now,.043);
 }
 function playEvent(event,heavy,combo,art,hit,rounds){
   if(event==='awaken'&&!mothRequested){mothRequested=true;load(moth,3,8.54)}
   if(event==='gust')play('gale',.85,.97);
   if(event==='aurora')play('gale',.54,.78);
   if(event==='spent')play('powder',.45,1.32);
   if(event==='fall'&&hit?.royal)play('powder',1.04,.96,.21);
   if(event==='pistol'){
     const speed=[.89,.99,1.086][rounds]??1;
     play('spark',.53,speed);
     tone(196*speed,.147,.16,'triangle',54);
     tone(107*speed,.235,.143,'sine',33);
     rasp(1980,207,.128,.49,.78);
     play('weight',.17,1.37,.038);
   }
   if(event==='prime'){play('lock',.29,1.64);tone(1660,.132,.033,'sine',1370)}
   if(event==='windPick'){
     const gun=art==='gun';
     play(gun?'lock':'flutter',.24,gun?1.71:1.54);
     tone(gun?1430:870,.11,.031,'sine',gun?940:1360);
   }
   if(event==='windShot'){
     // A single air crack over the normal report, followed by the breech echo.
     rasp(460,2600,.146,.26,.66);play('wing',.31,1.48);
     play('lock',.27,1.63,.072);
   }
   if(event==='windBud'){
     rasp(380,1530,.205,.22,.73);play('petals',.39,1.24);
   }
   if(event==='snap'){
     play('lock',.42,1.08);play('weight',.37,1.16,.016);
     tone(140,.28,.135,'triangle',51);rasp(1660,350,.126,.29,.71);
   }
   if(event==='reload'){play('lock',.46,1.41);tone(1360,.12,.023,'sine',590)}
   if(event==='obstructed'){tone(2196,.26,.036,'sine',1754);rasp(2400,680,.095,.39)}
   if(event==='inscribe'){tone(1630,.32,.041,'sine',1628);tone(815,.33,.065,'sine',814)}
   if(event==='salute'||event==='guardUp'){
     play('wing',.391,event==='salute'?1.02:1.29);play('edge',.23,.69,.12);
   }
   if(event==='postLift'){play('flutter',.52,1.26);play('wing',.29,1.32,.097)}
   if(event==='postFlight'){play('air',.42,.78);rasp(560,2110,.264,.27,.61)}
   if(event==='postOpen'){play('lock',.24,1.66);tone(1735,.228,.05,'sine',1457)}
   if(event==='postClose'){play('air',.46,1.71);play('flutter',.21,1.82)}
   if(event==='postShot'){play('petals',.59,1.23);play('block',.23,1.06)}
   if(event==='postSword'){play('clang',.83,1.091);play('air',.32,.97,.08)}
   if(event==='postCatch'){play('petals',.53,1.28);play('wing',.36,1.6);tone(849,.36,.046,'sine',880)}
   if(event==='postMiss'||event==='repeatSeal')play('flutter',.3,1.44);
   if(event==='deliver'){
     play('plank',.37,.85);play('block',.36,.91);play('petals',.45,.96,.07);
     tone(134,.47,.127,'sine',42);
   }
   if(event==='deckStep')play('plank',.149,++step%2?.87:.964);
   if(event==='socket'){
     play('block',.18,1.41-.136*rounds);
     play('lock',.51,1.38-.124*rounds);
     tone(1270-190*rounds,.32,.059,'sine',1240-190*rounds);
   }
   if(event==='unseal'){
     if(art!=='counter'){
       play('glass',.39,1.12);play('flutter',.41,1.12,.023);
     }
     tone(196,.31,.079,'triangle',68);
   }
   if(event==='feint'){play('air',.44,1.52);play('flutter',.32,1.71);tone(1640,.108,.036,'triangle',1980)}
   if(event==='fenceCut'){rasp(2140,172,.223,.31,.86);play('air',.42,.84);play('plank',.33,.81)}
   if(event==='deflect'){play('block',.39,art==='gun'?1.33:.93);play('edge',.22,1.42)}
   if(event==='paw')play('paw',.295,++hoof%2?.96:1.12);
   if(event==='scrape'){
     play('scratch',.64,1.16);rasp(470,1240,.31,.18,.88);
   }
   if(event==='snort'){
     play('snort',.49,1.24);tone(162,.48,.071,'triangle',313);
   }
   if(event==='crash'||event==='break'){
     if(event==='crash'&&buffers[1]){
       play('ice',.92,.93);play('glass',.24,1.31,.06);
     }else{
       play('weight',.53,.68);play('glass',.48,1.18,.029);
     }
     tone(123,.52,.16,'sine',38);
   }
   if(event==='rush'){play('roar',.59,1.19);tone(122,.28,.11,'triangle',67)}
   if(event==='gust'||event==='rush')rasp(360,1720,.26,.44,.71);
   if(event==='plunge'){
     play('air',.6,.67);play('edge',.56,.92,.196);
     rasp(2260,240,.407,.31,.42);
   }
   if(event==='swish'||event==='riposte'){
     const speed=event==='riposte'?1.4:combo===2?1.22:combo===3?.79:1.04;
     play('edge',.53,speed,combo===3?.148:0);
   }
   if(event==='fan'){play('flutter',.21,1.72);rasp(530,1830,.143,.154,.72)}
   if(event==='slip'){rasp(1230,130,.31,.43);tone(1280,.32,.042,'sine',472)}
   if(event==='bud')tone(723,.26,.041,'sine',952);
   if(event==='blossom'){
     play('petals',.36,1.25);
     tone(1840,.45,.037,'sine',1870);tone(920,.34,.05,'sine',934);rasp(810,3800,.23,.186);
   }
   if(event==='spell'){charge(0);play('air',.44,.77);rasp(840,3400,.18,.32);tone(224,.22,.067,'triangle',112)}
   if(!['victory','veil','counter','hit'].includes(event))return;
   if(hit?.gem){
     if(hit.gem.shattered){
       if(buffers[3])play('amber',hit.linked?.61:.84,hit.gem.side?.97:1.11);
       else play('ice',hit.linked?.47:.66,1.33);
       play('edge',.48,1.7,.057);
       tone(286,.28,.078,'triangle',92);
     }else{
       if(buffers[3])play('crack',.78,1.24-rounds*.11);
       else play('glass',.18,1.82);
       tone(2120-(rounds||0)*137,.21,.046,'sine',1670);
     }
   }
   if(art==='gun'){
     tone(1140+(2-rounds)*321,.114,.062,'sine',871);rasp(1800,1220,.086,.26,.48);
   }else if(art==='spell'){
     const rank=hit?.rank||0;
     play('glass',.37+.14*rank,1.17-.164*rank);
     play('weight',rank===2?.49:.27,.81,.046);
     tone(143,rank===2?.55:.26,.16,'sine',41);
   }else if(art==='sword'){
     if(hit?.dive){
       play('powder',.61,1.49);
       tone(112,.31,.118,'sine',36);
     }
     play('weight',heavy?.63:.39,heavy?.89:combo===2?1.09:1.25);
     if(event==='counter'||hit?.parry){
       play('clang',.86,.964);
       play('block',.202,.737,.022);
     }else if(heavy){
       play('air',.27,.79);play('plank',.21,.78,.028);
     }
     if(hit?.timed||event==='counter'){
       play('edge',.41,1.45);tone(1572,.37,.057,'sine',1506);tone(2388,.236,.019);
     }
   }
   if(hit?.linked){
     play('glass',.44,1.45,.071);
     tone(98,.52,.146,'sine',37);tone(1340,.48,.046,'triangle',741);
   }
 }
 return {event:playEvent,charge,crossing,get decoded(){return !!buffers[0]}};
}
