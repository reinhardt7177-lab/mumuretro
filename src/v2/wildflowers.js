import * as T from 'three';
import {voyageModel} from './packedModel.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {noise} from './paint.js';
import {grass,road,paved} from './ground.js';
import {clearOfRelief} from './afterglow.js';

// Independent optional kits, loaded in parallel. A broken model or a slow
// link still leaves the native landscape and the simple props playable.
async function kit(file,extract,warning,timeout=4500){
 const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),timeout);
 try{
   const model=await voyageModel(new GLTFLoader(),file,abort.signal);
   return extract(model);
 }catch(e){
   console.warn(warning,e);
   return null;
 }finally{clearTimeout(timer)}
}
export function canopyArt(){
 return kit(new URL('../../assets/v2/grove.glb',import.meta.url),model=>
   ['ValleyOak','ValleyFir','RimeFir'].flatMap(name=>[name+'Far',name]).map(name=>{
     const geo=model.scene.getObjectByName(name).geometry;
     const {position:p,color:c}=geo.attributes,flex=new Float32Array(p.count);
     for(let i=0;i<p.count;i++)if(c.getY(i)>c.getX(i)*.83||c.getZ(i)>.6)
       flex[i]=Math.min(1,Math.hypot(p.getX(i),p.getZ(i))*2.35+.27);
     geo.setAttribute('flex',new T.BufferAttribute(flex,1));
     return geo;
   }),'기존 숲을 그립니다.');
}
export function mountainArt(){
 return kit(new URL('../../assets/v2/headwaters.glb',import.meta.url),model=>
   Object.fromEntries(['RidgeCedar','MossLedge','IceEaves'].map(k=>[k,model.scene.getObjectByName(k).geometry])),
   '먼 산을 간단한 모양으로 그립니다.');
}
export function wharfArt(){
 return kit(new URL('../../assets/v2/wharf.glb',import.meta.url),model=>
   Object.fromEntries(['StarPip','BakerySeal','RoseClock','WaterRose','SugarScallop'].map(k=>[k,model.scene.getObjectByName(k).geometry])),
   '별씨와 물돌마을에 기본 장식을 씁니다.');
}
export function compassArt(){
 return kit(new URL('../../assets/v2/crossings.glb',import.meta.url),model=>
   Object.fromEntries(['CompassPost','WindPavement','Meridian'].map(k=>[k,model.scene.getObjectByName(k).geometry])),
   '기존 나루의 받침과 빛돌을 씁니다.');
}
export function budArt(){
 return kit(new URL('../../assets/v2/buds.glb',import.meta.url),model=>{
   const names=['PollenBud','PollenWing','PollenCrest','BrookBud','BrookWing','BrookCrest','BudEye','BudFoot'];
   return Object.fromEntries(names.map(key=>[key,model.scene.getObjectByName(key).geometry]));
 },'기존 방울이로 연습합니다.');
}
export function wildlifeArt(){
 return kit(new URL('../../assets/v2/wildlife.glb',import.meta.url),model=>{
   const names=['GleamEye','MossBody','MossFoot','MossHelm','MossGarden','MossCaps','MossTail',
     'SkyVest','SkyHood','SkyWing','SkyFinger','SkyTrain','Pool','PoolLotus','PoolFish','PoolFin','PoolSmile','PoolIce'];
   return Object.fromEntries(names.map(key=>[key,model.scene.getObjectByName(key).geometry]));
 },'기본 돌등이와 물렁이, 깃털이로 계속합니다.');
}
export function deckArt(){
 return kit(new URL('../../assets/v2/duelling-deck.glb',import.meta.url),model=>
   Object.fromEntries(['TideFloor','TideRail','TideEnd','TidePlank'].map(k=>[k,model.scene.getObjectByName(k).geometry])),
   '나루의 기본 연습대를 씁니다.',30000);
}
export function dispatchArt(){
 return kit(new URL('../../assets/v2/dispatch.glb',import.meta.url),model=>
   Object.fromEntries(['LetterCase','LetterSeal','LetterWing','LetterTail'].map(k=>[k,model.scene.getObjectByName(k).geometry])),
   '접은 비행 편지로 계속합니다.',30000);
}
export function lodgeArt(){
 return kit(new URL('../../assets/v2/lodge.glb',import.meta.url),model=>{
   const parts=['Frame','Door','Pane','Roof','Side','Wings','Chimney'];
   return Object.fromEntries(parts.map(k=>'Lodge'+k).map(k=>[k,model.scene.getObjectByName(k).geometry]));
 },'산장을 기본 모습으로 그립니다.',30000);
}
export function thawArt(){
 return kit(new URL('../../assets/v2/thaw.glb',import.meta.url),model=>{
   const parts=['Post','Bell','Hatch','Fern','Adonis','FernFar','AdonisFar'];
   return Object.fromEntries(parts.map(k=>'Thaw'+k).map(k=>[k,model.scene.getObjectByName(k).geometry]));
 },'우체통과 복수초를 기본 모습으로 그립니다.',30000);
}
export function lumiraArt(){
 return kit(new URL('../../assets/v2/lumira.glb',import.meta.url),model=>{
   const parts=['Body','Head','Collar','Paw','Boot','Lid','Eye','Fern','Fore','Hind','Socket','Amber'];
   return Object.fromEntries(parts.map(key=>'Lumi'+key).map(k=>[k,model.scene.getObjectByName(k).geometry]));
 },'잠든 나비의 기본 날개를 씁니다.',30000);
}
export function ternArt(){
 return kit(new URL('../../assets/v2/tern.glb',import.meta.url),model=>{
   const parts=['Head','Bill','Crest','Plume','Eye','Brow','Coat','Pouch','Key','Tail','Sash',
     'Arm','Sleeve','Hand','Shoulder','Wing','Leg','Boot','Sabre','Dial','Needle','Lens'];
   return Object.fromEntries(parts.map(key=>'Tern'+key).map(k=>[k,model.scene.getObjectByName(k).geometry]));
 },'돛새의 기본 연습 모형을 씁니다.',30000);
}
export function rimeArt(){
 return kit(new URL('../../assets/v2/rime.glb',import.meta.url),model=>{
   const parts=['Body','Paw','Tail','Mask','Eye','Brow','Ear','Vane','Star'];
   const art=Object.fromEntries(parts.map(part=>'Rime'+part).map(key=>[key,model.scene.getObjectByName(key).geometry]));
   art.RimeRampart=model.scene.getObjectByName('RimeRampart')?.geometry;
   return art;
 },'서리갈기의 기본 모습을 씁니다.');
}
export function armoryArt(){
 return kit(new URL('../../assets/v2/armory.glb',import.meta.url),model=>{
   const names=['TideSabre','FlareStock','FlareWheel','FlareBarrel','OrbitHeart','OrbitPetal'];
   // A cached earlier armoury has a fixed lever on the stock.
   if(model.scene.getObjectByName('FlareTrigger'))names.push('FlareTrigger');
   return Object.fromEntries(names.map(key=>[key,model.scene.getObjectByName(key).geometry]));
 },'장비를 간단한 모양으로 그립니다.');
}
export function postArt(){
 return kit(new URL('../../assets/v2/wind-post.glb',import.meta.url),model=>{
   const kinds=['Cosmos','Poppy','Larkspur','Oats','TernBody','TernLeft','TernRight','Spyglass',
     'Fern','Hazel','Holly','Reeds','Beacon','SnowHood','DustFlask','SignalCrown','GearStand'];
   const models=Object.fromEntries(kinds.map(k=>[k,model.scene.getObjectByName(k).geometry]));
   models.wreath=model.scene.getObjectByName('WreathArc')?.geometry;
   // An older cached GLB still has flowers and working telescopes.
   models.reliefs={};
   model.scene.traverse(part=>{
     if(part.isMesh&&part.name.startsWith('Relief'))models.reliefs[part.name.slice(6).toLowerCase()]=part.geometry;
   });
   return models;
 },'고개의 꽃과 관측경을 간단한 모양으로 그립니다.');
}

