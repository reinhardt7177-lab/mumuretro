// 음악 — 파일이 아니라 악보다. 걸을 때는 주제가의 조각만 드문드문 들린다.
// 전곡은 길동무를 탔을 때와 마지막 비행에서만 이어진다. 흩어진 편지를 모으는 이야기와 같은 모양이다.
// 한 칸은 8분음표. 'D3+A3:6'은 두 음을 여섯 칸 동안. 북은 k(큰북) s(가죽) h(방울).
const THEME={
 a:'A4 . D5 . E5 . | F#5:4 . . . E5 D5',b:'B4 . D5 . G5 . | F#5 . E5:4 . . .',
 c:'D5 . F#5 . A5 . | B5:4 . . . A5 G5',d:'F#5 . E5 . C#5 . | D5:6 . . . . .',
 e:'F#5:3 . . E5 D5 . | C#5:4 . . . A4 .',f:'B4 . D5 . E5 . | E5:6 . . . . .',
 g:'G5:3 . . F#5 E5 . | F#5:4 . . . D5 .',h:'E5 . G5 . F#5 . | E5:6 . . . . .'
};
const hold=(...chords)=>chords.map(c=>c+':6 . . . . .').join(' | ');
const PADS={
 a:hold('D3+A3+F#4','F#3+A3+D4'),b:hold('G3+B3+D4','A3+C#4+E4'),c:hold('B2+F#3+D4','G3+B3+D4'),d:hold('A2+E3+C#4','D3+A3+F#4'),
 e:hold('B2+F#3+D4','F#3+A3+C#4'),f:hold('G3+B3+D4','A2+E3+C#4'),g:hold('G3+B3+E4','D3+A3+F#4'),h:hold('E3+B3+G4','A3+C#4+E4')
};
// 으뜸음은 뛰고 위의 두 박은 가볍다.
const trot=(...bars)=>bars.map(([low,high])=>`${low} . ${high} . ${high} .`).join(' | ');
const BASS={
 a:trot(['D2','A3+D4'],['F#2','A3+D4']),b:trot(['G2','B3+D4'],['A2','C#4+E4']),c:trot(['B2','F#3+D4'],['G2','B3+D4']),d:trot(['A2','E3+C#4'],['D2','A3+D4']),
 e:trot(['B2','F#3+D4'],['F#2','A3+C#4']),f:trot(['G2','B3+D4'],['A2','E3+C#4']),g:trot(['G2','B3+E4'],['D2','A3+D4']),h:trot(['E2','B3+G4'],['A2','C#4+E4'])
};
const swap=(s,map)=>s.replace(/[A-G]#?(?=\d)/g,n=>map[n]??n);
const winter=s=>swap(s,{'F#':'F',B:'A#'});
const up=s=>s.replace(/([A-G]#?)(\d)/g,(_,n,o)=>n+(+o+1));
const full=[...'abcdefghabcd'];
const gallop='k . h k h . | k . h s h .',beat='k . h k s . h . | k k h . s . h h';

export const PIECES={
 // 해안 — 조각 하나, 긴 쉼
 coast:{bpm:72,bar:6,rest:[3,6],phrases:[...'abcdeg'].map(k=>({piano:THEME[k],pad:PADS[k]}))},
 // 물돌마을 — 물레처럼 도는 세 박
 village:{bpm:104,bar:6,rest:[1,3],phrases:[['a','b'],['c','d'],['g','h'],['e','f']].map(([k,n])=>({
   box:up(THEME[k])+' | '+up(THEME[n]),pluck:BASS[k]+' | '+BASS[n]}))},
 // 별들판 — 넓고 느긋한 네 박
 meadow:{bpm:88,bar:8,rest:[2,5],phrases:[
   {pluck:'D4 . F#4 . A4 . B4 . | A4:4 . . . F#4 . E4 .',pad:'D3+A3+F#4:8 . . . . . . . | G3+B3+D4:8 . . . . . . .'},
   {pluck:'E4 . G4 . B4 . D5 . | B4:4 . . . A4 . G4 .',pad:'E3+B3+G4:8 . . . . . . . | A3+C#4+E4:8 . . . . . . .'},
   {pluck:'F#4 A4 . D5 . A4 . F#4 | E4:4 . . . . . . .',pad:'B2+F#3+D4:8 . . . . . . . | A2+E3+C#4:8 . . . . . . .'},
   {piano:'A5:3 . . F#5 . . E5 . | D5:6 . . . . . . .',pad:'G3+B3+D4:8 . . . . . . . | D3+A3+F#4:8 . . . . . . .'}]},
 // 쌍봉 빙하 — 언 주제가. 종소리만 남는다
 snow:{bpm:58,bar:6,rest:[2,5],phrases:[...'aceg'].map(k=>({bell:up(winter(THEME[k])),pad:winter(PADS[k])}))},
 // 길동무를 타면 전곡이 이어진다
 ride:{bpm:168,bar:6,rest:[0,0],order:true,phrases:full.map(k=>({flute:THEME[k],pluck:BASS[k],drum:gallop}))},
 sail:{bpm:84,bar:6,rest:[0,1],order:true,phrases:full.map(k=>({piano:THEME[k],pad:PADS[k]}))},
 soar:{bpm:92,bar:6,rest:[0,0],order:true,phrases:full.map(k=>({flute:THEME[k],box:up(BASS[k]),pad:PADS[k]}))},
 fight:{bpm:138,bar:8,rest:[0,0],order:true,phrases:[
   {bass:'D2 . D2 D3 . D2 F2 . | D2 . D2 D3 . C3 A2 .',drum:beat},
   {bass:'D2 . D2 D3 . D2 F2 . | A#1 . A#1 A#2 . A2 C3 .',drum:beat,pluck:'A4 D5 . E5 F5:2 . E5 D5 | . . D5 . F5 . E5 .'},
   {bass:'G2 . G2 G3 . G2 A#2 . | A2 . A2 A3 . G2 E2 .',drum:beat,pluck:'A#4 D5 . G5 F5:2 . E5 . | C#5:4 . . . . . . .'}]},
 mane:{bpm:126,bar:8,rest:[0,0],order:true,phrases:[
   {bass:'D2 . . D2 . . F2 . | E2 . . E2 . . C#2 .',drum:'k . . k . . s . | k . . k . . s s',horn:'D3+A3:6 . . . . . F3 . | E3+A3:8 . . . . . . .'},
   {bass:'D2 . . D2 . . F2 . | G2 . . G2 . . A2 .',drum:'k . h k . h s h | k . h k . h s s',horn:'A3+D4:4 . . . F4:4 . . . | E4:3 . . D4 . . C#4 .'},
   {bass:'A#1 . . A#1 . . D2 . | A1 . . A1 . . A2 .',drum:'k . h k . h s h | k k . k k . s s',horn:'A#3+D4:4 . . . F4:4 . . . | E4+A4:8 . . . . . . .'}]},
 // 백야의 나비 — 잠든 채 도는 왈츠
 moth:{bpm:176,bar:6,rest:[0,0],order:true,phrases:full.map(k=>({bell:up(winter(THEME[k])),bass:winter(BASS[k]),drum:'k . h . h . | k . h s h .'}))}
};
// 싸움이 끝나면 어두운 가락을 밝게 닫는다.
export const CADENCE={piano:'A4 D5 F#5 A5:6 . . . . . | . . . . . .',pad:'D3+A3+F#4:12 . . . . . . . . . . . . . .'};
export const MOTIF=THEME;

const SEMI={C:0,'C#':1,D:2,'D#':3,E:4,F:5,'F#':6,G:7,'G#':8,A:9,'A#':10,B:11};
export const midi=n=>{const m=/^([A-G]#?)(\d)$/.exec(n);if(!m||!(m[1] in SEMI))throw Error('모르는 음 '+n);return 12*(+m[2]+1)+SEMI[m[1]]};
export function read(line,drum=false){
 return line.split(/[\s|]+/).filter(Boolean).map(token=>{
   if(token==='.')return null;
   if(drum)return token;
   const [notes,len='1.6']=token.split(':');
   return {notes:notes.split('+').map(midi),len:+len};
 });
}
const FIGHTS=['fight','mane','moth'];
export function moodOf(s){
 if(s.temple)return s.temple.mood??null;
 if(s.trial)return 'moth';
 if(s.foe)return s.foe.boss?'mane':'fight';
 if(s.soaring)return 'soar';
 if(s.film)return null;
 if(s.aboard)return 'sail';
 if(s.riding)return 'ride';
 return s.wild?'meadow':s.ice?'snow':s.z<8?'village':'coast';
}
// 싸움에는 바로 들어가고, 다른 곡으로는 잠깐 머문 뒤에 바꾼다. 경계를 오가도 곡이 끊기지 않는다.
export function conductor(){
 let now=null,next=null,wait=0;
 return {get mood(){return now},step(mood,dt){
   if(mood===now){next=now;wait=0;return null}
   if(mood!==next){next=mood;wait=0}
   wait+=dt;
   if(wait<(FIGHTS.includes(mood)?0:FIGHTS.includes(now)?.9:mood==='ride'||now==='ride'?.35:1.4))return null;
   const won=FIGHTS.includes(now)&&!FIGHTS.includes(mood)&&mood!==null;
   now=mood;wait=0;return {mood,won};
 }};
}
const LOUD={piano:.155,box:.056,bell:.062,flute:.066,pluck:.062,pad:.023,bass:.10,horn:.055};
// device(): 소리 장치가 열려 있으면 {ctx,mix}
export function score(device,random=Math.random){
 const lead=conductor(),parsed=new Map();let bus=null,at=0,step=0,phrase=null,last=-1,piece=null,quiet=0,room=null;
 const lines=ph=>{if(!parsed.has(ph))parsed.set(ph,Object.entries(ph).map(([k,v])=>[k,read(v,k==='drum')]));return parsed.get(ph)};
 function hall(ctx,mix){
   if(room?.ctx===ctx)return room;
   // 짧은 메아리 하나로 넓은 데서 울리는 느낌을 낸다.
   const out=ctx.createGain(),send=ctx.createGain(),delay=ctx.createDelay(1),back=ctx.createGain(),soft=ctx.createBiquadFilter();
   delay.delayTime.value=.31;back.gain.value=.36;send.gain.value=.34;soft.type='lowpass';soft.frequency.value=2100;
   out.connect(mix);out.connect(send).connect(delay).connect(soft).connect(mix);soft.connect(back).connect(delay);
   return room={ctx,out};
 }
 function voice(ctx,to,kind,note,when,len){
   const hz=440*2**((note-69)/12),g=ctx.createGain(),loud=LOUD[kind],osc=(type,f,v,end)=>{
     const o=ctx.createOscillator(),a=ctx.createGain();o.type=type;o.frequency.value=f;a.gain.value=v;o.connect(a).connect(g);o.start(when);o.stop(when+end);
     return o;
   };
   g.connect(to);g.gain.setValueAtTime(.0001,when);
   if(kind==='pad'||kind==='flute'||kind==='horn'){
     const rise=kind==='pad'?.5:kind==='horn'?.08:.045,end=len+(kind==='pad'?1.1:.16);
     g.gain.linearRampToValueAtTime(loud,when+Math.min(rise,len*.5));g.gain.setValueAtTime(loud,when+Math.max(rise,len*.8));g.gain.linearRampToValueAtTime(.0001,when+end);
     if(kind==='flute'){osc('sine',hz,1,end);osc('triangle',hz*2,.13,end)}
     else if(kind==='pad'){osc('triangle',hz,1,end);osc('triangle',hz*1.004,.8,end)}
     else{osc('triangle',hz,1,end);osc('square',hz,.12,end)}
     return;
   }
   const fade={piano:2.4,box:1.3,bell:3.2,pluck:.62,bass:.34}[kind];
   g.gain.linearRampToValueAtTime(loud*(kind==='bass'?1:.85+.3*random()),when+.006);g.gain.exponentialRampToValueAtTime(.0001,when+fade);
   if(kind==='piano'){osc('triangle',hz,.75,fade);osc('sine',hz*2,.22,fade*.5);osc('sine',hz*3,.07,.4)}
   else if(kind==='bell'){osc('sine',hz,1,fade);osc('sine',hz*2.76,.22,fade*.35)}
   else if(kind==='box'){osc('sine',hz,1,fade);osc('sine',hz*4,.16,.3)}
   else osc('triangle',hz,1,fade);
 }
 function hit(ctx,to,kind,when){
   const o=ctx.createOscillator(),g=ctx.createGain(),[from,end,len,loud]={k:[128,42,.26,.21],s:[214,120,.14,.075],h:[5200,4100,.045,.010]}[kind];
   o.type=kind==='h'?'square':'sine';o.frequency.setValueAtTime(from,when);o.frequency.exponentialRampToValueAtTime(end,when+len);
   g.gain.setValueAtTime(loud,when);g.gain.exponentialRampToValueAtTime(.0001,when+len);o.connect(g).connect(to);o.start(when);o.stop(when+len);
 }
 const pick=()=>{
   if(piece.order)return last=(last+1)%piece.phrases.length;
   let n=random()*piece.phrases.length|0;if(n===last)n=(n+1)%piece.phrases.length;return last=n;
 };
 return {
   on:true,get mood(){return lead.mood},
   update(mood,dt){
     const d=device();if(!d||!this.on||d.ctx.state!=='running'){if(bus){bus.gain.setTargetAtTime(0,bus.context.currentTime,.1);bus=null;piece=null}return}
     const {ctx,mix}=d,change=lead.step(mood,dt);
     if(change||!bus){
       const {out}=hall(ctx,mix);
       if(bus)bus.gain.setTargetAtTime(0,ctx.currentTime,FIGHTS.includes(lead.mood)?.12:.45);
       bus=ctx.createGain();bus.gain.value=1;bus.connect(out);
       piece=PIECES[lead.mood]??null;last=-1;step=0;at=ctx.currentTime+.08;
       phrase=change?.won?CADENCE:null;quiet=phrase||!piece?0:piece.order?0:piece.bar;
     }
     if(!piece)return;
     const tick=30/piece.bpm;
     if(at<ctx.currentTime)at=ctx.currentTime+.06; // 수첩을 열었다 닫으면 그 자리에서 잇는다
     while(at<ctx.currentTime+.24){
       if(quiet>0)quiet--;
       else{
         phrase??=piece.phrases[pick()];
         const tracks=lines(phrase);
         for(const [kind,line] of tracks){
           const n=line[step];if(!n)continue;
           if(kind==='drum')hit(ctx,bus,n,at);else for(const note of n.notes)voice(ctx,bus,kind,note,at,n.len*tick);
         }
         if(++step>=Math.max(...tracks.map(t=>t[1].length))){
           step=0;phrase=null;const [lo,hi]=piece.rest;quiet=piece.bar*(lo+Math.floor(random()*(hi-lo+1)));
         }
       }
       at+=tick;
     }
   }
 };
}
