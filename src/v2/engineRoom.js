import * as T from 'three';
import {palette,plain} from './paint.js';
import {SLOTS,FURNACE,panel,fittings} from './moor.js';
import {jars,ROOM,FILLED,poured,BIG,cogs,corners,BEND,pour,fit,bend,pull,spin,mirror,press} from './engine.js';

// 갑판 위의 엔진과 불 넷(별가루 통, 톱니, 돛줄, 도장). 다섯째 불인 항로는 항해대에 있다.
// 네 장치는 모두 같은 틀이다. 앞에 서는 자리로 무엇을 만질지 고른다.
const ink='#123f4d',paper='#fff0cf',amber='#e8912c',red='#cf4b2e';
const GOALS={fuel:'별가루 통 딱 가득 채우기',gear:'작은 톱니 세 바퀴 돌리기',rope:'세모의 남은 각 맞추기',seal:'쪽지 무늬대로 찍기'};
// 밀려나는 거리는 .5+.32, 손은 2까지 닿는다.
export const solids=Object.values(SLOTS).map(({x,z})=>({x:x-.95,z,x2:x+.95,z2:z,r:.5}));
export const closeups=Object.values(SLOTS).map(({x,z})=>({x,z:z+1.2,near:1.3,far:2.6,distance:4.3}));

function board(w,h,draw){
 const c=document.createElement('canvas');c.width=640;c.height=Math.round(640*h/w);
 const g=c.getContext('2d'),map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshLambertMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.34}));
 let last='';
 mesh.userData.paint=(s,key)=>{if(key===last)return;last=key;g.setTransform(1,0,0,1,0,0);g.fillStyle=paper;g.fillRect(0,0,c.width,c.height);g.strokeStyle=amber;g.lineWidth=10;g.strokeRect(12,12,c.width-24,c.height-24);g.lineCap=g.lineJoin='round';draw(g,s,c);map.needsUpdate=true};
 return mesh;
}
const say=(g,text,x,y,size,color=ink,align='center')=>{g.font=`bold ${size}px sans-serif`;g.textAlign=align;g.textBaseline='middle';g.fillStyle=color;g.fillText(text,x,y)};
function fraction(g,n,x,y,color){say(g,n,x,y-25,46,color);g.strokeStyle=color;g.lineWidth=6;g.beginPath();g.moveTo(x-28,y);g.lineTo(x+28,y);g.stroke();say(g,ROOM,x,y+29,46,color)}
// 뱃머리 깃발 무늬. 어느 쪽으로 돌리거나 뒤집어도 서로 다르다.
function flag(g,x,y,r,{turn,flip},color){
 g.save();g.translate(x,y);g.rotate(turn*Math.PI/2);if(flip)g.scale(-1,1);g.fillStyle=g.strokeStyle=color;g.lineWidth=r*.17;
 g.beginPath();g.moveTo(-r*.5,r*.8);g.lineTo(-r*.5,-r*.8);g.stroke();
 g.beginPath();g.moveTo(-r*.5,-r*.8);g.lineTo(r*.75,-r*.42);g.lineTo(-r*.5,-r*.04);g.fill();
 g.beginPath();g.arc(r*.35,r*.52,r*.2,0,7);g.fill();g.restore();
}
function wheel(teeth,size,color,material){
 // 이의 크기가 같아야 맞물린다. 반지름은 이의 수를 따라간다.
 const r=size*teeth,step=Math.PI*2/teeth,shape=new T.Shape(),w=size*1.15;
 for(let i=0;i<teeth;i++)for(const [u,q] of [[0,-w],[.22,-w],[.33,w],[.67,w],[.78,-w]]){const a=(i+u-.5)*step,d=r+q;shape[i||u?'lineTo':'moveTo'](Math.sin(a)*d,Math.cos(a)*d)}
 const hole=new T.Path();hole.absarc(0,0,r*.24,0,Math.PI*2,true);shape.holes.push(hole);
 const mesh=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.09,bevelEnabled:false}),material(color)),mark=new T.Mesh(new T.BoxGeometry(size*.9,r*.42,.03),material(0xcf4b2e));
 mark.position.set(0,r*.64,.1);mesh.add(mark);return mesh;
}

