// Each line is one sequence of safe positions. Fire targets the position
// held at the start of each cast. Time echoes an earlier path in reverse.
export const forms={
 balance:{name:'균형',move:'저울의 추',hint:'가벼운 쪽으로 건너가요',ink:0xffb94d,casts:[[[0]],[[2],[0]],[[2],[0],[1]]]},
 shadow:{name:'그림자',move:'월식',hint:'달빛이 남은 발판을 찾아요',ink:0xc1a4ff,casts:[[[0,2]],[[1]],[[0,2],[1]]]},
 sift:{name:'분리',move:'수정 소나기',hint:'결정 사이의 빈틈으로',ink:0x80e89d,casts:[[[1]],[[0],[2]],[[1],[2],[0]]]},
 water:{name:'물',move:'거센 물결',hint:'파도를 따라 옆으로',ink:0x54dfff,casts:[[[0,1],[0]],[[1],[2]],[[2],[1],[0]]]},
 fire:{name:'불꽃',move:'추적 불씨',hint:'불씨가 찍힌 곳을 떠나요',ink:0xff6633,casts:[['mark'],['mark','mark'],['mark','mark','mark']]},
 strata:{name:'시간',move:'되감기',hint:'지나온 길을 거꾸로',ink:0xe394ff,casts:[[[2],[1]],[[1],[2]],[[0],[1],[2],[1],[0]]]}
};
export function encounter(id){
 const s={id,hearts:3,hits:0,lane:1,x:1,hold:0,steer:0,turn:0,elapsed:0,grace:0};
 warn(s);return s;
}
function set(s,phase,time){
 s.phase=phase;s.left=s.span=time;
}
function warn(s){
 const pattern=forms[s.id].casts[s.hits][s.turn];
 s.safe=pattern==='mark'?[0,1,2].filter(i=>i!==s.lane):pattern;
 set(s,'warn',s.turn===0?2.25:s.id==='strata'?1.28:1.4);
}
export function advance(s,dt,x,action){
 s.elapsed+=dt;s.left-=dt;s.hold-=dt;s.grace-=dt;
 if(s.phase==='free')return;
 if(s.phase==='lost'){
   if(action)Object.assign(s,encounter(s.id));
   return;
 }
 const dir=Math.abs(x)>.32?Math.sign(x):0;
 if(dir&&(s.hold<=0||s.steer!==dir)){
   s.lane=Math.min(2,Math.max(0,s.lane+dir));s.hold=.34;
 }
 s.steer=dir;
 s.x+=Math.sign(s.lane-s.x)*Math.min(Math.abs(s.lane-s.x),dt*6.8);
 if(s.phase==='open'&&action){
   s.hits++;set(s,'strike',.64);return 'strike';
 }
 if(s.left>0)return;
 if(s.phase==='warn'){
   // The millisecond a player changes lanes belongs to the dodge.
   if(!s.safe.includes(s.lane)&&s.grace<=0){
     s.grace=1.2;s.hearts--;
     set(s,s.hearts?'hurt':'lost',.54);return 'hurt';
   }
   set(s,'evade',.36);return 'evade';
 }
 if(s.phase==='hurt'||s.phase==='evade'){
   if(++s.turn<forms[s.id].casts[s.hits].length)warn(s);
   else set(s,'open',2.2);
 }else if(s.phase==='strike'&&s.hits===3){
   set(s,'free',1.3);return 'free';
 }else{
   s.turn=0;warn(s);
 }
}
