import * as THREE from 'three';
import { STARSAIL } from '../data/starsail.js';
import { expedition } from '../core/Journey.js';

// Read progress only: guidance must never solve a device or change a save.
export function currentQuest(g) {
  const point=(x,z)=>new THREE.Vector3(x,0,z);
  const q=(id,text,target,hint='E · 조사하기')=>({id,text,target,hint});
  if(g.mode==='title')return null;
  if(g.mode==='lab'){
    const s=g.lab.state,v=g.lab.visualBindings;
    if(s.sent)return q('sent','여행의 기록을 소포로 보냈다',null,'탐사 완료');
    if(s.done)return q('send','소포에 여행의 기록 담기',point(v.table.position.x,v.table.position.z+2));
    if(!g.lab.starsail.recovered)return q('recover','우현 손잡이로 소포 건져 올리기',point(STARSAIL.winch.x-1.2,STARSAIL.winch.z),'E · 소포 회수');
    if(g.lab.starsail.recovering)return q('recovering','소포가 갑판에 도착하기를 기다리기',null,'소포를 끌어올리는 중');
    if(!s.hasNote)return q('parcel','소포에서 수첩 찾기',point(v.table.position.x,v.table.position.z+2));
    if(!s.read)return q('read','수첩의 편지에서 항해 단서 읽기',null,'📓 수첩 버튼 · PC는 N · 편지 면');
    if(!s.open)return q('navigation','편지의 단서로 항해 고리 맞추기',point(0,v.con.position.z+1.5),'수첩의 편지 면 · E로 고리 조작');
    return q('depart','출항 장치에서 무무 행성으로 출발하기',point(3.3,v.gimbal.position.z),'E · 출발');
  }
  if(g.mode==='planet'){
    const wind=g.firstTrail?.windDiscovery;
    // Keep the main shrine objective until a feather is actually picked up.
    // Leaving the ridge immediately returns the compass to the main adventure.
    if(wind?.preview || (wind?.song.count && !wind.song.complete
        && g.player.position.distanceToSquared(wind.group.position)<26*26)){
      if(wind.song.complete)return null;
      if(!g.firstTrail.glider)return q('wind-glider','바람고개에서 활공막 챙기기',g.firstTrail.plan.overlook,'E · 활공막 챙기기');
      if(wind.song.count===3)return q('wind-song','금빛 천 아래 바람종 울리기',wind.group.position.clone(),'E · 제비의 노래');
      return q('wind-quill-'+wind.song.count,'제비깃 모으기 ('+wind.song.count+'/3)',null,
        wind.song.count===0?'점프를 길게 눌러 활공하기':wind.remaining.label+' 살펴보기');
    }
    const count=g.shrines.clearedCount();
    const candidates=g.shrines.shrines.filter((s,i)=>!s.cleared&&count>=(g.SHRINES[i].locked||0));
    candidates.sort((a,b)=>g.player.position.angleTo(a.dir)-g.player.position.angleTo(b.dir));
    const s=candidates[0];
    if(!s)return q('home',expedition.active?'범선으로 돌아가기':'범선으로 돌아가 소포 보내기',g.landing.pos.clone(),'E · 범선으로');
    return q('visit-'+g.shrines.shrines.indexOf(s),s.theme.name?`${s.theme.name} 찾기`:`${g.SHRINES[g.shrines.shrines.indexOf(s)].name} 찾기`,s.pos.clone().addScaledVector(s.facing,g.shrines.ENTER_R-.5),'E · 사당 들어가기');
  }
  const r=g.room;
  if(!r)return null;
  if(r.fireAdventure){const t=r.world?.target(g.roomActor);return q('fire-'+(t?.label||'loading'),t?.label||'불의 신전을 불러오는 중이다',t?.point||null,'E · 가까이 가서 장치 살펴보기');}
  if(g.cleared)return q('exit','사당 밖으로 돌아가기',point(0,17),'E · 밖으로');
  if(r.waterAdventure&&!r.bracelet)return q('water-bracelet','물의 팔찌 찾기',r.gates[0].gate.braceletPos.clone(),'E · 팔찌 얻기');
  if(r.spec.id==='strata'){
    const pending=r.gates.find(g=>!g.solved);
    if(pending?.room==='r1'){const d=pending.gate;return q(d.held?'strata-layer-place':'strata-core-read',d.held?'시추 코어에서 읽은 층의 표석에 화석 놓기':'시추 코어의 깊은 끝부터 화석 순서 읽기',d.held?point(0,d.marks[0].z):point(d.coreBit.position.x,d.fossils[0].z+2),'날 쪽이 깊은 끝 · E로 화석을 들고 표석에서 놓기');}
    if(pending?.room==='r3')return q('strata-five-marks','수첩의 표지와 색을 보고 다섯 손잡이 맞추기',point(0,pending.gate.levers[0].z+1.5),'N · 물음 면의 표지와 색 확인');
    if(!pending&&r.final.lit<5){const d=r.final,o=d.orbs.find(o=>!o.placed);return d.held?q('strata-offer-'+d.held.id,'제단 표지를 살펴 구슬의 짝 찾기',point(0,d.gz+7),'N · 수첩의 표지와 색 비교 · E · 바치기'):q('strata-pick-offering','입구에서 지혜의 구슬 들어 올리기',o?.home.clone()||null,'E · 구슬 들기');}
    if(!pending&&r.final.awake<1)return q('strata-awakening','시간의 수호자가 깨어나는 모습을 지켜보기',null,'다섯 지혜가 하나의 기록으로 이어진다');
  }
  if(r.spec.id==='balance'){
    const order=r.gates[0],d=order.gate;
    if(order.solved&&g.roomActor.position.z>d.seg.z0-.4)
      return q('balance-order-exit','첫 문이 열렸다 — 다음 방으로 이동하기',point(0,d.seg.z0-2),'열린 중앙 문을 지나가자');
    if(!order.solved){
      const active=d.stock.slice(0,d.count),placed=active.filter(b=>b.at>=0&&b.at<d.count).length;
      const pan=i=>active.some(b=>b.at===i),scale=point(0,d.scale.position.z+2);
      if(pan(5)&&pan(6))return q('balance-observe','내려간 접시가 더 무겁다 — 두 상자 비교하기',scale,'상자 표식을 기억하고, 다른 쌍도 비교하자');
      if(placed===d.count)return q('balance-retry','순서가 다르다 — 저울로 다시 비교하기',scale,'번호 받침의 상자도 다시 들 수 있다');
      if(d.comparisonSeen||placed){
        const slot=d.cells.find((c,i)=>i<d.count&&!active.some(b=>b.at===i));
        return q('balance-place-'+placed,`비교한 상자를 가벼운 순서대로 놓기 (${placed}/${d.count})`,point(slot.x,slot.z+1.4),'확신이 없으면 저울에서 다른 쌍을 비교하자');
      }
      if(d.held!==null){const c=d.cells[pan(5)?6:5];return q('balance-pan','빈 저울 접시에 상자 놓기',point(c.x,c.z+1.4),'접시 가까이에서 E · 터치는 놓기 버튼');}
      return q('balance-compare','저울에 상자 두 개를 올려 비교하기',scale,'3·4·5개 받침으로 도전 선택 · E로 들고 놓기');
    }
    const twin=r.gates.find(x=>x.room==='r2'),t=twin?.gate;
    if(twin?.solved&&g.roomActor.position.z>t.seg.z0-.4)
      return q('balance-twin-exit','두 판이 균형을 이뤘다 — 열린 문으로 이동하기',point(0,t.seg.z0-2),'열린 중앙 문을 지나가자');
    if(twin&&!twin.solved){
      const [left,right]=t.occupancy(),status=`왼쪽 ${left}/2 · 오른쪽 ${right}/2`;
      const actor=g.roomActor.position;
      if(t.held!==null){
        // Pick by walking distance only. Guidance must not choose a weight combination.
        const empty=t.cells.filter((c,i)=>!t.stock.some(b=>b.at===i));
        empty.sort((a,b)=>Math.hypot(a.x-actor.x,a.z+1.2-actor.z)-Math.hypot(b.x-actor.x,b.z+1.2-actor.z));
        const c=empty[0];
        return q('balance-twin-place',`빈 칸에 상자 놓기 — ${status}`,point(c.x,c.z+1.2),'빈 칸 가까이에서 E · 터치는 놓기 버튼');
      }
      if(left+right===4)return q('balance-twin-retry','네 칸을 채웠지만 기울어졌다 — 무게 맞추기',point(0,t.seg.z0+7.5),'판 위 상자도 E로 다시 들어 바꿀 수 있다');
      const stock=t.stock.filter(b=>b.at===-1).sort((a,b)=>actor.distanceToSquared(a.home)-actor.distanceToSquared(b.home));
      const b=stock[0];
      return q('balance-twin-fill',`각 판에 두 상자씩 놓기 — ${status}`,b?point(b.home.x,b.home.z+1.2):point(0,t.seg.z0+7.5),'E로 상자를 들고, 각 판의 빈 칸에서 놓자');
    }
  }
  const gate=r.gates.find(x=>!x.solved);
  if(gate){const seg=r.dungeon.rectOf(gate.room);
    if(r.spec.id==='shadow'&&gate.room==='r3'&&gate.gate.theatre?.mode==='twin'){const d=gate.gate;return q('shadow-twin-'+d.round,d.theatre.objective(),d.theatre.guide(),'E · 가림판 잡기/놓기 · 등불 손잡이로 간격 바꾸기');}
    if(r.waterAdventure){const d=gate.gate,target=d.kind==='carry'?d.ledge.clone():d.kind==='flow'?point(0,seg.z0+1.1):d.altarPos.clone();
      return q('water-'+gate.room,r.goals[gate.room],target,'팔찌로 물의 성질을 바꾸어 길을 만들어 보자');}
    return q(r.spec.id+'-'+gate.room,r.goals[gate.room],point((seg.x0+seg.x1)/2,seg.z1-2),'장치를 살펴보고 퍼즐을 풀어 보자');}
  if(r.waterAdventure)return q('water-audience','물의 신을 만나 지혜를 수첩에 담자',r.final.altar.clone(),'E · 물의 신과 이야기하기');
  if(r.final.solved || r.prize.drop>=0){
    return r.spec.id==='balance'?q('audience','마지막 문을 지나 균형의 신 만나기',point(0,-57),'신에게 다가가기'):q('prize','지혜의 구슬 받아 수첩에 기록하기',r.prize.pos.clone(),'E · 구슬 받기');
  }
  const seg=r.dungeon.rectOf('shrine');
  return q(r.spec.id+'-final',r.goals.shrine,point((seg.x0+seg.x1)/2,seg.z1-2),'장치를 살펴보고 퍼즐을 풀어 보자');
}