export function engineRoom(hull,thin,tell){
 const lambert=color=>{const m=new T.MeshLambertMaterial({color});m.onBeforeCompile=thin;m.customProgramCacheKey=()=>'starship';return m};
 const root=new T.Group();root.name='엔진과 장치';hull.add(root);
 const wood=palette(root),{put}=wood,stations={};
 const draws={
  fuel(g,s,c){
    const level=poured(s),w=62,x0=72;
    say(g,'별가루 통',c.width/2,52,38);
    for(let i=0;i<ROOM;i++){g.fillStyle=i<level?level>ROOM?red:amber:'#d9e3dc';g.fillRect(x0+i*w,88,w-6,96);if(i<FILLED){g.fillStyle='#b8661a';g.fillRect(x0+i*w,172,w-6,12)}}
    g.strokeStyle=ink;g.lineWidth=7;g.strokeRect(x0-7,81,ROOM*w+8,110);
    if(level>ROOM)say(g,'넘친다',c.width/2,136,54,paper);
    jars.forEach((n,i)=>{const x=110+i*140;if(s.jars[i]){g.fillStyle='#f6d58e';g.fillRect(x-48,214,96,136)}fraction(g,n,x,282,s.jars[i]?'#b8661a':ink)});
  },
  gear(g,s,c){
    say(g,'큰 톱니 이 '+BIG+'개',c.width-34,46,34,red,'right');
    say(g,s.cog===null?'작은 톱니 ?바퀴':'작은 톱니 '+BIG/cogs[s.cog]+'바퀴',c.width-34,92,34,s.lit[1]?'#2d8a57':ink,'right');
  },
  rope(g,s,c){
    const y=300,L=300,x=52,rad=a=>a*Math.PI/180,k=L*Math.sin(rad(corners[1]))/Math.sin(rad(corners[0]+corners[1])),ax=x+k*Math.cos(rad(corners[0])),ay=y-k*Math.sin(rad(corners[0]));
    g.strokeStyle=ink;g.lineWidth=9;g.beginPath();g.moveTo(x,y);g.lineTo(ax,ay);g.lineTo(x+L,y);g.closePath();g.stroke();
    say(g,corners[0]+'°',x+76,y-30,36);say(g,corners[1]+'°',x+L-68,y-30,36);say(g,s.lit[2]?s.angle+'°':'?',ax-4,ay+78,50,red);
    const X=495,Y=250,R=112;g.lineWidth=7;g.strokeStyle='#8fa9a6';g.beginPath();g.arc(X,Y,R,Math.PI,0);g.closePath();g.stroke();
    for(let a=0;a<=180;a+=BEND){const d=a%90?12:22;g.lineWidth=4;g.beginPath();g.moveTo(X+Math.cos(rad(a))*R,Y-Math.sin(rad(a))*R);g.lineTo(X+Math.cos(rad(a))*(R-d),Y-Math.sin(rad(a))*(R-d));g.stroke()}
    g.strokeStyle=amber;g.lineWidth=12;g.beginPath();g.moveTo(X+R*.9,Y);g.lineTo(X,Y);g.lineTo(X+Math.cos(rad(s.angle))*R*.9,Y-Math.sin(rad(s.angle))*R*.9);g.stroke();
    say(g,s.angle+'°',X,Y+52,54,s.lit[2]?'#2d8a57':ink);say(g,'돛줄',X,72,36);
  },
  seal(g,s,c){
    say(g,'이렇게 찍는다',118,58,30);say(g,'도장판',320,58,30);say(g,'찍은 자국',522,58,30);
    g.fillStyle='#ffffff';for(const x of [118,522])g.fillRect(x-86,96,172,200);g.fillStyle='#c98a48';g.fillRect(234,96,172,200);
    flag(g,118,196,72,{turn:0,flip:0},ink);flag(g,320,196,72,s,'#5b2f14');if(s.print)flag(g,522,196,72,s.print,s.lit[3]?'#2d8a57':red);
  }
 };
 const keys={fuel:s=>s.jars.join(),gear:s=>s.cog+'|'+s.lit[1],rope:s=>s.angle+'|'+s.lit[2],seal:s=>[s.turn,s.flip,s.print?.turn,s.print?.flip,s.lit[3]].join()};
 Object.entries(SLOTS).forEach(([id,{x,z}],i)=>{
   const {h,y}=panel(id),page=board(2.44,h,draws[id]);page.position.set(x,y,z-.3);page.material.onBeforeCompile=thin;page.material.customProgramCacheKey=()=>'starship';root.add(page);
   const lamp=new T.Mesh(new T.SphereGeometry(.17,14,10),new T.MeshLambertMaterial({color:0x7d6a55}));lamp.position.set(x,page.position.y+h/2+.22,z-.3);root.add(lamp);
   stations[id]={id,x,z,i,page,lamp};
 });
 // 별가루 병 넷과 톱니 셋은 앞에 선 자리와 줄이 맞는다.
 const slot4=[-.93,-.31,.31,.93],slot3=[-.82,0,.82];
 const bottles=jars.map((n,i)=>{const b=new T.Mesh(new T.CylinderGeometry(.12,.12,.1+n*.055,12),new T.MeshLambertMaterial({color:0xffc25a,emissive:0xb8661a,emissiveIntensity:.5}));b.position.set(SLOTS.fuel.x+slot4[i],.9+(.1+n*.055)/2,SLOTS.fuel.z+.1);root.add(b);return b});
 const G=SLOTS.gear,size=.0305,big=wheel(BIG,size,0xe2a93f,lambert);big.position.set(G.x-.42,2.0,G.z-.24);root.add(big);
 const small=cogs.map(n=>{const c=wheel(n,size,0x5fa7b8,lambert);root.add(c);return c});
 // 돛대 뒤의 엔진. 창 다섯에 불이 하나씩 들어온다.
 const {x:fx,z:fz}=FURNACE;
 fittings(put);
 const windows=[-2,-1,0,1,2].map(k=>{
   const a=k*.44,m=new T.Mesh(new T.SphereGeometry(.24,16,12),new T.MeshLambertMaterial({color:0x20303c}));m.scale.z=.45;m.rotation.y=a;m.position.set(fx+Math.sin(a)*1.4,2.1-Math.abs(k)*.05,fz+Math.cos(a)*1.4);root.add(m);
   put('pole',0xe2a93f,fx+Math.sin(a)*1.33,m.position.y,fz+Math.cos(a)*1.33,.66,.12,.66,new T.Quaternion().setFromEuler(new T.Euler(Math.PI/2,a,0,'YXZ')));return m;
 });
 // 배꼬리의 분사구. 갑판에서는 안 보이고 별바다를 날 때 불을 뿜는다.
 const flames=[-2.3,2.3].map(x=>{
   const f=new T.Group();f.position.set(x,-1.1,-15.5);
   for(const [r,l,c,o] of [[.62,5.6,0xff8a2c,.5],[.34,3.6,0xfff0b8,.9]]){const m=new T.Mesh(new T.ConeGeometry(r,l,14,1,true).translate(0,l/2,0).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}));f.add(m)}
   root.add(f);return f;
 });
 wood.finish(true,true);
 root.traverse(o=>{if(o.material&&plain.has(o.material)){o.material=o.material.clone();o.material.onBeforeCompile=thin;o.material.customProgramCacheKey=()=>'starship'}});

 const at=(id,p)=>p.x-SLOTS[id].x,pick=(xs,x)=>xs.reduce((b,v,i)=>Math.abs(v-x)<Math.abs(xs[b]-x)?i:b,0);
 const third=x=>x<-.45?-1:x>.45?1:0;
 const degree=s=>` · 지금 ${s.angle}도`;
 const prompts={
  fuel:(s,x)=>{const i=pick(slot4,x);return `E — ${jars[i]}/${ROOM} 병 ${s.jars[i]?'도로 담기':'붓기'}`},
  gear:(s,x)=>`E — ${['왼쪽','가운데','오른쪽'][pick(slot3,x)]} 톱니 끼우기`,
  rope:(s,x)=>['E — 각 줄이기','E — 돛줄 당기기','E — 각 키우기'][third(x)+1]+degree(s),
  seal:(s,x)=>['E — 판 돌리기','E — 도장 찍기','E — 판 뒤집기'][third(x)+1]
 };
 const acts={
  fuel(s,x){const ok=pour(s,pick(slot4,x));if(!ok&&poured(s)>ROOM)tell('넘쳐흐른다. 다른 병이 있을까.');return ok},
  gear(s,x){const ok=fit(s,pick(slot3,x)),n=BIG/cogs[s.cog];spun=0;if(!ok)tell(`큰 톱니 한 바퀴에 작은 톱니가 ${n}바퀴 돈다.`);return ok},
  rope(s,x){const k=third(x);if(k){bend(s,k);return false}const ok=pull(s);if(!ok)tell(corners[0]+corners[1]+s.angle<180?'줄이 헐겁다. 세 각을 모아도 반듯한 줄이 안 된다.':'줄이 너무 팽팽하다. 세 각을 모으면 반듯한 줄을 넘는다.');return ok},
  seal(s,x){const k=third(x);if(k){(k<0?spin:mirror)(s);return false}const ok=press(s);if(!ok)tell('찍힌 무늬가 쪽지와 다르다.');return ok}
 };
 let spun=9,turned=0,power=0;
 const glow=new T.Color(0xffc04a);
 return {
  reach:(p,s)=>Object.values(stations).find(({id,x,z,i})=>!s.lit[i]&&Math.abs(p.x-x)<1.5&&p.z>z&&p.z<z+2)?.id??null,
  prompt:(id,p,s)=>prompts[id](s,at(id,p)),act:(id,p,s)=>acts[id](s,at(id,p)),goal:id=>GOALS[id],
  // lit: 엔진 창에 켜 둘 불의 수(점화 장면이 하나씩 켠다). throttle: 분사구의 세기.
  update(clock,dt,s,near,show,throttle){
    for(const {id,page,lamp,i} of Object.values(stations)){
      page.userData.paint(s,keys[id](s));
      const on=s.lit[i],b=on?1:s.book?.35+.3*Math.sin(clock*3+i):0;
      lamp.material.color.setHex(on?0xffd06a:0x7d6a55);lamp.material.emissive.copy(glow).multiplyScalar(on?.9:b);
    }
    bottles.forEach((b,i)=>b.visible=!s.jars[i]);
    // 큰 톱니를 한 바퀴 돌려 보인다. 맞는 톱니면 계속 돈다.
    if(s.cog!==null&&(s.lit[1]||spun<1)){const d=dt/(s.lit[1]?5:2.6);spun+=d;turned+=d}
    if(!s.lit[1]&&spun>=1)turned=Math.round(turned);
    big.rotation.z=-turned*Math.PI*2;
    small.forEach((c,i)=>{
      const n=cogs[i],fitted=s.cog===i;
      if(fitted){c.position.set(big.position.x+size*(BIG+n),2.0,G.z-.24);c.rotation.z=Math.PI/2+Math.PI/n+Math.PI/2*BIG/n+turned*Math.PI*2*BIG/n}
      else{c.position.set(G.x+slot3[i],1.02+size*n*.72,G.z+.16);c.rotation.set(-.35,0,0)}
      if(fitted)c.rotation.x=0;
    });
    windows.forEach((w,i)=>{const on=i<show;w.material.color.setHex(on?0xffe2a0:0x20303c);w.material.emissive.setHex(on?0xff9a2c:0).multiplyScalar(on?.9+.12*Math.sin(clock*9+i*2):0)});
    power+=(throttle-power)*(1-Math.exp(-dt*4));
    flames.forEach((f,i)=>{f.visible=power>.02;const k=power*(1+.12*Math.sin(clock*31+i*2)+.08*Math.sin(clock*53));f.scale.set(.6+.4*power,.6+.4*power,Math.max(.01,k))});
  }
 };
}
