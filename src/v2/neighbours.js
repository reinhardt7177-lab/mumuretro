// Local tools use the same grip pivots as the existing sleeve animation.
// The six Blender crowns leave the animated expressions separate.
import * as T from 'three';
import {expression} from './expression.js';
import {postKit,fixture} from './postalArt.js';

// Both deliveries start with the terrain. Continue with the existing
// procedural body if a pack is missing. After the terrain and port are ready,
// allow at most 580 ms for late fittings.
export function fittings(){
 let faces,cloth;
 const wait=Promise.all([
   postKit('neighbours').then(map=>faces=map),
   postKit('tailoring').then(map=>cloth=map)
 ]);
 return async function fit(){
   let timer;
   try{await Promise.race([wait,new Promise(done=>{timer=setTimeout(done,580)})])}
   finally{clearTimeout(timer)}
   if(!faces||!cloth)return faces;
   return new Map([...faces,...cloth]);
 };
}

// Left and right refer to the screen when looking from +Z. The right hand
// of the postal apprentice stays locked to the same parcel as the left.
export function uniform(body,id,kit){
 if(!hasKit(kit,id)||!['Coat_','Left_','Right_'].every(name=>kit.has(name+id)))return null;
 const runner=id==='porter',crew=id==='yeoul'||id==='captain';
 if(runner&&(!kit.has('StepLeft')||!kit.has('StepRight')))return null;
 const coat=fixture(kit,'Coat_'+id);
 body.add(coat);
 function pivot(name,x,y){
   const joint=new T.Group();joint.name=name;joint.position.set(x,y,0);body.add(joint);
   return joint;
 }
 const x=crew?.203:.205,y=crew?1.218:1.207;
 const left=pivot(crew?'인사하는 팔':'일손',-x,y);
 const right=runner?left:pivot(crew?'도구를 든 팔':'인사',x,y);
 atGrip(left,fixture(kit,'Left_'+id));
 atGrip(right,fixture(kit,'Right_'+id));
 const legs=[];
 if(runner)for(const side of [-1,1]){
   const leg=pivot('걸음',side*.129,.621+.1612*(1.16-.621)/.54);
   atGrip(leg,fixture(kit,side<0?'StepLeft':'StepRight'));
   legs.push(leg);
 }
 return {held:crew?right:left,free:runner?null:crew?left:right,legs};
}

const gear={
 yeoul:'FoldingRule',captain:'MailBell',baker:'ChestnutPlate',
 fisher:'KingfisherReel',porter:'ApprenticeParcel',keeper:'WindAlmanac'
};
export function hasKit(kit,id){
 return !!gear[id]&&kit?.has('Crown_'+id)&&kit.has(gear[id])&&(id!=='keeper'||kit.has('WinterQuill'));
}
export function crown(body,id,kit){
 const head=new T.Group(),anchor=new T.Group(),hat=fixture(kit,'Crown_'+id);
 head.position.y=1.35;head.name='머리';
 hat.position.y=anchor.position.y=-head.position.y;
 head.add(hat,anchor);body.add(head);
 const paint=expression(anchor,id);
 paint(false,0,false,false);
 return {head,paint};
}
function atGrip(pivot,mesh){
 if(!mesh||!pivot)return;
 mesh.position.copy(pivot.position).negate();
 pivot.add(mesh);return mesh;
}
export function equip(kit,id,held,free){
 if(!hasKit(kit,id))return;
 atGrip(held,fixture(kit,gear[id]));
 if(id==='keeper')atGrip(free,fixture(kit,'WinterQuill'));
 const name=id==='baker'?'BunStamp':id==='porter'?'ReturnedFlower':null;
 const mark=name&&atGrip(held,fixture(kit,name,false));
 if(mark)mark.visible=false;
 return mark;
}
