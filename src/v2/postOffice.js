// The blue pages belong to one envelope, the three water-stained notes
// are separate. All six use their reading order, not their spawn index.
import * as T from 'three';
import {fixture,sceneryKit} from './postalArt.js';
import {smooth} from './ground.js';

export function postOffice(scene,port,dialog){
 let request,draw;
 function prepare(){
   request??=sceneryKit('dispatch').then(kit=>{
     if(!kit)return;
     const get=name=>fixture(kit,name,false,'sky');
     const sheet=get('FoldedReply'),press=get('SnowStamp'),seal=get('PostSeal');
     const left=get('WingLeft'),right=get('WingRight');
     const leaves=['SolLeaf','OldPost'].flatMap(name=>[1,2,3].map(i=>get(name+i)));
     if([sheet,press,seal,left,right,...leaves].some(x=>!x))return;
     const envelope=new T.Group(),wings=new T.Group(),reading=new T.Group();
     envelope.name='눈꽃 소인';reading.name='여행자의 편지';
     for(const o of [envelope,reading]){o.visible=false;scene.add(o)}
     wings.add(left,right);envelope.add(sheet,press,seal,wings);
     seal.position.set(0,-.033,.124);
     reading.add(...leaves);reading.scale.setScalar(.23);
     // The same drawings reappear above the bread only after the hand-off.
     const rack=new T.Group();
     rack.name='소담이 말리는 세 장';rack.visible=false;port.add(rack);
     for(let i=-1;i<=1;i++){
       const leaf=leaves[i+1].clone();
       leaf.scale.multiplyScalar(.322);
       leaf.position.set(-4.58+.314*i,3.029+.036*Math.abs(i),.03);
       leaf.rotation.z=.078*i;rack.add(leaf);
     }
     let box;
     // Keep the page out of the speech panel, including when it grows to
     // accommodate larger text. No forced layout during ordinary travel.
     const watch=new ResizeObserver(()=>{box=null});watch.observe(dialog);
     draw=(camera,film,speaker,delivered,quiet,t)=>{
       rack.visible=delivered&&port.visible&&Math.hypot(camera.position.x+4.58,camera.position.z)<13;
       envelope.visible=film?.id==='lee'&&film.t<2.92;
       if(envelope.visible){
         const u=film.t,drop=quiet?1:smooth(.05,.52,u);
         envelope.position.set(3,3.12-.23*drop,-19.76+.67*drop);
         envelope.rotation.set(-.09,-.16+.04*drop,.06*(1-drop));
         envelope.scale.setScalar(.76+.24*drop);
         const down=smooth(.37,.89,u)-smooth(.96,1.3,u);
         press.visible=!quiet&&u>.37&&u<1.3;
         press.position.set(.9*(1-down),-.033+.82*(1-down),.181+.63*(1-down));
         press.rotation.set(.6*(1-down),.17*(1-down),u*.6);
         seal.visible=u>=.88;
         const spread=quiet?1:smooth(1.16,1.99,u);
         wings.visible=u>1.19;
         wings.scale.setScalar(.2+.91*spread);
         wings.position.set(0,-.033+.09*spread,.21+.13*spread);
         left.rotation.y=1.36*(1-spread)+(quiet?0:.39+.35*Math.sin(13*u));
         right.rotation.y=-left.rotation.y;
       }
       const i=speaker?.sheet;
       reading.visible=Number.isInteger(i);
       if(!reading.visible){box=null;return}
       for(let n=0;n<leaves.length;n++)leaves[n].visible=n===i;
       if(!box||box.w!==innerWidth||box.h!==innerHeight||box.i!==i){
         const panel=dialog.getBoundingClientRect(),w=innerWidth,h=innerHeight;
         const lateral=panel.left>w*.38&&panel.height>h*.46;
         const rw=lateral?panel.left:w,rh=lateral?h:panel.top;
         const size=Math.min(rh*.77,rw*.76,h*.54);
         // A 23 cm journal illustration. Frame via camera distance.
         const px=.23/Math.max(1,size);
         box={w,h,i,x:(rw-w)*.5*px,y:(h-rh)*.5*px,z:-h*px/(2*Math.tan(camera.fov*Math.PI/360))};
       }
       reading.quaternion.copy(camera.quaternion);
       reading.position.set(box.x,box.y,box.z).applyQuaternion(camera.quaternion).add(camera.position);
       reading.rotateZ(i>=3?.095:-.072);
       reading.rotateY(quiet?0:.041*Math.sin(t*1.5));
     };
   });
 }
 return {prepare,frame(camera,film,speaker,delivered,quiet,t){draw?.(camera,film,speaker,delivered,quiet,t)}};
}
