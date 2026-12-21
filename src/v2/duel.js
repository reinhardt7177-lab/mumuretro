// The tell is locked in world space. Leaving it or dodging before impact
// avoids damage. All intervals are in simulation seconds, including hit stop.
const distance=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
const roster=[
 ['들꽃 방울이',-3.38,68,4],['개울 방울이',22,55,5],['서리갈기',3,-9,17]
];
function reset(e){
 Object.assign(e,{x:e.homeX,z:e.homeZ,hp:e.max,mode:'idle',timer:0,hurt:0,face:0,turn:0,
   pattern:0,second:false,split:0,impact:0});
}
export function duel(data={},emit=()=>{},patterns=null){
 const foes=roster.map(([name,homeX,homeZ,max],id)=>{
   const e={id,name,homeX,homeZ,max,boss:id===2,dead:data.cleared?.[id]===true};
   reset(e);return e;
 });
 const queen={id:3,boss:true,royal:true,name:'루미라',homeX:3,homeZ:-10,max:40};
 reset(queen);
 let pendingStrike=null,followUp=null;
 const a={foes,queen,patterns,trial:false,crowned:data.crowned===true&&foes[2].dead,
   shot:null,spell:0,bow:0,art:'sword',cast:0,foe:null,hp:Number.isInteger(data.life)&&data.life>0&&data.life<=5?data.life:5,
   dash:0,guard:0,hurt:0,cool:0,swing:0,chain:0,combo:0,dx:0,dz:0,angle:0,
   get won(){return foes[2].dead},
   save(){return {life:a.hp,cleared:foes.map(e=>e.dead),crowned:a.crowned}},
   summon(){
     if(!a.won||a.trial)return false;
     a.recover();
     Object.assign(queen,{y:1.5,phase:1,air:true,shield:false,feathers:2,mode:'hover',timer:1.8,storm:false,impact:0});
     a.trial=true;a.foe=queen;emit('awaken',queen);return true;
   },
   recover(){
     pendingStrike=followUp=null;
     a.hp=5; a.guard=1.4;a.hurt=a.dash=a.cool=a.swing=a.chain=0;
     a.foe=null;foes.forEach(reset);reset(queen);queen.storm=queen.shield=queen.dead=false;
     a.trial=false;a.shot=null;a.bow=a.spell=a.cast=0;a.art='sword';
   },
   dodge(p,x,z){
     if(!a.foe||a.hp<1||a.cool>0||!p.grounded||p.swim)return false;
     const d=Math.hypot(x,z);
     a.dx=d>.12?x/d:Math.cos(p.face);
     a.dz=d>.12?z/d:-Math.sin(p.face);
     pendingStrike=followUp=null;
     a.dash=.26;a.guard=Math.max(a.guard,.41);a.cool=.78;a.swing=0;
     a.hurt=Math.min(a.hurt,a.dash);
     emit('dash',a.foe);return true;
   },
   attack(p,art='sword'){
     const e=a.foe;
     if(!e||!p.grounded||p.swim||!a.hp||a.dash>0)return false;
     const remaining=Math.max(a.cast,a.swing);
     if(remaining>0){
       // Accept one deliberate input in the last 100 ms of recovery.
       if(remaining>.1||followUp)return false;
       if(art!=='sword'&&(a[art]>remaining||a.shot&&a.shot.duration-a.shot.t>remaining))return false;
       followUp={art,e};
       return true;
     }
     const d=distance(e,p);
     if(art==='spell'||art==='bow'){
       if(a[art]>0||a.shot)return false;
       const magic=art==='spell';
       a.angle=p.face=Math.atan2(e.x-p.x,e.z-p.z);
       a.art=art;a.cast=.36;a.chain=0;a[art]=magic?4.5:.55;
       a.shot={art,x:p.x,y:p.y+1.1,z:p.z,e,t:0,duration:Math.min(.5,.14+d/(magic?23:32))};
       emit(art,e);return true;
     }
     a.art='sword';
     a.combo=a.chain>0?a.combo%3+1:1;
     a.chain=.91;a.swing=a.combo===3?.51:.33;
     a.angle=p.face=Math.atan2(e.x-p.x,e.z-p.z);
     emit('swish',e);
     // Counters still interrupt immediately. Ordinary hits land when the
     // sweep passes its midpoint, before the follow-through.
     if(e.mode==='wind'&&e.timer<.24&&inReach(p,e))damage(e,'sword',true);
     else pendingStrike={e,contact:a.swing*.64};
     return true;
   },
   update(p,ice,dt,ground,blocked){
     if(!a.hp)return;
     for(const k of ['dash','guard','hurt','cool','swing','chain','spell','bow','cast'])a[k]=Math.max(0,a[k]-dt);
     // A projectile only belongs to the encounter in which it was cast.
     a.foe=null;
     if(a.trial){
       a.foe=queen;
       queen.hurt=Math.max(0,queen.hurt-dt);
       queen.impact=Math.max(0,queen.impact-dt);
       queen.timer=Math.max(0,queen.timer-dt);
       queen.face=Math.atan2(p.x-queen.x,p.z-queen.z);
       if(queen.mode==='wind'&&queen.split&&!queen.second&&queen.timer<=queen.split){
         if(!a.guard&&inside(queen,p))receive(p,queen);
         queen.second=true;emit('bloom',queen);
       }
       if(!queen.timer)cycle(p);
     }
     for(const e of foes){
       if(e.boss!==ice)continue;
       e.timer=Math.max(0,e.timer-dt);e.hurt=Math.max(0,e.hurt-dt);
       e.impact=Math.max(0,e.impact-dt);
       if(e.dead)continue;
       e.y=ground(e.x,e.z);
       const d=distance(e,p),base=Math.hypot(p.x-e.homeX,p.z-e.homeZ);
       const safe=ice?(p.z>1.1||p.z< -18||Math.abs(p.x)>9.6||Math.hypot(p.x+5,p.z+2)<3.2):
         (p.z<46||p.z>78||p.swim);
       if(safe||base>(e.boss?12:8.8)){
         if(e.mode!=='idle')reset(e);
         continue;
       }
       if(e.mode==='idle'&&d>(e.boss?10:6.8))continue;
       a.foe=e;
       if(e.mode==='wind'){
         if(!e.timer){
           if(!a.guard&&inside(e,p)&&p.y<e.y+1.14){
             receive(p,e);
           }
           e.impact=.66;e.mode='rest';e.timer=e.boss?.96:1.32;emit('impact',e);
         }
         continue;
       }
       if(e.mode==='rest'&&e.timer>0)continue;
       e.mode='chase';e.face=Math.atan2(p.x-e.x,p.z-e.z);
       if(d<=(e.boss?3.57:2.37)){
         e.turn++;
         e.radial=e.boss&&e.turn%2===0;
         if(a.patterns){begin(e,p);continue}
         e.mark=e.radial?{x:e.x,z:e.z}:{x:p.x,z:p.z};
         e.radius=e.radial?4.22:e.boss?1.91:1.47;
         e.mode='wind';e.timer=e.delay=e.boss&&e.hp<9?.73:.94;
         emit('tell',e);continue;
       }
       const stride=dt*(e.boss?3.18:2.52);
       const x=e.x+Math.sin(e.face)*stride,z=e.z+Math.cos(e.face)*stride;
       if(!blocked(x,z,e.y)&&ground(x,z)>0){e.x=x;e.z=z}
     }
     if(pendingStrike){
       const {e,contact}=pendingStrike;
       if(!a.hp||a.foe!==e||!p.grounded||p.swim)pendingStrike=null;
       else if(a.swing<=contact){
         pendingStrike=null;
         if(inReach(p,e))damage(e,'sword');
       }
     }
     if(a.shot){
       const shot=a.shot;
       if(!a.hp||shot.e!==a.foe)a.shot=null;
       else if((shot.t+=dt)>=shot.duration){
         a.shot=null;damage(shot.e,shot.art);
       }
     }
     if(followUp){
       if(!a.hp||a.foe!==followUp.e||!p.grounded||p.swim)followUp=null;
       else if(!a.cast&&!a.swing){
         const {art}=followUp;followUp=null;
         a.attack(p,art);
       }
     }
   }
 };
 function begin(e,p){
   a.patterns.start(e,p);
   e.mode='wind';emit(e.split?'aurora':'tell',e);
 }
 function inside(e,p){
   return e.pattern?a.patterns.contains(e,p):distance(p,e.mark)<e.radius;
 }
 function cancel(e){
   e.pattern=e.split=e.impact=0;e.second=false;
 }
 function inReach(p,e){
   return distance(e,p)<=(a.combo===3?4.35:3.7)&&Math.abs(p.y-e.y)<=1.86;
 }
 function receive(p,e){
   const x=p.x-e.x,z=p.z-e.z,d=Math.hypot(x,z);
   a.dx=d>.01?x/d:-Math.sin(p.face);
   a.dz=d>.01?z/d:-Math.cos(p.face);
   a.hp--;a.hurt=.4;a.guard=1.03;emit('hurt',e);
 }
 function damage(e,art,parry=false){
   const magic=art==='spell',blade=art==='sword';
   let amount=magic?4:blade?(a.combo===3?3:1)+(parry||e.mode==='rest'?1:0):2;
   if(e.royal){
     if(e.shield){
       if(!magic){emit('deflect',e);return}
       cancel(e);e.shield=false;e.mode='hover';e.storm=true;e.timer=.36;emit('break',e);
     }else if(e.air){
       if(art!=='bow'){emit('deflect',e);return}
       if(--e.feathers===0){
         cancel(e);e.air=false;e.mode='rest';e.timer=e.phase===1?3.8:2.8;emit('fall',e);
       }
     }else if(e.storm){emit('deflect',e);return}
     else if(!blade)amount=magic?3:1;
   }
   e.hp=Math.max(0,e.hp-amount);e.hurt=.2;
   if(parry){cancel(e);e.mode='rest';e.timer=1.12}
   if(e.royal&&e.phase===1&&e.hp<=e.max/2){
     cancel(e);e.hp=e.max/2;e.phase=2;e.air=false;e.shield=true;e.mode='hover';e.timer=1.6;
     emit('veil',e,art);return;
   }
   if(!e.hp){
     cancel(e);e.dead=true;e.mode='gone';e.timer=.65;a.foe=null;a.hp=Math.min(5,a.hp+1);a.shot=null;
     if(e.royal){a.trial=false;a.crowned=true}
     emit('victory',e,art);
   }else emit(parry?'counter':'hit',e,art);
 }
 function cycle(p){
   const e=queen;
   if(e.mode==='wind'){
     if(!a.guard&&inside(e,p)){
       receive(p,e);
     }
     e.impact=e.pattern?.66:.43;emit(e.split?'nova':'impact',e);
     if(e.storm){
       e.storm=false;e.mode='rest';e.timer=3.1;return;
     }
     if(!e.air&&!e.shield){
       e.air=true;e.feathers=2;
     }
     e.mode='hover';e.timer=e.phase===2?.86:1.28;
     return;
   }
   // Starfall fixes the marked position. A grounded moth instead sends a pulse around itself.
   e.radial=!e.air&&!e.shield&&!e.storm;
   if(a.patterns){e.turn++;begin(e,p);return}
   e.mark=e.radial?{x:e.x,z:e.z}:{x:p.x,z:p.z};
   e.radius=e.radial?5.15:e.phase===2?2.85:2.2;
   e.mode='wind';e.timer=e.delay=e.phase===2?1.05:1.35;
   emit('tell',e);
 }
 return a;
}
