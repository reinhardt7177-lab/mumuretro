import {pacer} from './pace.js';

const grades=[2200000,1400000,900000,560000];
const key='mumuplanet.display.v2';
const descriptions={
 auto:'움직임에 맞춰 화질을 조절해요. 여유가 생기면 다시 선명해져요.',
 detail:'멀리 있는 풍경과 작은 무늬를 더 선명하게 그려요. 느려지면 자동으로 바꿔 보세요.',
 speed:'반사와 그림자를 덜 자주 그려요. 움직일 때 끊긴다면 이쪽을 골라 보세요.'
};

// Pick a resolution by actual pixel area. After a downgrade allow a slow
// recovery, with a longer interval if a step up had to be undone.
export function displayScale(){
 let mode,sample,grade,stable,interval;
 function select(choice){
   mode=Object.hasOwn(descriptions,choice)?choice:'auto';
   grade=0;sample=pacer();stable=0;interval=14;
 }
 function ratio(w,h,dpr,g=grade){
   const area=Math.max(w*h,1);
   if(mode==='detail')return Math.min(Math.max(1.5,dpr),2,Math.sqrt(3800000/area));
   if(mode==='speed')return Math.min(dpr,1.15,Math.sqrt(900000/area));
   return Math.min(dpr,1.65,Math.sqrt(grades[g]/area));
 }
 function feed(seconds,w,h,dpr){
   if(mode!=='auto')return false;
   const change=sample.feed(seconds);
   if(change){
     stable=0;
     if(change!=='blur'||grade===grades.length-1)return false;
     const was=ratio(w,h,dpr);
     let next=grade+1;
     while(next<grades.length-1&&ratio(w,h,dpr,next)>was*.939)next++;
     if(ratio(w,h,dpr,next)>=was*.99)return false;
     grade=next;return true;
   }
   if(!sample.light)return false;
   if(seconds>.3){stable=0;return false}
   stable=Math.max(0,stable+(seconds<=.019?seconds:-seconds*4));
   if(stable<interval)return false;
   stable=0;interval=Math.min(75,interval*1.75);
   const was=ratio(w,h,dpr);
   if(grade){
     do grade--;while(grade&&ratio(w,h,dpr,grade-1)===ratio(w,h,dpr));
     sample=pacer();sample.light=true;
   }else sample=pacer();
   return was!==ratio(w,h,dpr);
 }
 select('auto');
 return {get light(){return mode==='speed'||sample.light},get mode(){return mode},select,feed,ratio};
}

export function bindDisplay(renderer,temporary,resize){
 const pace=displayScale(),setting=document.getElementById('resolution');
 if(!temporary)try{pace.select(localStorage.getItem(key))}catch{}
 const buttons=Array.from(setting.querySelectorAll('button'));
 function report(){
   const {width,height}=renderer.domElement;
   setting.querySelector('output').textContent=width+' × '+height;
   document.getElementById('qualityHint').textContent=descriptions[pace.mode];
   for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.detail===pace.mode));
 }
 for(const button of buttons)button.onclick=()=>{
   pace.select(button.dataset.detail);
   if(!temporary)try{localStorage.setItem(key,pace.mode)}catch{}
   resize();
 };
 return {pace,report};
}
