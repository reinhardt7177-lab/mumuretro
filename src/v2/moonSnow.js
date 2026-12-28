import * as T from 'three';
import {restTime} from './crown.js';

// One pass for the contact shadow, compass inlay and the remaining opening.
// All three are on the same snow plane, independent of the animated wings.
function inlay(root){
 const state={value:new T.Vector4()},lift={value:0};
 const mat=new T.ShaderMaterial({
   depthWrite:false,transparent:true,uniforms:{state,lift},
   vertexShader:`
     varying vec2 v;
     void main(){
       v=position.xy;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }`,
   fragmentShader:`
     uniform vec4 state;
     uniform float lift;
     varying vec2 v;
     const float turn=6.2831853;
     float line(float d,float w,float aa){return 1.-smoothstep(w-aa*.5,w+aa*.5,abs(d));}
     void main(){
       float time=state.x,r=length(v);
       float aa=clamp(fwidth(r),.009,.16);
       float a=atan(v.x,-v.y)/turn+.5;
       float life=state.y;
       float cells=abs(fract(a*12.+.5)-.5);
       float k=abs(fract(a*48.+.5)-.5);
       float tip=2.236+.045*cos(4.*time);
       float bevel=abs(r-tip)+.56*cells;
       float kite=line(bevel-.124,.012,aa)
          +.71*(1.-smoothstep(.041-aa*.4,.041+aa*.4,bevel));
       float dashed=smoothstep(.225,.306,cells);
       float rim=line(r-2.235,.01,aa)*(1.-smoothstep(.31,.43,cells));
       float ticks=line(k,.071,aa*2.)*line(r-2.05,.048,aa)*(.36+dashed*.28);
       float safe=1.-smoothstep(life-.013,life+.013,a);
       float sand=line(r-2.348,.043,aa)*safe;
       float open=step(.0001,life);
       vec3 gold=vec3(1.,.605,.163),sky=vec3(.202,.912,1.);
       vec3 light=mix(gold,sky,open);
       vec3 colour=mix(light,vec3(1.,.986,.763),clamp(kite+rim*.49,0.,1.));
       float paint=clamp(kite+rim*.8+ticks+open*sand,0.,1.);
       float spill=1.-smoothstep(.028,.28+open*.11,abs(r-tip));
       float trace=state.z*clamp(paint+.22*spill+.24*spill*safe*open,0.,1.);
       float foot=length(v*vec2(.94,1.09));
       float shade=(.58-.23*lift)*(1.-smoothstep(.25,1.85+lift*.52,foot));
       gl_FragColor=vec4(mix(vec3(.019,.015,.11),colour,trace/(.0001+shade+trace)),max(shade,trace)*state.w);
       #include <colorspace_fragment>
     }`
 });
 const seal=new T.Mesh(new T.PlaneGeometry(5.6,5.6),mat);
 seal.name='백야의 열두 눈금';seal.rotation.x=-Math.PI/2;seal.position.y=.061;
 root.add(seal);
 return (e,t,altitude,fade,open)=>{
   const rest=e.mode==='rest'&&!e.air;
   const life=rest?Math.min(1,e.timer/restTime(e)):0;
   const power=e.storm?0:e.shield?.28:rest?1:.66;
   state.value.set(t,life,power*(1-open),fade);
   lift.value=altitude;
 };
}

// Wing scales twinkle edge-on, fade before reaching the lens and avoid
// passing in front of the moth's face, even during a close-up.
function scales(root){
 const clock={value:new T.Vector4()};
 const geometry=new T.PlaneGeometry(1,1);
 const spark=new T.InstancedMesh(geometry,new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{clock},
   vertexShader:`
     uniform vec4 clock;
     varying vec2 v;varying float alpha;
     void main(){
       vec4 grain=instanceMatrix[3];
       float t=clock.x;
       float angle=grain.x+t*.164;
       float r=grain.y+5.*(1.-clock.y);
       float h=mod(grain.z+t*.43,8.2);
       vec4 p=modelViewMatrix*vec4(sin(angle)*r,h,cos(angle)*r,1.);
       vec4 face=modelViewMatrix*vec4(.0,clock.z,0.,1.);
       float d=length(p.xy-face.xy*(p.z/min(-.1,face.z)));
       float gap=smoothstep(.57,1.85,d);
       float pulse=.5+.5*sin(t*2.51+grain.x*5.1);
       alpha=clock.y*smoothstep(2.5,7.,-p.z)*mix(gap,1.,step(p.z,face.z))*
         smoothstep(.0,.72,h)*(1.-smoothstep(7.31,8.2,h));
       alpha*=mix(.14,.86,pulse)*(.38+.62*clock.w);
       float extent=(.102+.187*pulse*pulse)*clamp(-p.z*.11,.38,1.);
       p.xy+=position.xy*extent;
       v=position.xy*2.;
       gl_Position=projectionMatrix*p;
     }`,
   fragmentShader:`
     varying vec2 v;varying float alpha;
     void main(){
       vec2 r=abs(v);
       float star=1.-smoothstep(.49,.89,sqrt(1.23*r.x)+sqrt(.74*r.y));
       float shine=pow(max(0.,1.-length(v)),3.);
       gl_FragColor=vec4(1.,.806,.445,alpha*(star+.75*shine));
       #include <colorspace_fragment>
     }`
 }),66);
 const m=new T.Matrix4();
 for(let i=0;i<spark.count;i++){
   m.makeTranslation(i*2.39996,3.16+((i*37)%43)*.151,(i*.837)%8.2);
   spark.setMatrixAt(i,m);
 }
 spark.name='루미라 · 날개 가루';spark.frustumCulled=false;root.add(spark);
 let time=0;
 return (dt,fade,height,quiet)=>{
   time+=dt*(quiet?.19:1);
   clock.value.set(time,fade,height+.22,quiet?.23:1);
 };
}

