import * as T from 'three';
import {bridge} from './ground.js';

// Repeat the same Blender piece in one draw. Per-instance colour gently
// separates neighbours without another shader, shadow atlas or texture.
function group(parent,mesh,items,name,material){
 if(!mesh||!items.length)return;
 const layer=new T.InstancedMesh(mesh,material,items.length),p=new T.Object3D();
 for(const [i,[x,y,z,h=1,yaw=0]] of items.entries()){
   p.position.set(x,y,z);p.rotation.y=yaw;p.scale.setScalar(h);
   p.updateMatrix();layer.setMatrixAt(i,p.matrix);
   const c=.97+.072*Math.sin(54*x+z*.3);
   layer.setColorAt(i,new T.Color(c,.93+.053*Math.cos(x+z),1.87-c));
 }
 layer.name=name;layer.userData.bed=true;layer.receiveShadow=true;parent.add(layer);return layer;
}
export function bushes(root,models,clumps){
 if(!models)return;
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 const hedge=group(root,models.Hazel,clumps,'개암나무 덤불',mat);
 if(hedge)hedge.userData.horizon=['FarHazel',39];
}
function lights(parent,models,places,ice){
 const brass=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 brass.onBeforeCompile=s=>{
   s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`
     #include <emissivemap_fragment>
     float warm=smoothstep(1.23,1.33,vLocalZ)*(1.-smoothstep(1.57,1.63,vLocalZ));
     totalEmissiveRadiance+=warm*vec3(1.05,.53,.074);
   `);
   s.vertexShader='varying float vLocalZ;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLocalZ=position.y;');
   s.fragmentShader='varying float vLocalZ;\n'+s.fragmentShader;
 };
 const frame=group(parent,models.Beacon,places,'황동 우편등',brass);
 frame.castShadow=true;
 if(ice)group(parent,models.SnowHood,places,'갓에 쌓인 눈',new T.MeshLambertMaterial({vertexColors:true}));
 // A softly feathered halo lives at the glass, not on the lens. Depth
 // testing keeps it behind parapets and stops it leaking through walls.
 const g=new T.BufferGeometry(),lamps=[];
 for(const [x,y,z,h] of places)lamps.push(x,y+h*1.463,z);
 g.setAttribute('position',new T.Float32BufferAttribute(lamps,3));
 const mat=new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`varying float strength;
   void main(){
     vec4 p=modelViewMatrix*vec4(position,1.);
     float d=-p.z;
     strength=smoothstep(.85,2.25,d)*(1.-smoothstep(25.,65.,d));
     p.z+=.235;
     gl_Position=projectionMatrix*p;
     gl_PointSize=clamp(1080.*projectionMatrix[1][1]/max(d,.5),2.,210.);
   }`,
   fragmentShader:`varying float strength;
   void main(){
     vec2 v=gl_PointCoord-.5;
     float halo=exp(-dot(v,v)*22.)*.335;
     gl_FragColor=vec4(1.,.54,.09,strength*halo);
     #include <colorspace_fragment>
   }`
 });
 const beads=new T.Points(g,mat);beads.name='우편등 유리빛';parent.add(beads);
}
export function shoreLights(town,snow,model){
 if(!model)return;
 const lamps=[];
 for(const x of [22.88,27.12])for(const z of [10,17.75,33.25,41]){
   lamps.push([x,bridge(z)+.91,z,.57]);
 }
 lights(town,model,lamps,false);
 lights(snow,model,[
   [.19,2.117,5.45,.84],[5.81,2.117,5.45,.84],
   [5.81,2.117,12.15,.67],[.19,2.117,15.5,.67]
 ],true);
 const holly=[];
 for(const s of [-1,1]){
   for(const [x,z] of [[10.97,.55],[12.1,-12],[15.4,-18.89],[17,-2],[18.95,1.2],[8.78,-20.75]]){
     for(let i=0;i<4;i++)holly.push([x*s+1.37*Math.sin(3.82*i),1.47,z+1.04*Math.cos(i*2.43),.64+.25*Math.sin(x*z+6.8*i),i*3.76]);
   }
 }
 for(const x of [-3.1,-1.7,-.6,6.94,8.05,9.2,14.3,-13.6]){
   for(let i=0;i<3;i++)holly.push([x+.63*i,1.46,4.34+.45*Math.sin(x+i),.51+.16*Math.cos(x+i*.72),i*2.43]);
 }
 group(snow,model.Holly,holly,'눈 속 빨간 열매',new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
}
