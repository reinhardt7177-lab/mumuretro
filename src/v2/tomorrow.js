import * as T from 'three';
import {loadFigure} from './keeperFigures.js';

const ease=(t,a,b)=>T.MathUtils.smoothstep(t,a,b);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');

// A celestial dial, seen through a fold of the storm. One distant surface
// for the illuminated cloud bands, engraved scales and six chapter marks.
export function clockFace(){
 const uniforms={time:{value:0},light:{value:0},answer:{value:0},tomorrow:{value:0}};
 const plane=new T.Mesh(new T.PlaneGeometry(154,154),new T.ShaderMaterial({
   uniforms,transparent:true,depthWrite:false,
   vertexShader:`varying vec2 p;
   void main(){p=(uv-.5)*2.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 p;uniform float time,light,answer,tomorrow;
   float line(float d,float w){return 1.-smoothstep(0.,w,abs(d));}
   void main(){
     float r=length(p),a=atan(p.y,p.x),t=time;
     float swirl=a-2.7*r+.21*t;
     float cloud=.5+.25*sin(swirl*5.+sin(11.*a+r*5.)+t*.6)+.17*cos(16.*swirl+sin(5.*swirl)*4.)+.08*sin(37.*swirl+t*2.);
     float edge=.58+.12*cloud;
     float heat=exp(-abs(r-edge)*11.);
     float sky=(1.-smoothstep(.63,1.,r));
     float pulse=exp(-abs(r-.34-answer*.52)*30.)*(1.-answer);
     vec3 c=mix(vec3(.009,.008,.066),vec3(.21,.025,.31),cloud*sky);
     c+=heat*mix(vec3(.23,.04,.46),vec3(1.,.34,.105),cloud*cloud);
     c+=vec3(.95,.45,.11)*(.85*exp(-5.*r)+pulse*.55);
     float angle=a;
     float teeth=line(fract(angle*9.5493+.5)-.5,.086)*line(r-.466,.023);
     float ticks=line(fract(angle*1.90986+.5)-.5,.036)*line(r-.466,.046);
     float crest=length(vec2(r-.54,(fract(angle*.95493)-.5)*.44));
     float engrave=.76*line(r-.49,.004)+.63*line(r-.436,.003)+.56*line(r-.39,.004)+teeth+ticks;
     engrave+=line(crest-.032,.005)+line(crest,.018);
     // Same six stops as the enamel clock on the winch. Only a posted reply
     // can advance the long hand, by exactly one interval.
     float tick=tomorrow*1.04719755;
     vec2 q=vec2(cos(tick)*p.x-sin(tick)*p.y,sin(tick)*p.x+cos(tick)*p.y);
     float needle=line(q.x,.004+.016*(1.-smoothstep(.12,.49,q.y)))*smoothstep(-.15,-.12,q.y)*(1.-smoothstep(.424,.46,q.y));
     float point=abs(q.x)*1.18+abs(q.y-.423)*.44;
     c+=mix(vec3(1.1,.26,.11),vec3(.75,1.,.93),tomorrow)*(needle+1.8*(1.-smoothstep(.019,.024,point))+line(r-.045,.009));
     float beams=pow(.5-.5*cos(6.*angle),38.)*exp(-abs(.52-r)*8.);
     c+=vec3(1.,.55,.21)*(engrave+beams*.64+exp(-abs(r-.491)*65.)*.49);
     gl_FragColor=vec4(c,light*sky);
     #include <colorspace_fragment>
   }`
 }));
 plane.renderOrder=-9;return plane;
}

// On the far side of the passage the dial turns the other way.
export function returningSignal(scene){
 const clock=clockFace(),u=clock.material.uniforms;
 clock.name='시간의 고리 · 귀환';clock.visible=false;scene.add(clock);
 return {
   hide(){clock.visible=false},
   update(s,camera){
     clock.visible=s<5.4;
     if(!clock.visible)return;
     u.time.value=reduced.matches?0:9.55-s;u.tomorrow.value=1;
     u.light.value=.94*(1-ease(s,3.1,5.18));
     u.answer.value=ease(s,.3,2.2);
     clock.quaternion.copy(camera.quaternion);
     clock.position.set(0,12,-84).applyQuaternion(camera.quaternion).add(camera.position);
     clock.scale.setScalar((camera.aspect<.85?.64:.9)+.07*s);
   }
 };
}

