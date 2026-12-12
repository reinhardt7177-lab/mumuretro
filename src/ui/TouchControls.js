// 터치 조작 — 화면 버튼.
//
// ★ 재설계 전에는 모바일 버튼이 있었는데 다시 세우면서 빠졌고, Input에
//   requestJump()/setHoldJump()만 껍데기로 남아 있었다. 그래서 터치 기기에서는
//   걷고 둘러보는 것까지만 되고 **사당에 들어갈 수조차 없었다**(점검에서 확인).
//
// 아트 바이블 「상시 표시는 다섯뿐」과 부딪히지 않는 방법:
//   · 이동용 버튼은 터치 기기에서만, 수첩 버튼은 PC에서도 나타난다
//   · E 버튼은 **할 수 있는 일이 있을 때만** 뜬다. 프롬프트가 'E —'로 시작하면
//     그게 곧 "지금 누를 것이 있다"는 신호다. 늘 떠 있는 버튼이 아니다
//   · 수첩과 지도는 얻은 뒤에만 표시한다
//
// 자리: 오른쪽 아래. 왼쪽 절반은 이동 조이스틱이고 오른쪽 절반은 시점 드래그인데,
// 버튼은 캔버스의 형제 요소라 버튼을 누른 손가락은 캔버스로 내려가지 않는다.
const CSS = `
#touchUI{position:fixed;right:calc(14px + env(safe-area-inset-right));
  bottom:calc(18px + env(safe-area-inset-bottom));z-index:30;
  display:flex;flex-direction:column;align-items:flex-end;gap:12px;
  font-family:system-ui,'Malgun Gothic',sans-serif;-webkit-user-select:none;user-select:none;
  touch-action:none}
/* PC에서는 수첩만 표시한다. 터치 이동 버튼을 켜거나 조작 안내를 바꾸지 않는다. */
#touchUI:not(.on) button:not(#tcNote){display:none}
#touchUI button{
  -webkit-tap-highlight-color:transparent;appearance:none;cursor:pointer;
  display:grid;place-items:center;border-radius:999px;
  background:rgba(14,22,26,.62);border:1px solid rgba(180,214,220,.34);
  color:#dfe9ea;backdrop-filter:blur(4px);transition:transform .08s ease,background .12s ease}
#touchUI button:active{transform:scale(.92);background:rgba(111,227,210,.28)}
#touchUI button:focus-visible{outline:2px solid #6fe3d2;outline-offset:3px}
#tcAct{width:78px;height:78px;font-size:15px;font-weight:600;letter-spacing:.02em;
  border-color:rgba(111,227,210,.72);background:rgba(20,46,46,.72)}
#tcAct[hidden]{display:none}
#tcJump{width:60px;height:60px;font-size:12px}
#tcMap[hidden],#tcNote[hidden],#tcFull[hidden]{display:none}
#tcMap,#tcNote,#tcFull{width:46px;height:46px;font-size:18px;position:fixed;
  right:calc(14px + env(safe-area-inset-right))}
#tcMap{top:calc(14px + env(safe-area-inset-top))}
#tcNote{top:calc(68px + env(safe-area-inset-top))}
#tcNote:hover{background:rgba(20,46,46,.85);border-color:rgba(111,227,210,.72)}
#tcNote:focus-visible{outline:2px solid #6fe3d2;outline-offset:3px}
#touchUI:not(.on) #tcNote::after{content:'N';position:absolute;right:-3px;bottom:-3px;
  width:17px;height:17px;display:grid;place-items:center;border-radius:5px;
  background:#dfe9ea;color:#16242c;font-size:10px;font-weight:700;line-height:1}
#tcFull{top:calc(122px + env(safe-area-inset-top))}
@media (max-height:520px){#tcAct{width:64px;height:64px;font-size:13px}
  #tcJump{width:52px;height:52px}}
/* 태블릿 — 폰 크기 버튼을 10인치 화면에 그대로 두면 손가락이 아니라 눈이 먼저
   찾아야 한다. 손가락이 닿는 기기이면서 화면이 넓으면 키운다. */
@media (any-pointer:coarse) and (min-width:820px) and (min-height:620px){
  #touchUI{gap:16px;right:calc(24px + env(safe-area-inset-right));
    bottom:calc(28px + env(safe-area-inset-bottom))}
  #tcAct{width:100px;height:100px;font-size:19px}
  #tcJump{width:76px;height:76px;font-size:14px}
  #tcMap,#tcNote,#tcFull{width:58px;height:58px;font-size:22px;
    right:calc(24px + env(safe-area-inset-right))}
  #tcMap{top:calc(20px + env(safe-area-inset-top))}
  #tcNote{top:calc(86px + env(safe-area-inset-top))}
  #tcFull{top:calc(152px + env(safe-area-inset-top))}
}`;

