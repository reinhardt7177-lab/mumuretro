// 시작 화면 — **정지 그림이 아니라 게임 안이다.**
//
// ★ 링크 미리보기(assets/cover.jpg)를 만들면서 알게 된 것: 사당 앞에서 빛기둥을
//   올려다보는 그 한 컷이 이 게임을 가장 잘 말한다. 그런데 표지로만 쓰고
//   정작 게임을 열면 곧장 지하실 침상이었다 — **링크에서 본 것과 화면이 달랐다.**
//   그래서 그 컷을 그대로 시작 화면으로 만든다. 다만 그림을 붙이지 않는다.
//   같은 자리에 실제로 서서 실제로 렌더한다. 풀이 흔들리고 빛기둥이 숨쉬고
//   카메라가 아주 느리게 돈다 — 눌러 보기 전에 이미 살아 있는 화면이어야 한다.
//
// ★ 여기 글씨는 캔버스 위 DOM이다. 3D 텍스트로 만들면 안개·후처리·해상도에
//   전부 끌려다니고, 무엇보다 링크(mumuclass.kr)를 누를 수가 없다.
//
// 규칙
//   · 시작·이어하기를 버튼으로 구분한다. 새 탐사는 기존 기록을 확인하고 시작한다.
//   · 만든 이 링크만 예외다 — 거기서는 시작이 아니라 그 주소로 간다.
//   · Enter·Space와 터치 모두 같은 버튼으로 시작한다.
const CSS = `
#title {
  --paper:#fff4d9;
  --brass:#e6c58a;
  position:fixed;inset:0;z-index:42;display:none;overflow:auto;color:var(--paper);
  font-family:'IBM Plex Sans KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif;
  background:linear-gradient(90deg,rgba(10,25,28,.94) 0%,rgba(12,33,34,.88) 23%,rgba(16,39,37,.55) 36%,transparent 62%);
  scrollbar-width:thin;-webkit-tap-highlight-color:transparent;
}
#title.on{display:block}
#title.out{opacity:0;transition:opacity .42s ease}
#title .menu{
  box-sizing:border-box;width:min(44vw,580px);min-height:100%;padding:clamp(30px,10vh,110px) 0 max(8px,env(safe-area-inset-bottom)) max(5.6vw,env(safe-area-inset-left));
  display:flex;flex-direction:column;align-items:flex-start;gap:clamp(16px,4.2vh,44px);
}
#title .lock{margin:auto 0 0;max-width:100%;text-shadow:0 2px 12px #081c2099}
#title .wordmark{display:flex;align-items:center;gap:clamp(10px,1.2vw,20px)}
#title .rose{width:clamp(46px,4.5vw,72px);height:auto;flex:none;filter:drop-shadow(0 3px 5px #020c0bcc)}
#title .t{margin:0;font-family:'Noto Serif KR','Batang','AppleMyungjo',serif;font-size:clamp(40px,4.9vw,80px);font-weight:700;letter-spacing:-.075em;line-height:1.18;color:var(--paper)}
#title .rule{height:1px;width:min(100%,258px);margin:clamp(11px,2.3vh,24px) 0;background:linear-gradient(90deg,var(--brass),#e6c58a1a)}
#title .s1,#title .s2,#title .fin{margin:0;line-height:1.55;word-break:keep-all;overflow-wrap:anywhere}
#title .s1{font-size:clamp(16px,1.5vw,23px);letter-spacing:.04em;font-weight:600}
#title .s2,#title .fin{font-size:clamp(14px,1.2vw,18px);color:#d9dfcf;margin-top:3px}
#title .actions{display:flex;align-items:stretch;flex-direction:column;gap:8px;width:min(100%,320px)}
#title .actions p{margin:0;color:#e3e6d9;font-size:14px;line-height:1.55;word-break:keep-all;overflow-wrap:anywhere}
#title .actions .save-info{margin-bottom:2px}
#title .actions .save-detail{color:#cbd3c7;font-size:13px;margin-top:3px}
#title button{font-family:inherit;font-size:16px;line-height:1.4;font-weight:700;min-height:44px;padding:9px 16px;border:1px solid transparent;border-radius:4px;text-align:left;cursor:pointer}
#title .go,#title .together{display:flex;align-items:center;justify-content:space-between;gap:12px}
#title .go{color:#1f3029;background:linear-gradient(110deg,#f3db9e,#d4ae6f);box-shadow:inset 0 0 0 1px #f8e8bc8c,0 2px 8px #06181757}
#title .go::after,#title .together::after{content:'';width:7px;height:7px;flex:none;border:solid currentColor;border-width:1.5px 1.5px 0 0;transform:rotate(45deg)}
#title .together,#title .secondary{background:#122e30ed;color:#f4efd9;border-color:#c9bf936e}
#title .secondary{text-align:center;font-size:14px}
#title button:hover{filter:brightness(1.12)}
#title :is(button,a):focus-visible{outline:3px solid #fff5bf;outline-offset:3px}
#title .confirm-row{display:flex;flex-wrap:wrap;gap:8px}
#title .confirm-row button{flex:1 1 112px}
#title .by{margin:0 0 auto;justify-content:flex-start}
#title [hidden]{display:none!important}
body.titling #hint,body.titling #prompt,body.titling #touchUI{display:none!important}
@media (max-width:680px){
  #title{background:linear-gradient(0deg,#102524 0%,#122c2aee 34%,#122c2a80 59%,transparent 82%)}
  #title .menu{width:100%;padding:24px max(22px,env(safe-area-inset-right)) max(8px,env(safe-area-inset-bottom)) max(22px,env(safe-area-inset-left));gap:12px}
  #title .lock{margin-top:auto}
  #title .rose{width:42px}
  #title .actions{width:min(100%,360px)}
  #title .by{margin:0}
}
@media (max-height:510px) and (min-width:681px){
  #title{background:linear-gradient(90deg,#112829eb,#11282990 31%,transparent 54%,#122829ca 83%,#112829f0)}
  #title .menu{display:grid;grid-template-columns:minmax(0,.9fr) minmax(0,1fr);grid-template-areas:'lock actions' 'by actions';width:100%;align-content:center;align-items:center;justify-content:space-between;gap:0 20vw;padding:12px max(4vw,env(safe-area-inset-right)) 12px max(4vw,env(safe-area-inset-left))}
  #title .actions{grid-area:actions;justify-self:end;gap:6px}
  #title .lock{grid-area:lock;margin:0}
  #title .by{grid-area:by;margin:0}
  #title .t{font-size:clamp(34px,4.3vw,50px)}
  #title .rose{width:38px}
}
@media (max-width:680px) and (max-height:510px){
  #title{background:linear-gradient(90deg,#102524f7,#112b29e8 68%,#112b2988)}
  #title .menu{padding-top:12px}
  #title .rule{margin:6px 0}
  #title .t{font-size:33px}
  #title .rose{width:33px}
}
@media (max-width:270px){
  #title .wordmark{flex-wrap:wrap}
  #title .t{font-size:27px;word-break:keep-all}
}
@media (prefers-reduced-motion:reduce){#title.out{transition:none}}
`;


