import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

// Three pairs of floating islands. Keep their centres outside the playable
// lanes. The near pair reacts to casts and the far pair fades into the sky.
const types=['balance','shadow','sift','water','fire','strata'];
export async function courts(scene,tone,time){
 const source=(await new GLTFLoader().loadAsync('assets/models/sky-current/courts.glb')).scene;
 const kind={value:0},pulse={value:0};
 const mat=new T.ShaderMaterial({
  vertexColors:true,side:T.DoubleSide,uniforms:{tone:{value:tone},time,kind,pulse},
  vertexShader:`
   uniform float kind,time,pulse;
   uniform vec3 tone;
   varying vec3 stone;
   void main(){
    vec4 p=instanceMatrix*vec4(position,1.);
    vec3 n=normalize(mat3(instanceMatrix)*normal);
    float light=.44+.58*max(0.,dot(n,vec3(-.45,.76,.47)));
    float edge=pow(1.-abs(n.z),3.);
    float wave=p.y*3.+p.x*.27-time;
    if(kind==3.)wave=p.y*2.3+time*5.+sin(p.x*4.);
    if(kind==4.)wave=p.y*2.-time*3.-p.x;
    if(kind==5.)wave=atan(position.y-2.4,position.x)*3.+time*1.7;
    float gleam=pow(.5+.5*cos(wave),5.);
    stone=color.rgb*(light+.32*gleam+pulse*.21)+tone*(edge*.06+.055*gleam);
    stone=mix(vec3(.018,.014,.058)+.048*tone,stone,smoothstep(-5.,2.,p.y)*.7+.26);
    stone=mix(stone,vec3(.042,.021,.071)+.087*tone,smoothstep(6.,27.,-p.z));
    gl_Position=projectionMatrix*modelViewMatrix*p;
   }`,
  fragmentShader:`varying vec3 stone;
   void main(){
    gl_FragColor=vec4(stone,1.);
    #include <colorspace_fragment>
   }`
 });
 const islands=types.map(id=>{
   const asset=source.getObjectByName('Court_'+id);
   const m=new T.InstancedMesh(asset.geometry,mat,6);
   m.name=asset.name;m.visible=false;m.frustumCulled=false;
   scene.add(m);return m;
 });
 const d=new T.Object3D();
 let active;
 function equip(id){
   if(active)active.visible=false;
   kind.value=types.indexOf(id);
   active=islands[kind.value];active.visible=true;
   const arch=scene.getObjectByName('Belfry');
   if(arch)arch.visible=id==='balance';
 }
 function move(s,u,kick,still){
   const t=time.value;
   pulse.value=still?0:kick+(s.phase==='warn'?u*.55:0);
   // The brass dials sit at z=-5.3. Even the nearest peak stays behind them.
   for(let j=0;j<6;j++){
     const side=j%2?1:-1,row=j>>1;
     const drift=still?0:Math.sin(t*.81+j)*.23;
     let y=(row===2?-2.2:row===1?.46:-.88)+drift+side*(row===1?-.71:.41);
     if(s.id==='balance'&&s.phase==='warn')y+=side*Math.sign(s.zones[0].x||s.zones[0].z)*u*1.25;
     if(s.id==='water')y+=drift*1.85;
     if(s.id==='fire')y+=pulse.value*.64;
     const x=row===0?12.98:row===1?9.55:22.6;
     d.position.set(side*x,y,row===0?-8.6:row===1?-17:-22);
     d.rotation.set(0,-side*(row===2?.62:.21),s.id==='sift'?side*(.09+drift*.26):0);
     d.scale.setScalar(row===0?1.12:row===1?1.45:1.91);
     if(s.id==='balance')d.scale.x*=side;
     d.updateMatrix();active.setMatrixAt(j,d.matrix);
   }
   active.instanceMatrix.needsUpdate=true;
 }
 return {equip,move};
}
