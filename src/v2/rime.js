import * as T from 'three';

const smooth=T.MathUtils.smoothstep;
const clamp=T.MathUtils.clamp;

// The neck pivots below the cheek plates. The four feet stay in the snow
// while the chest, ears and eyebrows anticipate the change of direction.
export function rimeKeeper(unit,kit){
 const model=new T.Group(),chest=new T.Group(),ice=new T.Group(),stars=new T.Group();
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 const frost=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 const gold=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
 model.name='쌍봉을 지키는 서리갈기';stars.name='어지러운 별';ice.name='결정 갈기';
 unit.add(model);model.add(chest,stars);
 function part(parent,key,x,y,z,s=1,material=mat){
   const obj=new T.Mesh(kit['Rime'+key],material);
   obj.name='Rime'+key;obj.position.set(x,y,z);obj.scale.x=s;
   parent.add(obj);
   return obj;
 }
 const body=part(chest,'Body',0,0,0),face=part(chest,'Mask',0,.77,.22);
 const tail=part(chest,'Tail',0,.569,-.82);
 body.castShadow=face.castShadow=true;body.receiveShadow=face.receiveShadow=true;
 face.add(ice);ice.position.set(0,.013,-.069);
 const sides=[1,-1].map(s=>({
   s,eye:part(face,'Eye',s*.19,.046,.566,s),
   brow:part(face,'Brow',s*.182,.182,.516,s),
   ear:part(face,'Ear',s*.368,.376,-.083,s),
   vane:part(ice,'Vane',0,0,0,s,frost),
   front:part(model,'Paw',s*.323,.493,.27,s),
   back:part(model,'Paw',s*.332,.449,-.474,s)
 }));
 for(let i=0;i<4;i++){
   const a=i*Math.PI/2;
   part(stars,'Star',Math.cos(a)*.598,0,Math.sin(a)*.598,1,gold);
 }
 let lost=false,bloom=1,running=0,breath=0,dizzy=0,gait=0;
 function pose(e,t,wind,recoil,quiet,dt){
   const hit=clamp(recoil,0,1.2),nap=!!e.calm;
   const charging=e.mode==='rush',telling=e.mode==='wind',resting=e.mode==='rest'&&!e.armor;
   const call=telling?smooth(wind,.18,.95):0;
   const pace=charging?1:e.mode==='chase'?.54:0;
   const blend=1-Math.exp(-dt*17);
   running+=(pace-running)*blend;
   dizzy+=((resting?1:0)-dizzy)*blend;
   breath+=dt*(2.66+running*3.2);
   gait+=dt*(6.7+running*13.5);
   if(!e.armor)lost=true;
   else if(lost){lost=false;bloom=.08}
   if(e.mode==='idle')bloom=1;
   bloom=Math.min(1,bloom+dt*4.5);
   const growth=smooth(bloom,.02,.92)+.11*Math.sin(bloom*Math.PI);
   ice.scale.setScalar(growth);
   const charge=running*running;
   const sway=quiet?0:Math.sin(breath),wobble=dizzy*(quiet?.18:1)*Math.sin(breath*2.35);
   const leap=running*Math.abs(Math.cos(gait))*.082;
   const plant=call*(e.lane?.119:.164)+.115*dizzy+(nap?.078:0);
   const bob=sway*.018+leap+.084*hit;
   const nod=(charging?.17:call*.19)+.181*dizzy-.25*hit;
   model.scale.setScalar(2.02*(e.dead&&!nap?smooth(e.timer,0,.6):1));
   model.position.y=.01;model.position.z=-.22*hit;
   model.rotation.set(0,0,0);
   chest.position.set(wobble*.075,bob-plant,charge*.043-.061*call);
   chest.rotation.set(nod*.41,-wobble*.12,wobble*.094+.021*sway);
   face.position.y=.77+.023*sway-.065*call;
   face.rotation.set(nod-.09+.04*sway,.138*wobble,nap?.165:.157*wobble-.036*sway);
   tail.rotation.set(.14-.48*call-.64*charge+.244*sway,.57*sway,.13*sway);
   const blink=breath%9.4;
   const gaze=dizzy>.43||hit>.43?.12:nap?.17:blink<.45?1-.92*Math.sin(blink*Math.PI/.45):1;
   for(const {s,eye,brow,ear,vane,front,back} of sides){
     const paw=Math.sin(gait+s*.96)*running;
     const rear=Math.sin(gait+s*.96-2.27)*running;
     const scrape=e.lane&&telling&&s===-1&&!quiet?Math.sin(16*wind)*Math.sin(Math.PI*wind):0;
     front.position.set(s*(.323+.046*call),.493+.122*Math.max(0,paw)+Math.max(0,scrape)*.089,
       .27+.275*paw+.083*call-.122*scrape);
     front.rotation.set(-.58*paw+.17*scrape,0,s*.021);
     back.position.set(s*(.332+.05*call),.449+.128*Math.max(0,rear),-.474+.274*rear-.111*call);
     back.scale.set(.91*s,.91,.91);back.rotation.x=-.67*rear;
     brow.rotation.z=s*(.257*call-.51*dizzy-(nap?.57:0));
     brow.position.y=.182-.063*call+.035*dizzy;
     eye.scale.y=gaze*(1-.24*call);eye.rotation.z=s*(call*.209-.201*dizzy);
     ear.rotation.set(-.36*call-.43*charge,.193*s,s*(.022-.62*dizzy+.078*sway));
     vane.rotation.set(-.214*charge,s*(.086+.16*charge),s*(-.061+.093*call));
   }
   stars.position.set(.069*wobble,1.724+.041*sway,0);
   stars.rotation.z=.136*Math.sin(t*5);
   const energy=smooth(e.timer,0,.58);
   for(let i=0;i<stars.children.length;i++){
     const star=stars.children[i];
     star.scale.setScalar((1+.16*Math.sin(t*7+i*2))*(.47+.62*energy));
     star.rotation.y=-stars.rotation.y;star.position.y=Math.sin(4*t+.91*i)*.087;
   }
   const white=e.hurt>.15?.16:0;
   mat.emissive.setRGB(white+.213*call,white*.68+.035*call,white*.4);
   frost.emissive.setRGB(.018+.47*call,.094+.067*call,.18+.129*call);
 }
 return {model,mat,pose,shell:{ice,stars}};
}
