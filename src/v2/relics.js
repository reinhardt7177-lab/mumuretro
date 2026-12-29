import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

// Finish is authored in Blender's first UV channel. One shader shared by
// brass, enamel, warning lights and the six floating pairs of weapons.
function enamel(tone,clock){
 return new T.ShaderMaterial({
   side:T.DoubleSide,vertexColors:true,
   uniforms:{tone:{value:tone},clock,energy:{value:new T.Color()},power:{value:0}},
   vertexShader:`
    varying vec3 paint,normalV,point;
    varying float grade,altitude;
    void main(){
      paint=color.rgb;grade=uv.x*12.;
      altitude=(modelMatrix*vec4(position,1.)).y;
      normalV=normalMatrix*normal;
      vec4 p=modelViewMatrix*vec4(position,1.);
      point=p.xyz;
      gl_Position=projectionMatrix*p;
    }`,
   fragmentShader:`
    uniform vec3 tone,energy;
    uniform float clock,power;
    varying vec3 paint,normalV,point;
    varying float grade,altitude;
    void main(){
      // Dissolve the lowest storeys into the cloud layer without sorting
      // overlapping transparent walls or adding a second rendering pass.
      float fog=1.-smoothstep(-11.,-1.8,altitude);
      if(fog>0.&&fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))<fog)discard;
      vec3 n=normalize(normalV)*(gl_FrontFacing?1.:-1.);
      vec3 v=normalize(-point),l=normalize(vec3(-.35,.82,.62));
      float edge=pow(1.-abs(clamp(dot(n,v),-1.,1.)),3.);
      float metal=step(3.5,grade)*step(grade,6.5);
      float shine=pow(max(0.,dot(n,normalize(v+l))),24.);
      float caustic=.5+.5*cos(clock*4.+point.x*2.5+point.y*4.);
      vec3 lit=paint*(.42+.68*max(0.,dot(l,n)))+metal*vec3(1.,.74,.4)*(.63*shine+.23*edge+.1*caustic);
      lit+=energy*power*(edge*.28+.22*step(grade,2.5));
      if(abs(grade-8.)<.4)lit=energy*(.76+.55*caustic+power)+.22;
      float haze=clamp(.72*smoothstep(19.,46.,-point.z)+fog,0.,1.);
      gl_FragColor=vec4(mix(lit,vec3(.035,.021,.073)+tone*.094,haze),1.);
      #include <colorspace_fragment>
    }`
 });
}

export async function relics(scene,lanes,old,dart,tone){
 const {scene:source}=await new GLTFLoader().loadAsync('assets/models/keeper-figures/relics.glb');
 const geo=name=>source.getObjectByName(name).geometry;
 const time={value:0};
 const metal=enamel(tone,time),light=enamel(tone,time);
 metal.uniforms.energy.value=tone;
 light.uniforms.energy.value.setHex(0x60ffdf);
 function place(parent,name,mat=metal){
   const item=new T.Mesh(geo(name),mat);item.name=name;parent.add(item);return item;
 }
 place(scene,'Belfry');
 const plinth=place(scene,'Windrose');plinth.scale.set(1.95,1.2,1.95);plinth.position.z=-2;
 old.visible=false;
 dart.geometry=geo('Pendant');dart.material=light;
 const twins=[-1,1].map(()=>place(scene,'Seal_balance'));
 for(const q of lanes){
   q.shell.visible=false;
   const mat=enamel(tone,time);
   q.pad=place(q.group,'Windrose',mat);
   q.bolt.material=mat;
 }
 return {
   equip(id){
     const shape=geo('Seal_'+id);
     for(const m of twins){m.geometry=shape;m.name='Seal_'+id}
     for(const q of lanes)q.bolt.geometry=shape;
   },
   move(s,u,kick){
     const t=time.value=s.elapsed,wind=s.phase==='warn'?Math.sin(Math.PI*u):0;
     const sweep=s.phase==='warn'?u*u*u:0;
     metal.uniforms.power.value=wind*.65+kick;
     const width=s.id==='sift'?4.04:s.id==='fire'||s.id==='shadow'?3.78:3.36;
     for(let i=0;i<2;i++){
       const d=i*2-1,m=twins[i];
       let y=.23*Math.sin(t*2+d),angle=.18+wind*.47-sweep*1.3;
       if(s.id==='balance')y+=d*Math.sin(t*2.8)*.74;
       if(s.id==='strata')angle+=t*(s.turn>0?-1:1);
       if(s.id==='water')y+=.5*Math.sin(t*3+d);
       if(s.id==='shadow')angle+=Math.PI*i;
       m.position.set(d*(width+wind*.36+kick*.54),3.4+y+wind*.88-sweep*1.35,-1.64+sweep*2);
       m.rotation.set(.07*Math.sin(t),d*.13,-d*angle);
       m.scale.setScalar(.84+wind*.15);
     }
   }
 };
}
