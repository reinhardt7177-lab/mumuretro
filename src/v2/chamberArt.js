import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {noise} from './paint.js';
import {softContact} from './finish.js';
import {basin,glimmers} from './chasm.js';
import {motes} from './chamberMotes.js';

// All six interiors share a small model sheet. Nothing here participates
// in the physics world or the original puzzle scene's object registry.
let source;
export function loadChambers(){
 return source??=(async()=>{
   const stop=new AbortController(),timer=setTimeout(()=>stop.abort(),3400);
   try{
     const response=await fetch(new URL('../../assets/v2/chambers.glb',import.meta.url),{signal:stop.signal});
     if(!response.ok)throw Error(response.status);
     const gltf=await new GLTFLoader().parseAsync(await response.arrayBuffer(),'');
     const forms=new Map();
     gltf.scene.traverse(o=>{if(o.isMesh&&o.geometry.attributes.color)forms.set(o.name,o.geometry)});
     return forms;
   }catch(e){
     source=null;
     console.warn('사당 장식은 다음에 다시 불러옵니다.',e.message);
     return null;
   }finally{clearTimeout(timer)}
 })();
}

function footprint(parent,actor){
 const material=new T.MeshBasicMaterial({
   map:softContact(),color:0x25172b,opacity:.59,transparent:true,depthWrite:false,
   polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2
 });
 const shade=new T.Mesh(new T.PlaneGeometry().rotateX(-Math.PI*.5),material);
 shade.name='발밑 그늘';shade.renderOrder=1;parent.add(shade);
 return at=>{
   const h=actor.grounded?at.y:actor.floorAt(at.x,at.z,at.y);
   const d=Math.max(0,at.y-h);
   shade.visible=Number.isFinite(h)&&d<3&&at.y>=h-.05;
   if(!shade.visible)return;
   shade.position.set(at.x,h+.039,at.z);
   shade.scale.set(1.16+.12*d,1,.76+.1*d);
   material.opacity=.6/(1+2.6*d);
 };
}

function ornaments(root,forms){
 const dummy=new T.Object3D(),bins=new Map();
 const add=(name,x,y,z,yaw=0,w=1,h=w,d=w)=>{
   if(!forms?.has(name))return;
   if(!bins.has(name))bins.set(name,[]);
   dummy.position.set(x,y,z);dummy.rotation.y=yaw;dummy.scale.set(w,h,d);
   dummy.updateMatrix();bins.get(name).push(dummy.matrix.clone());
 };
 function finish(){
   for(const [name,items] of bins){
     const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
     if(name==='BasaltSpur')material.emissive.set(0x1c0920);
     if(name==='MoonCress'||name==='Oats'){
       const moon=name==='MoonCress';
       material.emissive.set(moon?0x091d32:0x120e02);
       material.customProgramCacheKey=()=>name+'-petals';
       material.onBeforeCompile=shader=>{
         shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
           float chalk=smoothstep(.33,.86,diffuseColor.r);
           // Cool translucent bells, not clipped white tips. Keep the effect off the leaves.
           outgoingLight+=diffuseColor.rgb*${moon?'(.17+.23*chalk)':'.08+.21*chalk'};
           ${moon?`float vein=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),2.);
           outgoingLight=mix(outgoingLight,outgoingLight*vec3(.74,.92,1.)+vec3(.018,.066,.12)*vein,chalk);`:''}
           #include <opaque_fragment>`);
       };
     }
     const mesh=new T.InstancedMesh(forms.get(name),material,items.length);
     mesh.name=name;
     // The grove and the shelves each have fewer than sixteen placements,
     // but thousands of faces per rock. Cull these like other vista pieces.
     mesh.userData.bed=name.startsWith('Hoodoo')||name==='BasaltSpur'?'vista':true;
     items.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));
     mesh.receiveShadow=!name.startsWith('Hoodoo')&&name!=='BasaltSpur';
     root.add(mesh);
   }
 }
 return {add,finish};
}

