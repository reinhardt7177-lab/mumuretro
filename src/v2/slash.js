import * as T from 'three';
import {SWING} from './duel.js';

// 칼질 세 번의 자세. 배우 좌표(앞 +Z, 오른손 -X, 키 1.5) 안에서 젖히기 → 베기 → 버티기로 잇는다.
// hand: 손이 지나는 세 점, tip: 그때 칼끝이 향하는 쪽, turn/lean/roll: 몸통, step: 내딛는 폭
export const CUTS={
 1:{hand:[[-.44,1.34,-.14],[-.17,1.17,.44],[.27,.80,.27]],tip:[[-.55,.75,-.62],[-.30,.10,1],[.88,-.42,.32]],
   turn:[-.98,.86],lean:[-.15,.42],roll:[.16,-.20],step:.62,hop:0},
 2:{hand:[[.27,.93,.21],[-.02,1.08,.46],[-.50,1.17,.02]],tip:[[.86,-.12,-.32],[.20,.05,1],[-.94,.26,-.18]],
   turn:[.92,-.98],lean:[.20,.30],roll:[-.18,.20],step:-.58,hop:0},
 3:{hand:[[-.16,1.56,-.12],[-.12,1.32,.42],[-.05,.74,.42]],tip:[[.10,.62,-.90],[0,.70,.74],[.04,-.52,.86]],
   turn:[-.42,.26],lean:[-.40,.74],roll:[.06,-.04],step:.80,hop:.52},
 // 필살기 넷. spin은 온몸을 돌리는 각도다.
 4:{hand:[[-.50,1.16,-.06],[-.22,1.06,.46],[.22,.96,.36]],tip:[[-.95,.05,-.25],[-.62,-.04,.80],[.80,-.10,.55]],
   turn:[-.80,.55],lean:[-.05,.28],roll:[.12,-.10],step:.30,hop:.16,spin:Math.PI*4},
 5:{hand:[[-.48,1.44,-.16],[-.14,1.02,.48],[.34,.62,.34]],tip:[[-.50,.90,-.60],[-.10,-.10,1],[.92,-.52,.40]],
   turn:[-1.05,.95],lean:[-.28,.58],roll:[.20,-.24],step:.82,hop:.10},
 6:{hand:[[-.44,1.02,-.30],[-.26,1.05,.24],[-.08,1.07,.60]],tip:[[-.18,.06,1],[-.08,.03,1],[0,0,1]],
   turn:[-.95,.62],lean:[.10,.52],roll:[.04,-.04],step:.92,hop:.12},
 7:{hand:[[-.26,.88,.30],[-.24,1.30,.30],[-.14,1.70,.10]],tip:[[.10,-.30,.95],[0,.70,.70],[0,1,.06]],
   turn:[-.20,.05],lean:[.26,-.22],roll:[.02,0],step:.20,hop:.46},
};
export const span=combo=>SWING[combo]?.long??.46;
// 되베기는 착지한 무릎을 접고 허리 아래에서 대각선으로 올려 벤다.
// 둘째 횡베기를 잇는 오른쪽 어깨에서 멈춘다.
const DIVE={
 hand:[[-.27,1.46,-.24],[-.088,1.21,.55],[.037,.71,.43]],
 tip:[[-.22,.64,-.81],[.05,.34,.96],[-.09,-.30,.96]],
 turn:[-.49,.39],lean:[-.22,.64],roll:[.16,-.07],step:.87,hop:0
};
const RETURN_CUT={
 hand:[[-.42,.66,-.13],[-.15,1.03,.55],[.29,1.45,.12]],
 tip:[[-.91,-.27,-.33],[-.25,.04,.98],[.68,.66,-.27]],
 turn:[-1.17,.97],lean:[.42,-.17],roll:[-.32,.24],step:.86,hop:.11
};
const clamp=T.MathUtils.clamp,mix=T.MathUtils.lerp;
const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
// 칼빛은 베는 동안에만 길게 남는다. 젖힐 때는 보이지 않는다(starfx.rs sweep의 0.16~0.86).
export function glow(combo,swing){
 const {wind,end}=SWING[combo]??SWING[1],s=1-swing/span(combo);
 return s<wind?.14*s/wind:s<end?.17+.36*(s-wind)/(end-wind):.53+.47*(s-end)/(1-end);
}