// A small walking grid follows open floor rectangles and avoids solid props.
// If a puzzle blocks the route, stop guidance instead of pointing through it.
export function floorRoute(from,to,rects,obstacles=[]) {
  const step=.8,key=(x,z)=>`${x},${z}`;
  const solid=(x,z,o)=>{const dx=(o.x2??o.x)-o.x,dz=(o.z2??o.z)-o.z,t=Math.max(0,Math.min(1,((x-o.x)*dx+(z-o.z)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-o.x-t*dx,z-o.z-t*dz)<o.r+.4;};
  const valid=(x,z)=>rects.some(r=>r.open&&x>=r.x0+.25&&x<=r.x1-.25&&z>=r.z0&&z<=r.z1)
    && !rects.some(r=>r.open===false&&x>=r.x0&&x<=r.x1&&z>=r.z0&&z<=r.z1)
    && !obstacles.some(o=>solid(x,z,o));
  const start=[Math.round(from.x/step),Math.round(from.z/step)],queue=[start],seen=new Map([[key(...start),null]]);
  let end=null;
  for(let i=0;i<queue.length&&i<18000;i++){
    const p=queue[i];if(Math.hypot(p[0]*step-to.x,p[1]*step-to.z)<.7){end=p;break;}
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const n=[p[0]+dx,p[1]+dz],k=key(...n);if(!seen.has(k)&&[.25,.5,.75,1].every(t=>valid((p[0]+dx*t)*step,(p[1]+dz*t)*step))){seen.set(k,p);queue.push(n);}}
  }
  if(!end)return [];
  const path=[];for(let p=end;p;p=seen.get(key(...p)))path.push(new THREE.Vector3(p[0]*step,from.y,p[1]*step));
  return path.reverse();
}

export function buildQuestGuide(getGame) {
  const style=document.createElement('style');style.textContent=`
  #questGuide{position:fixed;top:calc(12px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);width:min(370px,calc(100% - 300px));z-index:30;font:18px/1.4 system-ui;color:#fff3d1;text-align:center}
  #questGuide[hidden],#questGuide [hidden]{display:none!important}
  #questGuide button{width:100%;min-height:48px;display:grid;grid-template-columns:29px minmax(0,1fr);grid-template-areas:'rose quest' 'rose help';align-items:center;gap:1px 10px;border:1px solid #b0b19a99;border-left:3px solid #c9aa6f;border-radius:5px;background:linear-gradient(105deg,#102b2dee,#16332fe6);color:inherit;padding:6px 12px;cursor:pointer;font:inherit;text-align:left;box-shadow:0 3px 14px #0b252942}
  #questGuide button::before{content:'';grid-area:rose;width:29px;height:29px;background:center/contain no-repeat url('assets/ui/navigation-rose.webp');opacity:.8}
  #questGuide button[aria-pressed=true]{border-left-color:#ffe6a2}
  #questGuide button[aria-pressed=true]::before{opacity:1}
  #questGuide button:focus-visible{outline:3px solid #ffe1a2;outline-offset:3px}#questGuide small{grid-area:help;display:block;font-size:12px;line-height:1.33;color:#c5d4c8}#questText{grid-area:quest;display:block;font-weight:650}
  @media(max-width:320px){#questGuide button{grid-template-columns:minmax(0,1fr);grid-template-areas:'quest' 'help'}#questGuide button::before{display:none}}
  #questDirection{margin:8px auto;padding:5px 12px;border-radius:20px;background:#12242bd9;width:fit-content;max-width:100%;font-size:12px}#questArrow{display:inline-block;font-size:25px;color:#ffe09a;text-shadow:0 0 12px #ffc760;vertical-align:middle;margin-right:9px}#questSparks{color:#edc478;animation:questGlow 1.6s ease-in-out infinite;margin-right:7px}@keyframes questGlow{50%{opacity:.3}}@media(prefers-reduced-motion:reduce){#questSparks{animation:none}}
  @media(max-width:650px){#questGuide{top:calc(124px + env(safe-area-inset-top));width:calc(100% - 32px)}#questGuide button{padding:7px 12px;min-height:48px}}
  body.touch-mode #questGuide{font-size:18px}
  @media(max-height:300px){#questGuide{top:12px;left:12px;transform:none;width:calc(100% - 156px)}#questGuide small,#questDirection{display:none!important}#questGuide button{padding:6px 10px;max-height:64px;overflow-y:auto}}
  `;document.head.appendChild(style);
  const el=document.createElement('section');el.id='questGuide';el.hidden=true;el.setAttribute('aria-label','현재 퀘스트');
  el.innerHTML='<button type="button" aria-pressed="false"><small>현재 퀘스트 · 눌러서 길 안내</small><span id="questText" aria-live="polite"></span></button><div id="questDirection" hidden><span id="questSparks" aria-hidden="true">✦ ·</span><span id="questArrow" aria-hidden="true">↑</span><span id="questDistance"></span></div>';document.body.appendChild(el);
  const button=el.querySelector('button'),label=el.querySelector('#questText'),arrow=el.querySelector('#questArrow'),direction=el.querySelector('#questDirection'),detail=el.querySelector('#questDistance');
  const trail=new THREE.Group();trail.name='퀘스트 길잡이';
  // A direct, waist-high destination cue, rendered in one soft particle draw call.
  const canvas=document.createElement('canvas');canvas.width=canvas.height=32;
  const ctx=canvas.getContext('2d'),glow=ctx.createRadialGradient(16,16,0,16,16,16);
  glow.addColorStop(0,'#fff');glow.addColorStop(.18,'#fffffff0');glow.addColorStop(.45,'#ffffff70');glow.addColorStop(1,'#ffffff00');
  ctx.fillStyle=glow;ctx.fillRect(0,0,32,32);
  const count=130,positions=new Float32Array(count*3),colors=new Float32Array(count*3),geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('color',new THREE.BufferAttribute(colors,3).setUsage(THREE.DynamicDrawUsage));
  const material=new THREE.PointsMaterial({map:new THREE.CanvasTexture(canvas),size:.095,vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false});
  material.userData.outlineParameters={visible:false};
  const dust=new THREE.Points(geo,material);dust.name='황금 가루 길';dust.frustumCulled=false;trail.add(dust);
  const seed=i=>{const n=Math.sin(i*127.1+311.7)*43758.5453;return n-Math.floor(n);};
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');let clock=0;
  let enabled=true,lastId='',quest;
  try{enabled=localStorage.getItem('mumu.guide.enabled')!=='false';}catch{}
  button.setAttribute('aria-pressed',String(enabled));
  button.addEventListener('pointerdown',e=>e.stopPropagation());
  button.addEventListener('click',()=>{enabled=!enabled;try{localStorage.setItem('mumu.guide.enabled',String(enabled));}catch{}getGame().input.reset();button.setAttribute('aria-pressed',String(enabled));});
  return {get enabled(){return enabled;},get current(){return quest;},update(dt,hidden=false){
    trail.visible=false;clock+=dt;
    const g=getGame();
    document.body.classList.toggle('chronicle-overview',!hidden&&g.mode==='room'&&g.room?.spec.id==='strata'&&(g.roomActor?.cameraProfile()?.overviewMix??0)>.9);
    quest=currentQuest(g);el.hidden=hidden||!quest;if(el.hidden)return;
    if(quest.id!==lastId||label.textContent!==quest.text){lastId=quest.id;label.textContent=quest.text;}
    button.querySelector('small').textContent=enabled?'현재 퀘스트 · 안내 끄기':'현재 퀘스트 · 눌러서 길 안내';
    direction.hidden=!enabled;if(!enabled)return;
    if(!quest.target){arrow.hidden=true;detail.textContent=quest.hint;return;}
    const actor=g.mode==='planet'?g.player:g.roomActor,from=actor.position,up=g.mode==='planet'?from.clone().normalize():new THREE.Vector3(0,1,0);
    let target=quest.target,dist=g.mode==='planet'?from.angleTo(target)*from.length():from.distanceTo(target);
    if(dist<(g.mode==='lab'?.65:1.8)){arrow.hidden=true;detail.textContent=quest.hint;return;}
    const forward=new THREE.Vector3();g.engine.camera.getWorldDirection(forward);forward.addScaledVector(up,-forward.dot(up)).normalize();
    const right=forward.clone().cross(up).normalize(),toward=target.clone().sub(from);toward.addScaledVector(up,-toward.dot(up)).normalize();
    if(toward.lengthSq()>.1){
      if(trail.parent!==g.engine.scene)g.engine.scene.add(trail);trail.visible=true;
      const time=reduced.matches?0:clock;
      const end=target.clone();
      const firePath=g.room?.fireAdventure?g.room.world.guidePoints(actor):null;
      const lengths=firePath?.slice(1).map((p,i)=>p.distanceTo(firePath[i]));
      const total=lengths?.reduce((a,b)=>a+b,0)||0;
      if(g.mode!=='planet')end.y=actor.floorAt(end.x,end.z);
      const side=toward.clone().cross(up).normalize();
      for(let i=0;i<count;i++){
        const phase=(i/count+time*.19)%1;
        const p=from.clone().lerp(end,phase);
        if(total){let d=phase*total,j=0;while(j<lengths.length-1&&d>lengths[j])d-=lengths[j++];p.copy(firePath[j]).lerp(firePath[j+1],d/(lengths[j]||1));}
        p.addScaledVector(side,(seed(i)-.5)*.16+Math.sin(time*1.3+i)*.012);
        const normal=g.mode==='planet'?p.clone().normalize():up;
        if(g.mode==='planet')p.copy(g.planet.surfaceAt(normal));
        p.addScaledVector(normal,(firePath?.2:.75)+(seed(i+count)-.5)*.10+Math.sin(time*2+i)*.015);
        p.toArray(positions,i*3);
        const fade=Math.min(1,phase*9,(1-phase)*6),spark=.65+.35*Math.pow(Math.sin(time*2.3+i*1.7),6);
        colors[i*3]=fade*spark;colors[i*3+1]=fade*spark*(.57+seed(i+7)*.22);colors[i*3+2]=fade*spark*.16;
      }
      geo.attributes.position.needsUpdate=true;geo.attributes.color.needsUpdate=true;
    }
    arrow.hidden=false;arrow.style.transform=`rotate(${Math.atan2(toward.dot(right),toward.dot(forward))}rad)`;
    detail.textContent=g.mode==='planet'?`목적지 방향 · 약 ${Math.ceil(dist)}걸음`:'금빛이 가리키는 목적지로 이동';
  }};
}
