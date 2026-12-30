import * as T from 'three';
import {radius,reach} from './purify.js';

// The shader receives each collision footprint in arena metres. Scorch marks,
// wave gaps, the player's reach and the blade warning all share this surface.
export function arenaFloor(scene,tone,time){
 const shape=Array.from({length:12},()=>new T.Vector4());
 const phase=shape.map(()=>new T.Vector4());
 const u={tone:{value:tone},time,flow:{value:new T.Vector4()},count:{value:0},shape:{value:shape},phase:{value:phase},
   player:{value:new T.Vector2()},boss:{value:new T.Vector2()},power:{value:0},focus:{value:0}};
 const mat=new T.ShaderMaterial({uniforms:u,
 vertexShader:`varying vec2 p;void main(){
   vec4 v=modelMatrix*vec4(position,1.);p=v.xz;gl_Position=projectionMatrix*viewMatrix*v;
 }`,
 fragmentShader:`varying vec2 p;uniform float time,power,focus;uniform vec3 tone;uniform vec4 flow;
 uniform vec2 player,boss;uniform int count;uniform vec4 shape[12],phase[12];
 float line(float d,float w){return 1.-smoothstep(w,w+max(.017,fwidth(d)),abs(d));}
 void main(){
   float r=length(p),a=atan(p.y,p.x),d=length(p-boss),f=length(p-player);
   float panel=cos(floor(a*3.81972)*17.17+floor(r*1.22)*3.57);
   vec3 c=vec3(.025,.046,.088)+tone*(.054+.022*panel+.046*cos(r*2.-time*.39));
   float ray=abs(sin(a*12.))*r;
   c*=1.-.33*max(line(fract(r*1.22)-.5,.007),line(ray,.024));
   float braid=line(r-7.69,.036)+line(r-7.03,.021)+line(r-7.38-.24*sin(a*24.),.021);
   float gold=line(r-6.93,.012)+line(r-7.95,.095)+line(r-7.38+.24*sin(a*24.),.028);
   c+=braid*(tone+.11)*.62+gold*vec3(.84,.51,.17);
   c+=line(r-6.74,.12)*step(.965,cos(a*72.))*vec3(.72,.44,.13);
   c+=.17*tone*line(r-3.3-1.55*cos(a*6.+time*.09),.021);
   c+=vec3(.06,.13,.14)*exp(-f*.8);
   c+=line(d-${reach.toFixed(2)},.024)*mix(vec3(.17,.15,.08),vec3(.17,.84,.75),step(distance(player,boss),${reach.toFixed(2)}));
   c+=tone*line(d-1.38,.052)*(.55+power)+tone*exp(-d*1.15)*.46;
   if(flow.w>0.){
     float across=dot(p,flow.xy)-flow.z;
     float along=dot(p,vec2(-flow.y,flow.x));
     float path=1.-smoothstep(flow.w-.12,flow.w,abs(across));
     c+=vec3(.02,.33,.32)*path*(.28+.72*pow(.5+.5*cos(along*4.-time*5.+abs(across)*2.),5.));
     c+=vec3(.12,.73,.64)*line(abs(across)-flow.w,.031);
   }
   for(int i=0;i<12;i++){
     if(i>=count)break;
     vec4 h=shape[i],v=phase[i];vec2 q=p-h.xy;
     vec2 b=abs(vec2(dot(q,v.xy),dot(q,vec2(-v.y,v.x))));
     float dist=h.z<0.?length(q)-h.w:max(b.x-h.z,b.y-h.w);
     float edge=1.-smoothstep(.015,.064,abs(dist));
     float front=1.-smoothstep(.02,.09,abs(dist+(1.-v.z)*h.w));
     float stripe=smoothstep(.74,.95,cos((q.x+q.y)*8.-time*2.));
     float coal=.5+.5*cos(q.x*6.+sin(q.y*4.)+time*3.);
     vec3 warning=v.w>1.5?vec3(1.,.19,.012)*(.4+coal*.6):v.w>.5?vec3(1.,.28,.08):vec3(.92,.044,.043);
     float fade=v.w>1.5?.48:v.w>.5?.72:.19+.16*v.z;
     c=mix(c,warning,step(dist,0.)*(fade+stripe*.11));
     c+=edge*(warning+vec3(.3,.19,.05))+.52*front*vec3(1.,.64,.28);
   }
   c+=line(f-.58,.052)*mix(vec3(.36,1.,.91),vec3(1.,.77,.18),focus);
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
 }`});
 const floor=new T.Mesh(new T.CircleGeometry(radius+.5,128),mat);
 floor.name='StarCourt';floor.rotation.x=-Math.PI/2;scene.add(floor);
 const rock=new T.Mesh(new T.CylinderGeometry(8.14,7.48,.84,96),
   new T.MeshStandardMaterial({color:0x293053,roughness:.58,metalness:.37}));
 rock.position.y=-.45;scene.add(rock);
 const lip=new T.Mesh(new T.TorusGeometry(7.92,.068,6,112),new T.MeshBasicMaterial({color:0xe9ba75}));
 lip.rotation.x=Math.PI/2;lip.position.y=-.38;scene.add(lip);
 const crystals=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshLambertMaterial({color:0xffffff}),80);
 crystals.frustumCulled=false;scene.add(crystals);
 crystals.setColorAt(0,tone);crystals.name='CourtImpact';
 const dummy=new T.Object3D(),glow=new T.Color();
 return (s,ratio,still)=>{
   u.player.value.set(s.x,s.z);u.boss.value.set(s.bx,s.bz);
   u.focus.value=Number(s.empowered>0);u.power.value=s.impact*4;
   const wave=s.zones[0];
   if(wave?.flow){
     const x=wave.flow==='z'?1:0;
     const lo=wave.x*x+wave.z*(1-x)+wave.len;
     const hi=s.zones[1].x*x+s.zones[1].z*(1-x)-s.zones[1].len;
     u.flow.value.set(x,1-x,(lo+hi)*.5,(hi-lo)*.5);
   }else u.flow.value.w=0;
   let n=0,m=0;
   const elapsed=s.phase==='active'?s.span-s.left:-s.left;
   for(const list of [s.zones,s.embers])for(const h of list){
     const ember=list===s.embers;
     if(!ember&&elapsed>h.end)continue;
     const angle=h.a||0,bar=h.type==='bar',hot=ember||elapsed>=h.start;
     const t=hot?1:Math.max(0,1+(elapsed-h.start)/1.48);
     shape[n].set(h.x,h.z,bar?h.len:-1,bar?h.w:h.r);
     phase[n++].set(Math.cos(angle),Math.sin(angle),t,ember?2:hot?1:0);
     if(!hot||still)continue;
     const amount=bar?26:7;
     for(let i=0;i<amount&&m<80;i++){
       const a=i*2.4,v=(i/amount-.5)*2*h.len;
       const x=h.x+(bar?Math.cos(angle)*v:Math.sin(a)*h.r*.77);
       const z=h.z+(bar?Math.sin(angle)*v:Math.cos(a)*h.r*.77);
       if(x*x+z*z>63)continue;
       const height=(ember?.24:s.id==='water'?.69:1.08)*(.71+.29*Math.sin(time.value*11+i));
       dummy.position.set(x,height*.48,z);dummy.rotation.set(0,a,.17*Math.sin(a));
       dummy.scale.set(.16,height*.65,.17);dummy.updateMatrix();
       crystals.setMatrixAt(m,dummy.matrix);
       crystals.setColorAt(m++,glow.copy(tone).multiplyScalar(1.25).addScalar(i%3?.03:.45));
     }
   }
   u.count.value=n;crystals.count=m;crystals.visible=m>0;
   if(m){crystals.instanceMatrix.needsUpdate=true;crystals.instanceColor.needsUpdate=true}
 };
}
