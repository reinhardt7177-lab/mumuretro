import * as T from 'three';
import {fairwind} from './fairwind.js';

// The two thin wakes are histories of the actual wing tips. Each sample
// keeps its old world position, so turning or orbiting the camera does not
// bend an old trail. They share one dynamic mesh and no screen-space pass.
export function slipstream(scene,actor){
 const stretch=fairwind(actor.userData.glider);
 const N=42,lifetime=.49,interval=lifetime/(N-2);
 const history=[[],[]],time=new Float64Array(N),power=new Float32Array(N);
 const pos=new T.BufferAttribute(new Float32Array(2*N*2*3),3).setUsage(T.DynamicDrawUsage);
 const uv=new T.BufferAttribute(new Float32Array(2*N*2*2),2).setUsage(T.DynamicDrawUsage);
 const size=new T.BufferAttribute(new Float32Array(2*N*2),1).setUsage(T.DynamicDrawUsage);
 const index=[],g=new T.BufferGeometry();
 for(let i=0;i<N;i++)for(let side=0;side<2;side++){
   history[side].push(new T.Vector3());
   if(i<N-1){
     const a=(side*N+i)*2;
     index.push(a,a+1,a+2,a+1,a+3,a+2);
   }
 }
 g.setIndex(index);g.setAttribute('position',pos);g.setAttribute('uv',uv);g.setAttribute('strength',size);
 const paint=new T.ShaderMaterial({
   transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,
   vertexShader:`attribute float strength;
   varying vec3 mark;
   void main(){
     mark=vec3(uv,strength);
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
   fragmentShader:`varying vec3 mark;
   void main(){
     float rim=1.-smoothstep(.12,1.,abs(mark.x));
     float start=smoothstep(0.,.065,mark.y);
     vec3 color=mix(vec3(1.,.80,.44),vec3(.80,.97,1.),smoothstep(.0,.35,mark.y));
     gl_FragColor=vec4(color,mark.z*rim*start*(1.-smoothstep(.08,1.,mark.y)));
     #include <colorspace_fragment>
   }`
 });
 const wake=new T.Mesh(g,paint);
 wake.name='활공막 끝의 바람결';wake.frustumCulled=false;wake.visible=false;
 scene.add(wake);
 const center=new T.Vector3(),edge=new T.Vector3(),eye=new T.Vector3(),axis=new T.Vector3();
 let head=-1,n=0,last=0,heading=0,lean=0,open=false;
 return (p,camera,t,dt,quiet,enabled)=>{
   const inAir=p.gliding&&enabled&&actor.visible&&actor.userData.glider?.visible;
   const turn=open&&inAir?Math.sin(p.face-heading)/Math.max(.008,dt):0;
   heading=p.face;
   lean+=(T.MathUtils.clamp(turn*-.10,-.25,.25)-lean)*(1-Math.exp(-dt*8));
   if(inAir||open)actor.rotation.z=inAir&&!quiet?lean+.024*Math.sin(t*3.4):0;
   open=inAir;
   const tips=stretch(inAir,t,dt,lean,quiet);
   if(quiet||!enabled||t-last>lifetime){
     head=-1;n=0;wake.visible=false;
     if(quiet||!enabled)return;
   }
   if(inAir&&(n===0||t-last>=interval)){
     head=(head+1)%N;n=Math.min(n+1,N);last=t;
     time[head]=t;
     power[head]=.14+.67*T.MathUtils.smoothstep(Math.hypot(p.vx,p.vz),2,9.6);
     actor.updateMatrix();
     // In navigator coordinates these are the two hems of the canvas,
     // just behind its brass ribs. Scale and bank are part of actor.matrix.
     const wing=actor.userData.glider;
     const banked=wing.name==='Windseed';
     if(banked)wing.updateMatrix();
     for(let k=0;k<2;k++){
       const edge=history[k][head].copy(tips[k]);
       if(banked)edge.applyMatrix4(wing.matrix);
       edge.applyMatrix4(actor.matrix);
     }
   }
   wake.visible=n>1;
   if(!wake.visible)return;
   for(let k=0;k<2;k++){
     const path=history[k];
     for(let i=0;i<N;i++){
       const id=(head-Math.min(i,n-1)+N)%N,age=Math.min(1,(t-time[id])/lifetime);
       const before=path[(head-Math.max(0,Math.min(i-1,n-1))+N)%N],after=path[(head-Math.min(n-1,i+1)+N)%N];
       center.copy(path[id]);
       // Slow tip vortices leave a soft curl, independent of frame rate.
       center.y+=(.085*Math.sin(age*6.3-time[id]*6+k)-.32)*age;
       center.x+=.13*age*Math.sin(time[id]*5+k);
       eye.subVectors(camera.position,center);axis.subVectors(after,before);
       edge.crossVectors(eye,axis).normalize().multiplyScalar((.048-.036*age)*(.72+.28*power[id]));
       const a=(k*N+i)*2;
       pos.setXYZ(a,center.x-edge.x,center.y-edge.y,center.z-edge.z);
       pos.setXYZ(a+1,center.x+edge.x,center.y+edge.y,center.z+edge.z);
       uv.setXY(a,-1,age);uv.setXY(a+1,1,age);size.setX(a,power[id]);size.setX(a+1,power[id]);
     }
   }
   pos.needsUpdate=uv.needsUpdate=size.needsUpdate=true;
 };
}
