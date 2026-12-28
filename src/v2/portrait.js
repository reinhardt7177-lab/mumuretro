import * as T from 'three';
import {buildNavigator} from '../sphere/Navigator.js';
import {costume} from './costume.js';
import {breeze} from './breeze.js';
import {poseBook} from './poseBook.js';
import {equipmentFrame} from './portraitFit.js';

// An astrolabe etched into blue glass. The rings stay circular at every
// aspect ratio, including when the tab is zoomed or rotated mid-drag.
function glass(){
 const size=new T.Vector2(),centre=new T.Vector2(),dial={value:0},floor={value:0};
 const backdrop=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   uniforms:{size:{value:size},centre:{value:centre},dial,floorY:floor},
   depthTest:false,depthWrite:false,
   vertexShader:`varying vec2 p;
   void main(){p=uv;gl_Position=vec4(position.xy,1.,1.);}`,
   fragmentShader:`
   varying vec2 p;
   uniform vec2 size,centre;
   uniform float dial,floorY;
   float hash(vec2 x){
     vec3 a=fract(vec3(x.xyx)*vec3(.1031,.1030,.0973));
     a+=dot(a,a.yzx+33.33);
     return fract((a.x+a.y)*a.z);
   }
   float shine(vec2 q){
     vec2 tile=floor(q);
     float seed=hash(tile);
     vec2 d=(fract(q)-.13-.74*vec2(hash(tile+21.),hash(tile-14.)))*63.;
     float star=exp(-dot(d,d)*mix(1.2,.28,seed));
     if(seed>.86){
       vec2 crossray=exp(-abs(d)*1.1-abs(d.yx)*.31);
       star+=.85*(crossray.x+crossray.y);
     }
     return star*seed;
   }
   void main(){
     float s=min(size.x,size.y),scale=max(1.,s/725.);
     vec2 pos=p*size,q=(pos-centre)/s;
     float r=length(q);
     float a=atan(q.y,q.x+.00001)+dial;
     vec3 night=vec3(.018,.079,.146),teal=vec3(.06,.28,.30);
     vec3 glow=vec3(.25,.52,.51);
     vec3 gold=vec3(1.,.813,.48);
     float surf=.42+.07*sin(q.x*3.1-.73)+.041*sin(q.x*5.6+.38);
     vec3 col=mix(night,teal,1.-smoothstep(.02,1.,p.y));
     float veil=exp(-pow(abs(p.y-surf)*5.,2.));
     col+=vec3(.024,.085,.095)*veil;
     col=mix(col,glow,.84*exp(-r*r*6.));
     vec2 sky=pos/scale;
     col+=shine(sky/63.)*mix(gold,vec3(.76,.97,1.),p.y)*.89;
     col+=shine(sky/27.+2.)*.28;
     float band=abs(r-.414)*s;
     float arc=1.-smoothstep(.35,1.22,band);
     arc+=.45*(1.-smoothstep(.15,1.,abs(r-.389)*s));
     float section=abs(fract(a*60./6.2831853+.5)-.5);
     float major=step(.92,fract(a*12./6.2831853+.5)+.5)*step(fract(a*12./6.2831853+.5),.58);
     float ticks=1.-smoothstep(.21,1.17,section*.043*s);
     ticks*=smoothstep(.390,.396,r)*(1.-smoothstep(.398+.013*major,.4+.013*major,r));
     float needle=pow(abs(cos(a*2.)),2500.);
     float points=1.-smoothstep(.009,.012,abs(r-.414)+.003*(1.-needle));
     col+=gold*(arc*.37+ticks*.48+points*needle*.72);
     col+=gold*.08*exp(-abs(r-.415)*53.);
     vec2 foot=vec2(q.x,(pos.y-floorY)/s)*vec2(4.8,32.);
     col*=1.-.55*exp(-dot(foot,foot));
     col*=1.-.48*smoothstep(.35,1.23,r);
     col+=.018*(hash(gl_FragCoord.xy)-.5);
     gl_FragColor=vec4(col,1.);
   }`
 }));
 backdrop.frustumCulled=false;backdrop.renderOrder=-100;
 return {backdrop,size,centre,dial,floor};
}


