import * as T from 'three';

const {sin,cos,PI}=Math;
const ease=T.MathUtils.smoothstep;
const pools=new WeakMap();
const color=hex=>new T.Color(hex);

// The two flocks share joint pivots and motion. Only the blue enamel in the
// second flock changes. Preserve the wool, the gold trim and the wax seal.
function evening(geometry){
 if(pools.has(geometry))return pools.get(geometry);
 const warm=geometry.clone(),tint=warm.attributes.color,ink=new T.Color();
 const dark=color(0x672444),orange=color(0xe15327),tip=color(0xffb24e);
 for(let i=0;i<tint.count;i++){
   ink.fromBufferAttribute(tint,i);
   if(ink.b<.088||ink.r>.17||ink.b<1.48*ink.r||ink.b<1.19*ink.g)continue;
   const shade=ink.b;
   if(shade<.51)ink.lerpColors(dark,orange,ease(shade,.1,.51));
   else ink.lerpColors(orange,tip,ease(shade,.5,.86));
   tint.setXYZ(i,ink.r,ink.g,ink.b);
 }
 pools.set(geometry,warm);
 return warm;
}

function workshop(art,id){
 const model=new T.Group(),mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 function part(parent,key,x=0,y=0,z=0,s=1,paint=mat,shadow=false){
   const source=art[key];
   const m=new T.Mesh(id&&key.startsWith('Sky')?evening(source):source,paint);
   m.name=key;m.position.set(x,y,z);m.scale.x=s;
   m.castShadow=shadow;m.receiveShadow=shadow;
   parent.add(m);return m;
 }
 function eyes(parent,x,y,z){
   const a=part(parent,'GleamEye',x,y,z),b=part(parent,'GleamEye',-x,y,z,-1);
   return function blink(t,squeeze,quiet){
     const clock=(t+1.19*id)%3.73;
     const k=quiet||clock>.174?0:sin(PI*clock/.174);
     a.scale.y=b.scale.y=Math.max(.06,(1-k)*(1-squeeze));
   };
 }
 return {model,mat,part,eyes};
}

function badger(kit,id){
 const {model,mat,part,eyes}=kit;
 const body=part(model,'MossBody',0,0,0,1,mat,true);
 const helm=part(body,'MossHelm',0,.571,.109,1,mat,true);
 const garden=part(helm,'MossGarden',0,.741,-.125);
 if(id)part(garden,'MossCaps');
 const tail=part(body,'MossTail',0,.442,-.68);
 const blink=eyes(helm,.178,-.043,.562);
 const feet=[];
 for(const s of [-1,1])for(const front of [-1,1]){
   const z=front>0?.265:-.375;
   feet.push({mesh:part(body,'MossFoot',.397*s,.158,z,s),s,z,front});
 }
 let gait=0,pace=0;
 function pose(e,t,wind,recoil,quiet,dt){
   const running=e.mode==='chase'&&!e.stun&&!e.flip;
   pace+=((running?1:0)-pace)*(1-Math.exp(-17*dt));
   gait+=dt*(4.1+pace*10.9);
   const turn=e.flip?ease(2.4-e.flip,0,.26)*ease(e.flip,0,.23):0;
   const push=e.mode==='wind'?ease(wind,.23,.91):0;
   const hop=sin(turn*PI);
   const down=e.stun>0||e.flip;
   const sway=quiet?0:sin(3.24*t+id);
   if(!e.dead){
     model.position.y=.027+.034*Math.abs(sin(gait))*pace+1.39*turn+(quiet?0:.64*hop);
     model.rotation.z*=.27;
     model.rotation.z+=PI*turn+turn*(quiet?0:.074*sin(8*t));
     model.rotation.x*=.6;
   }
   body.rotation.y=.066*pace*sin(gait);
   helm.position.set(0,.571-.148*push+.018*sway,.109+.114*push);
   helm.rotation.set(-.056+.096*push-.21*recoil,.089*pace*sin(gait),.041*sway);
   garden.rotation.x=.13*sway-.13*push;
   tail.rotation.set(.07+.25*sway+.46*push,.22*sway,.117*pace);
   blink(t,down?.74:.31*push,quiet);
   for(const {mesh,z,s,front} of feet){
     const g=sin(gait)*front*s*(pace+turn);
     mesh.position.set(.397*s,.158+.142*Math.max(0,g),z+.213*g);
     mesh.rotation.set(-.51*g,0,s*turn*.43);
   }
 }
 return {model,mat,pose};
}

