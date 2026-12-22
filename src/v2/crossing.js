import {expedition,canVisit,gates,routes} from '../core/Journey.js';

// The two terrain systems use different coordinate frames and render passes.
// Keep their DOM, camera and GPU objects alive across trips. Only the mounted
// scene runs. No navigation, second page, title screen or analytics request.
function sceneShell(){
  const body=document.createElement('body');
  body.innerHTML=`<canvas id="c"></canvas><div id="prompt"></div><div id="note"></div><div id="hint"></div>
    <div id="save-status" role="status" hidden></div>
    <button id="coast-return" type="button">↩ 나루로</button>`;
  return {body,styles:['expedition.css','field-hud-v01.css'].map(name=>{
    const link=document.createElement('link');
    link.rel='stylesheet';link.href='assets/ui/'+name;return link;
  })};
}
function swap(from,to){
  from.styles=[...document.head.querySelectorAll('link[rel="stylesheet"]:not(#journey-style),style')];
  for(const node of from.styles)node.remove();
  document.body=to.body;
  document.head.append(...to.styles);
  window.dispatchEvent(new Event('resize'));
}
export function crossing(book,{pause,resume,save,announce}){
  const coast={body:document.body}, wild=sceneShell();
  const back=wild.body.querySelector('#coast-return');
  let switching=false,engine;
  const curtain=document.createElement('div');
  curtain.className='passage';curtain.setAttribute('role','status');
  const label=document.createElement('strong'),detail=document.createElement('span');
  const cancel=document.createElement('button');
  cancel.textContent='탐사 입구로 돌아가기';
  cancel.onclick=()=>{
    // A stalled module may still be installing listeners. Remounting the
    // coast in a clean document avoids running that code over the live HUD.
    if(book.returnHome())location.reload();
    else detail.textContent='저장 공간을 확인한 뒤 다시 열어 주세요.';
  };
  curtain.append(label,detail,cancel);
  // Install after the coastal controller and before the interior engine.
  // Events must not open a second notebook while the other scene is asleep.
  const gate=e=>{if(!expedition.active||switching)e.stopImmediatePropagation()};
  for(const event of ['keydown','keyup'])window.addEventListener(event,gate);
  function showPassage(name){
    switching=true;expedition.preparing=true;
    label.textContent=name;
    detail.textContent=engine?'장면을 준비하고 있어요':'지형과 장치를 준비하고 있어요';
    cancel.hidden=true;
    const slow=setTimeout(()=>{
      detail.textContent='첫 탐사 준비에 시간이 걸리고 있어요.';
      cancel.hidden=false;
    },25000);
    document.documentElement.append(curtain);
    return ()=>{
      clearTimeout(slow);curtain.remove();
      switching=false;expedition.preparing=false;
    };
  }
  expedition.showPassage=showPassage;
  async function travel(id,restoring=false){
    if(switching||expedition.active||!canVisit(id,book.cleared)&&!restoring)return;
    pause();
    const hide=showPassage(routes.find(g=>g.id===id)?.name??'별돛범선');
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
    if(!restoring)save();
    expedition.active=true;expedition.book=book;expedition.leave=home;
    expedition.direct=gates.some(g=>g.id===id);
    book.enter(id);
    back.textContent=expedition.direct?'↩ 입구로':id==='ridge'?'↩ 고개로':'↩ 나루로';
    swap(coast,wild);
    try{
      engine??=await import('../boot.js');
      await engine.joinExpedition(id,restoring);
    }catch(error){
      console.error('Expedition',error);
      switching=false;home(true);
      announce('탐사 지역을 열지 못했어요. 연결을 확인한 뒤 다시 시도해 주세요.',6);
    }finally{hide()}
  }
  function home(recover=false){
    if(!expedition.active||switching)return;
    if(engine&&!engine.pauseExpedition()&&!recover)return;
    expedition.active=false;
    book.returnHome();
    swap(wild,coast);
    curtain.remove();
    resume();
  }
  back.onclick=()=>home();
  return {travel,get busy(){return switching||expedition.active}};
}
