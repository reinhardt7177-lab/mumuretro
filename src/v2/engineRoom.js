import * as T from 'three';
import {exhaust} from './shipPaint.js';
import {fuel,gear,rope,seal,rest,laps,poured,BEND,pour,fit,bend,pull,spin,mirror,press} from './engine.js';

// 갑판 위의 엔진과 불 넷(별가루 통, 톱니, 돛줄, 도장). 다섯째 불인 항로는 항해대에 있다.
// 네 장치는 모두 같은 틀이다. 앞에 서는 자리로 무엇을 만질지 고른다.
const ink='#123f4d',paper='#fff0cf',amber='#e8912c',red='#cf4b2e';
// 갑판 위 네 장치의 자리와 판의 크기. 틀은 배 모델에 함께 들어 있다(tools/blender/build_starsail_v04.py).
const SLOTS={fuel:{x:-2.75,z:7.4},gear:{x:2.75,z:7.4},rope:{x:-2.8,z:-1.4},seal:{x:4.25,z:-8.5}},FURNACE={x:0,z:-9.6};
const panel=id=>id==='gear'?{h:1.75,y:2.06}:{h:1.44,y:2.1};
const GOALS={fuel:'별가루 통 딱 가득 채우기',gear:s=>'작은 톱니 '+laps(s)+' 바퀴 돌리기',rope:'세모의 남은 각 맞추기',seal:'쪽지 무늬대로 찍기'};
// 밀려나는 거리는 .5+.32, 손은 2까지 닿는다.
export const solids=Object.values(SLOTS).map(({x,z})=>({x:x-.95,z,x2:x+.95,z2:z,r:.5}));
export const closeups=Object.values(SLOTS).map(({x,z})=>({x,z:z+1.2,near:1.3,far:2.6,distance:4.3}));

// The four cabinets initially show engraved shutters. Reusing the existing
// canvas texture means opening the parcel never creates a new program.
let engravings;
export function prepareCovers(){
 if(engravings)return;
 engravings=new Image();engravings.decoding='async';
 engravings.src='assets/v2/stations.webp';
}
function board(w,h,draw,index){
 const c=document.createElement('canvas');c.width=640;c.height=Math.round(640*h/w);
 const g=c.getContext('2d'),map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshLambertMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.34}));
 let last='';
 mesh.userData.paint=(s,key)=>{
   const ready=engravings?.complete&&engravings.naturalWidth;
   if(!s.book)key=ready?'panel':'rest';
   if(key===last)return;
   last=key;
   const {width:W,height:H}=c;
   g.setTransform(1,0,0,1,0,0);g.lineCap=g.lineJoin='round';
   if(!s.book){
     g.fillStyle='#07263b';g.fillRect(0,0,W,H);
     if(ready){
       const w=engravings.naturalWidth/2,h=engravings.naturalHeight/2;
       g.drawImage(engravings,index%2*w+1,Math.floor(index/2)*h+1,w-2,h-2,0,0,W,H);
     }else say(g,'✦',W/2,H/2,118,'#e9bd73');
   }else{
     const tint=g.createLinearGradient(0,0,0,H);
     tint.addColorStop(0,'#ecce9c');tint.addColorStop(.13,'#fff3d7');
     tint.addColorStop(.84,'#fff3d7');tint.addColorStop(1,'#e7c899');
     g.fillStyle=tint;g.fillRect(0,0,W,H);
     draw(g,s,c);
   }
   g.lineWidth=4;g.strokeStyle=s.book?'#975927':'#e8b762';g.strokeRect(9,9,W-18,H-18);
   for(const x of [10,W-10])for(const y of [10,H-10]){
     g.save();g.translate(x,y);g.rotate(Math.PI/4);
     g.fillStyle=g.strokeStyle;g.fillRect(-9,-9,18,18);g.restore();
   }
   map.needsUpdate=true;
 };
 return mesh;
}
const say=(g,text,x,y,size,color=ink,align='center')=>{g.font=`bold ${size}px sans-serif`;g.textAlign=align;g.textBaseline='middle';g.fillStyle=color;g.fillText(text,x,y)};
function fraction(g,n,room,x,y,color){say(g,n,x,y-25,46,color);g.strokeStyle=color;g.lineWidth=6;g.beginPath();g.moveTo(x-28,y);g.lineTo(x+28,y);g.stroke();say(g,room,x,y+29,46,color)}
// 뱃머리 깃발 무늬. 어느 쪽으로 돌리거나 뒤집어도 서로 다르다.
function flag(g,x,y,r,{turn,flip},color){
 g.save();g.translate(x,y);g.rotate(turn*Math.PI/2);if(flip)g.scale(-1,1);g.fillStyle=g.strokeStyle=color;g.lineWidth=r*.17;
 g.beginPath();g.moveTo(-r*.5,r*.8);g.lineTo(-r*.5,-r*.8);g.stroke();
 g.beginPath();g.moveTo(-r*.5,-r*.8);g.lineTo(r*.75,-r*.42);g.lineTo(-r*.5,-r*.04);g.fill();
 g.beginPath();g.arc(r*.35,r*.52,r*.2,0,7);g.fill();g.restore();
}
function teethShape(teeth,size){
 // 이의 크기가 같아야 맞물린다. 반지름은 이의 수를 따라간다.
 const r=size*teeth,step=Math.PI*2/teeth,shape=new T.Shape(),w=size*1.15;
 for(let i=0;i<teeth;i++)for(const [u,q] of [[0,-w],[.22,-w],[.33,w],[.67,w],[.78,-w]]){const a=(i+u-.5)*step,d=r+q;shape[i||u?'lineTo':'moveTo'](Math.sin(a)*d,Math.cos(a)*d)}
 const hole=new T.Path();hole.absarc(0,0,r*.21,0,Math.PI*2,true);shape.holes.push(hole);
 // Spokes expose the light panel. The tooth pitch, outer radius and index
 // mark stay fixed. The division is still visible by counting the teeth.
 const spokes=teeth>=24?6:teeth>=12?4:3;
 for(let i=0;i<spokes;i++){
   const a=i*2*Math.PI/spokes,b=a+Math.PI/spokes,inner=r*.38,outer=r*.71;
   const gap=new T.Path(),edge=Math.PI/spokes;
   gap.absarc(0,0,outer,b+edge*.76,b-edge*.76,true);
   gap.absarc(0,0,inner,b-edge*.58,b+edge*.58,false);gap.closePath();shape.holes.push(gap);
 }
 return new T.ExtrudeGeometry(shape,{depth:.09,bevelEnabled:false});
}
// 이의 수는 여행마다 다르다. 재질은 두고 모양만 바꾼다.
function wheel(color,material){
 const mesh=new T.Mesh(new T.BufferGeometry(),material(color)),mark=new T.Mesh(new T.BoxGeometry(1,1,.03),material(0xcf4b2e));mesh.add(mark);
 mesh.userData.cut=(teeth,size)=>{const r=size*teeth;mesh.geometry.dispose();mesh.geometry=teethShape(teeth,size);mark.scale.set(size*.9,r*.42,1);mark.position.set(0,r*.64,.1)};
 return mesh;
}

