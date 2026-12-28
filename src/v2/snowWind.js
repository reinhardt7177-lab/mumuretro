import * as T from 'three';
import {smooth} from './ground.js';
import {SNOW,FRONT,OVER} from './gale.js';

// Snow blown off a ridge looks like a wisp seen from the side and a small
// flake head on. Widen each strip in view space perpendicular to its path.
const billboard=`
 vec4 ribbon(vec3 centre,vec3 tangent,float radius){
   vec4 p=modelViewMatrix*vec4(centre,1.);
   vec3 d=mat3(modelViewMatrix)*tangent;
   vec2 ray=d.xy+d.z*p.xy/max(-p.z,.1);
   vec2 normal=vec2(-ray.y,ray.x)+vec2(.00001);
   p.xy+=normalize(normal)*radius*(2.*uv.y-1.);
   return projectionMatrix*p;
 }`;

function stream(parent,count,name,vertex,fragment,columns){
 const plane=new T.PlaneGeometry(1,1,columns,1);
 const geo=new T.InstancedBufferGeometry();
 geo.setIndex(plane.index);
 for(const [key,value] of Object.entries(plane.attributes))geo.setAttribute(key,value);
 geo.instanceCount=0;
 function channel(key){
   const data=new T.InstancedBufferAttribute(new Float32Array(count*4),4);
   geo.setAttribute(key,data.setUsage(T.DynamicDrawUsage));
   return data;
 }
 const opts={transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true};
 const mat=new T.ShaderMaterial({...opts,vertexShader:`
   attribute vec4 origin,path;
   varying vec2 v;varying float alpha,upward;
   ${billboard}
   void main(){v=uv;${vertex}}
 `,fragmentShader:`
   varying vec2 v;varying float alpha,upward;
   void main(){
     float w=abs(v.y*2.-1.),core=1.-smoothstep(.0,1.,w);
     ${fragment}
     #include <colorspace_fragment>
   }`});
 const mesh=new T.Mesh(geo,mat);mesh.name=name;
 mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=1;
 parent.add(mesh);
 const origin=channel('origin'),path=channel('path');
 return {origin,path,draw(size){
   mesh.visible=size>0;
   if(size){geo.instanceCount=size;origin.needsUpdate=path.needsUpdate=true}
 }};
}

// Leave actual holes in the squall behind cover. Every sample checks the
// same wind field as a gliding character. No sprite or texture readback.
export function snowWind(parent,gale,rng,capacity){
 const quiet=matchMedia('(prefers-reduced-motion: reduce)');
 const count=190;
 const lines=stream(parent,count,'눈바람 · 흐름',`
   float k=uv.x;
   float width=(.26+.74*sqrt(4.*k*(1.-k)))*path.w;
   vec3 guide=path.xyz;
   vec3 p=origin.xyz+guide*(k-.5);
   p.y+=.035*length(guide)*(1.-4.*(k-.5)*(k-.5));
   alpha=origin.w;
   upward=clamp(guide.y*.75,0.,1.);
   gl_Position=ribbon(p,guide,width);
 `,`
   float tip=smoothstep(.7,.96,v.x);
   vec3 colour=mix(vec3(.67,.805,1.),vec3(.34,.947,1.),upward);
   colour=mix(colour,vec3(.949,1.,1.),tip);
   float a=alpha*(.18+.82*core)*smoothstep(.0,.73,v.x)*(1.-smoothstep(.94,1.,v.x));
   gl_FragColor=vec4(colour,a);
 `,5);
 const wisps=16;
 const curl=stream(parent,wisps*capacity,'눈벽 · 오름바람',`
   // Rotate inside the width of the wall. Each feather of snow starts
   // on the windward side, losing its horizontal speed as it rises.
   float k=uv.x,u=path.x;
   float h=clamp((1.41*u-(1.-k)*path.y),0.,1.);
   float theta=path.z+4.36*h;
   float r=(.98-.34*h)*origin.w;
   vec3 d=vec3(cos(theta)*r,path.w*h,.62*r*sin(theta)-.72*pow(1.-h,5.));
   float alive=sin(3.141593*h);
   vec3 tangent=vec3(-4.36*r*sin(theta),path.w,2.71*r*cos(theta)+3.6*pow(1.-h,4.));
   float tip=smoothstep(.0,.46,k)*(1.-smoothstep(.92,1.,k));
   alpha=tip*clamp(alive*2.27,0.,1.)*smoothstep(.0,.18,u)*(1.-smoothstep(.82,1.,u));
   upward=step(.29,path.y);
   float width=mix(.024,.082,upward)*(.14+.86*tip);
   gl_Position=ribbon(origin.xyz+d,tangent,width);
 `,`
   vec3 c=mix(vec3(.841,1.,1.),vec3(.03,.845,1.),upward*(1.-core*core));
   float a=alpha*(.14+.84*core)*(1.-.32*upward);
   gl_FragColor=vec4(c,a);
 `,14);
 const seeds=Array.from({length:count},()=>({x:0,y:0,z:99,show:0}));
 let width=.027,flow=0;
 return (dt,p,eye,pool)=>{
   const k=gale.level,reduce=quiet.matches;
   if(k<.02){lines.draw(0);curl.draw(0);return}
   const storm=gale.steady?.storm;
   width+=((storm?.053:.032)-width)*(1-Math.exp(-dt*3));
   flow+=dt*(.69+1.19*k)*(reduce?.53:1);
   let n=0;
   for(let i=0;i<(reduce?88:count);i++){
     const s=seeds[i];
     const {lift,push}=gale.at(s.x,s.z,s.y);
     const dz=(3+23*k)*(lift>.02?.12:1),dy=lift*13;
     s.z+=dz*dt;s.y+=dy*dt;
     const exposed=lift||push;
     s.show+=((exposed?1:0)-s.show)*(1-Math.exp(-dt*(exposed?7:26)));
     if(s.z>4||s.y>11||Math.abs(s.x-p.x)>19){
       // Bias the near field to the current player without pinning it to the camera.
       s.x=Math.max(-21,Math.min(21,i%3?p.x+(rng()-.5)*17:(rng()-.5)*42));
       s.y=SNOW+.12+3.4*rng()**2;
       s.z=-23.5+27*rng()*(s.z>90?1:.25);s.show=0;
     }
     const a=s.show*smooth(1.95,4.9,Math.hypot(s.x-eye.x,s.y-eye.y,s.z-eye.z));
     if(a<.01)continue;
     const extent=(.014+.039*((i*29)%43)/43)*(storm?1.56:1)*(reduce?.52:1);
     lines.origin.setXYZW(n,s.x,s.y,s.z,a*(.31+.44*k)*(storm?.91:1));
     lines.path.setXYZW(n,.014*Math.sin(i),dy*extent,dz*extent,width);n++;
   }
   lines.draw(n);
   n=0;
   for(const {w,grow} of pool){
     if(!w||grow<.25||!gale.walls.includes(w))continue;
     const z=w.z-w.d*.5-FRONT*.5;
     const lift=gale.at(w.x,z,SNOW+.12).lift;
     if(lift<.1)continue;
     const h=(w.h+OVER-SNOW)*Math.min(1,lift*1.47)*grow;
     for(let j=0;j<(reduce?7:wisps);j++){
       const u=(flow*(.48+.034*(j%7))+j*.38196)%1;
       const length=j%4===0?.388:.104;
       curl.origin.setXYZW(n,w.x,SNOW+.032,z,w.w*.475);
       curl.path.setXYZW(n,u,length,2.4*j+w.x,h);n++;
     }
   }
   curl.draw(n);
 };
}
