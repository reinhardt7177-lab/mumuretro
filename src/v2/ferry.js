import * as T from 'three';
import {mailBoat} from './launch.js';
import {V} from './paint.js';
import {smooth,clamp} from './ground.js';

// Both banks share the same clock. Reverse it on the way home, and swap
// environments only in the opaque portion of the mist at the end of the canal.
export const passage=20, crossing=9;
export function passageState(s){
 const ice=s>=crossing;
 return {ice,mist:smooth(1.14,.18,Math.abs(s-crossing)),hoist:2+Math.min(s,crossing),
   z:68-56*smooth(crossing-.28,passage,s)};
}
export function ferry(glacier,launch){
 const skiff=new T.Group();skiff.name='쌍봉 빙하 우편배';glacier.add(skiff);
 const flag=mailBoat(skiff),seat=V(),aim=V(),eye=V();
 const wake=new T.Mesh(new T.RingGeometry(.87,1,64).rotateX(-Math.PI/2),
   new T.MeshBasicMaterial({color:0xccffff,transparent:true,opacity:.63,depthWrite:false}));
 glacier.add(wake);
 const f={aboard:false,auto:false,returning:false,s:0,look:0,pitch:.24,arrived:false,
   board(fromIce){
     f.aboard=true;f.returning=fromIce;f.s=fromIce?passage:0;f.auto=false;
     f.look=0;f.pitch=.24;f.arrived=false;
   },
   advance(input,dt){
     if(!f.aboard||f.arrived)return;
     const speed=input.z<-.2?1.95:f.auto||Math.abs(f.s-crossing)<1.06?1:0;
     f.s=clamp(f.s+speed*dt*(f.returning?-1:1),0,passage);
     f.arrived=f.s===(f.returning?0:passage);
   },
   draw(t,avatar,camera,p){
     const state=passageState(f.aboard?f.s:passage);
     skiff.position.set(-2,.047*Math.sin(2.1*t),state.z);
     skiff.rotation.set(0,f.aboard&&f.returning?-Math.PI*.5:Math.PI*.5,.024*Math.sin(t*2.3),'YXZ');
     flag(t);wake.visible=f.aboard&&state.ice;
     wake.position.set(-2,.052,state.z);wake.scale.set(1.27+.1*Math.sin(t*6),1,2.76+.24*Math.sin(t*5));
     if(!f.aboard)return;
     const boat=state.ice?skiff:launch.boat;
     seat.set(-.765,.491,0).applyQuaternion(boat.quaternion).add(boat.position);
     avatar.visible=true;avatar.position.copy(seat);
     avatar.rotation.set(0,boat.rotation.y+(f.returning&&!state.ice?-1:1)*Math.PI*.5,0);
     Object.assign(p,{x:seat.x,y:seat.y,z:seat.z,face:avatar.rotation.y});
     // Keep the destination in front, with a broadside view of the moving winch.
     const narrow=camera.aspect<.8;
     const angle=f.look+(state.ice?(f.returning?Math.PI+.18:.105):.18+.44*smooth(1,6,f.s));
     const d=(state.ice?7.5:8.65)*(narrow?1.24:1);
     aim.copy(boat.position);aim.y+=state.ice?2.06:1.46;
     if(state.ice)aim.z+=f.returning?1.55:-1.55;
     const pitch=f.pitch-(state.ice&&!f.returning?.24:0);
     eye.set(boat.position.x-d*Math.cos(pitch)*Math.sin(angle),aim.y+d*Math.sin(pitch),
       boat.position.z+d*Math.cos(pitch)*Math.cos(angle));
     camera.position.copy(eye);camera.lookAt(aim);
   }
 };
 return f;
}
