// One render loop and one set of quality flags. Nothing here advances the game.
const titles=['기존 화면','입체 장식','표면의 결','들꽃 군락','하늘과 원근','금속과 유약','접촉 그림자','등불의 빛','빛줄기','수면 반사','바람과 꽃잎'];
export const detail={value:10},motion={value:0},nightTint={value:0};
const groups=new Map();
export function layer(node,n){
 let set=groups.get(n);
 if(!set)groups.set(n,set=new Set());
 if(set.size>64)for(const ref of set)if(!ref.deref())set.delete(ref);
 set.add(new WeakRef(node));
 node.visible=detail.value>=n;
 return node;
}
export function chooseStage(n){
 detail.value=Math.max(0,Math.min(10,Number.isFinite(n)?Math.round(n):10));
 for(const [level,set] of groups)for(const ref of set){
   const node=ref.deref();
   if(node)node.visible=level<=detail.value;else set.delete(ref);
 }
}
// Allow the existing resolution controller to act only after reducing
// reflections, shafts and distant decorative density, in that order.
export function budget(){
 let mode='auto',cost=0,late=0,total=0,settled=0,cool=2;
 function reset(){late=total=settled=0}
 return {
   get pressure(){return cost},
   feed(dt,choice){
     if(choice!==mode){mode=choice;cost=choice==='speed'?3:0;reset();cool=2}
     if(mode!=='auto'||dt<=0||dt>.3)return false;
     if((cool-=dt)>0)return cost<3;
     if(dt<.019)settled+=dt;else settled=Math.max(0,settled-4*dt);
     if(cost&&settled>=12){cost--;reset();cool=5;return true}
     if(dt>1/43)late++;
     if(++total>=60){
       if(late>=22&&cost<3){cost++;cool=1;reset();return true}
       total=late=0;
     }
     return cost<3;
   }
 };
}
export const load=budget();
export function panel(renderer,params){
 if(!params.has('art'))return null;
 chooseStage(Number(params.get('art')||10));
 const root=document.createElement('div');
 root.id='art-check';
 root.style.cssText='position:fixed;right:max(12px,env(safe-area-inset-right));top:calc(max(10px,env(safe-area-inset-top)) + clamp(60px,10vh,84px));display:flex;align-items:center;gap:3px;background:#0b282bec;color:#ffedc3;border:1px solid #af9064;border-radius:12px;z-index:50;padding:2px;font:14px/1.3 system-ui;pointer-events:auto;max-width:calc(100vw - 16px)';
 const label=document.createElement('output');
 label.style.cssText='text-align:center;min-width:0;overflow-wrap:anywhere;white-space:pre-line';
 let next=0,total=0,frames=0,ms='';
 const refresh=()=>{
   const info=renderer.info.render;
   label.textContent=detail.value+'/10 '+titles[detail.value]+'\n'+(load.pressure?'절약 '+load.pressure:'기본')+' · '+info.calls+'회'+ms;
 };
 for(const sign of [-1,1]){
   const b=document.createElement('button');
   b.textContent=sign>0?'+':'−';b.type='button';b.setAttribute('aria-label',sign>0?'효과 더하기':'효과 줄이기');
   b.style.cssText='flex:none;width:44px;height:44px;padding:0;font:22px system-ui;color:inherit;background:#194544;border-radius:10px;touch-action:manipulation';
   b.onclick=()=>{chooseStage(detail.value+sign);refresh();b.blur()};
   if(sign>0)root.append(label);
   root.append(b);
 }
 for(const event of ['click','pointerdown','touchstart'])root.addEventListener(event,e=>e.stopPropagation());
 document.body.append(root);refresh();
 return (t,dt)=>{
   total+=dt;frames++;
   if(t>next){next=t+.6;ms=frames>1?' · '+Math.round(1000*total/frames)+'ms':'';total=frames=0;refresh()}
 };
}
