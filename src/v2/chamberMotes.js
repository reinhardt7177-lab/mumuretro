import * as T from 'three';

// Restrict these lights to the outer aisles. The space between the player,
// signs and puzzles stays clear. One draw, no per-frame CPU transforms.
export function motes(root,id,rects,flow,random){
 const fire=id==='fire',moon=id==='shadow',mist=id==='water';
 const positions=[],traits=[];
 function seed(x,y,z,height){
   positions.push(x,y,z);
   traits.push(random(),.7+random()*.6,height);
 }
 if(fire){
   for(const side of [-1,1]){
     for(let j=0;j<108;j++)seed(side*(4.47+random()*11),-5,14+random()*18,7+random()*5);
     for(let j=0;j<66;j++)seed(side*(13.8+random()*7),-5,-14-random()*24,6+random()*7);
     for(let j=0;j<23;j++)seed(side*6.5,2.1,19.1,1.1+random()*2);
   }
 }else{
   for(const r of rects){
     if(r.kind!=='corridor'&&r.kind!=='room')continue;
     const n=r.id==='entry'?54:r.kind==='corridor'?16:25;
     for(let j=0;j<n;j++){
       const x=r.x1-(moon?-.55:.43)+random()*(moon?2.72:-1.25);
       seed((j%2?1:-1)*Math.max(1.86,x),moon?-.58:.02,r.z0+(r.z1-r.z0)*random(),moon?.95+random()*1.8:2.1+random()*3);
     }
   }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 g.setAttribute('drift',new T.Float32BufferAttribute(traits,3));
 g.computeBoundingSphere();g.boundingSphere.radius+=14;
 const m=new T.ShaderMaterial({
   uniforms:{flow,glint:{value:new T.Color(fire?0xffad30:moon?0x92fff2:mist?0xacf6ff:0xffdf89)}},
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`
     attribute vec3 drift;
     varying float intensity;
     uniform float flow;
     void main(){
       float t=fract(drift.x+flow*drift.y*${fire?'.235':'.067'});
       float wave=drift.x*43.+flow*drift.y;
       vec3 p=position+vec3(.38*sin(wave*1.14),drift.z*t,.24*cos(wave));
       vec4 eye=modelViewMatrix*vec4(p,1.);
       float z=max(-eye.z,.1);
       gl_Position=projectionMatrix*eye;
       gl_PointSize=clamp(${fire?'44.':moon?'74.':'37.'}*drift.y/z,1.27,${moon?'12.':'7.'});
       intensity=smoothstep(0.,.3,t)*(1.-smoothstep(.71,1.,t))*(.78+.22*sin(wave*3.))
           *smoothstep(.4,1.8,z)*(1.-smoothstep(17.,39.,z));
     }`,
   fragmentShader:`
     varying float intensity;
     uniform vec3 glint;
     void main(){
       vec2 p=gl_PointCoord*2.-1.;
       ${fire?'p.x*=1.62;':''}
       float k=dot(p,p);
       gl_FragColor=vec4(glint,intensity*(1.-smoothstep(.0,.24,k)*.55-smoothstep(.0,1.,k)*.45));
       #include <colorspace_fragment>
     }`
 });
 const swarm=new T.Points(g,m);swarm.name=fire?'화로의 불씨':moon?'달 반딧불이':'회랑의 먼지';
 swarm.renderOrder=4;root.add(swarm);
}
