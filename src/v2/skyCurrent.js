import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {sites} from './bellTrail.js';
import {ground} from './ground.js';

const {sin,cos,PI}=Math;
function swim(){
 return new T.ShaderMaterial({
   side:T.DoubleSide,vertexColors:true,uniforms:{beat:{value:0}},
   vertexShader:`
    varying vec3 pearl;uniform float beat;
    void main(){
      vec3 p=position;
      float fin=smoothstep(.27,.92,abs(p.x));
      p.y+=sin(beat*.66+p.z)*fin*.28;
      p.x+=sin(beat-2.6*p.z)*smoothstep(-.37,1.64,p.z)*.39;
      vec3 n=normalize(normalMatrix*normal);
      vec4 mv=modelViewMatrix*vec4(p,1.);
      float rim=pow(1.-abs(dot(n,normalize(-mv.xyz))),3.);
      pearl=color.rgb*(.82+.64*max(n.y,0.))+.16*rim*vec3(1.,.9,.57);
      gl_Position=projectionMatrix*mv;
    }`,
   fragmentShader:`varying vec3 pearl;
    void main(){
      gl_FragColor=vec4(pearl,1.);
      #include <colorspace_fragment>
    }`
 });
}
export async function skyCurrent(parent,trail,camera){
 const {scene}=await new GLTFLoader().loadAsync('assets/models/sky-current/wind.glb');
 const root=new T.Group();root.name='SkyCurrent';
 const silk=swim(),gate=scene.getObjectByName('WindBell').geometry;
 const carp=scene.getObjectByName('SilkCarp').geometry;
 function fish(scale){
   const m=new T.Mesh(carp,silk);m.name='SilkCarp';m.scale.setScalar(scale);
   root.add(m);return m;
 }
 const friend=fish(.37),d=new T.Object3D();
 const groups=sites.map(b=>{
   const bell=new T.Mesh(gate,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
   bell.name='Bell_'+b.id;bell.rotation.y=Math.atan2(b.sx-b.x,b.sz-b.z);
   const guide=fish(.72);
   root.add(bell);
   return {b,bell,guide};
 });
 // One batch for drifting seeds and spirals, no per-frame allocations.
 const seeds=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial(),96);
 seeds.frustumCulled=false;root.add(seeds);
 const jade=new T.Color(0x75ffe3),amber=new T.Color(0xffdc74),tip=new T.Color(0xfff6ce);
 let count=0;
 function petal(x,y,z,a,w,col){
   d.position.set(x,y,z);d.rotation.set(.32,a,.25*sin(a*2));
   d.scale.set(w,w*.23,w*.34);d.updateMatrix();
   seeds.setMatrixAt(count,d.matrix);seeds.setColorAt(count++,col);
 }
 parent.add(root);
 return (t,p,light,still,show)=>{
   root.visible=show&&(p.z>15&&p.z<100||trail.full()&&p.gliding);
   if(!root.visible)return;
   count=0;
   silk.uniforms.beat.value=still?0:t*5.1;
   const now=still?0:t;
   for(let j=0;j<groups.length;j++){
     const {b,bell,guide}=groups[j],on=trail.heard.has(b.id);
     const distance=Math.hypot(p.x-b.x,p.z-b.z);
     bell.visible=distance<(light?32:48);
     guide.visible=bell.visible;
     if(!bell.visible)continue;
     const a=now*.47+j*2.2,phase=on?1:.5-.5*cos(a);
     const x=b.sx+(b.x-b.sx)*phase+sin(a*2)*1.65;
     const z=b.sz+(b.z-b.sz)*phase+cos(a*2)*1.65;
     const dx=(on?0:(b.x-b.sx)*sin(a)*.5)+cos(a*2)*3.3;
     const dz=(on?0:(b.z-b.sz)*sin(a)*.5)-sin(a*2)*3.3;
     const arch=(j===1?2.4:j===2?3.1:.3)*sin(phase*PI);
     guide.position.set(x,ground(x,z)+3.25+arch+sin(a*3)*.45+(on?1.4:0),z);
     guide.rotation.set(.08*sin(a*3),Math.atan2(-dx,-dz),-.22*cos(a*2),'YXZ');
     // The floating chime tucks up into a small charm at arm's length.
     // Keep its base clear of both the cliff and the traveller's head.
     const rise=T.MathUtils.smoothstep(3-distance,0,2.1);
     const base=j===2?1.45:.86;
     const y=b.y+base;
     const head=ground(p.x,p.z)+2.03;
     bell.position.set(b.x,y+rise*Math.max(0,head-y)+.083*sin(now*1.7+j),b.z);
     const nearLens=T.MathUtils.smoothstep(camera.position.distanceTo(bell.position),.82,3.45);
     const sail=on&&p.gliding?T.MathUtils.smoothstep(distance,.85,2.15):1;
     bell.scale.setScalar((1-.49*rise)*nearLens*sail);
     bell.visible=bell.scale.x>.015;
     bell.material.emissive.setHex(on?0x0d5748:0x281105);
     const n=light?10:22;
     for(let i=0;i<n;i++){
       const f=(i/n+now*(on?.29:.13))%1,angle=12*f+j*4+i*2.4;
       const radius=on?1.1+f*1.56:.73+.5*f;
       petal(b.x+cos(angle)*radius,b.y+.63+f*(on?(trail.full()?12:8.5):2.52),
         b.z+sin(angle)*radius,PI/2-angle,(.044+.12*sin(f*PI))*(on?1.42:.72),i%4?on?jade:amber:tip);
     }
   }
   // A small school companion banks with the traveller outside the columns.
   friend.visible=trail.full()&&p.gliding;
   if(friend.visible){
     const r=1.68+.24*sin(now*2),h=p.face;
     friend.position.set(p.x+cos(h)*r+sin(h),p.y+1.12+.25*sin(now*3),p.z-sin(h)*r+cos(h));
     friend.rotation.set(.12,h+PI,.16*sin(now*2),'YXZ');
   }
   if(!still)for(let i=0;i<(light?10:28);i++){
     const x=p.x+((i*13.45+now*1.73-p.x+1024)%16)-8;
     const z=p.z+((i*3.73-p.z+1024)%16)-8+sin(i+now*.55);
     petal(x,ground(x,z)+1.25+sin(i*11+now)*.86,z,i+now*1.7,.054,i%3?tip:amber);
   }
   seeds.count=count;seeds.visible=count>0;
   if(count){seeds.instanceMatrix.needsUpdate=true;seeds.instanceColor.needsUpdate=true}
 };
}
