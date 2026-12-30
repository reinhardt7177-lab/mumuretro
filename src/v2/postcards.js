import {ground,clamp} from './ground.js';

// Coordinates of the sights in the actual world, relative to the optical axis.
// The underpass, wheel and ice arch remain visible with either terrain renderer.
export const vistas=[
 {id:'pier',x:-2.15,z:93.25,to:[6,16.42,54],pan:-.155,tilt:-.074,lens:19,
  place:'별돛나루',clue:'언덕 위 보랏빛 문',name:'언덕의 첫 별',line:'배에서 내린 날, 언덕 너머에 보랏빛 별 하나가 걸려 있었다.'},
 // Aim through the jewel on the front of the launch drum. The wheel's
 // centre of rotation sits 3.45 m behind it along the same axle.
 {id:'mill',x:3.82,z:49.64,to:[11,6.62,1.45],pan:-.172,tilt:.083,lens:23,
  place:'바람고개',clue:'붉은 물레의 한가운데',name:'물레의 심장',line:'바람고개에선 손바닥만 한 물레. 저 여섯 날개가 마을을 움직인다.'},
 {id:'arch',x:23.64,z:25.45,to:[-6,40.9,-64],pan:.182,tilt:-.11,lens:30,
  place:'돌다리',clue:'두 폭포 위 얼음 무지개',name:'하늘로 난 다리',line:'여기서 올려다보면 두 봉우리가 하나로 이어진다.'}
].map(site=>{
 const y=ground(site.x,site.z),[x,h,z]=site.to;
 return {...site,y,bearing:Math.atan2(x-site.x,site.z-z),pitch:Math.atan2(h-y-1.55,Math.hypot(x-site.x,z-site.z))};
});

export function postcardBook(ids){
 const seen=new Set(vistas.filter(s=>Array.isArray(ids)&&ids.includes(s.id)).map(s=>s.id));
 return {
   has:site=>seen.has(site.id),
   get count(){return seen.size},
   get full(){return seen.size===vistas.length},
   save:()=>[...seen],
   record(site){
     if(!vistas.includes(site)||seen.has(site.id))return false;
     seen.add(site.id);return true;
   },
   near(p){
     const site=vistas.find(o=>Math.abs(p.y-o.y)<.85&&Math.hypot(p.x-o.x,p.z-o.z)<2.06);
     if(site)return {id:'scope',site,label:seen.has(site.id)?'풍경 다시 찍기':'관측경 들여다보기'};
   }
 };
}

// The first question determines the photo tucked into the cover. A missing
// thumbnail or a quota failure can never prevent the next reader's turn.
export function printOrder(cards,at){
 const preferred=['ridge','wheel','lake','water'].includes(at)?'mill':
   ['hill','winter','wind'].includes(at)?'arch':'pier';
 const ids=cards.save();
 return ids.includes(preferred)?[preferred,...ids.filter(id=>id!==preferred)]:ids;
}

// Keep the composing gesture and the tolerance proportional to the short side,
// even in a split-screen window. Positive angles turn right and up.
export function sight(site){
 let x=site.pan,y=site.tilt;
 return {
  turn(dx,dy){x=clamp(x+dx,-.49,.49);y=clamp(y+dy,-.36,.36)},
  align(){x=y=0},
  get yaw(){return site.bearing+x},get pitch(){return site.pitch+y},
  status(){
    if(Math.hypot(x*Math.cos(site.pitch),y)<.043)return '초점 완료';
    return Math.abs(x)>Math.abs(y)?(x<0?'오른쪽 →':'← 왼쪽'):(y<0?'↑ 위로':'아래로 ↓');
  }
 };
}