export function buildTouchControls(input, mapPage, notebook) {
  const style = document.createElement('style');
  style.textContent = CSS + `
#touchUI #tcNote{width:112px;display:flex;justify-content:center;gap:8px;border-radius:14px;background:#fff0c5;color:#302514;border:2px solid #e1b75d;font-size:18px;font-weight:800;box-shadow:0 3px 14px #0008}
#touchUI #tcNote[hidden]{display:none}
#touchUI #tcNote:hover{background:#fff8df;color:#211b12}
#touchUI #tcNote img{width:30px;height:30px;object-fit:contain;flex:none}
#touchUI #tcTools{display:none}
body.touch-mode #touchUI #tcNote{min-height:44px}
`;
  document.head.appendChild(style);

  const el = document.createElement('div');
  el.id = 'touchUI';
  el.innerHTML = `
    <button id="tcTools" type="button" aria-label="화면 도구와 조작 안내" aria-expanded="false" aria-controls="tcMap tcFull mute gfx hint">도구</button>
    <button id="tcFull" aria-label="전체 화면" hidden>⛶</button>
    <button id="tcMap" aria-label="지도">🗺</button>
    <button id="tcNote" type="button" aria-label="탐사 수첩 열기" aria-controls="nb"
      aria-expanded="false" aria-keyshortcuts="N" title="탐사 수첩 열기 (N)" hidden><img src="assets/ui/notebook-icon.webp" alt="" width="30" height="30"><span>수첩</span></button>
    <button id="tcJump" aria-label="점프">점프</button>
    <button id="tcAct" aria-label="상호작용" hidden>E</button>`;
  document.body.appendChild(el);

  const bAct = el.querySelector('#tcAct');
  const bJump = el.querySelector('#tcJump');
  const bMap = el.querySelector('#tcMap');
  const bFull = el.querySelector('#tcFull');
  const bNote = el.querySelector('#tcNote');
  const toolsButton=el.querySelector('#tcTools');
  const narrow=matchMedia('(max-width:320px), (max-height:320px) and (max-width:700px)');
  function setTools(open) {
    document.body.classList.toggle('field-tools-open',open);
    toolsButton.setAttribute('aria-expanded', String(open));
  }
  toolsButton.addEventListener('click',event=>{
    event.stopPropagation();
    setTools(toolsButton.getAttribute('aria-expanded')!=='true');
  });
  document.addEventListener('pointerdown',event=>{
    if(!document.body.classList.contains('field-tools-open'))return;
    if(!event.target.closest?.('#tcTools,#tcFull,#tcMap,#mute,#gfx,#hint'))setTools(false);
  },{capture:true});
  document.addEventListener('click',event=>{
    if(document.body.classList.contains('field-tools-open') && event.target.closest?.('#tcMap,#tcFull,#mute,#gfx'))setTools(false);
  },{capture:true});
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&document.body.classList.contains('field-tools-open')){
      setTools(false);toolsButton.focus();event.preventDefault();
    }
  });
  narrow.addEventListener('change',()=>setTools(false));

  // 버튼을 누른 손가락이 시점 드래그로도 새지 않게 막는다.
  const tap = (btn, down, up) => {
    let held = false;
    const end = () => { if (!held) return; held = false; if (up) up(); };
    btn.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault(); e.stopPropagation();
      held = true;
      btn.setPointerCapture?.(e.pointerId);
      down();
    });
    btn.addEventListener('pointerup', (e) => { e.preventDefault(); e.stopPropagation(); end(); });
    btn.addEventListener('pointercancel', end);
    btn.addEventListener('lostpointercapture', end);
    btn.addEventListener('keydown', (e) => {
      if (e.code !== 'Enter' && e.code !== 'Space') return;
      e.preventDefault(); e.stopPropagation();
      if (e.repeat) return;
      held = true; down();
    });
    btn.addEventListener('keyup', (e) => {
      if (e.code !== 'Enter' && e.code !== 'Space') return;
      e.preventDefault(); e.stopPropagation(); end();
    });
    btn.addEventListener('blur', end);
    addEventListener('blur', end);
  };

  tap(bAct, () => input.requestAction());
  // 누르고 있으면 계속 뜬다 — Input이 이미 활공을 받아 준다.
  tap(bJump, () => { input.requestJump(); input.setHoldJump(true); },
    () => input.setHoldJump(false));
  // ★ 지도는 수첩의 한 면이 됐다. 버튼은 그 면을 연다 — 화면을 둘로 안 나눈다.
  // Open overlays after pointer-up. Opening on pointer-down lets the trailing
  // synthesized click hit the newly inserted backdrop and immediately close it.
  bMap.addEventListener('pointerdown', (e) => e.stopPropagation());
  bMap.addEventListener('click', (e) => { e.stopPropagation(); const n = notebook(); if (n) { if (n.isOpen && n.tab === 'star') n.setOpen(false);
    else { n.go('star'); n.setOpen(true); } } });
  // 기본 click을 써서 마우스·터치·키보드 Enter/Space로 같은 버튼을 연다.
  bNote.addEventListener('pointerdown', (e) => e.stopPropagation());
  bNote.addEventListener('keydown', (e) => {
    if (e.code === 'Enter' || e.code === 'Space') e.stopPropagation();
  });
  bNote.addEventListener('click', (e) => {
    e.stopPropagation();
    const n = notebook();
    if (n) n.setOpen(!n.isOpen);
  });

  // ── 전체 화면 ────────────────────────────────────────────────────────
  // ★ 카카오톡 안에서 열면 위아래 주소창·탐색바가 화면의 3분의 1을 먹는다.
  //   그 상태에서 수첩을 펴면 남는 자리가 거의 없다(실제로 물음 여섯 중 넷이
  //   잘려 나갔다). 브라우저를 바꾸라고 할 수는 없으니 화면을 되찾는 길을 준다.
  //   지원하지 않는 브라우저에서는 **버튼 자체를 안 만든다** — 눌러도 아무 일도
  //   안 일어나는 버튼은 없느니만 못하다.
  const root = document.documentElement;
  const canFull = !!(root.requestFullscreen || root.webkitRequestFullscreen);
  const inFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  const syncFull = () => {
    bFull.textContent = inFull() ? '⤡' : '⛶';
    bFull.setAttribute('aria-label', inFull() ? '전체 화면 나가기' : '전체 화면');
    bFull.setAttribute('aria-pressed', String(inFull()));
  };
  if (canFull) {
    bFull.hidden = false;
    tap(bFull, () => {
      try {
        const requested = inFull()
          ? (document.exitFullscreen || document.webkitExitFullscreen).call(document)
          : (root.requestFullscreen || root.webkitRequestFullscreen).call(root);
        requested?.catch?.(() => {});
      } catch (e) { /* 막아 둔 브라우저도 있다 — 조용히 넘어간다 */ }
    });
    addEventListener('fullscreenchange', syncFull);
    addEventListener('webkitfullscreenchange', syncFull);
    syncFull();
  }

  // ── 언제 보이는가 ────────────────────────────────────────────────────
  let on = false;
  let onShow = null;
  // ★ 여기서 #hint를 직접 쓰지 않는다. 안내에 "N 수첩"을 적을지 말지는
  //   **수첩을 가졌는지**에 달렸고, 그건 이 파일이 알 일이 아니다.
  const show = () => {
    if (on) return;
    on = true;
    el.classList.add('on');
    document.body.classList.add('touch-mode');
    bNote.title = '탐사 수첩 열기';
    if (onShow) onShow();
  };
  // ★ 예전엔 `(pointer: coarse)` 하나만 봤다. 그건 **주 포인터**가 손가락일 때만
  //   참이다 — 아이패드·갤탭은 걸리지만, 트랙패드가 달린 크롬북이나 서피스 같은
  //   투인원 태블릿은 주 포인터가 마우스라 걸리지 않았다.
  //   그런 기기에서는 **화면을 한 번 만지기 전까지 E 버튼이 아예 없었고**,
  //   E 버튼이 없으면 사당에 들어갈 수가 없다. 만져 봐야 나타나는 버튼은
  //   "만지면 되는 줄 몰랐던 아이"에게는 없는 버튼이다.
  //   그래서 **손가락이 붙어 있기만 하면** 켠다(any-pointer). 키보드는 그대로 산다.
  const touchable = (navigator.maxTouchPoints || 0) > 0
    && matchMedia('(any-pointer: coarse)').matches;
  if (touchable || matchMedia('(pointer: coarse)').matches) show();
  addEventListener('touchstart', show, { once: true, passive: true });

  // ── E 버튼은 할 수 있는 일이 있을 때만 ───────────────────────────────
  // 프롬프트가 'E —'로 시작하면 그게 곧 "지금 누를 것이 있다"는 신호다.
  // 별도 상태를 만들지 않는다 — 만들면 프롬프트와 버튼이 어긋나는 날이 온다.
  const promptEl = document.getElementById('prompt');
  const sync = () => {
    const t = promptEl && promptEl.classList.contains('show') ? promptEl.textContent : '';
    bAct.hidden = !/^E\s/.test(t.trim());
  };
  if (promptEl) {
    new MutationObserver(sync).observe(promptEl,
      { childList: true, characterData: true, subtree: true, attributes: true });
  }
  sync();

  // 지도가 열려 있으면 버튼은 가린다(지도 자체가 탭하면 닫힌다)
  const hideWhileMap = () => {
    const n = notebook();
    el.style.visibility = (n && n.isOpen) ? 'hidden' : '';
    // ★ 눌러도 아무 일 없는 버튼이 가장 나쁘다. 오프닝에서는 수첩도 지도도
    //   아직 손에 없다 — 그 동안은 버튼 자체가 없어야 한다.
    bMap.hidden = !mapPage.has;
    bNote.hidden = !(n && n.has);
    bNote.setAttribute('aria-expanded', String(!!(n && n.isOpen)));
  };

  return {
    update: hideWhileMap,
    get visible() { return on; },
    onShow(fn) { onShow = fn; if (on) fn(); },
    show,                       // 검증용
    get actionVisible() { return !bAct.hidden; },
  };
}
