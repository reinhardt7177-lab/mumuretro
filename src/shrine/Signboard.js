// 방마다 걸리는 판 둘 — 왼쪽 벽에 **목표**, 오른쪽 벽에 **힌트**.
//
// ★ 실사용에서 들은 말: "게임의 설명도 없고 어떤 걸 해결해야 하는지도 없다."
//   맞는 말이었다. 프롬프트는 **가까이 갔을 때** 무엇을 누를 수 있는지만 알려 준다.
//   그건 조작 안내지 목표가 아니다. 방에 들어선 아이가 가장 먼저 알아야 할 것은
//   "여기서 무엇을 해내야 하는가"인데, 그걸 말해 주는 것이 아무 데도 없었다.
//
// 힌트 판은 처음엔 꺼져 있다. 헤매는 시간이 쌓여야 켜지고, 더 헤매면 한 단계
// 더 밝아진다. **답은 절대 주지 않는다** — 어디를 봐야 하는지만 말한다.
// 답을 주면 그 순간 이 방은 문제가 아니라 버튼이 된다.
//
// 글씨는 캔버스 텍스처다. 3D에 한글을 넣는 가장 싼 방법이고,
// 폴리곤이 판 한 장뿐이라 로우폴리 예산에 영향이 없다.
import * as THREE from 'three';

const PX = 512, PY = 160;          // 텍스처 해상도
const W = 3.4, H = 1.06;           // 판 크기(u)

function paintPlaque(cv,title,body,dim,bodyWeight=500){
  const c=cv.getContext('2d'),w=cv.width,h=cv.height;
  c.fillStyle='#eee7d3';c.fillRect(0,0,w,h);c.strokeStyle='#927244';c.lineWidth=6;c.strokeRect(8,8,w-16,h-16);
  c.textBaseline='top';c.fillStyle=dim?'#68685f':'#2d3936';c.font='700 50px "Malgun Gothic","Apple SD Gothic Neo",system-ui,sans-serif';c.fillText(title,32,24);
  c.fillStyle='#baa16a';c.fillRect(32,91,w-64,3);
  const {font,lines}=fit(c,body,w-64,h-144,bodyWeight,28,78);
  c.fillStyle=dim?'#68685f':'#24312e';lines.forEach((line,i)=>c.fillText(line,32,112+i*font*1.2));
  return{title,body,dim,font,lines,maxLineWidth:Math.max(0,...lines.map(v=>c.measureText(v).width)),fits:lines.length*font*1.2<=h-144,width:w,height:h};
}

// 장치의 이름표. 판에 들어가는 가장 큰 글씨로 쓴다.
export function labelFont(ctx,text,width,size=100){
  const face=s=>`bold ${s}px "Malgun Gothic", sans-serif`;ctx.font=face(size);
  ctx.font=face(Math.floor(size*Math.min(1,width/ctx.measureText(text).width)));
}

// 같은 2px 간격에서 들어가는 가장 큰 글꼴을 찾는다. 방을 열 때마다
// 모든 안내판을 20여 크기로 한 글자씩 재던 비용을 줄인다.
function fit(ctx,text,width,height,weight,small,large){
  const set=size=>{ctx.font=`${weight} ${size}px "Malgun Gothic","Apple SD Gothic Neo",system-ui,sans-serif`};
  let best,lo=small,hi=large;
  for(let font=large;lo<=hi;font=lo+2*Math.floor((hi-lo)/4)){
    set(font);
    const lines=wrap(ctx,text,width);
    if(lines.length*font*1.2<=height||font===small){
      best={font,lines};lo=font+2;
    }else hi=font-2;
  }
  set(best.font);return best;
}

// 낱말 가운데서 끊으면 4학년이 읽다 멈춘다. 띄어쓴 자리에서 접고, 한 낱말이 줄보다 길 때만 글자에서 접는다.
function wrap(ctx, text, maxW) {
  const out = [];
  let line = '';
  for (const word of text.match(/[^ \n]+|[ \n]/gu)??[]) {
    if (word === '\n') { out.push(line); line = ''; continue; }
    if(ctx.measureText(line+word).width<=maxW){line+=word;continue}
    if(word===' '&&line){out.push(line);line='';continue}
    if(line.endsWith(' ')&&line.length>1){
      out.push(line.slice(0,-1));line='';
      if(ctx.measureText(word).width<=maxW){line=word;continue}
    }
    for(const ch of word){
      if(line&&ctx.measureText(line+ch).width>maxW){out.push(line);line=''}
      line+=ch;
    }
  }
  if (line) out.push(line);
  return out;
}

