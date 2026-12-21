import * as T from 'three';
import {noise} from './paint.js';

// A strip is laid out along local +Z. V follows the channel, U spans its banks.
export function current(host,x,y,z,width,length,drop=0,reach=0){
 const time={value:0},fill={value:1},bow={value:-10};
 const geom=new T.PlaneGeometry(width,length,12,Math.max(14,Math.ceil(length*7)));
 const material=new T.ShaderMaterial({
   side:T.DoubleSide,
   uniforms:{clock:time,fill,bow,span:{value:new T.Vector2(width,length)},drop:{value:drop},reach:{value:reach}},
   vertexShader:`
     uniform float clock,fill,drop,reach;
     uniform vec2 span;
     varying vec2 v;
     void main(){
       v=vec2(uv.x,uv.y*fill);
       float x=(uv.x-.5)*span.x;
       float u=v.y;
       float wobble=sin(clock*5.-u*24.+x*9.)+sin(clock*3.+x*14.-u*31.);
       vec3 p=vec3(x,.019*wobble,span.y*u);
       if(drop>0.){
          p=vec3(x*(1.-.17*u),-drop*u*u,reach*u+.069*wobble*u);
          p.x+=u*.043*sin(clock*9.+u*30.);
         // At the mill the sheet catches the rim, then follows it to the left.
         if(drop<4.)p.x-=1.09*smoothstep(.51,1.,u);
       }
       gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
     }`,
   fragmentShader:`
     uniform float clock,drop,bow;
     uniform vec2 span;
     varying vec2 v;
     float hash(vec2 p){
       vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
       q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
     }
     float n(vec2 p){
       vec2 f=fract(p),i=floor(p);
       f=f*f*(3.-2.*f);
       return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
              mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
     }
     void main(){
       float edge=abs(v.x-.5)*2.;
       vec2 m=v*span;
       float speed=drop>0.?4.6:1.65;
       vec2 p=m-vec2(0.,speed*clock);
       float eddy=n(p*vec2(4.,1.6)+clock*.38);
       float glint=n(p*vec2(17.,5.4)+eddy*1.7);
       float trail=n(p*vec2(7.,.71)+glint*.25);
       float bright=glint*.63+eddy*.37;
       vec3 c=mix(vec3(.005,.21,.295),vec3(.035,.73,.62),.12+trail*.69+eddy*.46-edge*.31);
       float froth=smoothstep(.77,.84,bright)+smoothstep(1.03,1.21,edge+.33*glint);
       if(drop>0.){
         float breakUp=drop<4.?smoothstep(.51,1.,v.y):0.;
         if(glint*.42+trail*.58<breakUp*.99 || edge>.91+.11*eddy)discard;
         c=mix(vec3(.01,.36,.57),vec3(.47,.95,1.),trail*.76+bright*.27);
         froth+=smoothstep(.54,.86,bright)+breakUp*.6;
       }else{
         // Split the bow wave around the moving keel. Fade the wake upstream.
         float behind=bow-m.y;
         float branch=abs(edge-(.11+.64*smoothstep(-1.9,.28,behind)+.047*behind));
         froth+=(1.-smoothstep(.05,.21,branch))*smoothstep(-2.,-.86,behind)*(1.-smoothstep(1.,6.,behind))*(.68+.6*glint);
       }
       c=mix(c,vec3(.87,1.,.982),clamp(froth,0.,1.));
       gl_FragColor=vec4(c,1.);
       #include <colorspace_fragment>
     }`
 });
 const mesh=new T.Mesh(geom,material);mesh.position.set(x,y,z);mesh.frustumCulled=false;host.add(mesh);
 return (t,f=1,keel=-10)=>{
   mesh.visible=f>.002;fill.value=f;time.value=t;bow.value=keel;
   return mesh;
 };
}

// Each droplet has its own launch speed, lifetime and ballistic arc. All
// instances share one draw call and are moved only while the source is wet.
export function splash(parent,x,y,z,width,height,count=66){
 const rng=noise(265),m=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),
   new T.MeshBasicMaterial({color:0xebffff}),count);
 m.frustumCulled=false;m.position.set(x,y,z);parent.add(m);
 const particles=Array.from({length:count},()=>({
   offset:rng(),rate:1.2+1.41*rng(),dx:(rng()-.5)*width,dz:rng()-.5,
   speed:height*(.12+.88*rng()),radius:(.015+rng()*.038)*Math.min(1.35,width)
 }));
 const mat=new T.Matrix4();
 return (t,on)=>{
   m.visible=on;
   if(!on)return;
   particles.forEach(({offset,rate,dx,dz,speed,radius},i)=>{
     const u=(t*rate+offset)%1,r=radius*Math.sin(u*Math.PI)**.48;
     mat.makeScale(r,r*(1+Math.abs(1-2*u)),r);
     mat.setPosition(dx*(.83+u*.63),4*speed*u*(1-u),dz*(.2+1.63*u));
     m.setMatrixAt(i,mat);
   });
   m.instanceMatrix.needsUpdate=true;
 };
}
export function glaze(ice){
 const material=new T.ShaderMaterial({
   vertexShader:`
     varying vec3 N,P; varying float h;
     void main(){
       vec4 local=instanceMatrix*vec4(position,1.);
       vec4 eye=modelViewMatrix*local;
       N=normalMatrix*mat3(instanceMatrix)*normal;P=-eye.xyz;h=local.y;
       gl_Position=projectionMatrix*eye;
     }`,
   fragmentShader:`
     varying vec3 N,P; varying float h;
     void main(){
       vec3 n=normalize(N);
       float rim=1.-max(0.,dot(n,normalize(P)));
       float facet=dot(n,normalize(vec3(-.47,1.,.5)));
       float depth=clamp(.22+h*.245+facet*.21,0.,1.);
       vec3 c=mix(vec3(.012,.155,.415),vec3(.19,.87,1.),depth);
       c+=vec3(.61,.56,.46)*pow(rim,2.);
       c+=.33*smoothstep(.7,.98,facet);
       c+=.32*(1.-smoothstep(0.,.023,abs(fract(h*6.+.58*n.x)-.31)))*rim;
       gl_FragColor=vec4(c,1.);
       #include <colorspace_fragment>
     }`
 });
 ice.children[0].material=material;
}