export function buildTitle(onStart, { save = null, saveStatus = 'empty', onNew = () => true, onTogether = () => {} } = {}) {
  const style = document.createElement('style'); style.textContent=CSS; document.head.appendChild(style);
  const el = document.createElement('div'); el.id = 'title';
  const wordmark='<div class="wordmark"><img class="rose" src="assets/ui/navigation-rose.webp" width="160" height="160" alt=""><h1 class="t">무무 행성</h1></div>';
  el.innerHTML = '<div class="menu"><div class="lock">'+wordmark+'<div class="rule"></div><p class="s1">작은 별을 걸어서</p><p class="s2">사당 여섯 · 수첩 한 권</p></div>'
    + '<div class="actions"><p class="save-info"></p><button class="go" type="button">탐사 시작</button><button class="together" type="button">같이 하기 · 최대 3명</button><button class="secondary new" type="button" hidden>새 탐사 시작</button><p class="save-detail">이 브라우저에 자동 저장된다.</p><div class="confirm-row" hidden><button class="secondary cancel" type="button">이어갈 기록 유지</button><button class="secondary confirm" type="button">새로 시작</button></div></div>'
    + '</div>';
  // The shared planet also mounts this module without a title or loading screen.
  const credits = document.querySelector('#load .by')?.cloneNode(true);
  if (credits) {
    credits.addEventListener('pointerdown', e => e.stopPropagation());
    credits.addEventListener('click', e => e.stopPropagation());
    el.querySelector('.menu').append(credits);
  }
  document.body.appendChild(el);
  let live = false, going = false, ending = false, confirming = false;
  const go = el.querySelector('.go'), info = el.querySelector('.save-info');
  const together=el.querySelector('.together');
  together.addEventListener('click',()=>{if(!live||going||confirming)return;start();onTogether();});
  const fresh = el.querySelector('.new'), confirmRow = el.querySelector('.confirm-row');
  const detail = el.querySelector('.save-detail');
  const savedInfo = save ? '구슬 '+save.progress.cleared.length+'/6 · '+new Date(save.savedAt).toLocaleString('ko-KR', {month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})+' 기록'
    : '걷고, 실험하고, 나만의 수첩을 채운다.';
  info.textContent = savedInfo;
  if (save) {
    go.textContent = save.progress.lab.sent ? '완성한 기록 보기' : '이어서 탐사'; fresh.hidden = false;
    detail.textContent = '탐사 기록을 자동 저장한다. 여섯 사당의 장치와 진행을 이어간다. 위험 구간은 안전한 위치에서 시작한다.';
  } else if (saveStatus === 'invalid') {
    detail.textContent = '이전 기록을 읽지 못했다. 새 탐사를 시작하면 이전 기록은 백업으로 남긴다.';
  } else if (saveStatus === 'unavailable') {
    detail.textContent = '이 브라우저에서 저장을 사용할 수 없다. 창을 닫으면 진행이 사라진다.';
  }
  const start = (resume = !!save) => {
    if (!live || going || confirming) return;
    if (!resume) onNew();
    going = true; live = false; document.activeElement?.blur();
    el.classList.add('out'); document.body.classList.remove('titling');
    setTimeout(() => { if (!ending) el.classList.remove('on','out'); }, 430);
    onStart(resume);
  };

  go.addEventListener('click', () => { if (ending) location.reload(); else start(); });
  fresh.addEventListener('click', () => {
    confirming = true; together.hidden=true; go.hidden = fresh.hidden = true; confirmRow.hidden = false;
    info.textContent = '새 탐사를 시작할까? 이전 기록 한 개는 백업으로 남긴다.';
    el.querySelector('.cancel').focus();
  });
  const cancel = () => {
    confirming = false; together.hidden=false; confirmRow.hidden = true; go.hidden = false; fresh.hidden = !save;
    info.textContent = savedInfo; go.focus();
  };
  el.querySelector('.cancel').addEventListener('click', cancel);
  el.querySelector('.confirm').addEventListener('click', () => { confirming = false; start(false); });
  addEventListener('keydown', e => {
    if (!live || e.repeat) return;
    if (e.code === 'Escape' && confirming) { cancel(); e.preventDefault(); return; }
    if (e.target.closest?.('button,a') || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === 'Enter' || e.code === 'Space') { start(); e.preventDefault(); }
  });
  const endCard = () => {
    ending = true; together.hidden=true; live = false; el.classList.add('on','end'); el.classList.remove('out');
    el.querySelector('.lock').innerHTML = wordmark+'<div class="rule"></div><p class="s1">끝</p><p class="fin">기록은 간직하고, 물음을 건넨다 — 다음 여행자에게.</p>';
    go.textContent = '시작 화면으로'; go.hidden = false; fresh.hidden = confirmRow.hidden = true;
    info.textContent = '여섯 개의 물음이 한 권의 기록이 되었다.';
    detail.textContent = '완성한 기록은 이 브라우저에 남아 있다.';
    document.body.classList.add('titling'); go.focus();
  };
  return { endCard, get isEnding(){return ending;},
    show(){live=true;el.classList.add('on');document.body.classList.add('titling');},
    get isOpen(){return live;}, start, el };
}