function paint(cv, title, body, glowHex, dim) {
  const c = cv.getContext('2d');
  c.fillStyle = dim ? '#0a0f12' : '#0d1418';
  c.fillRect(0, 0, PX, PY);
  const glow = '#' + glowHex.toString(16).padStart(6, '0');
  c.strokeStyle = dim ? '#2a3238' : glow;
  c.lineWidth = 4;
  c.strokeRect(6, 6, PX - 12, PY - 12);

  c.textBaseline = 'top';
  c.fillStyle = dim ? '#3c464c' : glow;
  c.font = '700 29px "Malgun Gothic","Apple SD Gothic Neo",system-ui,sans-serif';
  c.fillText(title, 24, 20);

  c.fillStyle = dim ? '#333c42' : '#dfe9ea';
  const {font,lines}=fit(c,body,PX-48,PY-70,600,22,40);
  lines.forEach((l, i) => c.fillText(l, 24, 60 + i * font * 1.2));
}

// side: -1이면 왼쪽 벽(방 안쪽 +x를 봄), +1이면 오른쪽 벽(−x를 봄).
// 걸어 들어오면 목표는 왼쪽에, 힌트는 오른쪽에 눈높이로 지나간다.
// 안쪽 벽에 걸면 읽는 동안 이미 관문 한가운데다.
export function addBoard(scene, seg, side, title, body, glowHex, dim = false) {
  const cv = document.createElement('canvas');
  cv.width = PX; cv.height = PY;
  paint(cv, title, body, glowHex, dim);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true });
  mat.userData.outlineParameters = { visible: false };

  const g = new THREE.Group();
  g.userData.shrineSignboard = true;
  const face=new THREE.Mesh(new THREE.PlaneGeometry(W,H),mat);g.add(face);
  // 뒤판 — 벽에서 살짝 띄워 두께를 준다. 판이 벽에 그려진 그림이 아니라
  // **걸린 물건**으로 보여야 "읽을 것"으로 읽힌다.
  const back = new THREE.Mesh(new THREE.BoxGeometry(W + 0.16, H + 0.16, 0.1),
    new THREE.MeshBasicMaterial({ color: 0x1a262c }));
  back.material.userData.outlineParameters = { visible: false };
  back.position.z = -0.07;
  g.add(back);

  let post;
  if (seg.field) {
    // ★ 열린 사당에는 걸 벽이 없다. 판을 **기둥에 세운다** — 난간 안쪽,
    //   들어서는 자리에서 비스듬히 마주 보게. 벽에 걸린 판은 옆을 봐야 읽혔는데
    //   세운 판은 앞을 보고 걸어도 읽힌다. 굴에서 못 읽던 이유 하나가 여기서 사라진다.
    post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.9, 0.16),
      new THREE.MeshBasicMaterial({ color: 0x1a262c }));
    post.material.userData.outlineParameters = { visible: false };
    post.position.set(0, -H / 2 - 0.95 + 0.06, -0.06);
    g.add(post);
    g.position.set(side < 0 ? seg.x0 + 1.1 : seg.x1 - 1.1, 2.0, seg.z1 - 1.4);
    g.rotation.y = side < 0 ? Math.PI * 0.32 : -Math.PI * 0.32;
  } else {
    g.position.set(side < 0 ? seg.x0 + 0.36 : seg.x1 - 0.36, 2.35, seg.z1 - 2.6);
    g.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
  }
  scene.add(g);

  let plaque=false,plaqueWeight=500,metrics=null,state={title,body,dim},foot,paintFace;
  function redraw(){
    const {title,body,dim}=state;
    if(paintFace)metrics=paintFace(cv,title,body,dim,fit);
    else if(plaque)metrics=paintPlaque(cv,title,body,dim,plaqueWeight);
    else paint(cv,title,body,glowHex,dim);
    tex.needsUpdate=true;
  }
  return {group:g,face,back,get state(){return {...state};},get post(){return post;},get shell(){return[back,post,foot].filter(Boolean);},get metrics(){return metrics;},
    usePlaque(options={}){if(plaque)return;plaque=true;plaqueWeight=options.bodyWeight===700?700:500;cv.width=1024;cv.height=384;face.geometry.dispose();face.geometry=new THREE.PlaneGeometry(2.4,.9);face.position.set(0,1.35,.111);back.geometry.dispose();back.geometry=new THREE.BoxGeometry(2.62,1.10,.16);back.position.set(0,1.35,0);if(post){post.geometry.dispose();post.geometry=new THREE.BoxGeometry(.24,.74,.24);post.position.set(0,.55,-.06);}foot=new THREE.Mesh(new THREE.BoxGeometry(.82,.18,.64),back.material);foot.position.set(0,.09,-.03);g.add(foot);metrics=paintPlaque(cv,state.title,state.body,state.dim,plaqueWeight);tex.needsUpdate=true;},
    useFinish(painter,width,height){
      paintFace=painter;cv.width=width;cv.height=height;redraw();
    },
    set(t,b,d=false){state={title:t,body:b,dim:d};redraw();},
  };
}
