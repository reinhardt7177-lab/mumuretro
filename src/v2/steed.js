// 어린 서리갈기 — 탈것의 규칙. 그림과 승마 자세는 frostMane과 saddlePose에서 맡는다.
// 달려가면 달아난다. 걸어서 다가가야 손을 내밀 수 있다. 한 번 친해지면 휘파람으로 부른다.
// 물과 얼음에는 못 들어가고, 뛰면 등에서 내린다. 그래서 얼리기·활공으로 푸는 길을 건너뛰지 못한다.
// 문이나 종처럼 E를 쓰는 자리와 겹치면 손을 못 내민다. 5.2m 넘게 떨어뜨린다.
export const HAUNTS=[{x:30,z:42},{x:31,z:55},{x:21.5,z:54.5}];
export const PACE={walk:7.2,run:12.6};
const SHY=8,TOUCH=2.5,HASTE=5.3;
const {hypot,atan2,sin,cos,min,exp}=Math;
export function steed(saved,{ready=()=>true}={}){
 let haunt=0,stuck=0,noticed=false,settle=0,aside=null;
 const s={...HAUNTS[0],y:0,face:0,speed:0,land:'coast',tamed:saved===true,riding:false,mode:'rest',
   get here(){return s.tamed||ready()},
   near(p){
     if(!s.here||s.riding||s.mode==='flee'||hypot(p.x-s.x,p.z-s.z)>TOUCH||!p.grounded||p.swim)return null;
     return s.tamed?'ride':'greet';
   },
   greet(){s.tamed=true;s.mode='rest'},
   mount(p){settle=0;aside=null;s.riding=true;s.mode='rest';Object.assign(p,{x:s.x,z:s.z,face:s.face,riding:true})},
   // 옆으로 내려선다. 막힌 자리면 그 자리에 내린다.
   dismount(p,free=()=>true,nearSide=1){
     if(!s.riding)return;
     s.riding=p.riding=false;s.speed=0;settle=.42;
     const v=hypot(p.vx,p.vz);if(v>7.7){p.vx*=7.7/v;p.vz*=7.7/v}
     for(const side of [nearSide,-nearSide]){
       const x=p.x+cos(p.face)*1.15*side,z=p.z-sin(p.face)*1.15*side;
       if(p.grounded&&free(x,z)){p.x=x;p.z=z;return}
     }
     // Jumping must not teleport the player sideways. Let the pony make room.
     aside={x:s.x,z:s.z,face:s.face,nearSide};
   },
   // 멀리 있으면 뒤쪽 어귀에서 달려온다.
   call(p,land,free=()=>true){
     if(!s.tamed||s.riding)return false;
     aside=null;settle=0;
     if(s.land!==land||hypot(p.x-s.x,p.z-s.z)>26){
       s.land=land;
       let spot=null;
       for(let i=0;i<16&&!spot;i++){
         const a=p.face+Math.PI+(i%2?1:-1)*i*.2,r=i<8?15:8,x=p.x+sin(a)*r,z=p.z+cos(a)*r;
         if(free(x,z))spot={x,z};
       }
       Object.assign(s,spot??{x:p.x,z:p.z});
     }
     s.mode='come';stuck=0;return true;
   },
   step(p,land,dt,free=()=>true){
     if(s.riding){Object.assign(s,{x:p.x,z:p.z,face:p.face,land,speed:hypot(p.vx,p.vz)});return null}
     if(s.land!==land||!s.here){s.speed=0;return null}
     if(settle>0){
       settle=Math.max(0,settle-dt);s.speed=0;
       if(aside){
         const distance=1.3*(1-settle/.42);
         for(const side of aside.side?[aside.side]:[-aside.nearSide,aside.nearSide]){
           const x=aside.x+cos(aside.face)*distance*side,z=aside.z-sin(aside.face)*distance*side;
           if(!aside.side&&!free(aside.x+cos(aside.face)*1.3*side,aside.z-sin(aside.face)*1.3*side))continue;
           if(free(x,z)){aside.side=side;s.x=x;s.z=z;s.speed=2.5;break}
         }
       }
       if(!settle)aside=null;
       return null;
     }
     const d=hypot(p.x-s.x,p.z-s.z);let to=null,news=null;
     if(!s.tamed){
       if(!noticed&&d<17){noticed=true;news='notice'}
       if(s.mode!=='flee'&&d<SHY&&(hypot(p.vx,p.vz)>HASTE||!p.grounded)){haunt=(haunt+1)%HAUNTS.length;s.mode='flee';stuck=0;news='fled'}
       if(s.mode==='flee')to=HAUNTS[haunt];
     }else if(s.mode==='come')to=d>2?p:null;
     if(!to){
       s.speed=0;if(s.mode==='come')s.mode='rest';
       if(d<9){const turn=atan2(p.x-s.x,p.z-s.z)-s.face;s.face+=atan2(sin(turn),cos(turn))*(1-exp(-dt*3))}
       return news;
     }
     const gap=hypot(to.x-s.x,to.z-s.z);
     if(gap<.4){s.mode='rest';return news}
     s.face=atan2(to.x-s.x,to.z-s.z);s.speed=PACE.run;
     const go=min(gap,s.speed*dt),x=s.x+sin(s.face)*go,z=s.z+cos(s.face)*go;
     if(free(x,z)){s.x=x;s.z=z}
     else if(free(x,s.z))s.x=x;
     else if(free(s.x,z))s.z=z;
     // shortcut: 길 찾기는 없다. 담이나 물에 막히면 잠시 뒤 도착한 셈 친다. 미로 같은 땅이 생기면 바꾼다.
     if((stuck+=dt)>(to===p?2.3:3.5)){s.x=to.x;s.z=to.z+(to===p?1.6:0);if(!free(s.x,s.z))Object.assign(s,{x:to.x,z:to.z});stuck=0;s.mode='rest'}
     return news;
   },
   save:()=>s.tamed
 };
 return s;
}
