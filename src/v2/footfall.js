import * as T from 'three';

// Four footfalls share one draw. Each puff starts at a boot or a landing
// point, keeps that world space origin and expires even when the actor turns.
export function footfalls(parent,actor){
 const N=4,number=20;
 const bursts=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1));
 const attr=()=>new T.InstancedBufferAttribute(new Float32Array(N*4),4,false,number).setUsage(T.DynamicDrawUsage);
 const place=attr(),motion=attr();
 for(let i=0;i<N;i++)place.setW(i,-100);
 bursts.instanceCount=N*number;
 bursts.setAttribute('place',place);bursts.setAttribute('kick',motion);
 const time={value:0},shade={value:1};
 const shader=new T.ShaderMaterial({
   uniforms:{time,shade},transparent:true,depthWrite:false,
   vertexShader:`
     uniform float time,shade;
     attribute vec4 place,kick;
     varying vec2 mark;
     varying vec4 paint;
     float hash(float x){return fract(4371.235*sin(x*7.234));}
     void main(){
       float i=mod(float(gl_InstanceID),${number}.);
       float age=max(0.,time-place.w);
       float u=hash(i+place.w),v=hash(i*1.25+.72);
       float full=step(1.25,kick.w),water=step(2.5,kick.z);
       float snow=step(.5,kick.z)*(1.-step(1.5,kick.z));
       float boards=step(1.5,kick.z)-water;
       float flick=step(.62,v);
       float a=i*2.39996+place.w+.56*u;
       vec2 dir=vec2(sin(a),cos(a));
       float norm=age/(.22+.21*u+.14*full+.09*water);
       float drag=1.-exp(-4.82*age);
       vec3 pos=place.xyz;
       pos.xz+=dir*(.045+drag*(.14+.22*v)*kick.w*(1.+.6*water))+kick.xy*drag;
       float speed=(.42+.77*u)*(.81+.58*full+.86*flick+water);
       pos.y+=.04+age*(speed-age*mix(1.81,6.9,max(water,flick)));
       vec4 eye=modelViewMatrix*vec4(pos,1.);
       float bits=max(water,flick);
       float span=(.164+.28*drag+.051*u)*kick.w;
       span=mix(span,(.049+.065*u)*kick.w,bits);
       vec2 size=vec2(span,span*(.84+.91*water));
       float live=1.-step(1.,norm);
       float shown=1.-step(5.5,i)*(1.-full);
       mark=uv*2.-1.;
       eye.xy+=position.xy*size*(1.-.69*min(norm,1.))*live*shown;
       vec3 c=mix(vec3(.85,.51,.22),vec3(1.,.85,.56),v);
       c=mix(c,vec3(.77,.89,1.),snow);
       c=mix(c,vec3(.68,.954,1.),water);
       float fade=(1.-smoothstep(.15,1.,norm))*(.26+.35*bits+.24*water);
       paint=vec4(c*shade,fade*(1.-.63*boards));
       gl_Position=projectionMatrix*eye;
     }`,
   fragmentShader:`
     varying vec2 mark;
     varying vec4 paint;
     void main(){
       float r=length(mark);
       gl_FragColor=vec4(paint.rgb,paint.a*(1.-smoothstep(.33,1.,r)));
       #include <colorspace_fragment>
     }`
 });
 const trail=new T.Mesh(bursts,shader);
 trail.name='발끝의 흙먼지와 물방울';trail.frustumCulled=false;trail.visible=false;
 parent.add(trail);
 const bones=actor.userData.sockets?.bones;
 const foot=new T.Vector3(),other=new T.Vector3();
 let slot=0,last=-1,step=0,on=false,prior=false,x=0,z=0;
 return (p,t,land,dim,enabled)=>{
   const distance=Math.hypot(p.x-x,p.z-z);
   x=p.x;z=p.z;time.value=t;shade.value=1-.54*dim;
   const usable=enabled&&actor.visible&&!p.riding;
   const landNow=usable&&prior&&p.grounded&&!on&&p.land>0&&distance<2;
   if(!usable||!prior||distance>2){
     step=0;last=-1;trail.visible=false;
     if(prior)for(let i=0;i<N;i++)place.setW(i,-100);
   }else{
     const boards=land==='coast'&&((p.z<=5&&Math.abs(p.x)<20)||(p.z>=85&&Math.abs(p.x)<5)||(Math.abs(p.x-25)<2.35&&p.z>=10&&p.z<=41));
     const material=p.swim?3:land==='ice'?1:boards?2:0;
     const speed=Math.hypot(p.vx,p.vz);
     if(p.grounded&&on&&speed>3&&!boards&&!p.swim)step+=distance;
     else step=0;
     if(landNow||step>(speed>5.3?1.16:.84)){
       step=0;
       foot.set(p.x,p.swim?0:p.y,p.z);
       if(!landNow&&bones){
         bones.LeftFoot.getWorldPosition(foot);bones.RightFoot.getWorldPosition(other);
         if(other.y<foot.y)foot.copy(other);
         foot.y=p.y;
       }
       const size=landNow?1.73:speed>5.3?.93:.62;
       place.setXYZW(slot,foot.x,foot.y,foot.z,t);
       motion.setXYZW(slot,p.vx*-.034,p.vz*-.034,material,size);
       place.needsUpdate=motion.needsUpdate=true;
       slot=(slot+1)%N;last=t;
     }
     trail.visible=last>=0&&t-last<.67;
   }
   prior=usable;on=p.grounded;
 };
}