// Each beat sends one curved wake across the snow. The translucent edge
// fades towards the top so the shelter, player and attack remain visible.
function squall(scene){
 const pulse={value:new T.Vector4()};
 const wall=new T.Mesh(new T.CylinderGeometry(1.024,1,1,96,1,true),new T.ShaderMaterial({
   side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,uniforms:{pulse},
   vertexShader:`
     varying vec2 v;
     void main(){
       v=uv;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }`,
   fragmentShader:`
     uniform vec4 pulse;
     varying vec2 v;
     void main(){
       float t=pulse.x;
       float phi=v.x*6.283185;
       float k=sin(9.*phi-.78*t)+.55*sin(14.*phi+t)+.34*cos(23.*phi-2.8*t);
       float root=max(.0,1.-v.y);
       float ridge=.138+.058*k+.041*sin(5.*phi+t);
       float w=abs(v.y-ridge);
       float edge=1.-smoothstep(.012,.038,w);
       float plume=pow(root,3.)*(.65+.19*k);
       float frost=pow(.5+.5*cos(132.*phi-2.*k+v.y*3.),7.)*root*root;
       float a=clamp(.22*plume+.41*edge+.18*frost+.15*(1.-smoothstep(.0,.25,w)),0.,.74);
       vec3 light=mix(vec3(.41,.718,1.),vec3(1.,.769,.89),pulse.z);
       gl_FragColor=vec4(mix(light,vec3(.957,1.,1.),edge),a*pulse.y*pulse.w);
       #include <colorspace_fragment>
     }`
 }));
 wall.name='백야의 나비춤 · 잔설';wall.visible=false;scene.add(wall);
 let sweep=1,beat=0;
 return (a,e,t,dt,quiet)=>{
   if(!a.trial||!a.hp){sweep=1;wall.visible=false;return}
   if(sweep>=1&&e.storm&&e.mode==='wind'&&(e.second?e.timer:e.timer-e.split)<.3){
     sweep=0;beat=e.second?1:0;
   }
   sweep+=dt*1.5;wall.visible=sweep<1;
   if(!wall.visible)return;
   const r=1.5+17*sweep,h=quiet?1.28:2.18;
   wall.position.set(e.x,e.y+h*.5+.019,e.z);
   wall.scale.set(r,h,r);
   pulse.value.set(t,1-sweep*sweep,beat,quiet?.44:1);
 };
}

function starfall(scene){
 const material=new T.ShaderMaterial({
   uniforms:{clock:{value:0}},
   vertexShader:`
     varying vec2 v;
     void main(){
       v=uv;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }`,
   fragmentShader:`
     uniform float clock;varying vec2 v;
     void main(){
       float phi=6.283185*v.x;
       float light=.48+.19*cos(7.*phi+v.y*4.)+.33*sin(3.*phi-v.y*8.+clock*21.);
       float a=(1.-smoothstep(.0,.97,v.y))*(.23+.77*light);
       vec3 core=mix(vec3(.957,.108,.049),vec3(1.,.784,.186),light);
       gl_FragColor=vec4(core,a);
       #include <colorspace_fragment>
     }`,
   transparent:true,side:T.DoubleSide,forceSinglePass:true,depthWrite:false
 });
 const meteor=new T.Group();
 const tail=new T.Mesh(new T.CylinderGeometry(.12,.514,2.71,16,1,true),material);
 tail.position.y=1.591;
 meteor.add(tail);
 for(let i=0;i<6;i++){
   const core=i===0;
   const m=new T.Mesh(new T.OctahedronGeometry(core?.339:.135),new T.MeshBasicMaterial({color:core?0xfffee3:0xffaf39}));
   const phi=i*Math.PI*.4;
   m.position.set(core?0:.395*Math.sin(phi),core?.36:.67,core?0:.395*Math.cos(phi));
   m.scale.y=core?1.57:2.83;
   if(!core)m.rotation.set(.34,phi,.07,'YXZ');
   meteor.add(m);
 }
 meteor.name='별똥별 · 떨어질 자리';meteor.visible=false;scene.add(meteor);
 return (a,e,t,quiet)=>{
   meteor.visible=a.trial&&a.hp>0&&e.mode==='wind'&&!e.storm&&(e.pattern?e.pattern===5:!e.radial);
   if(!meteor.visible)return;
   const f=e.timer/e.delay;
   meteor.position.set(e.mark.x,e.y+.098+7.1*f*(1.39-.39*f),e.mark.z);
   meteor.rotation.y=quiet?0:t*3.2;
   tail.scale.y=quiet?.45:1;
   tail.position.y=.24+1.355*tail.scale.y;
   material.uniforms.clock.value=quiet?0:t;
 };
}

export function moonSnow(scene,root){
 const frost=inlay(root),dust=scales(root);
 const storm=squall(scene),meteor=starfall(scene);
 return (a,e,t,dt,altitude,fade,open,height,quiet)=>{
   storm(a,e,t,dt,quiet);
   meteor(a,e,t,quiet);
   if(fade<=0)return;
   frost(e,t,altitude,fade,open);
   dust(dt,fade,height,quiet);
 };
}