// Streaks pass the sides of the ship, leaving the next ring clear.
function shower(){
 const pos=[];
 for(let i=0;i<186;i++){
   const a=i*2.39996,r=18+28*(i*37%89)/89;
   for(const end of [0,1])pos.push(Math.cos(a)*r,Math.sin(a)*r,i*.731%1+end);
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 const lines=new T.LineSegments(geo,new T.ShaderMaterial({
   transparent:true,blending:T.AdditiveBlending,depthWrite:false,
   uniforms:{tick:{value:0},force:{value:0}},
   vertexShader:`uniform float tick,force;varying float fade;
    void main(){
      float z=fract(fract(position.z)+tick*.4);
      float tail=floor(position.z);
      vec3 p=vec3(position.xy,-70.+z*97.-tail*(1.+force*6.));
      fade=(1.-tail)*smoothstep(.02,.27,z)*(1.-smoothstep(.7,1.,z))*(.38+.54*force);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
   fragmentShader:`varying float fade;void main(){gl_FragColor=vec4(1.,.78,.51,fade);}`
 }));
 lines.frustumCulled=false;return lines;
}

// This is also the face at the very bottom of the snow layers.
export async function timeEcho(memory=false){
 const time=await loadFigure('strata');
 const stamp={value:memory?1:0};
 if(time){
   // Use the actual time shrine's model. The eyes light before the robes.
   time.material=new T.ShaderMaterial({
     uniforms:{ink:{value:time.material.map},stamp,veil:{value:1},memory:{value:memory?1:0}},
     vertexShader:`varying vec2 st;varying vec3 N,P;
      void main(){st=uv;N=normalMatrix*normal;P=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
     fragmentShader:`varying vec2 st;varying vec3 N,P;uniform sampler2D ink;uniform float stamp,veil,memory;
      void main(){
        if(veil<.999){
         float edge=abs(P.y-1.48)*.53+.14*sin(P.x*12.+P.y*8.);
         if(edge>veil*1.18)discard;
        }
        vec3 n=normalize(N),paint=texture2D(ink,st).rgb;
        float edge=pow(1.-abs(n.z),2.);
        vec2 eye=vec2(abs(P.x)-.046,P.y-1.494);
        eye.y=(eye.y-eye.x*.22)*1.8;
        float glow=exp(-56.*length(eye))*step(0.,P.z);
        vec3 c=vec3(.015,.004,.04)+paint*(.15+.55*max(0.,dot(n,vec3(-.48,.71,.44))))*stamp;
        c+=vec3(1.,.38,.105)*(edge*.58+glow*6.)+vec3(.22,.09,.51)*pow(max(0.,n.x),3.);
        c+=memory*(paint*vec3(.22,.18,.15)+vec3(.18,.31,.65)*edge);
        gl_FragColor=vec4(c*mix(veil,1.,.16),1.);
        #include <colorspace_fragment>
      }`
   });
   time.name='시간의 여신 · 잔상';
 }
 return time;
}

export async function tomorrow(scene,ship,sky,shine,ring,parcel){
 const root=new T.Group(),dial=clockFace(),echo=new T.Group(),gift=parcel.clone();
 gift.traverse(o=>{o.castShadow=o.receiveShadow=false});
 root.name='내일의 조난 신호';scene.add(root);root.add(dial,echo,gift);
 const rain=shower();root.add(rain);
 const time=await timeEcho();
 const stamp=time?.material.uniforms.stamp;
 if(time)root.add(time);
 // Share only the existing ship buffers. No actor, engine room or shadow pass.
 for(const key of ['Ship','Sails cloth']){
   const part=ship.nodes[key].clone();
   part.traverse(o=>{
     if(!o.isMesh)return;
     o.castShadow=o.receiveShadow=false;
     // The matching sail insignia is how the player recognises the ship.
     o.material=key==='Ship'?ship.paint:ship.cloth;
   });
   echo.add(part);
 }
 const glow=shine();
 function lamp(color){
   const s=new T.Sprite(new T.SpriteMaterial({map:glow,color,blending:T.AdditiveBlending,transparent:true,depthWrite:false}));
   s.renderOrder=3;root.add(s);return s;
 }
 const flash=lamp(0xff7940),flare=lamp(0xffbd45);
 const count=172,embersMesh=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({
   color:0xffbb50,blending:T.AdditiveBlending,transparent:true,depthWrite:false
 }),count);
 embersMesh.frustumCulled=false;embersMesh.renderOrder=2;root.add(embersMesh);
 const dot=new T.Object3D(),planet=new T.Vector3(),point=new T.Vector3();
 const skyFade={value:0};
 sky.material.uniforms.eclipse=skyFade;
 sky.material.fragmentShader='uniform float eclipse;\n'+sky.material.fragmentShader.replace('gl_FragColor=vec4(c,1.);',
   'c*=mix(vec3(1.),vec3(.065,.023,.13),eclipse);gl_FragColor=vec4(c,1.);');
 const signal={source:'긴급 수신',goal:'발신 시각 · 내일',line:''};
 let last=0,reply=-10,received=0;
 const packet=(u,pos,x,w,offset=0,depth=0)=>pos.set(
   x+w*(1-u)+6*Math.sin(u*Math.PI*2)+u*4,
   3+13*Math.sin(Math.PI*u)+u*2+offset,-36+u*46+depth);
 function frame(f,camera,eye,aim,world){
   if(!last){
     document.body.classList.add('tomorrow');
     document.getElementById('chapter').hidden=true;
     parcel.visible=false;
   }
   const t=f.t,narrow=camera.aspect<.85,quiet=reduced.matches;
   const gone=ease(t,7.45,8.88),rise=ease(t,1.94,4.53),fall=ease(t,0,3.95);
   const impact=Math.exp(-Math.abs(t-3.43)*4);
   if(last<3.43&&t>=3.43)ring('bump');
   if(last<7.55&&t>=7.55)ring('open');
   if(f.got>received){received=f.got;reply=t}
   last=t;
   const origin=.63*f.x;
   rain.visible=!quiet;rain.position.x=origin;
   rain.material.uniforms.tick.value=t;
   rain.material.uniforms.force.value=Math.max(impact,Math.exp(-3*(t-reply)),gone);
   skyFade.value=.94*(1-gone);
   const u=dial.material.uniforms;
   u.time.value=quiet?0:t;u.light.value=(1-gone)*(.76+.24*rise);u.answer.value=Math.min(1,(t-reply)*1.4);
   dial.position.set(origin,narrow?24:18,-72);dial.rotation.z=quiet?0:.12*Math.sin(t);
   dial.scale.setScalar((narrow?.76:.91)*(.87+.15*rise+.09*gone));
   const pan=quiet?0:1-ease(t,0,3.6);
   eye.x+=pan*(narrow?1:7);eye.y+=.5+pan*1.1;
   eye.z+=(narrow?4:8)-gone*2;
   aim.y+=narrow?9.6:5.45;aim.x-=pan*(narrow?1:3);
   world(planet.set(origin-20+21*gone,-38+25*gone,-84+38*gone),2.35+gone*1.1);
   if(time){
     time.visible=t>2.1&&gone<1;
     const scale=(narrow?19.4:24.5)*(.92+.08*rise);
     time.scale.setScalar(scale);
     time.position.set(origin,(narrow?26:20.5)-scale*1.49-53*(1-rise+gone),-55+7*rise);
     time.rotation.y=.18*Math.sin(t*.86)+f.x*.004;stamp.value=ease(t,3.46,5.65);
   }
   function shipAt(v,pos){
     const a=ease(v,0,3.95);
     pos.set(origin+(narrow?17:41)*(a-.42),(narrow?17:12)+7*Math.sin(a*Math.PI)-a*a*27,-17-22*a);
   }
   shipAt(t,echo.position);
   echo.visible=t<3.91;
   echo.rotation.set(.12+fall*1.08,.89+fall*1.14,.25+fall*.61,'YXZ');
   echo.scale.setScalar((narrow?.57:.82)*(1-ease(t,3.26,3.91)));
   flash.position.copy(echo.position);flash.position.z+=1;
   flash.scale.setScalar(6+impact*(quiet?7:43));flash.material.opacity=t<4?.7+impact:0;
   const send=ease(t,3.24,8.84),w=(narrow?9:15)+origin-f.x;
   gift.visible=t>3.24&&send<1;
   packet(send,gift.position,f.x,w);
   gift.scale.setScalar(1.12+.76*(1-send));gift.rotation.set(.26,.8*Math.sin(t*.72),.18);
   flare.position.copy(gift.position);flare.scale.setScalar(10-4*send);flare.visible=gift.visible;
   for(let i=0;i<count;i++){
     const r=i/count,a=i*2.39996;
     if(t<3.44){
       shipAt(t-r*.95,point);point.x-=r*(narrow?9:18);
       point.y+=2+Math.sin(a)*r*3;point.z+=Math.cos(a)*r*4;
     }else{
       const v=Math.max(0,send-r*.15);
       packet(v,point,f.x,w,Math.cos(a+t*3)*r*2,Math.sin(a)*r*2);
     }
     dot.position.copy(point);dot.rotation.set(a,t,a+t);
     const k=(1-r)*(.07+.1*Math.abs(Math.cos(a)))*(1-ease(t,8.54,9.2));
     dot.scale.set(k,k*2.8,k);dot.updateMatrix();embersMesh.setMatrixAt(i,dot.matrix);
   }
   embersMesh.instanceMatrix.needsUpdate=true;
   signal.source=t<3.43?'조난 신호 수신':t<7.55?'시간의 여신':'소포 발견';
   signal.goal=t<3.43?'발신 시각 · 내일':t<7.55?'별고리 '+f.got+' / 3':'오른쪽 난간';
   signal.line=t<2.45?'엔진이 꺼졌다. 저 배는… 우리 배잖아?':t<4.5?'“내 목소리가 들리면…”':t<6.67?'“별고리를 따라와.”':'“그 소포를 꼭 건져 주렴.”';
 }
 return {root,frame,signal,finish(){
   document.body.classList.remove('tomorrow');
   root.visible=false;skyFade.value=0;
   // These meshes share the hero ship's materials and geometry.
   echo.clear();root.remove(gift);parcel.visible=true;
   // Both the deck and the distant ship keep their own rig. Release
   // only the signal's private buffers, including the sampler held in
   // a shader uniform (a material.map pass would never see this one).
   root.removeFromParent();
   for(const item of [time,dial,rain,embersMesh])if(item){
     item.geometry.dispose();
     item.material.dispose();
   }
   time?.material.uniforms.ink.value.dispose();
   embersMesh.dispose();flash.material.dispose();flare.material.dispose();glow.dispose();
   root.clear();
 }};
}