export function slash(){
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),z=new T.Vector3(),x=new T.Vector3(),y=new T.Vector3();
 const next=new T.Vector3(),matrix=new T.Matrix4();
 const out={weight:0,hand:new T.Vector3(),tilt:new T.Quaternion(),turn:0,lean:0,roll:0,step:0,hop:0,push:0,spin:0};
 const keep={hand:new T.Vector3(),tilt:new T.Quaternion()},parts=['turn','lean','roll','step','hop'];
 let combo=0,after=1,from=0,before=0,returning=false,falling=false;
 function along(points,u,to){
   a.fromArray(points[0]);b.fromArray(points[1]);c.fromArray(points[2]);
   // 가운데 점을 정확히 지나는 이차 곡선
   const k=1-u;b.multiplyScalar(2).addScaledVector(a,-.5).addScaledVector(c,-.5);
   return to.copy(a).multiplyScalar(k*k).addScaledVector(b,2*k*u).addScaledVector(c,u*u);
 }
 return (id,swing,dt,back=false,plunge=false)=>{
   if(swing>0){
     // 이어 베면 앞 칼질이 끝난 자세에서 곧장 다음 칼을 젖힌다.
     if(swing>before){from=out.weight;keep.hand.copy(out.hand);keep.tilt.copy(out.tilt);for(const k of parts)keep[k]=out[k]}
     combo=id;after=0;returning=back;falling=plunge;
   }else after+=dt;
   before=swing;
   const cut=falling?DIVE:returning?RETURN_CUT:CUTS[combo];
   if(!cut||after>.24){out.weight=out.spin=0;return out}
   const s=swing>0?1-swing/span(combo):1;
   const {wind,end}=SWING[combo],load=ease(s/(wind*.8));
   // 뒤로 더 당겼다가(음수) 터지듯 베고, 끝에서 조금 지나쳤다 멎는다.
   const u=s<wind?-.13*ease(s/wind):s<end?mix(-.13,1.09,ease((s-wind)/(end-wind))):1+.09*(1-ease((s-end)/.16));
   out.weight=mix(from,1,ease(s/.12))*(1-ease(after/.26));
   along(cut.hand,u,out.hand);along(cut.tip,u,z).normalize();
   along(cut.hand,u+.05,next).sub(along(cut.hand,u-.05,x));
   // 날은 베는 방향으로 선다.
   x.copy(next).addScaledVector(z,-next.dot(z)).normalize();y.crossVectors(z,x);
   out.tilt.setFromRotationMatrix(matrix.makeBasis(x,y,z));
   const body=v=>mix(v[0]*load,v[1],clamp(u,0,1.09));
   out.turn=body(cut.turn);out.lean=body(cut.lean);out.roll=body(cut.roll);
   out.step=cut.step*ease((s-wind*.45)/(end-wind*.45));
   out.hop=cut.hop*Math.sin(Math.PI*clamp((s-wind*.35)/(end-wind*.35),0,1));
   out.spin=(cut.spin??0)*(swing>0?ease((s-wind*.8)/(end-wind*.8)):0);
   out.push=.16*ease((s-wind*.5)/(end-wind*.5));
   if(from>.05){
     const k=ease(s/(wind*.75));
     out.hand.lerpVectors(keep.hand,out.hand,k);out.tilt.slerpQuaternions(keep.tilt,out.tilt,k);
     for(const part of parts)out[part]=mix(keep[part],out[part],k);
   }
   return out;
 };
}
