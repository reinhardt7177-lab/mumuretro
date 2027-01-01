import * as T from 'three';
import {detail,load,motion,nightTint} from './artDirection.js';

// Seeded, so changing quality never moves a plant or affects a quest RNG.
function random(seed){
 return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
}
function florets(height,bare,field){
 const rng=random(271),spots=[],data=[],paint=[];
 const herb=new T.Color(0x639434),leaf=new T.Color(0xa7cc54);
 function tri(a,b,c,tint){data.push(...a,...b,...c);for(let i=0;i<3;i++)paint.push(...tint.toArray())}
 for(let j=0;j<2;j++){
   const a=j*2.4,x=.18*Math.sin(a),z=.18*Math.cos(a),h=.25+j*.087;
   tri([0,-.039,0],[x*.52,h,z*.52],[.035,-.039,.018],herb);
   tri([0,.05,0],[x*.48,.12,-z*.7],[x*1.38,.19,z*1.35],leaf);
   for(let k=0;k<5;k++){
     const b=k*Math.PI*.4+j,u=.078*Math.cos(b),v=.078*Math.sin(b);
     const p=(out,side,lift)=>[x*.52+out*u-side*v,h+lift+u*.19,z*.52+out*v+side*u];
     const a=p(.58,-.46,.027),d=p(.58,.46,.032),tip=p(1.06,.03,.046);
     tri(p(0,0,0),a,d,new T.Color(k%2?0xf3c384:0xffd699));
     tri(a,tip,d,new T.Color(k%2?0xfffaca:0xfff3de));
     tri(p(0,0,.029),p(.29,-.19,.011),p(.29,.19,.011),new T.Color(0xe79220));
   }
 }
 for(let k=0;k<180;k++){
   const a=rng()*6.28,r=13+43*rng();
   const cx=field?Math.sin(a)*r:rng()*76-38,cz=field?Math.cos(a)*r:20+rng()*68;
   const shade=[0xfffbed,0xffc469,0xff9d8e,0xfffbeb,0xbfc9ff][k%5];
   for(let j=0;j<8;j++){
     const x=cx+4*rng()-2,z=cz+3*rng()-1.5,y=height(x,z);
     if(y<1.13||y>16||bare(x,z)||Math.abs(height(x+.3,z)-y)>.19||Math.abs(height(x,z+.3)-y)>.19)continue;
     spots.push([x,y,z,shade]);
   }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(data,3));g.setAttribute('color',new T.Float32BufferAttribute(paint,3));
 const walker={value:new T.Vector2()},reach={value:32};
 const m=new T.ShaderMaterial({
   side:T.DoubleSide,vertexColors:true,uniforms:{clock:motion,dim:nightTint,walker,reach},
   vertexShader:`uniform float clock,dim,reach;uniform vec2 walker;varying vec3 col;
   void main(){
     vec3 origin=instanceMatrix[3].xyz;
     float dist=distance(cameraPosition,origin);
     vec3 delta=(instanceMatrix*vec4(position,0.)).xyz;
     vec2 push=origin.xz-walker;
     float lean=1.-smoothstep(.1,1.,length(push));
     delta.xz+=delta.y*(vec2(.12*sin(origin.z+.52*origin.x+clock*2.),.04)+push*lean*1.95);
     delta.y*=1.-.55*lean;
     delta*=smoothstep(1.55,3.6,dist)*(1.-smoothstep(reach*.63,reach,dist));
     col=color*mix(vec3(1.),instanceColor,step(.6,color.r))*(1.-.61*dim);
     gl_Position=projectionMatrix*viewMatrix*vec4(origin+delta,1.);
   }`,
   fragmentShader:`varying vec3 col;void main(){
     gl_FragColor=vec4(col,1.);
     #include <colorspace_fragment>
   }`
 });
 const mesh=new T.InstancedMesh(g,m,spots.length),mat=new T.Matrix4(),tint=new T.Color();
 // The initial camera can be out at sea. Even with zero visible instances
 // Three compiles the program, so declare the colour buffer up front.
 mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(3*spots.length),3);
 mesh.instanceColor.setUsage(T.DynamicDrawUsage);mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
 const variants=spots.map(([x,y,z,c])=>({
   x,z,pose:mat.makeRotationY(rng()*6.28).scale(new T.Vector3().setScalar(.75+rng()*.54)).setPosition(x,y-.035,z).clone(),tint:tint.set(c).clone()
 }));
 mesh.name='들꽃 무리';mesh.frustumCulled=false;
 let px=Infinity,pz=Infinity,cheap;
 return {mesh,update(p,low,camera){
   walker.value.set(p.x,p.z);reach.value=low?17:31;
   // Leave a margin around the shader fade to avoid popping between updates.
   if(low===cheap&&(camera.x-px)**2+(camera.z-pz)**2<9)return;
   px=camera.x;pz=camera.z;cheap=low;
   let count=0;
   for(const v of variants){
     if((v.x-px)**2+(v.z-pz)**2>(reach.value+4)**2)continue;
     mesh.setMatrixAt(count,v.pose);mesh.setColorAt(count,v.tint);count++;
   }
   mesh.count=count;
   if(count){mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true}
 }};
}
// A few soft, depth-tested shafts at fixed light wells. No depth copy,
// full-screen blur or per-fragment marching on mobile.
function shafts(){
 const g=new T.PlaneGeometry(2,1),m=new T.ShaderMaterial({
   side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   uniforms:{clock:motion,shade:{value:new T.Color()},gain:{value:1}},
   vertexShader:`varying vec2 edge;varying float fade;
   void main(){
     edge=uv;
     vec3 foot=instanceMatrix[3].xyz;
     vec3 span=vec3(-.61,1.,.38)*length(instanceMatrix[1].xyz);
     vec3 across=normalize(cross(span,cameraPosition-foot)+vec3(.0001));
     vec3 world=foot+span*uv.y+position.x*across*length(instanceMatrix[0].xyz)*(1.12-.62*uv.y);
     vec4 viewPos=viewMatrix*vec4(world,1.);
     fade=smoothstep(2.,6.,-viewPos.z)*(1.-smoothstep(24.,48.,-viewPos.z));
     gl_Position=projectionMatrix*viewPos;
   }`,
   fragmentShader:`varying vec2 edge;varying float fade;uniform float gain,clock;uniform vec3 shade;
   void main(){
     float x=edge.x*2.-1.;
     float line=1.-smoothstep(.08,.98,abs(x));
     float lace=.58+.22*sin(x*19.+.32*clock)+.16*cos(x*37.-clock*.26);
     float soft=smoothstep(0.,.32,edge.y)*(1.-smoothstep(.65,1.,edge.y));
     gl_FragColor=vec4(shade,fade*line*soft*lace*gain);
     #include <colorspace_fragment>
   }`
 });
 const mesh=new T.InstancedMesh(g,m,16);mesh.name='나뭇가지 사이 햇살';mesh.frustumCulled=false;
 return mesh;
}
function pollen(){
 const r=random(315),g=new T.BufferGeometry(),data=[];
 for(let i=0;i<168;i++)data.push(r(),r(),r());
 g.setAttribute('position',new T.Float32BufferAttribute(data,3));
 const mat=new T.ShaderMaterial({
   transparent:true,depthWrite:false,
   uniforms:{clock:motion,shade:{value:new T.Color()},pixel:{value:1},snow:{value:0},drift:{value:1}},
   vertexShader:`uniform float clock,pixel,snow,drift;varying float angle,light;
   void main(){
     float t=clock*drift,seed=position.x*129.;
     vec3 d=position*vec3(26.,9.,26.)+vec3(.67*t+.41*sin(seed+t),-t*(.21+.62*snow)+.53*sin(1.2*t+seed),.22*t+.49*cos(t*.83+seed));
     d=mod(d-modelMatrix[3].xyz+vec3(13.,1.,13.),vec3(26.,9.,26.))-vec3(13.,1.,13.);
     float gust=1.-smoothstep(.28,2.3,length(d.xz));
     d.y+=gust*(.65+.61*sin(seed+3.*t));
     vec4 v=modelViewMatrix*vec4(d,1.);
     light=smoothstep(1.7,4.,-v.z)*(1.-smoothstep(8.,13.,length(d.xz)))*smoothstep(-.5,.5,d.y)*(1.-smoothstep(6.,8.,d.y));
     angle=seed+t*(1.2+gust);
     gl_Position=projectionMatrix*v;
     gl_PointSize=clamp(pixel*(.026+position.y*.046)/max(.5,-v.z),1.,10.);
   }`,
   fragmentShader:`varying float angle,light;uniform vec3 shade;uniform float snow;
   void main(){
     vec2 d=gl_PointCoord-.5;
     d=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*d;
     d.y*=mix(1.65,1.,snow);
     gl_FragColor=vec4(shade,light*(1.-smoothstep(.24,.5,length(d)))*.84);
     #include <colorspace_fragment>
   }`
 });
 const mesh=new T.Points(g,mat);mesh.name='바람에 실린 꽃잎';mesh.frustumCulled=false;return mesh;
}
const moods={balance:0xffdb94,water:0x94efff,shadow:0xc6b8ff,fire:0xff8848,sift:0xffcd70,strata:0xffad9d,ship:0xffcf8b,ice:0xd9faff,field:0xffffae,coast:0xffedaf};
export function atmosphere({grass,road,land,trail,camera,occupied}){
 const beds={},rays=shafts(),dust=pollen(),pose=new T.Matrix4();
 let last='',parent;
 return (scene,area,p,dim,still,quiet,pixels)=>{
   nightTint.value=dim;
   const field=area==='field',outside=field||area==='coast',ice=area==='ice',ship=area==='ship';
   const high=load.pressure<2,low=load.pressure>=3;
   if(outside&&detail.value>=3&&!beds[area]){
     const bed=beds[area]=florets(field?land:grass,field?(x,z)=>trail(x,z)<2.35||occupied(x,z,true):(x,z)=>road(x,z)<2.17||occupied(x,z,false),field);
     scene.add(bed.mesh);
   }
   for(const key in beds){
     const bed=beds[key];
     bed.mesh.visible=detail.value>=3&&area===key;
     if(bed.mesh.visible)bed.update(p,low,camera.position);
   }
   if(parent!==scene||area!==last){
     scene.add(rays,dust);parent=scene;last=area;
     const color=moods[area]??0xffeacf;
     rays.material.uniforms.shade.value.set(color);dust.material.uniforms.shade.value.set(color);
     const anchors=outside?(field?[[4,10],[12,18],[-15,50],[19,-9],[-32,17],[-24,42],[8,38]]:
       [[-23,48],[-19,53],[-12,56],[19,43],[30,33],[3,51],[-5,72],[13,62],[-13,25],[-24,38],[24,57],[-8,80]]):
       ice?[[5,-10],[-6,-4],[8,5]]:ship?[[-3,-6],[3,4]]:[[-3,20],[3,15],[-4,9],[4,6]];
     rays.count=anchors.length;
     anchors.forEach(([x,z],i)=>{
       const y=outside?(field?land:grass)(x,z):0;
       rays.setMatrixAt(i,pose.makeScale(i%2?1.21:1.88,outside?11:8,1).setPosition(x,y-.8,z));
     });
     rays.instanceMatrix.needsUpdate=true;
   }
   rays.visible=detail.value>=8&&high&&!quiet;
   rays.material.uniforms.gain.value=(outside?.23:.13)*(1.-dim*.63);
   dust.visible=detail.value>=10&&!still&&!quiet;
   if(dust.visible){
     dust.position.copy(p);dust.geometry.setDrawRange(0,low?45:outside||ice?168:84);
     const u=dust.material.uniforms;u.pixel.value=pixels;u.snow.value=ice?1:0;u.drift.value=outside||ice?1:.46;
   }
 };
}