function owl(kit){
 const {model,mat,part,eyes}=kit;
 const vest=part(model,'SkyVest',0,0,0,1,mat,true);
 const hood=part(vest,'SkyHood',0,.954,.075,1,mat,true);
 const tail=part(vest,'SkyTrain',0,.448,-.266);
 const blink=eyes(hood,.184,.065,.459);
 const wings=[1,-1].map(s=>{
   const wing=part(vest,'SkyWing',s*.328,.786,-.03,s);
   const tip=part(wing,'SkyFinger',.424,.014,-.035);
   return {s,wing,tip};
 });
 let beat=0,fall=0,fold=0;
 function pose(e,t,wind,recoil,quiet,dt){
   const inAir=e.up>.48;
   const dive=e.mode==='wind'?ease(wind,.15,.72)*(1-ease(wind,.68,.96)):0;
   const hurry=e.mode==='wind'&&e.timer<.3;
   const hurt=e.stun>0&&e.up<.53;
   fall+=((hurry||hurt?1:0)-fall)*(1-Math.exp(-dt*18));
   fold+=((inAir?0:1)-fold)*(1-Math.exp(-dt*9));
   beat+=dt*(e.up>2?8.3:14.75);
   const glide=(quiet?.36:1)*(1-fold)*(1-.85*dive)*(1-.91*fall);
   const sweep=sin(beat)*glide;
   if(!e.dead){
     model.position.y=.017+(.084+.097*cos(beat))*glide+.11*dive;
     model.rotation.z=quiet?0:.092*glide*sin(t*3.94)+.184*hurt*sin(7*t);
     model.rotation.x=.256*glide+.61*fall*(1-fold)-.42*recoil;
   }
   vest.rotation.z=quiet?0:sin(t*2.69)*.04;
   hood.rotation.set(.297*glide-.311*fall,-.26*recoil,.169*fold-.088*sweep);
   hood.position.y=.954+.05*glide-.081*fold;
   tail.rotation.set(-.096+.347*sweep+.56*dive,.14*glide*sin(t*3.4),0);
   blink(t,hurt?.88:.21*fall,quiet);
   for(const {s,wing,tip} of wings){
     wing.rotation.set(-.12-.16*sweep,s*(.36*fold+.42*fall),s*(.095+.811*sweep+1.21*dive-.91*fold-.46*fall),'ZXY');
     tip.rotation.set(.06-.14*sweep,.15+.54*fold+.44*fall,.473*sin(beat-1.01)*glide-.19*dive-.26*fold);
   }
 }
 return {model,mat,pose};
}

function lotus(kit,id){
 const {model,mat,part,eyes}=kit;
 const surface=new T.MeshPhongMaterial({vertexColors:true,transparent:true,opacity:.65,depthWrite:false,
   specular:0xd0fafa,shininess:84,side:T.FrontSide});
 const water=part(model,'Pool',0,0,0,1,surface,true);
 const grin=part(model,'PoolSmile');
 const blink=eyes(grin,.189,.646,.484);
 const leaf=part(model,'PoolLotus',0,1.132,-.065);
 const fish=part(model,'PoolFish',0,.402,.182);
 const fins=[-1,1].map(s=>({s,m:part(model,'PoolFin',.536*s,.354,.039,s,surface)}));
 const frost=part(model,'PoolIce');
 const shade=new T.Color(id?0x9de8fe:0xffffff),ice=new T.Color(0xa0caff);
 let frozen=0,clock=0;
 function pose(e,t,wind,recoil,quiet,dt){
   frozen=T.MathUtils.clamp(frozen+(e.ice?7.83:-4.86)*dt,0,1);
   const clear=1-frozen;
   const last=e.ice?1-ease(e.ice,0,.89):0;
   const w=quiet?0:last*sin(t*36)*.052;
   clock+=dt*clear;
   const k=quiet?.2:1,g=sin(clock*5.7)*clear*k;
   if(!e.dead){
     model.rotation.z=.019*g+w;
     model.rotation.x=.14*wind-.203*recoil;
     model.position.y=.021+.028*Math.abs(g);
   }
   water.scale.set(1+.073*g,1-.08*g,1+.057*g);
   grin.rotation.z=-.067*g;
   grin.position.y=-.049*g;
   surface.color.lerpColors(shade,ice,frozen);
   surface.opacity=.54+.366*frozen;
   surface.emissive.copy(mat.emissive).multiplyScalar(.72);
   surface.emissive.b+=frozen*.18;
   frost.visible=frozen>.005;
   frost.scale.y=frozen*(1-last*.54);
   leaf.rotation.set(.102+.109*g,clock*.637,.189*g+w);
   leaf.position.y=1.125-.077*g;
   fish.position.set(.186*sin(clock*2.7),.341+.057*cos(clock*3.8),.17+.103*cos(clock*2.7));
   fish.rotation.set(.146*g,clock*2.7,.184*cos(clock*2.6));
   for(const {s,m} of fins){
     m.rotation.set(0,.174*s*g,s*(.299*g+wind+frozen*.21));
     m.position.x=s*(.538+.059*g);
   }
   blink(t,.8*frozen+.11*recoil,quiet);
 }
 return {model,mat,pose};
}

export function wildlife(art,kind,id){
 const kit=workshop(art,id);
 return kind==='wing'?owl(kit):kind==='water'?lotus(kit,id):badger(kit,id);
}