function caldera(root,flow,add,rand,haze){
 const low=basin(root,flow,haze,true),flames=[],halos=[];
 for(const side of [-1,1]){
   function spur(x,z,top,w,beacon=false){
     x*=side;
     add('BasaltSpur',x,low-.24,z,rand()*.72,w,(top-low+.24)/4.35,w);
     if(beacon){
       add('FireBowl',x,top-.04,z,.13,.78);
       flames.push([x,top+2.16,z,1.97,1.88]);
       halos.push([x,top+1.94,z,4.3,4.3]);
     }
   }
   spur(6.5,19.1,.52,1.4,true);
   spur(6.5,30,.3,1.53,true);
   spur(14.4,-15,-.4,1.75,true);
   for(let i=0;i<11;i++)spur(9+i*3.33,17+rand()*6,-6.5+rand()*4.2,1+rand());
   for(let i=0;i<8;i++)spur(16.8+rand()*14,-18-i*5,-5+rand()*5.6,1.55+rand()*1.23);
   for(let i=0;i<14;i++)spur(46+rand()*13,36-i*7.5,-4+rand()*12.2,1.94+rand()*2.1);
 }
 glimmers(root,flow,flames);glimmers(root,flow,halos,0xff8b30);
}
function estuary(root,flow,add,rand,haze){
 const low=basin(root,flow,haze,false);
 for(const s of [-1,1]){
   for(let i=0;i<7;i++){
     const x=s*(22+rand()*11),z=19-i*19+rand()*5;
     const w=2.26+rand()*1.17,h=(7+rand()*8.1)/5.12;
     const tree=(i+(s>0?1:0))%3!==1;
     add(tree?'HoodooGrove':'HoodooShelf',x,low-.16,z,rand()*6.28,w,h,w);
     if(i%3!==1)add(tree?'HoodooShelf':'HoodooGrove',x+s*3,low-.16,z+3.6,rand()*6.28,w*.81,h*.72,w*.81);
   }
 }
}
function lanterns(root,flow,add){
 const lamps=[];
 for(const s of [-1,1]){
   for(const [x,z] of [[3.34,-10.72],[3.34,-30.73],[3.34,-52.59]]){
     add('CopperSconce',s*x,2.18,z,0,1.04);
     lamps.push([s*x,2.86,z+.26,2.35]);
   }
   for(const [x,z] of [[2.62,12.9],[2.15,-14.78],[2.15,-34.78]]){
     add('CopperSconce',s*x,2.09,z,-s*Math.PI*.5,.93);
     lamps.push([s*(x-.23),2.72,z,2.12]);
   }
 }
 glimmers(root,flow,lamps,0xffb24e);
}
function bridges(id,rects,add,rand,root,flow,edging){
 const moon=id==='shadow',sift=id==='sift',water=id==='water';
 const pollen=[];
 for(const r of rects){
   if(water&&r.kind==='room'){
     // Each lotus sits on the fixed retaining edge. The player's movable
     // bowl, the tank and the three-state parcel remain unobstructed.
     for(const s of [-1,1])for(let i=0;i<6;i++){
       const z=r.z0+(r.z1-r.z0)*(.084+i/6);
       add('FloatingLotus',s*(r.x1+.23),1.109,z,rand()*6.28,.76+rand()*.31);
     }
   }
   if((moon||sift||id==='strata')&&r.kind==='corridor'&&/^(entry|c\d+)$/.test(r.id)){
     for(const s of [-1,1])for(let i=0;i<(r.id==='entry'?19:8);i++){
       const inset=edging?1.58:.68;
       const z=r.z0+inset+rand()*(r.z1-r.z0-2*inset);
       const x=s*(r.x1+.8+rand()*(r.id==='entry'?3.6:2.6));
       const size=.62+rand()*.65,turn=rand()*6.28;
       add(moon?'MoonCress':'Oats',x,-.73,z,turn,size);
       if(moon)pollen.push([x+.29*size*Math.cos(turn),-.73+.78*size,z-.29*size*Math.sin(turn),.74*size]);
     }
   }
 }
 glimmers(root,flow,pollen,0x73f5ee);
}
export function chamberArt(room,actor,forms,edging){
 const root=new T.Group(),flow=room.mood.flow,rand=noise(4130);
 root.name='회랑의 풍경';room.scene.add(root);
 const {add,finish}=ornaments(root,forms),shadow=footprint(root,actor);
 const id=room.spec.id,haze=room.scene.fog.color;
 if(id==='fire')caldera(root,flow,add,rand,haze);
 if(id==='strata')estuary(root,flow,add,rand,haze);
 if(id==='balance'&&forms?.has('CopperSconce'))lanterns(root,flow,add);
 if(id!=='shadow'||forms.has('MoonCress'))bridges(id,room.dungeon.rects,add,rand,root,flow,edging);
 finish();
 motes(root,id,room.dungeon.rects,flow,rand);
 const quiet=matchMedia('(prefers-reduced-motion: reduce)');
 return (at,dt)=>{
   if(!quiet.matches)flow.value+=dt;
   shadow(at);
 };
}
