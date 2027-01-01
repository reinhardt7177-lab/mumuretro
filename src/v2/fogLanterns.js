import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {lamps as route} from './fogHarbor.js';
import {ground} from './ground.js';

const {sin,cos}=Math;
function lanternPaint(){
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 // The saturated red channel is reserved for the translucent paper panels.
 mat.onBeforeCompile=s=>{
   s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`
     #include <emissivemap_fragment>
     totalEmissiveRadiance += vColor.rgb * step(.984,vColor.r) * 1.15;
   `);
 };
 return mat;
}

// One depth-tested soft edge for the light escaping through each window.
function haze(){
 return new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`varying vec2 vUv;
     void main(){
       vUv=uv;
       vec4 centre=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
       centre.xy+=position.xy;centre.z+=.19;
       gl_Position=projectionMatrix*centre;
     }`,
   fragmentShader:`varying vec2 vUv;
     void main(){
       vec2 q=vUv*2.-1.;
       float a=max(0.,1.-dot(q,q));
       gl_FragColor=vec4(1.,.54,.12,.28*a*a*a);
     }`
 });
}

// A single contact pass bends around the bank without a shadow map per lamp.
function shadeBases(root,posts){
 const verts=[],colors=[],indices=[];
 const n=14;
 for(const {x,z} of posts){
   const start=verts.length/3;
   for(const [radius,alpha] of [[.105,.79],[.255,.49],[.54,0]]){
     for(let j=0;j<n;j++){
       const a=j*2*Math.PI/n,u=x+radius*cos(a),v=z+radius*sin(a);
       verts.push(u,ground(u,v)+.028,v);
       colors.push(.042,.031,.027,alpha);
     }
   }
   for(let i=0;i<2*n;i++){
     const a=start+i,b=a+(i%n===n-1?1-n:1);
     indices.push(a,b,a+n,a+n,b,b+n);
   }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(verts,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,4));g.setIndex(indices);
 const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}));
 m.name='LanternFootprints';root.add(m);
}

export function harborLights(root,parent,posts,state){
 shadeBases(root,posts);
 const pose=new T.Object3D(),paint=lanternPaint();
 function batch(group,name,geometry,material,n){
   const m=new T.InstancedMesh(geometry,material,n);
   m.name=name;m.count=0;m.visible=false;m.frustumCulled=false;
   m.instanceMatrix.setUsage(T.DynamicDrawUsage);group.add(m);return m;
 }
 const glow=batch(parent,'LanternHaze',new T.PlaneGeometry(1.16,1.16),haze(),posts.length+route.length);
 // The lake is a flat plane at y=0. Draw the wake separately from the rocking hull.
 const wake=batch(parent,'FerryWakes',new T.PlaneGeometry(1.76,1.76).rotateX(-Math.PI/2),
   new T.ShaderMaterial({
     transparent:true,depthWrite:false,
     vertexShader:`varying vec2 vUv;
       void main(){
         vUv=uv;
         gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
       }`,
     fragmentShader:`varying vec2 vUv;
       void main(){
         vec2 q=vUv*2.-1.;
         float r=length(q)+.012*sin(q.x*21.+q.y*14.);
         float shade=1.-smoothstep(.27,.6,r);
         float arc=(1.-smoothstep(.0,.028,abs(r-.49)))*smoothstep(-.6,.32,q.x);
         arc+=.56*(1.-smoothstep(.0,.022,abs(r-.75)))*smoothstep(.0,.5,-q.x);
         gl_FragColor=vec4(mix(vec3(.04,.27,.26),vec3(1.,.96,.76),arc),.54*shade+.7*arc);
       }`
   }),route.length);
 let road,water;
 function pair(scene,group,id,name,n){
   return ['', 'Far'].map(suffix=>batch(group,name+suffix,scene.getObjectByName(id+suffix).geometry,paint,n));
 }
 // Keep all interactions live even if the optional art is slow or unavailable.
 new GLTFLoader().loadAsync('assets/models/fog-harbor/reed.glb').then(({scene})=>{
   road=pair(scene,root,'ReedLantern','ReedLantern',posts.length);
   water=pair(scene,parent,'PaperFerry','HomecomingLights',route.length);
 }).catch(error=>console.warn('안개나루 등불을 불러오지 못했어요.',error));
 function place(m){
   pose.updateMatrix();m.setMatrixAt(m.count++,pose.matrix);
 }
 function upload(m){
   m.visible=m.count>0;
   if(m.visible)m.instanceMatrix.needsUpdate=true;
 }
 function draw(list,models,floating,visible,t,p,low,spark){
   if(models)models[0].count=models[1].count=0;
   if(visible)for(let i=0;i<list.length;i++){
     const site=list[i],{x,z}=site,dist=(x-p.x)**2+(z-p.z)**2;
     const y=floating ? -.009+.026*sin(t*2+i):site.y;
     const scale=floating?1:site.scale;
     if(models){
       pose.position.set(x,y,z);pose.scale.setScalar(scale);
       if(floating)pose.rotation.set(.06*sin(t+i),i,.04*cos(t+i));
       else pose.rotation.set(0,site.yaw,0);
       place(models[dist<(low?81:196)?0:1]);
       if(floating&&dist<(low?144:484)){
         pose.position.set(x,.013,z);pose.rotation.set(0,i+t*.31,0);
         pose.scale.setScalar(1+.073*sin(t*2+i));place(wake);
       }
     }
     const lightY=y+(floating ? .396:.63)*scale;
     if(!models)spark(x,lightY,z,.108,.17,0xffe2a1);
     if(floating&&state.home){
       const a=t*.81+i;
       spark(x+.46*cos(a),y+.51+.111*cos(t+i),z+.46*sin(a),.052,.105,0x72ffe7);
       spark(x+.46*cos(a-.33),y+.43+.111*cos(t+i),z+.46*sin(a-.33),.027,.042,0xbefff3);
     }
     if(dist<625){
       pose.position.set(x,lightY,z);place(glow);
     }
   }
   if(models){upload(models[0]);upload(models[1])}
 }
 return (t,p,low,show,spark)=>{
   glow.count=wake.count=0;
   draw(posts,road,false,root.visible,t,p,low,spark);
   draw(route,water,true,show&&state.lit,t,p,low,spark);
   upload(glow);upload(wake);
 };
}
