import {HIGH} from './crown.js';
import {flightTime} from './arsenal.js';

// Project geographic north or south onto the player's current controls.
// The camera is free. "Back" is no longer south after a quarter turn.
const arrows=['↑','↗','→','↘','↓','↙','←','↖'];
const keys=['W','W+D','D','S+D','S','S+A','A','W+A'];
function direction(yaw,heading,touch,pad){
 const step=Math.round((heading-yaw)*4/Math.PI);
 const i=(step%8+8)%8;
 return pad?'스틱'+arrows[i]:touch?arrows[i]:keys[i];
}
export function wallKey(yaw,north,touch,pad){
 return direction(yaw,north?0:Math.PI,touch,pad)+(pad?' + LB':touch?' + 눈벽':' + Q');
}

// Only in the dedicated practice. Reuse the existing tell and control areas.
// Keep live warnings, release timing and the actual hit / dodge clocks intact.
export function moonLesson(a,p,g,yaw,touch,pad,small,plunge){
 const e=a.queen,arm=a.arm;
 const press=(key,word)=>touch?word:key;
 const hint=(button,line)=>({button,line});
 const wall=north=>wallKey(yaw,north,touch,pad);
 if(a.hurt||a.dive||a.slip||a.riposte)return;
 if(e.storm){
   if(g.lee(p.x,p.z,p.y))return hint('','바람이 닿지 않는다');
   if(!p.grounded||e.mode==='wind')return;
   // Casting the shield-break turns the pilot towards the moth. If the
   // current footprint works, a single tap avoids running past the wall.
   const breath=small?'들이쉰다 · ':'숨을 들이쉰다 · ';
   if(g.willCover(p,a.wallSite))return hint('frost',breath+(pad?'LB':press('Q','눈벽'))+' 한 번');
   const site=g.aim({...p,face:Math.PI});
   if(!site||site.melt)return hint('',breath+(small?'뒤로!':'뒤로 한 걸음'));
   return hint('frost',breath+wall(true));
 }
 if(arm.holding==='spell'||a.shot)return;
 if(plunge)return hint('strike',small?'낙하 베기!':'내려앉았다 · '+press('J ','')+'낙하 베기');
 if(e.shield){
   const d=Math.hypot(p.x-e.x,p.z-e.z);
   if(e.mode==='wind'){
     // The shield breaks on contact. Stop suggesting a cast once the
     // remaining flight and a short button tap would miss the interrupt.
     if(!a.spell&&!a.dash&&!a.swing&&!a.cast&&e.timer>flightTime(d,true)+.28)
       return hint('spell','별똥별 · '+press('I','마법')+(small?'!':'로 차단!'));
     return;
   }
   if(a.spell>0){
     if(d>=4.65)return hint('','보랏빛 막 · 마법 준비 중');
     const away=direction(yaw,Math.atan2(p.x-e.x,e.z-p.z),touch,pad);
     return hint('',away+(small?' · 5m까지':' · 5m까지 물러나기'));
   }
   return hint('spell','보랏빛 막 · '+press('I','마법')+' 한 번');
 }
 if(e.mode==='wind'&&(!e.air||p.y<HIGH))return;
 if(!e.air){
   if(!p.grounded||e.mode!=='rest'||a.swing)return;
   if(Math.hypot(p.x-e.x,p.z-e.z)>3.55)return hint('','내려앉았다 · 다가가기');
   if(a.zeal>=1)return hint('art','빈틈 · '+press('U ','')+'필살기!');
   return hint('strike',a.beat?'지금 한 번 더!':'빈틈 · '+press('J ','')+'연속 베기');
 }
 if(p.y>=HIGH){
   if(arm.starlit(e)&&a.spell<=0)return hint('spell','별무늬 · '+press('I','마법')+' 꾹');
   if(arm.rounds&&e.feathers===2)return hint('gun',
     (e.facets?'금 '+e.facets+'/3':'눈높이')+' · '+press('G','별총')+' 꾹');
   if(!arm.rounds&&a.spell<=0)return hint('spell','눈높이 · '+press('I','마법')+' 꾹');
   return;
 }
 if(!p.grounded)return;
 const lift=g.at(p.x,p.z,p.y).lift;
 if(lift>.22)return hint('leap','오르는 바람 · '+press('Space','점프'));
 if(g.lee(p.x,p.z,p.y))return hint('','벽 옆으로 이동');
 if(g.canRise(p))return hint('','벽 앞에서 바람 기다리기');
 // If the player missed the approach, they cannot run into a sustained
 // wingbeat. The last row of the clearing is still in range of a dive.
 const distance=Math.hypot(p.x-e.x,p.z-e.z);
 const pushed=a.blowing&&e.mode==='gust'&&distance<=11.35;
 if(distance>5.65&&!pushed)return hint('','머리 위 보석 · 5m까지 접근');
 const site=g.aim({...p,face:0});
 if(!site||site.melt)return hint('','옆으로 한 걸음');
 return hint('frost',wall(false)+(small?' · 상승':touch?' · 발판 만들기':' · 뒤에 눈벽'));
}

// A short cue in the existing meter. Completed lessons retire, but a new
// shield can still react to a deflected blow. Never draw over a dodge tell.
export function storyCoach(){
 let blocked=false,crashed=false,airborne=false,sheltered=false;
 return {
   event(type,e){
     if(type==='crash'&&e?.id===2)crashed=true;
     if(!e?.royal)return;
     if(type==='deflect'&&e.shield)blocked=true;
     if(type==='break'||type==='victory'||type==='veil')blocked=false;
     if(type==='fall')airborne=true;
   },
   read(a,p,g,yaw,touch,pad,small,priority){
     const e=a.foe;
     if(!e||!a.hp||priority||a.hurt||a.dive||a.slip||a.riposte||a.dash||a.shot||a.arm.holding||a.cast||a.swing)return;
     const key=(id,title)=>touch?title:id+' '+title;
     if(!e.royal){
       if(e.id!==2||!e.armor||crashed||!p.grounded)return;
       if(e.mode==='wind'){
         if(!e.lane||a.wall!=='ready'||!a.wallSite||e.timer<.39)return;
         return {button:'frost',line:small?'돌진 앞에 '+key('Q','눈벽'):'돌진선 위에 '+key('Q','눈벽')+' 한 번'};
       }
       if(e.mode==='rush'||e.mode==='rest')return;
       return {button:'',line:'돌진선에 눈벽을 세워요'};
     }
     if(e.mode==='wind')return;
     if(e.shield){
       if(!blocked)return;
       if(a.spell>0)return {button:'',line:'보랏빛 막 · 마법 회복 중'};
       return {button:'spell',line:'보랏빛 막 · '+key('I','마법')+' 한 번'};
     }
     if(e.storm){
       if(g.lee(p.x,p.z,p.y)){sheltered=true;return}
       if(!sheltered)return moonLesson(a,p,g,yaw,touch,pad,small,false);
       return;
     }
     if(!e.air||airborne)return;
     if(p.y>=HIGH){
       if(a.arm.rounds&&(e.facets||a.bow>0)){
         const left=3-(e.facets||0);
         if(a.arm.rounds>=left)return {button:'gun',line:'공중 결정 · '+key('G','별총')+' '+left+'발'};
       }
       if(!a.bow)return {button:'bow',line:'눈높이 · '+key('L',small?'활':'별화살')+' 한 번'};
       return;
     }
     const cue=moonLesson(a,p,g,yaw,touch,pad,small,false);
     if(cue?.button==='leap')return {button:'leap',line:'오르는 바람 · '+key('Space','점프')};
     return cue;
   }
 };
}
