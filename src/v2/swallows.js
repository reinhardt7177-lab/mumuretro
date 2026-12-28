import * as T from 'three';
import {vistas} from './postcards.js';
import {smooth} from './ground.js';

// The lens catches the sun for an instant. This remains depth-tested, so
// undiscovered sights never show through the hill, village or player's body.
function glint(){
 const mat=new T.ShaderMaterial({
   vertexShader:`varying vec2 st;
   void main(){
     vec4 v=modelViewMatrix*vec4(0.,0.,0.,1.);
     v.xy+=position.xy*min(1.9,max(1.,-v.z*.067))*length(modelMatrix[0].xyz);
     gl_Position=projectionMatrix*v;st=uv*2.-1.;
   }`,
   fragmentShader:`varying vec2 st;
   void main(){
     vec2 d=abs(st);
     float shine=exp(-11.*min(d.x,d.y)-2.*max(d.x,d.y))+exp(-3.1*length(d));
     gl_FragColor=vec4(1.,.87,.44,shine*(1.-smoothstep(.64,1.,length(d))));
     #include <colorspace_fragment>
   }`,
   depthWrite:false,transparent:true,blending:T.AdditiveBlending
 });
 return new T.Mesh(new T.PlaneGeometry(1,1),mat);
}
function spare(){
 const g=new T.Group(),brass=new T.MeshLambertMaterial({color:0xeac06a});
 for(const [r,R,h,y,tilt] of [[.25,.37,.24,.11,0],[.11,.15,1.27,.86,0],[.22,.1,1.14,1.55,-1.45]]){
   const m=new T.Mesh(new T.CylinderGeometry(r,R,h,10),brass);
   m.position.y=y;m.rotation.x=tilt;g.add(m);
 }
 return g;
}
export function windPosts(town,blocks,model){
 const lens=glint(),brass=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 const telescopes=vistas.map(site=>{
   const {x,y,z,bearing}=site,o=model?new T.Mesh(model.Spyglass,brass):spare();
   o.rotation.y=-bearing;o.position.set(x,y,z);
   o.name=site.place+' 관측경';o.castShadow=o.receiveShadow=true;
   blocks.push({x,z,w:.57,d:.57,h:y+1.79});
   const star=lens.clone();star.position.set(0,2.13,0);o.add(star);town.add(o);
   return {o,star,site};
 });
 const swifts=model&&birds(town,model);
 return (t,p,book,active,reduced,drifting,aspect)=>{
   for(const {o,site,star} of telescopes){
     const d=Math.hypot(site.x-p.x,site.z-p.z);
     o.visible=!active&&d<68;
     star.visible=d<28&&d>1.85&&!book.has(site);
     if(star.visible)star.scale.setScalar(reduced?.38:.32+.47*Math.pow(.5+.5*Math.cos(3.75*t+site.z),5));
   }
   swifts?.(t,p,drifting&&book.full&&p.gliding,reduced,aspect);
 };
}

// One shared draw per body part, with the two wings hinged at the shoulder.
// Swallows bank into long ellipses and rest their wings between short flaps.
function birds(root,model){
 const N=9,ink=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 const parts=['TernBody','TernLeft','TernRight'].map(k=>{
   const m=new T.InstancedMesh(model[k],ink,N);
   m.name='바람제비 '+k;m.frustumCulled=false;root.add(m);return m;
 });
 const o=new T.Object3D(),wing=new T.Matrix4();
 let escort=false,start=-10,departure=0,course=0,previous=0;
 return (t,p,joined,reduced,aspect)=>{
   if(joined!==escort){
     escort=joined;start=t;departure=p.face;
     if(joined)course=p.face;
   }
   const dt=Math.min(t-previous,.1);previous=t;
   const goal=escort?p.face:departure;
   const turn=Math.atan2(Math.sin(goal-course),Math.cos(goal-course));
   course+=turn*(1-Math.exp(-dt*7));
   const f=smooth(0,1.04,t-start);
   for(let i=0;i<N;i++){
     let heading,bank,h=0;
     const phase=1.42*i;
     if(i>6){
       if(!escort&&f>=1)break;
       // Arrive over the player's shoulders. In portrait, fly a little
       // further ahead so both tails and the landing spot stay in view.
       const dir=course,side=i===7?1:-1,wide=smooth(.44,1.34,aspect),off=escort?1-f:f;
       const across=side*(1.75+1.02*wide+.16*Math.sin(t*2+phase)+off*3.6);
       const forward=2.25-3.08*wide+.48*Math.cos(t*1.7+phase)-off*.75;
       o.position.set(p.x+across*Math.cos(dir)+forward*Math.sin(dir),p.y+2.69-.54*wide+.38*Math.sin(t*1.65+phase)+off*1.75,
         p.z-across*Math.sin(dir)+forward*Math.cos(dir));
       bank=side*.18*Math.cos(t*1.82+phase)-.46*turn;
       heading=dir+side*.075*Math.cos(t*2+phase);h=.65*(1-off);
     }else{
       const a=t*(i<4?.249:.18)+i*.21+(i>=4?2.57:0),w=i<4?16:22,d=i<4?7.2:11;
       const x=w*Math.sin(a),z=d*Math.cos(a);
       o.position.set(x,(i<4?13.47:21.8)+Math.sin(a*3+phase)*.62+Math.sin(phase)*1.15,(i<4?29:2)+z);
       heading=Math.atan2(w*Math.cos(a),-d*Math.sin(a));bank=-.08-.24*Math.abs(Math.sin(a));
       h=i<4?.48:.62;
     }
     o.scale.setScalar(h);
     o.rotation.set(.06*Math.sin(phase+t*2.7),heading,bank,'YXZ');o.updateMatrix();
     parts[0].setMatrixAt(i,o.matrix);
     const lift=.07+(reduced?.1:.47)*Math.sin(13*t+phase)*smooth(-.08,.76,Math.cos(1.6*t+phase));
     for(const k of [1,2]){
       wing.makeRotationZ(k===1?-lift:lift).premultiply(o.matrix);
       parts[k].setMatrixAt(i,wing);
     }
   }
   for(const m of parts){m.count=escort||f<1?N:7;m.instanceMatrix.needsUpdate=true}
 };
}
