import * as T from 'three';
import {joint} from './model.js';
import {V} from './paint.js';

const gold=0xffbe4b,milk=0xfff1cf,ink=0x281e59,blue=0x4efcff,rose=0xff558a;
const pi=Math.PI;
function wing(root,side){
 const pivot=new T.Group();root.add(pivot);
 pivot.scale.x=side;
 const j=joint(pivot);
 // Facets share the inside vein of each wing. The darker outer strip forms a continuous rim.
 const pos=[],colors=[];
 function tri(a,b,c,color){
   const rgb=new T.Color(color);
   for(const p of [a,b,c]){pos.push(...p);colors.push(rgb.r,rgb.g,rgb.b)}
 }
 function fan(outline,center,shades){
   const curve=new T.CatmullRomCurve3(outline.map(p=>V(...p)),true,'catmullrom',.38);
   const knots=outline.length*6;
   const outer=curve.getSpacedPoints(knots),hub=V(...center);
   function at(i,r){
     const p=hub.clone().lerp(outer[i],r);
     p.z+=.146*Math.sin(r*pi);return p;
   }
   for(let i=0;i<knots;i++){
     const c=shades[Math.floor(i/6)%shades.length];
     const tint=new T.Color(c).multiplyScalar(.72+.29*Math.sin(pi*(i%6)/6));
     const a=at(i,.858),b=at(i+1,.858);
     tri(center,a.toArray(),b.toArray(),tint);
     tri(outer[i].toArray(),outer[i+1].toArray(),a.toArray(),ink);
     tri(b.toArray(),outer[i+1].toArray(),a.toArray(),ink);
     j.beam(gold,outer[i],outer[i+1],.049);
     j.beam(0xcca667,a,b,.027);
     if(i%6===0){
       const mid=at(i,.44);
       j.beam(ink,hub,mid,.037);j.beam(ink,mid,a,.035);
       j.beam(0xdaae5f,mid,at(i+3,.854),.016);
     }
     if(i%2===1){
       const p=at(i,.927),r=i%6===3?.089:.049;
       j.ball(i%6===3?milk:gold,p.x,p.y,p.z,r,r,.069);
     }
   }
 }
 fan([[.21,0,0],[.94,1.29,-.19],[2.49,2.32,-.32],[4.15,2.84,-.18],
    [3.94,1.47,-.22],[3.48,.66,-.22],[2.53,.01,-.21],[.66,-.4,0]],
    [1.61,.62,.24],[0x7560db,0x44cdff,0x9bfcff,0x6e88fe,0x6144c9,0x492f8c,0x49329d,0x326ac5]);
 fan([[.48,-.18,-.1],[2.41,.02,-.33],[3.26,-.88,-.11],[2.85,-1.21,0],
   [2.62,-2.04,.05],[1.72,-1.58,0],[1.32,-2.25,0],[.69,-.95,.15]],
   [1.56,-.7,.24],[0x5736ae,0x966aec,0xe586ff,0x7e52ec,0x3c76d9,0x78e9ff]);
 for(const [x,y,r] of [[2.71,1.3,.76],[2.13,-.84,.42],[3.59,2.18,.19]]){
   for(const [z,c,k] of [[.21,ink,1],[.26,gold,.87],[.3,ink,.73],[.34,blue,.48]])
     j.box(c,x,y,z,k*r,k*r,.07,0,0,pi/4);
   j.ball(milk,x,y,.41,r*.16,r*.49,.08);
 }
 for(let i=0;i<5;i++)j.ball(milk,.9+i*.31,.29+i*.31,.32,.1,.17,.12,0,0,-.67);
 j.finish();
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geo.computeVertexNormals();
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 const pulse={value:0};
 mat.onBeforeCompile=shader=>{
   shader.uniforms.pulse=pulse;
   shader.vertexShader='varying vec2 cell;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncell=position.xy;');
   shader.fragmentShader='varying vec2 cell;uniform float pulse;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     float r=length(cell*vec2(1.,.85));
     float sheen=pow(.5+.5*cos(4.5*r-pulse*2.),5.);
     float silk=.77+.19*cos(1.8*r-pulse)+.055*sin(128.*r+cell.y*9.);
     diffuseColor.rgb*=silk;
     diffuseColor.rgb+=vec3(.22,.49,.55)*sheen*smoothstep(.15,.42,diffuseColor.b);
   `);
 };
 const panes=new T.Mesh(geo,mat);panes.castShadow=true;pivot.add(panes);
 return {pivot,mat,pulse};
}
function halo(parent,r,color,width=.028){
 const mesh=new T.Mesh(new T.TorusGeometry(r,width,6,72),new T.MeshBasicMaterial({color}));
 parent.add(mesh);return mesh;
}
export function lumira(scene){
 const quiet=matchMedia('(prefers-reduced-motion: reduce)');
 const root=new T.Group(),body=new T.Group();scene.add(root);root.add(body);
 root.name='백야의 나비 · 루미라';
 const sides=[-1,1],wings=sides.map(s=>wing(body,s));
 const j=joint(body);
 j.ball(0x56308d,0,-.59,.07,1.13,1.75,1.17);
 j.ball(0xffd697,0,-.54,.24,1,1.34,1.07);
 for(const s of sides){
   j.lock(0x8264e3,[[s*.21,-.55,.11],[s*.52,-1.21,.05],[s*.44,-1.94,-.35]],.27);
   j.lock(gold,[[s*.29,.78,.19],[s*.65,1.39,.03],[s*1.22,1.7,.08]],.052);
   j.ball(blue,s*1.22,1.7,.08,.17,.28,.19,0,0,-s*.54);
   for(let i=0;i<4;i++)j.ball(i%2?milk:0xffda90,s*(.18+.194*i),-.51+.073*i,.54,.58,.6,.52);
   j.lock(milk,[[s*.53,.19,.34],[s*.86,.68,.21],[s*1.11,1.19,.15]],.23);
 }
 j.ball(0x8264df,0,.33,.39,1.91,1.64,1.46);
 j.ball(ink,0,.26,.786,1.66,1.24,1.08);
 for(const s of sides){
   j.ball(blue,s*.368,.29,1.28,.2,.448,.13,0,0,-s*.22);
   j.ball(milk,s*.37,.34,1.338,.1,.19,.07);
   j.ball(rose,s*.56,.059,1.189,.154,.055,.085);
   j.lock(gold,[[0,.69,1.22],[s*.42,.94,1.02],[s*.93,1.11,.51]],.083);
   j.ball(ink,s*.679,-.74,.68,.323,.46,.417,0,0,-s*.73);
 }
 for(const [y,z,w] of [[-.66,.93,.52],[1.08,1.02,.48]]){
   j.box(gold,0,y,z,w,w,.23,0,0,.785);
   j.box(blue,0,y,z+.134,w*.56,w*.56,.13,0,0,.785);
 }
 j.finish();
 const crown=halo(body,1.36,0xffdd68,.042);crown.position.set(0,.46,-.5);
 const ward=new T.Mesh(new T.SphereGeometry(2.48,56,32),new T.ShaderMaterial({
   transparent:true,depthWrite:false,uniforms:{time:{value:0}},
   vertexShader:`varying vec3 v;varying vec3 n;varying vec3 p;
     void main(){vec4 q=modelViewMatrix*vec4(position,1.);
       p=normalize(position);v=-q.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*q;}`,
   fragmentShader:`uniform float time;varying vec3 v;varying vec3 n;varying vec3 p;
     void main(){
       float rim=pow(1.-clamp(dot(normalize(n),normalize(v)),0.,1.),1.55);
       float a=atan(p.z,p.x);
       float band=pow(.5+.5*cos(12.*p.y+sin(5.*a+time)*.75-time*2.),22.);
       float rune=pow(.5+.5*cos(22.*a),3.)*(1.-smoothstep(.0,.18,abs(p.y)));
       vec3 col=mix(vec3(.42,.035,.82),vec3(1.,.56,.92),rim+band*.45+rune*.48);
       gl_FragColor=vec4(col,min(.96,.105+1.7*rim+.27*band+.46*rune));
       #include <colorspace_fragment>
     }`
 }));
 body.add(ward);
 for(const s of sides){
   const circle=halo(ward,2.52,0xffc1f3,.018);
   circle.rotation.set(1.57,s*.22,s*.64,'ZXY');
   for(let i=0;i<8;i++){
     const a=i*pi/4;
     const spark=new T.Mesh(new T.OctahedronGeometry(.092),circle.material);
     spark.position.set(2.52*Math.sin(a),2.52*Math.cos(a),0);
     spark.scale.z=1.84;circle.add(spark);
   }
 }
 // 잠든 눈꺼풀. 싸우는 내내 감겨 있다가 깨어나면 열린다.
 const lid=new T.MeshLambertMaterial({color:0x5b46a8}),lash=new T.MeshBasicMaterial({color:gold});
 const lids=sides.map(s=>{
   const g=new T.Group(),cover=new T.Mesh(new T.SphereGeometry(.5,18,12),lid),line=new T.Mesh(new T.TorusGeometry(.125,.017,6,18,pi),lash);
   cover.scale.set(.3,.56,.2);line.rotation.z=pi;line.position.set(0,-.02,.105);
   g.add(cover,line);g.position.set(s*.368,.29,1.3);g.rotation.z=-s*.22;body.add(g);return g;
 });
 const jewels=sides.map(s=>{
   const m=new T.Mesh(new T.OctahedronGeometry(.27),new T.MeshBasicMaterial({color:0xffdd62}));
   m.position.set(s*.48,1.96,.3);m.scale.y=1.68;body.add(m);return m;
 });
 const sigil=halo(root,2.23,0xffd56e,.032);sigil.rotation.x=pi/2;sigil.position.y=.047;
 const shadow=new T.Mesh(new T.CircleGeometry(1.46,40).rotateX(-pi/2),
   new T.MeshBasicMaterial({color:0x391651,transparent:true,opacity:.26,depthWrite:false}));
 shadow.position.y=.036;root.add(shadow);
 const stars=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xfff4be}),76);
 const m4=new T.Matrix4();
 root.add(stars);stars.frustumCulled=false;
 const meteor=new T.Group();scene.add(meteor);
 for(const [r,c,h] of [[.64,0xff692e,1.3],[.47,0xffec84,1.8],[.27,0xffffee,2.6]]){
   const gem=new T.Mesh(new T.OctahedronGeometry(r),new T.MeshBasicMaterial({color:c}));
   gem.scale.y=h;gem.position.y=h*.5;meteor.add(gem);
 }
 const pulse=halo(scene,1,0xfff192,.046);pulse.rotation.x=-pi/2;
 // 백야의 나비춤 한 박마다 눈보라가 벽처럼 밀려 나간다.
 const surge=new T.Mesh(new T.CylinderGeometry(1,1.04,1,72,1,true),new T.MeshBasicMaterial({color:0xf3f6ff,transparent:true,side:T.DoubleSide,depthWrite:false}));
 scene.add(surge);
 let lift=0,fade=0,open=0,beat=0,sweep=1;
 return (a,t,dt,recoil=0,pose)=>{
   const e=a.queen;
   const waiting=a.rehearsal&&!a.crowned&&!a.trial||e.calm==='sleep';
   if(a.trial||waiting||e.calm)fade=1;else fade=e.dead?Math.max(0,fade-dt*.82):0;
   // 박자에 맞춰 주인공 언저리에 닿도록 조금 먼저 떠난다.
   if(sweep>=1&&e.storm&&e.mode==='wind'&&(e.second?e.timer:e.timer-e.split)<.3)sweep=0;
   sweep+=dt*1.5;
   surge.visible=a.trial&&sweep<1;
   if(surge.visible){
     surge.position.set(e.x,2.6-.4*sweep,e.z);surge.scale.set(1.5+17*sweep,2.6,1.5+17*sweep);
     surge.material.opacity=.62*(1-sweep);
   }
   meteor.visible=a.trial&&a.hp>0&&e.mode==='wind'&&(e.pattern?e.pattern===5:!e.radial);
   if(meteor.visible){
     meteor.position.set(e.mark.x,1.65+7.1*e.timer/e.delay,e.mark.z);
     meteor.rotation.y=t*8;
   }
   pulse.visible=a.trial&&!e.pattern&&e.impact>0;
   if(pulse.visible){
     pulse.position.set(e.mark.x,1.63,e.mark.z);
     pulse.scale.setScalar(e.radius*(1.17-e.impact*2.47));
   }
   root.visible=fade>0;
   if(!root.visible)return;
   root.position.set(e.x,1.5,e.z);
   lift+=((e.air||waiting?1:0)-lift)*(1-Math.exp(-6*dt));
   const wind=e.mode==='wind'?1-e.timer/e.delay:0;
   open=e.calm==='wake'?Math.min(1,open+dt*.62):a.trial||waiting?0:open;
   beat+=((a.blowing?1:0)-beat)*(1-Math.exp(-dt*4));
   lids.forEach(g=>{g.visible=open<1;g.scale.y=1-.96*open*open});
   const spread=(pose?.[2]??0)*(quiet.matches?.24:1),power=pose?.[3]??0;
   body.position.y=1.98+lift*1.47+.13*Math.sin(t*4)+3*(1-fade)+wind*.49+(pose?.[1]??0)*(quiet.matches?.18:1);
   body.position.x=-.23*recoil*Math.sin(e.face);
   body.position.z=-.23*recoil*Math.cos(e.face);
   body.rotation.set(-.22*wind-.2*beat+.5*(e.impact||0)-.23*recoil+(pose?.[4]??0)*.38,e.face,.054*Math.sin(t*2.2)+.11*recoil,'YXZ');
   body.scale.setScalar(fade);
   ward.visible=!waiting&&!!e.shield;ward.rotation.set(t*.19,t*.5,.23);
   ward.material.uniforms.time.value=t;
   sigil.visible=!e.storm;
   sigil.scale.setScalar(fade*(1+.09*Math.sin(3*t)));shadow.scale.setScalar(fade);
   for(let i=0;i<2;i++){
     jewels[i].visible=waiting||e.air&&i<e.feathers;jewels[i].rotation.y=4*t;
     const {pivot,mat,pulse}=wings[i];
     pulse.value=t;
     pivot.rotation.y=sides[i]*(.3+.62*wind+(.13+.39*lift)*Math.sin(t*(e.phase===2?6:4.5))+(quiet.matches?.1:.42)*beat*Math.sin(t*10))*(1-.93*spread);
     pivot.rotation.z=sides[i]*(.08*Math.cos(t*4.5)-.19*(1-lift)+.48*spread);
     mat.emissive.setRGB(e.hurt*2+(e.phase===2&&!waiting?.41:0),.035+.19*power,.13+.52*power);
   }
   for(let i=0;i<stars.count;i++){
     const u=i*19.3+t*.23,r=2.9+((i*37)%43)*.17+8*(1-fade);
     const k=(.034+.03*Math.sin(t*3+i))*fade;
     m4.makeScale(k,2*k,k).setPosition(Math.sin(u)*r,(i*.59+t*.68)%8,Math.cos(u)*r);
     stars.setMatrixAt(i,m4);
   }
   stars.instanceMatrix.needsUpdate=true;
 };
}