export function engineRoom(hull,thin,tell,models){
 const lambert=color=>{const m=new T.MeshLambertMaterial({color});m.onBeforeCompile=thin;m.customProgramCacheKey=()=>'starship';return m};
 const root=new T.Group();root.name='엔진과 장치';hull.add(root);
 const stations={};
 const draws={
  fuel(g,s,c){
    const level=poured(s),{room,filled,jars}=fuel(s),w=496/room,x0=72;
    say(g,'별가루 통',c.width/2,52,38);
    for(let i=0;i<room;i++){g.fillStyle=i<level?level>room?red:amber:'#d9e3dc';g.fillRect(x0+i*w,88,w-6,96);if(i<filled){g.fillStyle='#b8661a';g.fillRect(x0+i*w,172,w-6,12)}}
    g.strokeStyle=ink;g.lineWidth=7;g.strokeRect(x0-7,81,room*w+8,110);
    if(level>room)say(g,'넘친다',c.width/2,136,54,paper);
    jars.forEach((n,i)=>{const x=110+i*140;if(s.jars[i]){g.fillStyle='#f6d58e';g.fillRect(x-48,214,96,136)}fraction(g,n,room,x,282,s.jars[i]?'#b8661a':ink)});
  },
  gear(g,s,c){
    const {big,cogs}=gear(s);
    say(g,'톱니 '+big+'개',c.width-28,52,36,'#8f3919','right');
    say(g,s.cog===null?'? 바퀴':big/cogs[s.cog]+'바퀴',c.width-28,102,36,s.lit[1]?'#15623a':ink,'right');
  },
  rope(g,s,c){
    const corners=rope(s),y=300,L=300,x=52,rad=a=>a*Math.PI/180,k=L*Math.sin(rad(corners[1]))/Math.sin(rad(corners[0]+corners[1])),ax=x+k*Math.cos(rad(corners[0])),ay=y-k*Math.sin(rad(corners[0]));
    g.strokeStyle=ink;g.lineWidth=9;g.beginPath();g.moveTo(x,y);g.lineTo(ax,ay);g.lineTo(x+L,y);g.closePath();g.stroke();
    // 좁은 각일수록 글자를 안쪽으로 들인다. 안 그러면 변에 걸친다.
    const inset=a=>40+52/Math.tan(rad(a));say(g,corners[0]+'°',x+inset(corners[0]),y-28,36);say(g,corners[1]+'°',x+L-inset(corners[1]),y-28,36);// 남은 각은 꼭짓점에서 세모의 한가운데 쪽으로 들인다.
    const dx=(x*2+L-ax*2)/3,dy=(y-ay)*2/3,deep=50/Math.sin(rad(rest(s)/2))/Math.hypot(dx,dy);say(g,s.lit[2]?s.angle+'°':'?',ax+dx*deep,ay+dy*deep,s.lit[2]?38:50,red);
    const X=495,Y=250,R=112;g.lineWidth=7;g.strokeStyle='#8fa9a6';g.beginPath();g.arc(X,Y,R,Math.PI,0);g.closePath();g.stroke();
    for(let a=0;a<=180;a+=BEND){const d=a%90?12:22;g.lineWidth=4;g.beginPath();g.moveTo(X+Math.cos(rad(a))*R,Y-Math.sin(rad(a))*R);g.lineTo(X+Math.cos(rad(a))*(R-d),Y-Math.sin(rad(a))*(R-d));g.stroke()}
    g.strokeStyle=amber;g.lineWidth=12;g.beginPath();g.moveTo(X+R*.9,Y);g.lineTo(X,Y);g.lineTo(X+Math.cos(rad(s.angle))*R*.9,Y-Math.sin(rad(s.angle))*R*.9);g.stroke();
    say(g,s.angle+'°',X,Y+52,54,s.lit[2]?'#2d8a57':ink);say(g,'돛줄',X,72,36);
  },
  seal(g,s,c){
    say(g,'이렇게 찍는다',118,58,30);say(g,'도장판',320,58,30);say(g,'찍은 자국',522,58,30);
    g.fillStyle='#ffffff';for(const x of [118,522])g.fillRect(x-86,96,172,200);g.fillStyle='#c98a48';g.fillRect(234,96,172,200);
    flag(g,118,196,72,seal(s),ink);flag(g,320,196,72,s,'#5b2f14');if(s.print)flag(g,522,196,72,s.print,s.lit[3]?'#2d8a57':red);
  }
 };
 const keys={fuel:s=>s.set[0]+'|'+s.jars.join(),gear:s=>s.set[1]+'|'+s.cog+'|'+s.lit[1],rope:s=>s.set[2]+'|'+s.angle+'|'+s.lit[2],seal:s=>[s.set[3],s.turn,s.flip,s.print?.turn,s.print?.flip,s.lit[3]].join()};
 Object.entries(SLOTS).forEach(([id,{x,z}],i)=>{
   const {h,y}=panel(id),page=board(2.44,h,draws[id],i);page.position.set(x,y,z-.3);page.material.onBeforeCompile=thin;page.material.customProgramCacheKey=()=>'starship';root.add(page);
   page.name='항해판 '+id;
   const lamp=new T.Mesh(new T.SphereGeometry(.17,14,10),new T.MeshLambertMaterial({color:0x7d6a55}));lamp.position.set(x,page.position.y+h/2+.22,z-.3);root.add(lamp);
   stations[id]={id,x,z,i,page,lamp};
 });
 // 별가루 병 넷과 톱니 셋은 앞에 선 자리와 줄이 맞는다.
 const slot4=[-.93,-.31,.31,.93],slot3=[-.82,0,.82];
 const bottleShape=models?.DustFlask??new T.CylinderGeometry(.12,.12,1,12);
 const varnish=models?new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x401d04,emissiveIntensity:.37}):
   new T.MeshLambertMaterial({color:0xffc25a,emissive:0xb8661a,emissiveIntensity:.5});
 varnish.onBeforeCompile=thin;varnish.customProgramCacheKey=()=>'starship';
 const bottles=slot4.map(x=>{
   const b=new T.Mesh(bottleShape,varnish);
   b.position.set(SLOTS.fuel.x+x,0,SLOTS.fuel.z+.08);
   b.name='별가루 병';b.castShadow=true;root.add(b);return b;
 });
 const G=SLOTS.gear,big=wheel(0xe2a93f,lambert);big.name='큰 톱니';big.position.set(G.x-.42,2.0,G.z-.24);root.add(big);
 const small=slot3.map(()=>{const c=wheel(0x5fa7b8,lambert);c.name='작은 톱니';root.add(c);return c});
 if(models){
   const ornament=(geometry,at)=>{
     const mesh=new T.InstancedMesh(geometry,varnish,at.length),m=new T.Matrix4();
     at.forEach((p,i)=>mesh.setMatrixAt(i,m.makeTranslation(...p)));
     root.add(mesh);
   };
   ornament(models.GearStand,slot3.map(x=>[G.x+x,.9,G.z+.06]));
   ornament(models.SignalCrown,Object.values(stations).map(s=>s.lamp.position.toArray()));
 }
 // 새 숫자에 맞춰 병의 키와 톱니의 이를 다시 깎는다. 큰 톱니는 이가 많아도 판에 맞는 같은 크기다.
 const boards=Object.values(stations);
 let cutFuel,cutGear,size=1;
 const refit=s=>{
   if(s.set[0]===cutFuel&&s.set[1]===cutGear)return;
   [cutFuel,cutGear]=s.set;
   bottles.forEach((b,i)=>{const h=.1+fuel(s).jars[i]*.055;b.scale.y=h;b.position.y=.9+h/2});
   const g=gear(s);size=.732/g.big;big.userData.cut(g.big,size);small.forEach((c,i)=>c.userData.cut(g.cogs[i],size));
 };
 // 돛대 뒤의 엔진. 창 다섯에 불이 하나씩 들어온다.
 const {x:fx,z:fz}=FURNACE;
 const windows=[-2,-1,0,1,2].map(k=>{
   const a=k*.44,m=new T.Mesh(new T.SphereGeometry(.24,16,12),new T.MeshLambertMaterial({color:0x20303c}));m.scale.z=.45;m.rotation.y=a;m.position.set(fx+Math.sin(a)*1.4,2.1-Math.abs(k)*.05,fz+Math.cos(a)*1.4);root.add(m);
   return m;
 });
 // 배꼬리의 분사구. 갑판에서는 안 보이고 별바다를 날 때 불을 뿜는다.
 const burn=exhaust(root);

 const at=(id,p)=>p.x-SLOTS[id].x,pick=(xs,x)=>xs.reduce((b,v,i)=>Math.abs(v-x)<Math.abs(xs[b]-x)?i:b,0);
 const third=x=>x<-.45?-1:x>.45?1:0;
 const degree=s=>` · 지금 ${s.angle}도`;
 const prompts={
  fuel:(s,x)=>{const i=pick(slot4,x);return `E — ${fuel(s).jars[i]}/${fuel(s).room} 병 ${s.jars[i]?'도로 담기':'붓기'}`},
  gear:(s,x)=>`E — ${['왼쪽','가운데','오른쪽'][pick(slot3,x)]} 톱니 끼우기`,
  rope:(s,x)=>['E — 각 줄이기','E — 돛줄 당기기','E — 각 키우기'][third(x)+1]+degree(s),
  seal:(s,x)=>['E — 판 돌리기','E — 도장 찍기','E — 판 뒤집기'][third(x)+1]
 };
 const acts={
  fuel(s,x){const ok=pour(s,pick(slot4,x));if(!ok&&poured(s)>fuel(s).room)tell('넘쳐흐른다. 다른 병이 있을까.');return ok},
  gear(s,x){const ok=fit(s,pick(slot3,x)),n=gear(s).big/gear(s).cogs[s.cog];spun=0;if(!ok)tell(`큰 톱니 한 바퀴에 작은 톱니가 ${n}바퀴 돈다.`);return ok},
  rope(s,x){const k=third(x);if(k){bend(s,k);return false}const ok=pull(s);if(!ok)tell(s.angle<rest(s)?'줄이 헐겁다. 세 각을 모아도 반듯한 줄이 안 된다.':'줄이 너무 팽팽하다. 세 각을 모으면 반듯한 줄을 넘는다.');return ok},
  seal(s,x){const k=third(x);if(k){(k<0?spin:mirror)(s);return false}const ok=press(s);if(!ok)tell('찍힌 무늬가 쪽지와 다르다.');return ok}
 };
 let spun=9,turned=0,power=0;
 const glow=new T.Color(0xffc04a);
 let framing=0,bench=null;
 const lookAt=new T.Vector3(),eye=new T.Vector3();
 const pointer=new T.Mesh(new T.TorusGeometry(.19,.022,6,22),new T.MeshBasicMaterial({color:0xffe06e}));
 pointer.name='고른 장치';pointer.rotation.x=Math.PI/2;pointer.visible=false;root.add(pointer);
 return {
  // Only engage near the front of a cabinet. The shoulder camera still
  // follows a drag, and walking sideways selects the next tool normally.
  frameBench(actor,target,desired,dt,allowed,aspect){
    const p=actor.position;
    const next=allowed&&closeups.find(a=>Math.abs(p.x-a.x)<1.81&&Math.abs(p.z-a.z)<1.14);
    const face=T.MathUtils.smoothstep(Math.cos(actor.camYaw),.865,.99);
    const weight=next?face*(1-T.MathUtils.smoothstep(Math.abs(p.x-next.x),1.39,1.81))*
        (1-T.MathUtils.smoothstep(p.z-next.z,.49,1.14)):0;
    if(next&&bench!==next){bench=next;framing=0}
    framing+=(weight-framing)*(1-Math.exp(-dt*7));
    if(!bench||framing<.001)return;
    const {x,z}=bench;
    const fit=Math.max(1,.455/Math.max(.27,aspect));
    const offset=aspect<.8?0:(p.x-x)*.22;
    lookAt.set(x+offset,1.74,z-.60);
    eye.set(x+offset,1.74+3.48*fit,z-.60+3.76*fit);
    target.lerp(lookAt,framing);desired.lerp(eye,framing);
  },
  reach:(p,s)=>Object.values(stations).find(({id,x,z,i})=>!s.lit[i]&&Math.abs(p.x-x)<1.5&&p.z>z&&p.z<z+2)?.id??null,
  prompt:(id,p,s)=>prompts[id](s,at(id,p)),act:(id,p,s)=>acts[id](s,at(id,p)),goal:(id,s)=>id==='gear'?GOALS.gear(s):GOALS[id],
  // lit: 엔진 창에 켜 둘 불의 수(점화 장면이 하나씩 켠다). throttle: 분사구의 세기.
  update(clock,dt,s,near,player,show,throttle){
    refit(s);const {big:teeth,cogs}=gear(s);
    for(const {id,page,lamp,i} of boards){
      page.userData.paint(s,s.book?keys[id](s):null);
      const on=s.lit[i],b=on?1:s.book?.35+.3*Math.sin(clock*3+i):0;
      lamp.material.color.setHex(on?0xffd06a:0x7d6a55);lamp.material.emissive.copy(glow).multiplyScalar(on?.9:b);
    }
    bottles.forEach((b,i)=>b.visible=s.book&&!s.jars[i]);
    big.visible=s.book;
    pointer.visible=near==='gear'||near==='fuel';
    if(pointer.visible){
      const station=stations[near],slots=near==='gear'?slot3:slot4;
      const x=slots[pick(slots,at(near,player))];
      pointer.position.set(station.x+x,.932,station.z+.1);
      pointer.scale.setScalar((near==='gear'?1.31:1)+.06*Math.cos(clock*4));
    }
    // 큰 톱니를 한 바퀴 돌려 보인다. 맞는 톱니면 계속 돈다.
    if(s.cog!==null&&(s.lit[1]||spun<1)){const d=dt/(s.lit[1]?5:2.6);spun+=d;turned+=d}
    if(!s.lit[1]&&spun>=1)turned=Math.round(turned);
    big.rotation.z=-turned*Math.PI*2;
    small.forEach((c,i)=>{
      const n=cogs[i],fitted=s.cog===i;c.visible=s.book;
      if(fitted){c.position.set(big.position.x+size*(teeth+n),2.0,G.z-.24);c.rotation.z=Math.PI/2+Math.PI/n+Math.PI/2*teeth/n+turned*Math.PI*2*teeth/n}
      else{c.position.set(G.x+slot3[i],(models?1.135:1.0)+size*n*.86,G.z+.06);c.rotation.set(-.32,0,0)}
      if(fitted)c.rotation.x=0;
    });
    windows.forEach((w,i)=>{const on=i<show;w.material.color.setHex(on?0xffe2a0:0x20303c);w.material.emissive.setHex(on?0xff9a2c:0).multiplyScalar(on?.9+.12*Math.sin(clock*9+i*2):0)});
    power+=(throttle-power)*(1-Math.exp(-dt*4));
burn(power*(1+.05*Math.sin(clock*31)));
  }
 };
}
