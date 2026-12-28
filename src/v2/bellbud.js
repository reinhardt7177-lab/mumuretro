import * as T from 'three';
import {LAST_STEP} from './duel.js';

const ease=T.MathUtils.smoothstep;
// The bulb, two fans, two soles, eyes and crest all share one material.
// The little brass bell faces +Z. Bone origins are the Blender part pivots.
export function bellbud(unit,art,brook){
 const prefix=brook?'Brook':'Pollen',model=new T.Group();
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 unit.add(model);
 function part(geometry,name,x,y,z,mirror=1){
   const obj=new T.Mesh(geometry,mat);
   obj.name=name;obj.position.set(x,y,z);obj.scale.x=mirror;model.add(obj);
   return obj;
 }
 const body=part(art[prefix+'Bud'],brook?'개울 씨방':'들꽃 씨방',0,0,0);
 body.castShadow=true;body.receiveShadow=true;
 const tuft=part(art[prefix+'Crest'],'새싹',0,1.162,0);
 const sides=[1,-1].map(s=>({
   s,wing:part(art[prefix+'Wing'],'꽃깃',.558*s,.636,.081,s),
   eye:part(art.BudEye,'눈동자',.192*s,.721,.65,s),
   foot:part(art.BudFoot,'발',.304*s,.152,.062,s)
 }));
 // A gait stopping for the tell, then a fan opening in the last beat.
 // Read the attack timer directly, so the shoulders and eyelids slow with it.
 function pose(e,t,wind,recoil,quiet){
   const run=e.mode==='chase',draw=e.mode==='wind',clock=t+(brook?1.73:0);
   const open=draw?1-ease(e.timer,LAST_STEP-.01,LAST_STEP+.27):0;
   const ready=draw&&e.timer<=LAST_STEP;
   const spent=e.mode==='rest'?ease(e.timer,0,.73):0;
   const blink=clock%3.87,closed=blink<.15?Math.sin(blink*Math.PI/.15):0;
   const gaze=draw?1-.55*wind+.75*open:e.hurt>0?.16:.96-.93*closed;
   const flutter=quiet?0:Math.sin(clock*(run?15:5.2));
   const spread=-.19+flutter*(run?.29:.09)-wind*.84+1.22*open-spent*.47-recoil*.32;
   for(const {s,foot,wing,eye} of sides){
     const step=run?s*Math.cos(clock*6.8):0;
     foot.position.y=.152+Math.max(0,step)*.116+.073*Math.abs(recoil);
     foot.position.z=.062+.171*step+wind*.069;
     foot.rotation.x=step*.65+.39*recoil;foot.rotation.z=s*(-.09+.12*wind);
     wing.scale.set(s*(1+.4*open),1+.22*open,1);
     wing.rotation.set(.05-.58*wind+.6*open,s*(.14+.3*wind-.4*open),s*spread,'ZXY');
     eye.scale.y=gaze;eye.position.y=.72+.023*Math.sin(2.7*clock)+.036*open;
     eye.rotation.z=s*(draw?.36*wind-.42*open:spent*-.21);
   }
   tuft.rotation.set(.24+.16*flutter+.38*wind-.43*open+.84*spent,-.17*recoil,
     .24*flutter+(brook?-.15:.15),'ZXY');
   if(draw){
     model.rotation.x+=.17*wind-.34*open;
     model.position.y-=.091*wind;
     mat.emissive.setRGB((ready?.43:.12)*wind,ready?.16:.033*wind,.007);
   }
 }
 return {model,mat,pose};
}
