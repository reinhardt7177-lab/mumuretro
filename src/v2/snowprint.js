import * as T from 'three';

// Thirty-two boot prints, one draw including the raised, sunlit lip. The
// ring never grows. Jumping or teleporting breaks the trail between feet.
export function tracks(snow){
 const total=32,geo=new T.PlaneGeometry(.262,.415).rotateX(-Math.PI/2);
 const stamps=new Float32Array(total).fill(-1e3);
 const dates=new T.InstancedBufferAttribute(stamps,1).setUsage(T.DynamicDrawUsage);
 geo.setAttribute('pressedAt',dates);
 const elapsed={value:0},night={value:0};
 const mat=new T.ShaderMaterial({
   transparent:true,depthWrite:false,uniforms:{elapsed,night},
   vertexShader:`attribute float pressedAt;
   varying vec2 leaf;varying float weight;
   uniform float elapsed;
   void main(){
     leaf=uv*2.-1.;
     weight=1.-smoothstep(5.,17.,elapsed-pressedAt);
     gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
   }`,
   fragmentShader:`varying vec2 leaf;varying float weight;uniform float night;
   float box(vec2 p,vec2 span){return length(max(abs(p)-span,0.));}
   void main(){
     vec2 p=leaf;
     float toe=length(vec2(p.x*.93,(p.y+.27)*1.23))-.62;
     float heel=box(p-vec2(.0,.53),vec2(.31,.084))-.137;
     float d=min(toe,heel);
     float groove=.65+.35*smoothstep(-.18,.07,cos((p.y+.08*abs(p.x))*39.));
     // The unpressed star in the heel is the one we put beside the
     // traveller's worn boot on the final sheet. No extra print layer.
     vec2 cut=abs((p-vec2(.0,.53))*vec2(.64,1.));
     float stamp=1.-smoothstep(.114,.178,max(cut.x,cut.y)+2.36*min(cut.x,cut.y));
     float fill=(1.-smoothstep(-.09,.02,d))*groove;
     float rim=smoothstep(-.07,.07,d)*(1.-smoothstep(.075,.18,d));
     vec3 c=mix(vec3(.106,.276,.424),vec3(.97,1.,1.),max(rim,stamp));
     gl_FragColor=vec4(c*(1.-.68*night),weight*(.54*fill+.58*rim+.28*stamp));
     #include <colorspace_fragment>
   }`
 });
 const marks=new T.InstancedMesh(geo,mat,total);
 marks.name='눈길의 발자국';marks.frustumCulled=false;marks.count=0;marks.instanceMatrix.setUsage(T.DynamicDrawUsage);
 snow.add(marks);
 const foot=new T.Object3D();
 let slot=0,side=1,x=0,z=0,distance=0,grounded=false,when=-100;
 return (p,t,wind,dark,walking)=>{
   elapsed.value=t;night.value=dark;
   const on=walking&&p.grounded&&!p.swim&&Math.abs(p.y-1.5)<.055&&p.z<4.83&&p.z>-23.77&&Math.abs(p.x)<21.81;
   const dx=p.x-x,dz=p.z-z,ds=Math.hypot(dx,dz);
   if(on&&grounded&&ds<1.24&&ds>.001){
     distance+=ds;
     if(distance>(Math.hypot(p.vx,p.vz)>5.1?.91:.61)){
       distance=0;side=-side;
       const angle=Math.atan2(dx,dz);
       foot.position.set(p.x+side*.109*Math.cos(angle)-dx*.34,1.511,p.z-side*.109*Math.sin(angle)-dz*.34);
       foot.rotation.y=angle+.11*side;foot.updateMatrix();
       marks.setMatrixAt(slot,foot.matrix);dates.setX(slot,t-2*wind);
       marks.instanceMatrix.needsUpdate=dates.needsUpdate=true;
       marks.count=Math.min(total,marks.count+1);slot=(slot+1)%total;when=t;
     }
   }else if(!on||ds>=1.24)distance=0;
   grounded=on;x=p.x;z=p.z;marks.visible=t-when<17;
 };
}
