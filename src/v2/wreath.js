import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// The quarter arc is authored in the XY plane in the glTF, about its
// opening. Share the finished wreath across the bay and the star meadow.
export function garland(arc){
 if(!arc)return null;
 const parts=Array.from({length:4},(_,i)=>arc.clone().rotateZ(i*Math.PI/2));
 const form=mergeGeometries(parts);
 for(const part of parts)part.dispose();
 const veil=new T.RingGeometry(1.47,2.24,72);
 const paint=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 paint.onBeforeCompile=s=>{
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
     outgoingLight=outgoingLight*.76+diffuseColor.rgb*vec3(.49,.417,.314);
     #include <opaque_fragment>`);
 };
 return (g,spot)=>{
   const wheel=new T.Mesh(form,paint),time={value:0},near={value:0};
   wheel.name='별씨 꽃화환';
   const breeze=new T.Mesh(veil,new T.ShaderMaterial({
     uniforms:{time,near},depthWrite:false,transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,
     vertexShader:`varying vec2 q;void main(){
       q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }`,
     fragmentShader:`
      uniform float time,near;
      varying vec2 q;
      void main(){
        float a=atan(q.y,q.x),r=length(q);
        float spin=sin(a*3.+time*1.77);
        float wave=1.614+.037*sin(a*4.+time*2.14);
        float w=fwidth(r)*.5+.016;
        float glint=1.-smoothstep(.0,w,abs(r-wave));
        float wind=.31+.69*smoothstep(.24,.86,spin);
        float glow=pow(max(0.,1.-abs(r-1.81)*3.4),2.);
        float alpha=glint*wind*(.39+.46*near)+glow*(.31+.22*near);
        gl_FragColor=vec4(vec3(1.,.73,.213),alpha);
        #include <colorspace_fragment>
      }`
   }));
   breeze.material.forceSinglePass=true;breeze.renderOrder=2;
   g.add(wheel,breeze);g.rotation.y=spot.face;
   return (clock,s,q,p,quiet)=>{
     const t=time.value=quiet?0:clock;
     wheel.rotation.z=.12*t+.3*s.x;
     wheel.position.y=breeze.position.y=.057*Math.sin(1.2*t);
     near.value=p.gliding?1-T.MathUtils.smoothstep(Math.hypot(p.x-s.x,p.z-s.z),3,15):0;
   };
 };
}

// Folded petals inherit the pilot's velocity for a moment. Drag slows
// their travel, while gravity and a changing lift make them tumble behind.
export function petalWake(scene){
 const shape=new T.InstancedBufferGeometry();
 shape.setAttribute('position',new T.Float32BufferAttribute([
   0,-.093,0, -.06,.012,0, 0,.009,.028, .058,.008,0, -.03,.083,.01, .025,.094,.01
 ],3));
 shape.setIndex([0,1,2,0,2,3,1,4,2,2,4,5,2,5,3]);shape.instanceCount=44;
 const uniforms={age:{value:0},velocity:{value:new T.Vector3()},face:{value:0}};
 const material=new T.ShaderMaterial({
   uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,
   vertexShader:`
     uniform vec3 velocity;
     uniform float age,face;
     varying vec4 ink;
     mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
     void main(){
       float i=float(gl_InstanceID),p=fract(.7191*i+.245),t=age*(.8+.42*p);
       float a=i*2.39996+.19,whirl=a+(.12+sin(i))*(1.-exp(-1.6*t));
       vec2 ray=vec2(cos(whirl),sin(whirl))*(1.78+(.18+1.96*p)*t);
       vec3 at=vec3(ray.x,ray.y,sin(7.*i)*t);
       at.xz=rot(-face)*at.xz;
       at+=velocity*(t*.95/(1.+1.16*t));
       at.y+=(.28+1.09*p)*t-2.26*t*t+.23*sin(1.3*i+6.*t)*t;
       vec3 leaf=position*(.76+p*.87);
       leaf.xy=rot(a+4.3*t)*leaf.xy;
       leaf.yz=rot(5.4*i+6.2*t)*leaf.yz;
       vec4 eye=modelViewMatrix*vec4(at+leaf,1.);
       gl_Position=projectionMatrix*eye;
       vec3 tone=p>.65?vec3(1.,.39,.25):p>.31?vec3(1.,.83,.23):vec3(1.,.99,.82);
       ink=vec4(tone,(1.-smoothstep(.59,1.32,t))*smoothstep(.41,1.64,-eye.z));
     }`,
   fragmentShader:`varying vec4 ink;void main(){
      gl_FragColor=ink;
      #include <colorspace_fragment>
    }`
 });
 material.forceSinglePass=true;
 const wave=new T.Mesh(shape,material);
 wave.name='꽃고리 잔바람';wave.visible=false;wave.frustumCulled=false;scene.add(wave);
 return (event,age,p,quiet)=>{
   wave.visible=!quiet&&event?.spot?.kind==='ring'&&age<1.65;
   if(!wave.visible)return;
   if(!event.launched){
     event.launched=true;
     const s=event.spot;
     uniforms.velocity.value.set(p.vx,p.vy*.3,p.vz);
     uniforms.face.value=s.face;wave.position.set(s.x,s.y,s.z);
   }
   uniforms.age.value=age;
 };
}
