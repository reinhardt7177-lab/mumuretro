// A lens over the water next to each of the three letter boxes. The fins
// actually swim below the surface. Project the refracted silhouette onto
// the existing opaque lake without a second colour or depth buffer.
import * as T from 'three';
import {reeds} from './lakeNotes.js';
import {postKit,prop} from './postalArt.js';
import {inMetres,lensDistance} from './coastDetail.js';
import {smooth} from './ground.js';
const schoolSize=8;
const minnowVertex=`
 uniform float tide;
 varying vec3 pigment;
 varying float sparkle;
 void main(){
   float phase=instanceMatrix[3].y*47.;
   vec3 fin=position;
   float drift=sin(phase+tide*12.+position.z*18.);
   fin.x+=.043*(1.-smoothstep(-.155,.01,fin.z))*drift;
   vec3 w=(modelMatrix*instanceMatrix*vec4(fin,1.)).xyz;
   vec3 n=normalize(mat3(instanceMatrix)*normal);
   float surface=.025+.004*sin(w.x*9.+w.z*15.+tide*3.);
   float apparent=surface+(w.y-surface)*.74;
   vec3 ray=vec3(w.x,apparent,w.z)-cameraPosition;
   vec3 where=cameraPosition+ray*clamp((surface-cameraPosition.y)/min(-.01,ray.y),0.,1.);
   where.xz+=.004*cos(w.zx*21.+tide*2.);
   float sun=.62+.48*max(0.,dot(n,vec3(.44,.76,.36)));
   float deep=clamp(-w.y*.84,0.,.51);
   sparkle=smoothstep(.82,.98,sin(w.z*32.+w.x*18.+tide*2.3))*max(n.y,0.);
   pigment=mix(color.rgb*sun,vec3(.015,.32,.29),deep);
   gl_Position=projectionMatrix*viewMatrix*vec4(where,1.);
 }`;
const minnowFragment=`
 varying vec3 pigment;varying float sparkle;
 void main(){
   gl_FragColor=vec4(pigment+vec3(.26,.3,.23)*sparkle,.91);
   #include <colorspace_fragment>
 }`;
