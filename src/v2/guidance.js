import * as T from 'three';
import {walkingAim,localTrail} from './footpath.js';

function dust(scene){
 // Each seed has a bright core and a feathered edge. Work in world space
 // so walls, steps and even patches of tall grass occlude the trail.
 const capacity=67,g=new T.BufferGeometry();
 const p=new T.BufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage);
 const scale=new T.BufferAttribute(new Float32Array(capacity),1).setUsage(T.DynamicDrawUsage);
 g.setAttribute('position',p);g.setAttribute('seed',scale);
 const size={value:0};
 const mat=new T.ShaderMaterial({
   uniforms:{size},transparent:true,depthWrite:false,
   vertexShader:`attribute float seed;uniform float size;
     varying float a;
     void main(){
       vec4 v=modelViewMatrix*vec4(position,1.);
       gl_Position=projectionMatrix*v;
       gl_PointSize=clamp(seed*size/max(.6,-v.z),2.5,29.);
       a=smoothstep(1.,2.8,-v.z)*(1.-smoothstep(10.,19.,-v.z));
     }`,
   fragmentShader:`varying float a;
     void main(){
       vec2 q=abs(gl_PointCoord-.5)*2.;
       float r=q.x*1.3+q.y;
       float b=1.-smoothstep(.35,.62,r);
       float halo=1.-smoothstep(0.,1.,length(q));
       gl_FragColor=vec4(mix(vec3(1.,.38,.018),vec3(1.,.91,.37),b),a*max(.69*halo,b));
       #include <colorspace_fragment>
     }`
 });
 const stars=new T.Points(g,mat),v=new T.Vector2();
 stars.name='걸어서 가는 금빛 길';stars.frustumCulled=false;stars.visible=false;scene.add(stars);
 stars.onBeforeRender=(renderer,_,camera)=>{size.value=renderer.getDrawingBufferSize(v).y*camera.projectionMatrix.elements[5]*.5};
 return (path,index,time,quiet)=>{
   stars.visible=!!path&&path.length>index+2;
   if(!stars.visible)return;
   const t=quiet?0:time;
   let count=0;
   for(let i=0;i<capacity;i++){
     const k=index+1+(i+t*3.7%1)*.45,j=Math.floor(k),a=path[j],b=path[j+1];
     if(!b)break;
     const u=k-j,major=i%4===0;
     const drift=Math.sin(k*1.8-t*2);
     // Show the trail past the shoulder, even on a straight bridge.
     const before=path[j-1],after=path[j+2]??b;
     const dx=after.x-before.x,dz=after.z-before.z;
     const offset=Math.min(1,(k-index)*.18)*.62/Math.max(.1,Math.hypot(dx,dz));
     const y=a.y+(b.y-a.y)*u+.53+Math.sin(k*2.5+t*1.48)*.105+(major?.19:.02);
     p.setXYZ(i,a.x+(b.x-a.x)*u+drift*.185-dz*offset,y,a.z+(b.z-a.z)*u+Math.cos(k*1.8-t*2)*.185+dx*offset);
     scale.setX(i,(major?.31:.157)*(.88+.12*Math.cos(2.8*t-k)));
     count++;
   }
   g.setDrawRange(0,count);p.needsUpdate=scale.needsUpdate=true;
 };
}

export function walkingGuide(scene,land,snow){
 const paint=dust(scene),sizes=[],sent=[];
 let worker,failed=false,serial=0,pending=false,route=[],tip=0,origin,target,region;
 let steps=[];
 function fail(){
   failed=true;worker?.terminate();worker=null;pending=false;
   console.warn('걷는 길을 계산할 수 없어 나침반으로 목적지를 표시합니다.');
 }
 function accept(path){
   pending=false;route=path;steps=new Float32Array(route.length);
   for(let i=route.length-2;i>=0;i--){
     const a=route[i],b=route[i+1];
     steps[i]=steps[i+1]+Math.hypot(b.x-a.x,b.z-a.z,b.y-a.y);
   }
 }
 function find(p,goal,ice,blocks){
   const id=++serial;
   origin={x:p.x,z:p.z};target=goal;region=ice;
   route=[];steps=[];tip=0;
   sizes[+ice]=blocks.length;
   const short=localTrail(blocks,ice,origin,goal);
   if(short){accept(short);return}
   if(failed)return;
   try{
     if(!worker){
       worker=new Worker(new URL('./pathWorker.js',import.meta.url),{type:'module'});
       worker.onmessage=({data})=>{
         if(data.id!==serial)return;
         accept(data.path);
       };
       worker.onerror=e=>{e.preventDefault();fail()};
     }
     const changed=blocks.length!==sent[+ice];
     sent[+ice]=blocks.length;pending=true;
     worker.postMessage({id,from:origin,to:{x:goal.x,z:goal.z},ice,
       blocks:changed?blocks.map(({x,z,w,d,h,step})=>({x,z,w,d,h,step:!!step})):null});
   }catch{fail()}
 }
 function follow(p,goal,ice){
   if(!goal||goal.ice!==ice||p.swim||!p.grounded)return;
   const blocks=ice?snow:land;
   if(target!==goal||region!==ice||blocks.length!==sizes[+ice])find(p,goal,ice,blocks);
   if(pending)return;
   const cursor=walkingAim(p,route);
   tip=cursor.tip;
   const d=route.length?cursor.distance:(origin.x-p.x)**2+(origin.z-p.z)**2;
   // A turn or a shortcut must not leave an obsolete trail across the lake.
   if(d>1.86**2){find(p,goal,ice,blocks);return}
   return cursor.aim;
 }
 function update(p,goal,ice,time,quiet){
   const next=follow(p,goal,ice);
   paint(next?route:null,tip,time,quiet);
   return next;
 }
 function trace(p,goal,ice){
   follow(p,goal,ice);
   return goal&&goal===target&&region===ice&&p.grounded&&!p.swim?route.slice(tip):[];
 }
 return {update,trace,get length(){return route.length},get remaining(){return steps[tip]},get pending(){return pending}};
}
