// Arena coordinates use world metres. The view, damage and test harness
// consume the same world-space warnings, including moving wave fronts.
export const forms={
 balance:{name:'균형',move:'저울추',hint:'추가 떨어질 쪽에서 벗어나세요',ink:0xffb94d},
 shadow:{name:'그림자',move:'월식',hint:'겹친 그림자 사이로 피하세요',ink:0xc1a4ff},
 sift:{name:'분리',move:'수정 소나기',hint:'결정 사이의 빈틈으로',ink:0x80e89d},
 water:{name:'물',move:'너울',hint:'파도의 열린 틈으로 이동하세요',ink:0x54dfff},
 fire:{name:'불꽃',move:'추적 불씨',hint:'잔불을 피해 계속 움직이세요',ink:0xff6633},
 strata:{name:'시간',move:'되감기',hint:'지나온 자리가 역순으로 터져요',ink:0xe394ff}
};
export const radius=7.65,seal=68,reach=3.15;
const {sin,cos,hypot,abs,min,max,PI}=Math;
const clamp=(x,a,b)=>max(a,min(b,x));
const ready=(s,phase,duration)=>{s.phase=phase;s.left=s.span=duration};
const disc=(x,z,r,start=0,end=.37)=>({type:'disc',x,z,r,start,end});
const bar=(x,z,a,w,len,start=0,end=.4)=>({type:'bar',x,z,a,w,len,start,end});
export function contains(h,x,z){
 const dx=x-h.x,dz=z-h.z;
 if(h.type==='bar')return abs(dx*cos(h.a)+dz*sin(h.a))<=h.len&&abs(dz*cos(h.a)-dx*sin(h.a))<=h.w;
 return hypot(dx,dz)<=h.r;
}
export function encounter(id){
 const s={id,x:0,z:4.15,bx:0,bz:-2.85,face:Math.PI,hearts:5,hits:0,hp:seal,turn:0,
  elapsed:0,freeze:0,grace:0,dash:0,cool:0,vx:0,vz:0,dx:0,dz:0,moving:false,landed:true,
  history:[],sample:0,zones:[],embers:[],shots:[],art:'sword',rounds:3,reload:0,
  firing:false,release:false,spellWait:0,cut:0,trigger:0,charging:false,charge:0,marks:0,markTime:0,empowered:0,combo:0,chain:0,
  contact:null,damage:0,attack:0,lock:0,buffer:0,impact:0,hurt:0,focus:false,breaker:false,echo:0,feedback:'',notice:0};
 warn(s);return s;
}
function warn(s){
 const {x,z,id,turn,hits:k,bx,bz}=s;
 const side=turn%2?1:-1;
 const a=Math.atan2(z-bz,x-bx);
 const list=s.zones=[];
 s.breaker=false;
 let duration=.46;
 s.evaded=false;
 switch(id){
   case 'balance':{
     // The occupied half of the dial sinks, then a weight hits the other half.
     const axis=turn%2?Math.PI/2:0;
     const sign=(turn%2?z:x)>=0?1:-1;
     list.push(bar(cos(axis)*sign*4,sin(axis)*sign*4,axis+PI/2,4.47,9));
     if(k)list.push(disc(-sign*cos(axis)*3,-sign*sin(axis)*3,2.35,.55,1));
     duration=k?1.05:.46;break;
   }
   case 'shadow':
     list.push(bar(x,z,a,1.1,16),bar(x,z,a+PI/2,.91,15,.18,.6));
     if(k)list.push(bar(x,z,a+side*PI/4,.82,15,.57,.91));
     duration=k?.96:.65;break;
   case 'sift':{
     // A crystal lands at the player's feet, then the surrounding rosette.
     list.push(disc(x,z,1.91));
     for(let i=0;i<5+k;i++){
       const theta=i*2*PI/(5+k)+turn*1.2;
       list.push(disc(x+3.52*cos(theta),z+3.52*sin(theta),1.36,.3+i*.066,.67+i*.066));
     }
     duration=1.18;break;
   }
   case 'water':{
     // Split tide with a real, traversable gap. Alternate axes on each pass.
     const across=turn%2===0;
     const gap=clamp((across?x:z)>0?-2.35:2.35,-4,4);
     const width=1.98-k*.23;
     duration=2.08-k*.16;
     for(const sign of [-1,1]){
       const mid=(gap+sign*(width+9))*.5;
       const h=bar(across?mid:0,across?0:mid,across?0:PI/2,.69,abs(sign*9-gap)*.5-width*.5,0,duration);
       h.flow=across?'z':'x';h.sign=side;h[h.flow]=-side*7.95;
       list.push(h);
     }
     break;
   }
   case 'fire':
     list.push(disc(x,z,2.27));
     if(k)list.push(disc(clamp(x+s.vx*.52,-7,7),clamp(z+s.vz*.52,-7,7),1.86,.28,.7));
     duration=k?.76:.49;break;
   case 'strata':
     for(let i=0;i<4+k;i++){
       const past=s.history.at(-1-i*4)??s;
       list.push(disc(past.x,past.z,1.78,i*.21,i*.21+.34));
     }
     duration=1.08+k*.21;break;
 }
 s.duration=duration;
 ready(s,'warn',turn===0?2.35:(id==='fire'?1.14:id==='water'?1.24:1.54)-k*.115);
}
function message(s,text){s.feedback=text;s.notice=.76}
function hit(s,art,power,events){
 const boosted=s.empowered>0;
 const link=art!=='gun'&&s.marks===3;
 if(art==='gun'){s.marks=min(3,s.marks+1);s.markTime=4}
 if(link){s.marks=0;message(s,'별무늬 폭발')}
 if(boosted){
   s.empowered=0;
   if(s.hearts<5){s.hearts++;message(s,'정밀 반격 · 생명 회복')}
   else message(s,'정밀 반격');
 }
 // The same three weapons have different uses in each court. Changes to
 // warnings take effect on both the painted surface and collision this tick.
 let bonus=0;
 if(s.id==='balance'&&art==='sword'&&s.combo===3&&s.phase==='warn'){
   s.breaker=true;bonus=5;message(s,'저울추 균열 · 긴 빈틈');
 }
 if(s.id==='shadow'&&art==='gun'&&s.marks===3&&!s.breaker&&s.phase==='warn'){
   s.zones.splice(1);s.breaker=true;message(s,'달빛 표식 · 분신 해제');
 }
 if(s.id==='sift'&&art==='spell'&&power>=8&&s.phase==='warn'){
   bonus=Math.floor(s.zones.length/2);
   s.zones=s.zones.filter((h,i)=>i%2===0);
   message(s,'수정 파쇄 · 파편 반사');
 }
 if(s.id==='water'&&boosted){
   s.cool=s.spellWait=s.reload=0;s.rounds=3;
   message(s,'역류 · 마법과 탄환 회복');
 }
 if(s.id==='fire'&&art==='spell'&&s.embers.length){
   bonus=s.embers.length*3;s.embers.length=0;message(s,'잔불 흡수');
 }
 if(s.id==='strata'&&link&&s.phase==='warn'){
   s.left+=.85;s.span+=.85;s.echo=.85;message(s,'시간 지연');
 }
 const damage=power+bonus+(link?6:0)+(boosted?5:0)+(s.phase==='open'?1:0);
 s.hp=max(0,s.hp-damage);
 s.impact=.19;s.contact=art;s.damage=damage;
 s.focus=boosted||link||power>=6;
 s.freeze=s.focus?.069:art==='gun'?.012:.037;
 events.push('hit');
 if(!s.hp){
   s.hits++;s.landed=false;s.zones=[];s.embers=[];s.shots=[];
   s.marks=0;s.charging=s.release=s.firing=false;s.charge=s.buffer=s.trigger=0;
   ready(s,'strike',.63);
 }
}
function move(s,dt,input,events){
 const x=-(input.x||0),z=-(input.y||0),len=hypot(x,z);
 const dx=s.bx-s.x,dz=s.bz-s.z,r=hypot(dx,dz)||1;
 s.face=Math.atan2(dx,dz);
 if(input.dodge&&!s.cool){
   s.dx=len>.15?x/len:dz/r;s.dz=len>.15?z/len:-dx/r;
   s.cool=.79;s.dash=.245;s.charging=false;s.charge=0;
   events.push('dash');
 }
 const speed=s.charging?4.5:input.run?7.4:6.45;
 s.vx=s.dash?s.dx*16:x*speed/max(1,len);
 s.vz=s.dash?s.dz*16:z*speed/max(1,len);
 s.moving=len>.08;
 s.x+=s.vx*dt;s.z+=s.vz*dt;
 const gap=hypot(s.x-s.bx,s.z-s.bz);
 if(gap<1.36){s.x=s.bx-dx/r*1.36;s.z=s.bz-dz/r*1.36}
 const edge=max(1,hypot(s.x,s.z)/radius);
 s.x/=edge;s.z/=edge;
 if((s.sample-=dt)<=0){
   s.sample+=.1;
   if(s.history.length===24)s.history.shift();
   s.history.push({x:s.x,z:s.z});
 }
}
function weapons(s,dt,input,events){
 const dx=s.bx-s.x,dz=s.bz-s.z,d=hypot(dx,dz)||1;
 if(input.strike)s.buffer=.19;
 if(input.spell&&!s.spellWait&&!s.dash){s.charging=true;s.release=false;s.charge=0;s.firing=false}
 if(s.charging)s.charge=min(1,s.charge+dt/.78);
 if(input.gun){s.charging=false;s.charge=0;s.firing=!input.gunUp;s.trigger=.16}
 if(input.gunUp)s.firing=false;
 if(input.spellUp&&s.charging)s.release=true;
 if(!s.lock&&!s.dash){
   if(s.buffer){
     s.art='sword';s.attack=.34;s.combo=s.chain?s.combo%3+1:1;s.chain=.88;
     s.buffer=0;s.lock=s.combo===3?.48:.31;s.charging=false;s.charge=0;
     const step=d<reach+.6?min(max(0,d-1.48),.53):0;
     s.x+=dx/d*step;s.z+=dz/d*step;s.cut=.11;
     events.push('swish');
   }else if(s.charging&&(s.release||s.charge===1)){
     s.release=s.charging=false;s.spellWait=2.65;s.lock=.34;s.art='spell';s.attack=.38;
     s.shots.push({x:s.x,z:s.z,t:0,life:.11+d/22,art:'spell',power:4+Math.round(s.charge*6)});
     s.charge=0;events.push('spell');
   }else if(s.rounds&&(s.firing||s.trigger)){
     s.art='gun';s.trigger=0;s.attack=.19;s.lock=.215;s.rounds--;
     if(!s.rounds){s.reload=1.26;s.firing=false}
     s.shots.push({x:s.x,z:s.z,t:0,life:.038+d/47,art:'gun',power:2});
     events.push('pistol');
   }
 }
 if(s.cut>0&&(s.cut-=dt)<=0){
   if(hypot(s.x-s.bx,s.z-s.bz)<=reach)hit(s,'sword',[0,4,5,8][s.combo],events);
   else message(s,'조금 더 가까이');
 }
 for(let i=s.shots.length-1;i>=0;i--){
   const shot=s.shots[i];
   if((shot.t+=dt)<shot.life)continue;
   s.shots.splice(i,1);hit(s,shot.art,shot.power,events);
   if(s.phase==='strike')break;
 }
}
function resolve(s,events){
 const elapsed=s.phase==='active'?s.span-s.left:-1;
 let danger=null;
 for(const h of s.zones){
   if(h.flow)h[h.flow]=h.sign*7.95*(2*elapsed/h.end-1);
   if(elapsed>=h.start&&elapsed<=h.end&&contains(h,s.x,s.z))danger=h;
 }
 danger??=s.embers.find(h=>contains(h,s.x,s.z));
 if(!danger||s.grace)return;
 if(s.dash){
   if(s.dash>.055&&!s.evaded){
     s.evaded=true;s.empowered=2.65;s.freeze=.05;s.grace=.35;
     events.push('perfect');message(s,'정밀 회피 · 반격!');
   }
   return;
 }
 s.hearts--;s.hurt=.42;s.grace=1.1;s.charging=false;s.charge=0;
 if(danger.flow){
   s[danger.flow]+=danger.sign*1.3;
   const r=max(1,hypot(s.x,s.z)/radius);s.x/=r;s.z/=r;
 }
 events.push('hurt');
 if(!s.hearts){ready(s,'lost',1);s.firing=false;s.shots=[]}
}
const timers=['cool','dash','grace','attack','lock','buffer','trigger','chain','markTime','hurt','notice','empowered','impact','spellWait','reload'];
export function advance(s,dt,input={}){
 const events=[];
 if(s.phase==='lost'){
   if(input.action)Object.assign(s,encounter(s.id));
   return events;
 }
 if(s.phase==='free'||s.phase==='strike'){
   s.left-=dt;s.elapsed+=dt;
   if(s.phase==='strike'){
     if(!s.landed&&s.left<=s.span*.51){s.landed=true;events.push('impact')}
     if(s.left<=0){
       if(s.hits===3){ready(s,'free',1.45);events.push('free')}
       else{s.hp=seal;s.turn++;s.freeze=0;s.impact=0;s.dash=s.attack=s.cut=0;warn(s)}
     }
   }
   return events;
 }
 if(input.cancel){s.firing=s.charging=s.release=false;s.charge=s.trigger=s.buffer=0;input={}}
 if(s.freeze>0){s.freeze=max(0,s.freeze-dt);dt*=.1}
 for(const k of timers)if(s[k])s[k]=max(0,s[k]-dt);
 if(!s.markTime)s.marks=0;
 if(!s.reload&&!s.rounds)s.rounds=3;
 s.elapsed+=dt;s.left-=dt;
 for(let i=s.embers.length-1;i>=0;i--)if((s.embers[i].end-=dt)<=0)s.embers.splice(i,1);
 move(s,dt,input,events);
 weapons(s,dt,input,events);
 if(s.phase==='strike')return events;
 if(s.echo>0)s.echo=max(0,s.echo-dt);
 if(s.phase==='open'&&!(s.id==='shadow'&&s.breaker)){
   const theta=(s.turn+1)*2.4;
   const f=1-Math.exp(-dt*3.35);
   s.bx+=((s.id==='shadow'?4.4:2.3)*sin(theta)-s.bx)*f;
   s.bz+=(-2.36+1.22*cos(theta)-s.bz)*f;
 }
 if(s.phase==='active'||s.embers.length)resolve(s,events);
 if(s.phase==='lost')return events;
 if(s.left<=0){
   if(s.phase==='warn')ready(s,'active',s.duration);
   else if(s.phase==='active'){
     if(s.id==='fire'){
       const h=s.zones[0];s.embers.push(disc(h.x,h.z,1.83,0,4.7));
     }
     s.zones=[];ready(s,'open',s.id==='balance'&&s.breaker?2.31:1.13);
   }else if(s.phase==='open'){s.turn++;warn(s)}
 }
 return events;
}