const poolVertex=`
 varying vec2 p;
 void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const poolFragment=`
 varying vec2 p;uniform float tide,opening,season;
 float speckle(vec2 v){return fract(sin(dot(v,vec2(23.8,45.1)))*1927.75);}
 void main(){
   vec2 w=p+vec2(.033*sin(18.*p.y+tide),.024*cos(12.*p.x-tide));
   float r=length(w),a=atan(w.y,w.x);
   float ring=1.-smoothstep(1.,1.28,r);
   float streak=pow(max(0.,cos(6.*a+sin(19.*r)*.18)),37.)*smoothstep(.46,1.,r);
   float glint=smoothstep(.78,.95,cos(46.*r+3.*sin(6.*a)+tide*2.));
   float scratch=mix(.13,1.06,opening)+.025*cos(a*3.);
   float grit=speckle(floor(p*96.));
   float frost=smoothstep(scratch-.17,scratch+.19,r+.08*grit);
   vec3 pane=mix(vec3(.07,.58,.76),vec3(.67,.96,1.),.21+.26*frost+.32*grit+.11*glint);
   pane+=vec3(.41,.39,.27)*streak;
   float opacity=(.11+.83*frost)*ring;
   if(season>.5){
     pane=vec3(.51,.91,.76);
     opacity=ring*(.042+.14*glint*smoothstep(.45,1.,r));
   }
   gl_FragColor=vec4(pane,opacity);
   #include <colorspace_fragment>
 }`;
function school(parent,kit){
 const group=new T.Group(),dummy=new T.Object3D();
 group.visible=false;group.name='편지를 기다린 송사리';parent.add(group);
 const tide={value:0},season={value:0},opening={value:0};
 const gold=inMetres(kit?.get('GoldMinnow'));
 const fish=new T.InstancedMesh(gold??new T.SphereGeometry(1,10,6),gold?
   new T.ShaderMaterial({vertexShader:minnowVertex,fragmentShader:minnowFragment,
    uniforms:{tide},transparent:true,vertexColors:true,depthWrite:false}):
   new T.MeshBasicMaterial({color:0xffb638}),schoolSize);
 fish.frustumCulled=false;fish.name='물살을 가르는 꼬리';fish.renderOrder=5;group.add(fish);
 const ice=prop(kit,'IceMargin'),lilies=prop(kit,'SpringMargin');
 if(ice&&lilies)group.add(ice,lilies);
 const disc=new T.CircleGeometry(1.33,48).rotateX(-Math.PI/2);
 const pane=new T.Mesh(disc,new T.ShaderMaterial({uniforms:{tide,opening,season},transparent:true,depthWrite:false,vertexShader:poolVertex,fragmentShader:poolFragment}));
 pane.name='얼음 아래 작은 창';pane.renderOrder=6;pane.position.y=.044;group.add(pane);
 const cool=new T.Mesh(disc,new T.ShaderMaterial({
   vertexShader:poolVertex,transparent:true,depthWrite:false,
   fragmentShader:`varying vec2 p;
     void main(){
       gl_FragColor=vec4(.012,.127,.177,.73*(1.-smoothstep(.43,1.32,length(p))));
       #include <colorspace_fragment>
     }`
 }));
 cool.position.y=.009;cool.renderOrder=4;group.add(cool);
 const petal=inMetres(kit?.get('PollenPetal'));
 const petals=new T.InstancedMesh(petal??new T.SphereGeometry(.047,5,4),new T.MeshBasicMaterial({vertexColors:!!petal,color:petal?0xffffff:0xffcc48}),6);
 const bubbles=new T.InstancedMesh(new T.IcosahedronGeometry(.021,1),new T.MeshBasicMaterial({transparent:true,opacity:.61,depthWrite:false,color:0xcafcff}),9);
 petals.name='물에 띄운 꽃잎';bubbles.name='얼음 밑 거품';
 petals.frustumCulled=bubbles.frustumCulled=false;bubbles.renderOrder=7;group.add(petals,bubbles);
 const m=new T.Matrix4();
 for(const mesh of [fish,bubbles,petals])mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
 function update(t,active,spring,quiet,i,act){
   const at=reeds[i];
   group.visible=!!at;
   if(!at)return;
   group.position.set(at.x,0,at.z);
   const u=tide.value=quiet?0:t;
   const cleared=opening.value=active&&act!=null?smooth(0,quiet?.12:1.22,t-act):0;
   season.value=+spring;
   if(ice&&lilies){ice.visible=!spring;lilies.visible=spring}
   pane.visible=cool.visible=true;
   for(let j=0;j<schoolSize;j++){
     const rate=.74+.14*(j%4),a=j*2.4+u*rate+i*.5;
     const r=.29+.12*(j%5)-.089*cleared;
     const x=r*Math.cos(a)+.078*Math.sin(3*a),z=.78*r*Math.sin(a)+.047*Math.cos(4*a);
     const dx=-r*Math.sin(a)+.234*Math.cos(3*a),dz=.78*r*Math.cos(a)-.188*Math.sin(4*a);
     const scale=.94+.16*(j%3);
     dummy.position.set(x,gold?-.104-.035*j-.023*Math.cos(u*2+j):.034,z);
     dummy.rotation.set(.074*Math.sin(a),Math.atan2(dx,dz),.05*Math.cos(a*2),'YXZ');
     if(gold)dummy.scale.setScalar(scale);
     else dummy.scale.set(.027,.01,.118);
     dummy.updateMatrix();fish.setMatrixAt(j,dummy.matrix);
   }
   fish.instanceMatrix.needsUpdate=true;
   bubbles.visible=!spring;
   if(bubbles.visible){
     for(let j=0;j<bubbles.count;j++){
       const a=j*2.19+.067*u,r=.59+((j%4)*.09),h=.39+.92*((u*.34+j*.123)%1);
       bubbles.setMatrixAt(j,m.makeScale(h,.44*h,h).setPosition(Math.cos(a)*r,.057,Math.sin(a)*r*.76));
     }
     bubbles.instanceMatrix.needsUpdate=true;
   }
   petals.visible=spring&&cleared>0;
   if(petals.visible){
     for(let j=0;j<petals.count;j++){
       const a=j*2.38-u*.51,r=.11*j+.17;
       m.makeRotationY(a*1.6).scale(dummy.scale.setScalar(cleared));
       petals.setMatrixAt(j,m.setPosition(Math.cos(a)*r,.048+.35*(1-cleared),Math.sin(a)*r*.82));
     }
     petals.instanceMatrix.needsUpdate=true;
   }
 }
 return update;
}

export function fishingHole(parent,thaw){
 let draw,waiting;
 const prepare=()=>waiting??=postKit('minnows').then(kit=>draw=school(parent,kit));
 function focus(camera,i){
   const {x,z}=reeds[i],aspect=camera.aspect;
   const side=innerHeight<=480&&aspect>=1.5;
   const distance=aspect<.7?1.24:side?1.14:1;
   const shift=side?1.305*aspect*distance*.49:0;
   camera.position.set(x+.085+shift,1.92*distance,z+1.37*distance);
   camera.lookAt(x+shift,.02,z+(side?.06:aspect<.7?.94:.59));
 }
 function update(t,camera,person,spring,quiet){
   const active=person?.id==='minnow';
   let i=active?person.pool:-1,closest=21;
   if(!active){
     const lens=lensDistance(camera);
     for(let j=0;j<reeds.length;j++){
       if(!thaw.found[j])continue;
       const {x,z}=reeds[j];
       const d=Math.hypot(camera.position.x-x,camera.position.y,camera.position.z-z)*lens;
       if(d<closest){i=j;closest=d}
     }
   }
   if(i>=0&&!draw){prepare();return}
   draw?.(t,active,spring,quiet,i,person?.stroke);
 }
 return {focus,update,prepare};
}