// Close silhouettes are made of real folded petals. Clusters have distinct species,
// with warm oats distributed along the path and pale flowers atop the pass.
function plots(scene,models,rows){
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 const time={value:0},step={value:new T.Vector3()};
 mat.onBeforeCompile=s=>{
   s.uniforms.spell=time;s.uniforms.tread=step;
   s.vertexShader='uniform float spell;uniform vec3 tread;\n'+s.vertexShader
    .replace('#include <beginnormal_vertex>',`
     #include <beginnormal_vertex>
     objectNormal=normalize(vec3(normal.x*.38,.8+normal.y*.23,normal.z*.38));`)
    .replace('#include <project_vertex>',`
     vec3 foot=instanceMatrix[3].xyz;
     vec3 gap=foot-tread;
     float press=1.-smoothstep(.16,.72,dot(gap,gap));
     float wind=sin(dot(foot.xz,vec2(.62,.31))+spell*1.65);
     float h=clamp(position.y,0.,1.2);
     vec4 v=instanceMatrix*vec4(transformed,1.);
     float lean=h*h*instanceMatrix[1].y;
     v.xz+=lean*(vec2(.10+.13*wind,.06*cos(foot.z*2.+spell*2.))+gap.xz*press*1.3);
     v.y-=lean*(press*.5+.042*wind*wind);
     vec4 mvPosition=modelViewMatrix*v;
     gl_Position=projectionMatrix*mvPosition;`);
   s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',
    '#include <normal_fragment_begin>\nnormal*=faceDirection;');
 };
 for(const [kind,batch] of Object.entries(rows)){
   if(!batch.length)continue;
   const m=new T.InstancedMesh(models[kind],mat,batch.length);
   batch.forEach(([matrix,c],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,c)});
   m.name='들꽃 · '+kind;m.receiveShadow=true;m.userData.bed=true;
   const distance={Fern:26,Reeds:34,Cosmos:39,Poppy:39}[kind];
   if(distance)m.userData.horizon=['Far'+kind,distance];
   m.computeBoundingSphere();m.boundingSphere.radius+=.7;scene.add(m);
 }
 return (t,p)=>{time.value=t;step.value.set(p.x,p.y,p.z)};
}
export function wildBeds(scene,models){
 const obj=new T.Object3D(),rows={Cosmos:[],Poppy:[],Larkspur:[]};
 return {
   plant(x,y,z,h,a,tone){
     const spire=tone===0xb48cff;
     const kind=spire?'Larkspur':tone===0xff8551?'Poppy':'Cosmos';
     const tint=tone===0xffc32d||tone===0xffdf42?0xffda61:0xfff9fa;
     obj.position.set(x,y-.02,z);obj.rotation.y=a;
     obj.scale.setScalar(h*(spire?1.24:1.06));obj.updateMatrix();
     rows[kind].push([obj.matrix.clone(),new T.Color(tint)]);
   },
   finish:()=>plots(scene,models,rows)
 };
}
export function border(scene,models){
 const rand=noise(4831),rows={Cosmos:[],Poppy:[],Larkspur:[],Oats:[],Fern:[],Reeds:[]},obj=new T.Object3D();
 const color=new T.Color();
 function plant(k,x,z,h){
   const y=grass(x,z);
   if(k!=='Reeds'&&(y<.65||road(x,z)<1.78||z>85&&Math.abs(x)<5.3))return;
   obj.position.set(x,y-.035,z);obj.rotation.y=6.28*rand();
   obj.scale.setScalar(h);obj.updateMatrix();
   const j=rand();
   color.setRGB(.74+j*.32,.76+j*.24,.80+.24*rand());
   if(paved(x,z,k==='Fern'?.53:.24))return;
   if(!clearOfRelief(x,z))return;
   rows[k].push([obj.matrix.clone(),color.clone()]);
 }
 for(let i=0;i<110;i++){
   const summit=i<52,x=(i%2===0?1:-1)*(2.16+rand()*(summit?4.7:8.6));
   const z=summit?46+rand()*8:56+rand()*29;
   const family=i%7===0?'Larkspur':i%3===0?'Poppy':'Cosmos';
   const high=family==='Larkspur'?.62:.40;
   for(let j=0;j<4+rand()*3;j++){
     const a=j*2.4,r=rand()*.87;
     plant(family,x+Math.cos(a)*r,z+Math.sin(a)*r,high*(.68+.67*rand()));
   }
 }
 for(let i=0;i<460;i++){
   const z=45+rand()*41,x=1.15*Math.sin((z-49)*.17)+(1.88+rand()**2*4.8)*(i%2?1:-1);
   plant('Oats',x,z,.31+.36*rand());
 }
 for(let i=0;i<160;i++){
   const z=42+rand()*42,x=(3.08+rand()*9.6)*(i%2===0?1:-1);
   plant('Fern',x,z,.65+.67*rand());
 }
 // Clumps root just beneath the waterline. Only the blades and seed heads
 // break the surface. Keep the route to the village and bridge completely open.
 for(let i=0;i<57;i++){
   const x=-28+rand()*50;
   let a=26,b=42;
   for(let j=0;j<9;j++){
     const z=(a+b)*.5;
     if(grass(x,z)<-.09)a=z;else b=z;
   }
   if(Math.abs(grass(x,b))>.2)continue;
   for(let j=0;j<3;j++)plant('Reeds',x+rand()*.69-.345,b+.32*rand()-.16,.59+rand()*.69);
 }
 return plots(scene,models,rows);
}
