// Persistent facts only. A first voyage is committed when the shot ends.
export function restore(data={}){
 const met=data.met===true,open=met&&data.open===true,fixed=met&&data.fixed===true;
 return {met,open,fixed,leaked:met&&(open&&!fixed||data.leaked===true),sent:open&&fixed&&data.sent===true};
}
export const running=m=>m.open&&m.fixed;
export function operate(m,station){
 if(station==='yeoul'&&!m.met){m.met=true;return 'meet'}
 if(!m.met)return null;
 if(station==='lift')return 'ride';
 if(running(m)){
   if(station==='finish'){m.sent=true;return 'sent'}
   if(station==='captain')return 'sail';
   return station==='ice'?'locked':null;
 }
 if(station==='ice'){
   m.open=!m.open;
   if(!m.open)return 'freeze';
   if(m.fixed)return 'flow';
   m.leaked=true;return 'leak';
 }
 if(station==='patch'){
   if(m.open)return 'wet';
   if(m.fixed)return null;
   m.fixed=true;return 'fit';
 }
 return null;
}
export function goal(m,up){
 if(!m.met)return 'yeoul';
 if(running(m))return up?'lift':'captain';
 if(!up)return 'lift';
 return m.leaked&&!m.open&&!m.fixed?'patch':'ice';
}
// 목표창은 무엇을 이룰지만 말한다. 얼리고 고치고 녹이는 차례는 물길을 보고 알아낸다.
export const errand=m=>!m.met?'여울 만나기':running(m)?'모래 선장 만나기':'물레를 다시 돌리기';
export const spots={
 yeoul:[7,.85],lift:[3.65,-6.25],patch:[4.2,-10.6],ice:[4.2,-15.45],captain:[4.65,4.1]
};
export function nearby(m,up,p){
 if(!p.grounded||p.swim)return;
 const list=up?['lift','ice','patch']:!m.met?['yeoul']:running(m)?['captain','lift']:['lift'];
 let best,dist=Infinity;
 for(const key of list){
   if(key==='patch'&&m.fixed)continue;
   const [x,z]=spots[key],d=Math.hypot(p.x-x,p.z-z);
   if(d<dist&&d<({yeoul:3.45,captain:3.1,lift:2,patch:2.1,ice:2.1})[key]){
     best=key;dist=d;
   }
 }
 return best;
}
export function labels(m,up){
 return {yeoul:'여울과 이야기',lift:up?'선착장으로 내려가기':'수로로 올라가기',
   ice:running(m)?'수문 살펴보기':m.open?'다시 얼리기':'얼음 녹이기',
   patch:m.open?'홈통 살펴보기':'홈통 끼우기',captain:m.sent?'출항 다시 보기':'모래 선장과 출항'};
}
export function record(m){
 if(m.sent)return '종이 한 번 울렸다. 배를 끌어올린 건 물레축에 감긴 밧줄이었다. 모래 선장에게 가면 첫 출항을 다시 볼 수 있다.';
 if(running(m))return '물이 날개를 밀고, 축에 달린 감개가 돌아간다. 선착장으로 내려가 모래 선장에게 출항을 부탁하자.';
 if(m.fixed)return '홈통의 걸쇠가 딸깍 잠겼다. 물길은 이어졌는데 물이 없다.';
 if(m.open)return '물이 홈통 틈으로 쏟아진다. 물살이 세서 손을 댈 수가 없다. 물이 잠깐만 멎어 준다면.';
 if(m.leaked)return '얼음이 물을 막고 있다. 물이 새던 자리에 홈통 한 조각이 비스듬히 걸려 있다.';
 return '여울과 날개를 밀어 보니 축은 잘 돌아간다. 물레 왼쪽 노란 승강기를 타고 올라가 보자. 빌린 팔찌로 물을 얼리거나 녹일 수 있다.';
}