// Built once, only on the first visit. The inspection puppet shares the
// GLB buffers with the player, but has a separate skeleton, uniforms and
// animation mixer. Pausing mid-swing never changes a grip or a sword timer.
export function makePortrait(renderer,art,restore,armory){
 const $=id=>document.getElementById(id),dialog=$('portrait'),stamp=$('printPilot');
 const buttons=[...dialog.querySelectorAll('[data-shot]')];
 const actor=buildNavigator(new T.Group()),scene=new T.Scene(),lens=new T.PerspectiveCamera(28,1,.03,65);
 const display=poseBook(actor,art,armory);
 breeze(actor,art);
 const controls=actor.userData.navigator,outfit=costume(actor),sky=glass();
 const model={portrait:true,printing:false,vx:0,vz:0,face:0,lookYaw:0};
 const gentle=matchMedia('(prefers-reduced-motion: reduce)');
 const key=new T.DirectionalLight(0xffecce,1.72),rim=new T.DirectionalLight(0x91daff,2.22);
 key.position.set(2.1,3.1,3.7);rim.position.set(-2,2,-2.8);
 scene.add(actor,key,rim,new T.HemisphereLight(0xfffaff,0xffc9a6,1.83),sky.backdrop);
 const clamp=T.MathUtils.clamp,fingers=new Map(),anchor=new T.Vector3();
 let previous=0,time=0,lastHint='',turn=0,tilt=0,zoom=1,yaw=0,elevation=0,span=0,focus=0;
 const fitGear=equipmentFrame(lens),corners={start:0,end:0,high:0};
 let pan=0,edge=0;
 let shot='face',coat,notice=0,drag=0,top=0,bottom=0,width=0,height=0;
 function choose(id){
   shot=id;zoom=1;turn=id==='back'?Math.PI:id==='face'||display.choice?display.angle:0;tilt=id==='body'?.075:0;
   if(id==='body'&&display.choice===1)
     turn+=.57*(1-clamp((innerWidth/innerHeight-.5)/.62,0,1));
   // Turn the short way back after a full manual orbit.
   yaw=turn+Math.atan2(Math.sin(yaw-turn),Math.cos(yaw-turn));
   for(const button of buttons)button.setAttribute('aria-pressed',String(button.dataset.shot===id));
 }
 function pose(i){
   display.set(i);
   choose(shot==='back'?'body':shot);
   measure();
 }
 $('posePilot').onclick=()=>pose(display.choice+1);
 function measure(){
   width=innerWidth;height=innerHeight;
   const bar=dialog.querySelector('.sitter').getBoundingClientRect();
   const base=dialog.querySelector('.portraitBase').getBoundingClientRect();
   const hint=$('turnPilot').getBoundingClientRect();
   const wide=width>710||height<=460&&width>330;
   top=wide?Math.max(8,bar.top):bar.bottom+4;
   bottom=height<=460&&width>330?Math.max(8,height-base.bottom):height-base.top+(hint.height&&!wide?32:6);
   edge=height<=460&&width>330?Math.max(74,width-base.right+62):Math.max(8,Math.min(28,.035*width));
   const caption=dialog.querySelector('.portraitCaption').getBoundingClientRect();
   const handle=$('posePilot').getBoundingClientRect();
   corners.start=wide&&caption.height?Math.max(0,caption.right+8-edge):0;
   corners.end=wide&&handle.height?Math.max(0,width-handle.left+8-edge):0;
   corners.high=(height+top-bottom)*.5-bar.bottom-5;
   sky.size.set(width,height);
   sky.centre.set(width*.5,(height-top+bottom)*.5);
   lens.aspect=width/height;
   lens.setViewOffset(width,height,0,(bottom-top)*.5,width,height);
 }
 function orbit(x,y){
   turn+=x;tilt=clamp(tilt+y,-.19,.31);
 }
 function reframe(scale){zoom=clamp(zoom*scale,.76,1.24)}
 function distance(){
   const [a,b]=fingers.values();
   return b?Math.hypot(a.x-b.x,a.y-b.y):0;
 }
 dialog.onpointerdown=e=>{
   if(e.button!==0||e.target.closest('button')||fingers.size>=2)return;
   e.preventDefault();dialog.setPointerCapture(e.pointerId);
   fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});drag=distance();
 };
 dialog.onpointermove=e=>{
   const start=fingers.get(e.pointerId);
   if(!start)return;
   if(fingers.size===1)orbit((e.clientX-start.x)*5/Math.min(760,width),(e.clientY-start.y)*1.3/height);
   start.x=e.clientX;start.y=e.clientY;
   const size=distance();
   if(size>4&&drag>4)reframe(size/drag);
   drag=size;
 };
 dialog.onlostpointercapture=dialog.onpointerup=dialog.onpointercancel=e=>fingers.delete(e.pointerId);
 dialog.onwheel=e=>{if(e.ctrlKey||e.metaKey)return;e.preventDefault();reframe(Math.exp(-.0016*e.deltaY))};
 dialog.onkeydown=e=>{
   if(e.ctrlKey||e.metaKey||e.altKey)return;
   e.stopPropagation();
   if(e.key==='ArrowRight'||e.key==='ArrowLeft')orbit(e.key==='ArrowRight'?.17:-.17,0);
   else if(e.key==='ArrowUp'||e.key==='ArrowDown')orbit(0,e.key==='ArrowUp'?-.055:.055);
   else if(e.code==='KeyN'||e.code==='KeyM'){if(!e.repeat)dialog.close()}
   else if(display.held&&['KeyJ','KeyG','KeyI'].includes(e.code)){
     const id=['','KeyJ','KeyG','KeyI'].indexOf(e.code);
     if(!e.repeat)pose(display.choice===id?0:id);
   }
   else if(e.key==='Home')choose(shot);
   else return;
   e.preventDefault();
 };
 for(const button of buttons)button.onclick=()=>choose(button.dataset.shot);
 $('foldPortrait').onclick=()=>dialog.close();
 function notify(text){
   $('portraitStatus').textContent=text;clearTimeout(notice);
   notice=setTimeout(()=>$('portraitStatus').textContent='',2400);
 }
 function draw(dt,instant=false,printing=false){
   if(width!==innerWidth||height!==innerHeight)measure();
   const ease=instant||gentle.matches||fingers.size?1:1-Math.exp(-dt*14);
   const hat=coat.id==='swallow'?.18:coat.id==='moth'?.24:coat.id==='frost'?.14:0;
   const whole=shot==='body',rear=shot==='back';
   const available=Math.max(72,height-top-bottom);
   const action=display.choice;
   const vertical=(whole?1.84:rear?1.1:.80)+hat+(action===3?.31:action&&!whole?.38:0);
   const horizontal=(whole?1.03:rear?.80:.62)+(hat?.21:0)+(action&&!whole?[0,.8,.7,.61][action]:0);
   const minimum=Math.max(vertical*height/available,horizontal*height/width);
   const centre=(whole?.81:rear?1.195:1.293)+hat*.5+(action===3?(whole?.145:.07):action&&!whole?-.13:0);
   yaw+=(turn-yaw)*ease;elevation+=(tilt-elevation)*ease;
   const step=gentle.matches?0:dt;
   model.printing=printing;model.lookYaw=model.face=yaw;
   actor.rotation.set(0,0,0);
   actor.position.set(0,0,0);
   controls.update(step,false,false,model);
   display.draw(time,step,gentle.matches);
   actor.rotation.y=yaw;
   time+=step;outfit.sway(time,step);
   actor.userData.breeze?.(model,display.pose,step,time,gentle.matches);
   let distance=minimum,offset=0;
   if(whole&&action){
     actor.updateMatrixWorld(true);
     const fit=fitGear(display,actor,minimum,centre,elevation,width,height,available,edge,corners);
     distance=fit.span;offset=fit.offset;
   }
   span+=(distance/zoom-span)*ease;focus+=(centre-focus)*ease;
   pan+=(offset-pan)*ease;
   const radius=.5*span/Math.tan(lens.fov*Math.PI/360);
   anchor.set(0,focus,0);
   lens.position.set(0,focus+radius*Math.sin(elevation),radius*Math.cos(elevation));
   lens.lookAt(anchor);
   if(Math.abs(pan+lens.view.offsetX)>.01)
     lens.setViewOffset(width,height,-pan,(bottom-top)*.5,width,height);
   sky.centre.x=width*.5+pan;
   sky.dial.value=yaw*.14;
   sky.floor.value=sky.centre.y-(focus-.02)*height/span;
   renderer.render(scene,lens);
 }

 stamp.onclick=()=>{
   if(stamp.disabled)return;
   stamp.disabled=true;
   // A low play resolution should not make the keepsake blurry. Keep the
   // actual CSS layout and aspect ratio. Bound the temporary GPU allocation.
   const size=renderer.getSize(new T.Vector2()),dpr=renderer.getPixelRatio();
   const quality=Math.min(3,1920/Math.max(size.x,size.y),Math.sqrt(2500000/(size.x*size.y)));
   try{
     if(quality>dpr)renderer.setPixelRatio(quality);
     // Read the canvas in this task, before the WebGL backbuffer is cleared.
     draw(0,false,true);
     renderer.domElement.toBlob(blob=>{
       stamp.disabled=false;
       if(!blob){notify('사진을 만들지 못했어요.');return}
       const link=document.createElement('a'),url=URL.createObjectURL(blob);
       link.href=url;link.download='무무행성-항해사-'+Date.now()+'.png';
       link.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
       notify('기념사진을 만들었어요.');
     },'image/png');
   }catch{
     stamp.disabled=false;notify('사진을 만들지 못했어요.');
   }finally{
     // toBlob snapshots the drawing buffer before queuing the encoder.
     if(renderer.getPixelRatio()!==dpr){
       renderer.setPixelRatio(dpr);
       if(dialog.open)draw(0);
     }
   }
 };
 function reset(){
   previous=0;fingers.clear();clearTimeout(notice);$('portraitStatus').textContent='';
   document.body.classList.remove('portraitOpen');
   restore();
   if($('note').open)$('seePilot').focus({preventScroll:true});
 }
 dialog.addEventListener('close',()=>{if(!dialog.open)reset()});
 $('note').addEventListener('close',()=>{if(dialog.open)dialog.close()});
 return {
   inspection:{actor,lens},
   open(worn){
     if(dialog.open||!$('note').open)return;
     coat=worn;outfit.wear(coat.id);$('pilotCoat').textContent=coat.name;
     choose('face');dialog.showModal();document.body.classList.add('portraitOpen');
     buttons[0].focus({preventScroll:true});measure();previous=0;draw(0,true);
   },
   frame(ms,pad){
     if(!dialog.open||document.hidden)return;
     const dt=previous?Math.min((ms-previous)/1000,.083):0;
     previous=ms;
     if(pad.active)orbit(pad.look.x*3*dt,pad.look.y*dt);
     const hint=pad.active?(display.held?'오른 스틱 회전 · RB 자세':'오른 스틱으로 돌려 보기'):
       display.held&&innerWidth>1010&&!matchMedia('(pointer: coarse)').matches?
         '드래그로 회전 · J 검 · G 별총 · I 별꽃':'드래그로 돌려 보기';
     if(lastHint!==hint){$('turnPilot').textContent=lastHint=hint;measure()}
     draw(dt);
   }
 };
}
