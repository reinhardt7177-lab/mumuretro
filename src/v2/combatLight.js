import * as T from 'three';
import {BLOOM,ETCH,REFILL,heartHeight,flightFraction,flightPoint} from './arsenal.js';
import {canReachCrown,crownPoint} from './crown.js';
import {recoil} from './armory.js';
import {bladeTrail} from './bladeTrail.js';
import {divePaint} from './divePaint.js';
import {finisher} from './finisher.js';
import {fencingPaint} from './fencingPaint.js';

const PI=Math.PI,TAU=2*PI,{sin,cos}=Math;
const C=s=>new T.Color(s),V=()=>new T.Vector3();
const snow=C(0xfffee7),butter=C(0xffe888),gold=C(0xffb22e),fire=C(0xf35d26),steel=C(0x132444);
const plum=C(0x682abc),violet=C(0x9a63ff),rose=C(0xff97ed),petal=C(0xffdeff);
const water=C(0x16e1ec),ice=C(0xbafffa);
const clamp=t=>Math.min(1,Math.max(0,t));
const ramp=(x,l=0,h=1)=>T.MathUtils.smoothstep(x,l,h);
const rad=(out,origin,x,y,r,u)=>out.copy(origin).addScaledVector(x,r*cos(u)).addScaledVector(y,r*sin(u));

// One dynamic batch for every transient, including the focus indicator.
// UV zero is solid pigment. The square [-1..1]² is a soft radial falloff.
// Edges and halos are local to each effect, with no full-screen pass.
function brush(scene){
 const cap=8192;
 const geo=new T.BufferGeometry(),positions=new Float32Array(cap*3),colors=new Float32Array(cap*4),uvs=new Float32Array(cap*2);
 const xyz=new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage);
 const tint=new T.BufferAttribute(colors,4).setUsage(T.DynamicDrawUsage);
 const uv=new T.BufferAttribute(uvs,2).setUsage(T.DynamicDrawUsage);
 geo.setAttribute('position',xyz);geo.setAttribute('tint',tint);geo.setAttribute('uv',uv);
 const ids=[];
 for(let i=0;i<cap;i+=4)ids.push(i,i+1,i+2,i,i+2,i+3);
 geo.setIndex(ids);geo.setDrawRange(0,0);
 const mat=new T.ShaderMaterial({
   side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,toneMapped:false,
   vertexShader:`
     attribute vec4 tint;
     varying vec4 pigment;
     varying vec2 radial;
     void main(){
       radial=uv; pigment=tint;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }`,
   fragmentShader:`
     varying vec2 radial;
     varying vec4 pigment;
     void main(){
       float r=clamp(1.-length(radial),0.,1.);
       gl_FragColor=vec4(pigment.rgb,pigment.a*r*r);
       #include <colorspace_fragment>
     }`
 });
 const mesh=new T.Mesh(geo,mat);
 mesh.name='여울 · 별탄 · 별꽃';mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=10;scene.add(mesh);
 let count=0;
 function v(p,c,alpha,u=0,w=0){
   xyz.setXYZ(count,p.x,p.y,p.z);
   tint.setXYZW(count,c.r,c.g,c.b,alpha);uv.setXY(count++,u,w);
 }
 const a=V(),b=V(),c=V(),d=V(),p=V(),q=V(),dx=V(),dy=V();
 function ellipse(origin,x,y,w,h,col,f){
   if(w<.0005||h<.0005||f<=.01)return;
   a.copy(origin).addScaledVector(x,w).addScaledVector(y,h);
   b.copy(origin).addScaledVector(x,w).addScaledVector(y,-h);
   c.copy(origin).addScaledVector(x,-w).addScaledVector(y,-h);
   d.copy(origin).addScaledVector(x,-w).addScaledVector(y,h);
   v(a,col,f,1,1);v(b,col,f,1,-1);v(c,col,f,-1,-1);v(d,col,f,-1,1);
 }
 function chip(o,x,y,h,w,angle,col,f,edge=col){
   if(h<.001||w<.001||f<=.01)return;
   dx.copy(x).multiplyScalar(cos(angle)).addScaledVector(y,sin(angle));
   dy.copy(y).multiplyScalar(cos(angle)).addScaledVector(x,-sin(angle));
   v(a.copy(o).addScaledVector(dx,h),edge,f);
   v(b.copy(o).addScaledVector(dy,w),col,f);
   v(c.copy(o).addScaledVector(dx,-h),edge,f);
   v(d.copy(o).addScaledVector(dy,-w),col,f);
 }
 function stroke(from,to,view,w0,w1,start,end,f,g=f){
   if(Math.max(f,g)<.005)return;
   dx.subVectors(to,from).cross(view).normalize();
   v(a.copy(from).addScaledVector(dx,w0),start,f);
   v(b.copy(from).addScaledVector(dx,-w0),start,f);
   v(c.copy(to).addScaledVector(dx,-w1),end,g);
   v(d.copy(to).addScaledVector(dx,w1),end,g);
 }
 function arc(o,x,y,r,width,u,span,col,f,segments=32,filament=false){
   if(width<.001||r<.003||f<.01)return;
   for(let i=0;i<=segments;i++){
     const t=i/segments,angle=u+span*t;
     const w=width*(filament?sin(PI*t):1);
     rad(p,o,x,y,r-w,angle);rad(q,o,x,y,r+w,angle);
     if(i){v(a,col,f);v(b,col,f);v(q,col,f);v(p,col,f)}
     a.copy(p);b.copy(q);
   }
 }
 function finish(){
   mesh.visible=count>0;
   if(!count)return;
   if(count>cap)throw Error('무기 잔상 정점 초과');
   geo.setDrawRange(0,count*1.5);
   for(const attr of [xyz,tint,uv]){attr.clearUpdateRanges();attr.addUpdateRange(0,attr.itemSize*count);attr.needsUpdate=true}
   count=0;
 }
 return {v,chip,ellipse,stroke,arc,finish};
}

export function combatLight(scene,camera,arms){
 const {v,chip,ellipse,stroke,arc,finish}=brush(scene);
 const quiet=matchMedia('(prefers-reduced-motion: reduce)');
 const x=V(),y=V(),view=V();
 const east=new T.Vector3(1,0,0),north=new T.Vector3(0,0,1),up=new T.Vector3(0,1,0);
 const a=V(),b=V(),c=V(),d=V(),tip=V(),center=V(),base=V();
 const muzzle=V(),end=V(),direction=V(),bang=V(),foot=V();
 let ray=null,elapsed=1,burst=null,age=1,low=false;
 function flare(p,r,col,life,turn=0){
   ellipse(p,x,y,r*1.06,r*.85,col,life*.71);
   chip(p,x,y,r,r*.106,turn,snow,life,col);
   chip(p,x,y,r*.69,r*.079,turn+PI/2,snow,life,col);
   ellipse(p,x,y,r*.27,r*.27,snow,life);
 }
 function sparks(o,radius,time,steps,inner,outer,turn){
   if(time>=1||low)return;
   for(let i=0;i<steps;i++){
     const angle=turn+i*2.39996;
     const f=time*(1.01+.37*sin(11*i));
     if(f>=1)continue;
     const dist=radius*(.5+.41*cos(i*2.55))*(.26+1.19*f*(2-f));
     rad(a,o,x,y,dist,angle);
     a.addScaledVector(view,.22*sin(i*2.72));
     a.y+=radius*(.26*f-.53*f*f);
     const size=(1-f)*(.15+.06*sin(i*14.54));
     chip(a,x,y,radius*size,radius*.023*(1-f),angle+.27*f,inner,1-f**3,outer);
     if(i%4===0)ellipse(a,x,y,size*1.32,size,outer,1-f);
   }
 }
 // Amber never uses the boss origin. Before a hit the reticle follows
 // the current stone. Splinters keep their release point in world space.
 const shards=V(),facet=V();
 let split=2;
 function atlas(e,p,t,dt){
   if(e&&canReachCrown(e,p)){
     crownPoint(e,center);
     const count=e.facets;
     const u=low?0:.044*cos(5*t);
     center.addScaledVector(view,.36);
     ellipse(center,x,y,.86,.91,gold,.29);
     // Four open corners to keep the crystal's silhouette visible.
     for(let i=0;i<4;i++){
       const angle=PI/4+i*PI/2;
       arc(center,x,y,.624+u,.033,angle-.29,.58,steel,.72,8);
       arc(center,x,y,.623+u,.017,angle-.29,.58,butter,1,8);
       rad(facet,center,x,y,.63+u,angle);
       chip(facet,x,y,.092,.043,angle,snow,1,gold);
     }
     if(count){
       for(let i=0;i<count;i++){
         const s=i?1:-1;
         a.copy(center).addScaledVector(x,-.217*s).addScaledVector(y,.27);
         b.copy(center).addScaledVector(x,.031*s).addScaledVector(y,.012-.124*i);
         c.copy(center).addScaledVector(y,-.36).addScaledVector(x,.14*s);
         stroke(a,b,view,.006,.026,fire,snow,.99);
         stroke(b,c,view,.026,.005,snow,fire,.99);
       }
     }
   }
   if(split>=.72)return;
   const f=split/.72,k=1-ramp(f,.1,1),radius=.27+(1-(1-f)**3)*1.53;
   flare(shards,(low?.34:1.24)*(1-ramp(f,0,.49)),butter,k,.18);
   if(!low){
     for(let j=0;j<4;j++)
       arc(shards,x,y,radius,.033*k,j*PI/2+f,1.18,j%2?gold:ice,k,16,true);
     for(let i=0;i<22;i++){
       // Spin against gravity after the initial fast separation.
       const phi=i*2.39996,sp=1.7+.72*sin(i*1.62),roll=phi+f*(4+6*cos(phi));
       facet.copy(shards).addScaledVector(x,sp*radius*cos(phi)).addScaledVector(view,1.23*f*sin(i*7.4));
       facet.y+=sp*radius*.65*sin(phi)+1.31*f-3.75*f*f;
       const r=(.067+.037*sin(8.6*i))*k;
       chip(facet,x,y,2.19*r,.91*r,roll,i%3?fire:water,k,i%3?gold:ice);
       chip(facet,x,y,1.78*r,.36*r,roll+.17,butter,k,snow);
       if(i%5===0)flare(facet,.144*k,butter,k,roll);
     }
   }
   split+=dt;
 }
 function sight(arm,e,t,p,anchor){
   if(!e||!(arm.stars||arm.sighting||arm.aim)||e.guard==='post')return;
   if(anchor)center.copy(anchor);else center.set(e.x,heartHeight(e),e.z);
   const r=e.tern?1.09:e.boss?1.1:.71;
   const size=clamp(camera.position.distanceTo(center)*.11)*.47+.55;
   const locked=arm.starlit(e);
   // Keep the centre open. Short gold brackets close back up after each shot.
   const k=low?0:recoil(arm.kick);
   if((arm.sighting||arm.aim>.2)&&!canReachCrown(e,p)){
     center.addScaledVector(view,.31);
     for(let i=0;i<4;i++){
       const theta=i*PI/2;
       rad(a,center,x,y,r+.15*k,theta);
       rad(b,center,x,y,r+.18+.11*k,theta);
       stroke(a,b,view,.049*size,.02*size,steel,steel,.79);
       stroke(a,b,view,.029*size,.01*size,snow,butter,1);
       arc(center,x,y,r+.07+k*.08,.012,theta-.23,.46,butter,.96,7);
     }
   }
   if(!arm.stars||e.tern&&e.guard==='dial')return;
   // Three brass pinholes become one engraved compass. Its rim is the fuse.
   if(anchor){center.copy(anchor);center.y+=1.1}
   else center.set(e.x,heartHeight(e)+(e.tern?1.66:e.royal?1.35:e.boss?1.76:1.1),e.z);
   center.addScaledVector(view,.32);
   if(locked){
     const scale=size*(low?1:1+.052*cos(10*t)),f=clamp(arm.fade/ETCH);
     chip(center,x,y,.254*scale,.183*scale,PI*.5,steel,.85);
     arc(center,x,y,.216*scale,.022*scale,PI*.5,-TAU*f,gold,1);
     chip(center,x,y,.167*scale,.055*scale,0,snow,1,butter);
     chip(center,x,y,.264*scale,.057*scale,PI*.5,snow,1,gold);
     ellipse(center,x,y,.41*scale,.41*scale,gold,.48);
     for(let i=0;i<3;i++){
       rad(a,center,x,y,.256*scale,PI*.5+i*TAU/3);
       chip(a,x,y,.067*scale,.049*scale,PI*.5+i*TAU/3,snow,1,gold);
     }
   }else{
     for(let i=0;i<3;i++){
       const filled=i<arm.stars;
       a.copy(center).addScaledVector(x,(i-1)*.217*size).addScaledVector(y,(i===1?.058:0)*size);
       chip(a,x,y,.115*size,.088*size,PI*.5,steel,.9);
       chip(a,x,y,.083*size,.06*size,PI*.5,filled?snow:steel,1,filled?gold:butter);
     }
   }
 }
 // A separate curl for each returning shot. Keep clear of the reticle.
 function reload(arm){
   if(!arms.gun.visible||!arm.reloading)return;
   const t=1-arm.refill/REFILL,o=arms.chamber;
   if(arm.quick){
     center.copy(o).addScaledVector(view,.16);
     arc(center,x,y,.24,.017,.49,TAU,ice,.96,30);
     if(!low)flare(center,.23,water,.91,.23);
   }
   if(low)return;
   for(let i=0;i<3;i++){
     const u=clamp((t-.224-i*.143)/.358);
     if(!u||u===1)continue;
     const f=sin(PI*u),theta=.33+i*TAU/3+1.74*u;
     const r=.074+.63*(1-u)**2;
     rad(a,o,x,y,r,theta);a.addScaledVector(view,.141);
     rad(b,o,x,y,r+.17*f,theta-.34);b.addScaledVector(view,.13);
     stroke(a,b,view,.023*f,.009,butter,gold,f,0);
     ellipse(a,x,y,.15*f,.15*f,gold,.67*f);
     chip(a,x,y,.082*f,.039*f,theta,snow,1,gold);
   }
   const glint=ramp(t,.81,.86)*(1-ramp(t,.87,.98));
   if(glint>.001)flare(o,.17*glint,butter,glint,-.42);
 }
 // The wind round fans out like a pair of kestrel wings, then folds back
 // into the actual trace. A near wall clips both wings with the ray.
 function vanes(g,f){
   const reach=Math.min(1,muzzle.distanceTo(end)*.59);
   for(let i=0;i<2;i++){
     const side=i?1:-1;
     a.copy(muzzle);
     for(let j=1;j<=20;j++){
       const u=j/20,v=sin(PI*u);
       const h=reach*g*v*(1-u*.69),w=.037*reach*v*g;
       b.lerpVectors(muzzle,end,u);
       b.addScaledVector(x,side*h*.77).addScaledVector(y,h*(.4+.39*cos(TAU*u+f*3)));
       stroke(a,b,view,w,w*.81,water,ice,.82*g);
       stroke(a,b,view,w*.37,w*.21,snow,butter,g);
       if(j===4||j===7||j===10){
         c.copy(b).addScaledVector(x,side*h*.31).addScaledVector(y,.264*h);
         stroke(b,c,view,w*.93,0,ice,snow,g,.39*g);
       }
       a.copy(b);
     }
   }
 }
 function shot(arm,p,dt,master){
   if(arm.ray!==ray){
     ray=arm.ray;
     if(!ray){elapsed=1;return}
     elapsed=0;
     if(arms.gun.visible)muzzle.copy(arms.pin);else muzzle.set(p.x,p.y+1.28,p.z);
     const socket=master&&Number.isInteger(ray.socket);
     if(socket)master.lens(ray.socket,end);
     else if(ray.envelope&&master?.mail?.root.visible)master.mail.center(end);
     else end.copy(ray);
     direction.subVectors(end,muzzle).normalize();
     if(ray.clear&&!socket&&!ray.envelope&&!ray.crown)end.addScaledVector(direction,-Math.min(.44,muzzle.distanceTo(end)*.32));
   }
   if(!ray||elapsed>.32)return;
   const f=elapsed/.32,g=1-ramp(f,0,.54);
   const round=ray.blocked||ray.wind?ice:ray.quick?snow:butter;
   if(g>.001){
     if(!low){
       // Narrow painted core surrounded by a translucent afterimage.
       tip.lerpVectors(muzzle,end,ramp(f,0,.39)*.86);
       stroke(tip,end,view,.077*g,.026,fire,gold,.56*g,.86*g);
       stroke(tip,end,view,.026*g,.01,snow,snow,g,g);
       a.copy(muzzle).addScaledVector(direction,.81*g);
       stroke(muzzle,a,view,.123*g,0,gold,snow,g,.91*g);
       flare(muzzle,(ray.quick||ray.wind?.76:.55)*g,ray.quick||ray.wind?water:fire,g,.19);
       if(ray.wind)vanes(g,f);
       if(ray.quick){
         // Two split streamers for the live round, wrapping the gold trace.
         for(const side of [-1,1]){
           a.copy(tip);
           for(let i=1;i<=18;i++){
             const u=i/18,phi=TAU*u+f*3,r=side*.126*g*sin(PI*u);
             b.lerpVectors(tip,end,u).addScaledVector(x,r*cos(phi)).addScaledVector(y,r*sin(phi));
             stroke(a,b,view,.022*g,.022*g,ice,ice,.93*g);
             a.copy(b);
           }
         }
       }
     }
     flare(end,(low?.17:.49)*g,round,g,-.52);
   }
   if(!low){
     const w=1-ramp(f,0,.94);
     arc(muzzle,x,y,.075+.28*f,.016*w,-.9,TAU,fire,.79*w,17);
     sparks(muzzle,.59,f,8,snow,gold,.32);
     sparks(end,1.12,f,ray.blocked?15:11,round,ray.blocked?water:fire,arm.rounds);
     if(ray.blocked){
       a.copy(end).addScaledVector(x,.66*f).addScaledVector(y,.63*f).addScaledVector(view,f*.51);
       stroke(end,a,view,.019,.002,water,ice,w,0);
     }
   }
   elapsed+=dt;
 }
 // Two counter-rotating filigree bands. Inward motes become outward petals
 // on release. The centre is the held Blender assembly or the actual projectile.
 function gathering(arm){
   const f=clamp(arm.age/BLOOM),k=ramp(f,.04,.93);
   if(k<.002)return;
   const o=arms.stem,turn=low?0:arm.age;
   const r=.148+.438*k,full=arm.rank===2;
   stroke(arms.hand,o,view,.013,.13*k,petal,rose,.76,0);
   ellipse(arms.hand,x,y,.19,.19,rose,.75);
   ellipse(o,x,y,r*1.68,r*1.68,plum,.53*k);
   ellipse(o,x,y,r*1.31,r*1.31,rose,.3+.28*f);
   arc(o,x,y,r,.012,-turn,TAU,plum,.81*f,48);
   for(let i=0;i<6;i++){
     const w=i*PI/3,phi=w-turn;
     arc(o,x,y,r,.012,phi+.027,.927,full?butter:petal,.94*f,8);
     arc(o,x,y,r*1.13,.018,w+turn*.97,.741,rose,.96*f,9,true);
     rad(a,o,x,y,r,phi);
     chip(a,x,y,r*.112,r*.064,phi,full?snow:rose,1,full?gold:violet);
     if(full){
       rad(b,o,x,y,r*1.16,w+turn*.97-.11);
       flare(b,.086,butter,.93,w+turn*.97);
     }
   }
   if(low)return;
   for(let i=0;i<20;i++){
     const g=(arm.age*(1.25+.39*sin(i*7))+i*.618)%1;
     const theta=turn*.75+i*2.3999+1.18*g,s=sin(PI*g);
     const radius=r*(.53+1.45*(1-g));
     rad(a,o,x,y,radius,theta);a.addScaledVector(view,r*.45*sin(i*4.59));
     rad(b,o,x,y,radius+.11,theta-.18);b.addScaledVector(view,r*.45*sin(i*4.59));
     stroke(b,a,view,0,.018*s,plum,petal,0,s);
     chip(a,x,y,.058*s,.024*s,theta,petal,s,rose);
   }
 }
 function petalTail(s){
   const tip=flightFraction(s),length=Math.min(tip,.71);
   if(tip<.015)return;
   for(const side of [-1,1]){
     let w=0;
     for(let i=0;i<=18;i++){
       const u=i/18,f=tip-length*(1-u),k=sin(PI*u)*Math.min(1,length*4);
       const theta=f*7.4+side*1.19;
       flightPoint(s,f,b);
       b.addScaledVector(x,.366*k*cos(theta)).addScaledVector(y,.342*k*sin(theta));
       if(i){
         stroke(a,b,view,w,.048*k,plum,side>0?ice:petal,.85*u,.9*u);
         if(i%4===0)chip(b,x,y,.128*k,.052*k,theta+PI*.64,side>0?ice:rose,.94,petal);
       }
       w=.048*k;a.copy(b);
     }
   }
 }
 function trail(spell,s,t){
   const {rank}=s;
   if(!spell?.visible||!rank)return;
   const o=spell.position,r=.43+.143*rank,spin=low?0:t*8;
   ellipse(o,x,y,r*1.51,r*1.51,violet,.54);
   if(s.wind&&!low)petalTail(s);
   if(low)return;
   for(let i=0;i<6;i++){
     const u=spin+i*PI/3;
     rad(a,o,x,y,r,u);
     chip(a,x,y,.118,.046,u+PI/2,rose,.98,petal);
     arc(o,x,y,r,.014,u,.82,i%2?rose:butter,1,8,true);
   }
 }
 function bloom(){
   const {rank,linked}=burst;
   const speed=low?1.55:1;
   const f=age*speed/(rank===2?.84:.58);
   if(f>1)return;
   const ease=1-(1-f)**3,fade=1-ramp(f,.13,.97),reach=.5+.29*rank;
   const r=reach*(.2+1.76*ease);
   ellipse(bang,x,y,r*1.16,r*1.16,violet,.38*fade);
   if(low)return;
   if(rank){
     // A crown of glass folding up from the floor, light edge on the inside.
     for(let i=0;i<12;i++){
       const u=TAU*i/12+.26*f,odd=i%2===0;
       const len=(odd?1.18:.91)*reach*ease;
       rad(base,foot,east,north,.18+r*.37,u);base.y+=.32*f;
       rad(tip,foot,east,north,.28+r*(odd?.93:1.23),u+.08*f);
       tip.y+=len*(odd?1.94:.92)-.46*f*f;
       rad(a,foot,east,north,.19+r*.67,u-.094);a.y+=len*.69;
       rad(b,foot,east,north,.19+r*.68,u+.094);b.y+=len*.71;
       c.lerpVectors(base,tip,.64).addScaledVector(up,.16*len);
       v(base,plum,.05*fade);v(a,violet,.61*fade);v(tip,petal,fade);v(c,rose,.73*fade);
       v(base,plum,0);v(c,rose,.62*fade);v(tip,petal,fade);v(b,plum,.48*fade);
       stroke(a,tip,view,.021*fade,.004,snow,linked?butter:petal,.4*fade,fade);
       if(odd)chip(tip,x,y,.118*fade,.056*fade,1.1,snow,fade,rose);
     }
     for(let i=0;i<3;i++)
       arc(bang,x,y,r*(1.18+.22*f),.031*fade,TAU*i/3-f*1.18,1.63,i===0?butter:rose,fade,18,true);
   }
   sparks(bang,1.9*reach,f,24,petal,violet,3.7);
 }
 const dive=divePaint({stroke,ellipse,chip,arc,x,y,view,ice,water,butter,snow});
 const sectors=fencingPaint({v,arc,chip,stroke,ellipse,flare,x,y,view,butter,ice,gold,water,snow,violet,rose});
 const edge=bladeTrail({v,stroke,flare,view,snow,water,ice,gold,butter,rose,violet});
 const special=finisher({v,stroke,arc,chip,ellipse,flare,x,y,view,snow,butter,gold,water,ice,violet,rose,petal});
 function impact(dt){
   if(!burst)return;
   const f=age/.56,alpha=1-ramp(f,0,.94);
   if(burst.art==='spell')bloom();
   if(burst.art==='sword'){
     if(burst.dive)dive.snowFan(f,low);
     const strong=burst.heavy||burst.timed;
     sparks(bang,strong?1.84:1.08,f,strong?18:9,burst.timed?butter:ice,strong?gold:water,.21);
     if(!low&&strong){
       arc(bang,x,y,.32+(1-alpha)*.93,.024*alpha,.2+f,TAU*.7,ice,alpha,27,true);
       ellipse(bang,x,y,.77,.71,water,.36*alpha);
     }
   }
   if(burst.linked&&alpha>0){
     const r=.4+(1-(1-f)**3)*1.71;
     if(!low){
       for(let i=0;i<3;i++){
         const u=i*TAU/3-.9*f+PI*.5;
         arc(bang,x,y,r,.034*alpha,u+.03,1.21,gold,alpha,16,true);
         rad(a,bang,x,y,r,u);
         flare(a,.23*alpha,butter,alpha,u);
       }
       sparks(bang,2.26,f,19,snow,gold,.75);
     }
     ellipse(bang,x,y,.86,.78,gold,.72*alpha);
   }
   age+=dt;if(age>.87)burst=null;
 }
 // The footprint previews the actual axis-aligned snow wall. A single
 // moving ridge marks the placement without hiding the incoming lane.
 function wallGuide(site,t,h){
   if(!site)return;
   const lift=low?.29:.26+.067*sin(t*6);
   for(const side of [-1,1]){
     for(const sign of [-1,1]){
       a.set(site.x+1.34*side,h+.079,site.z+.44*sign);
       b.copy(a);b.x-=.5*side;
       stroke(a,b,view,.034,.01,snow,ice,.98,.66);
       b.copy(a);b.z-=.44*sign;
       stroke(a,b,view,.029,.026,ice,water,.93,.57);
       if(sign===1){
         b.copy(a);b.y+=lift;
         stroke(a,b,view,.043,.018,water,ice,.87,.71);
         chip(b,x,y,.113,.042,PI/2,snow,.96,ice);
       }
     }
   }
   a.set(site.x,h+.067,site.z);
   ellipse(a,east,north,1.47,.533,water,.95);
   for(let i=-3;i<=3;i++){
     a.set(site.x+i*.33,h+.073,site.z+.31);
     b.copy(a);b.y+=lift*(1-.18*Math.abs(i));b.z-=.17;
     stroke(a,b,view,.113,.001,water,snow,.32,.93);
   }
 }
 const origin=V();
 // A short, unlinked burst stays at the face of the obstruction. It does
 // not flash the enemy, replenish energy or consume a mark.
 const stopAt=V();
 function stop(point){
   if(!point)return;
   const f=clamp(1-point.time/.29),k=1-f;
   stopAt.set(point.x,point.y,point.z).addScaledVector(view,.07);
   const spell=point.art==='spell',tint=spell?violet:steel;
   const hue=spell?petal:butter;
   flare(stopAt,.18+.29*k,hue,k,.14);
   arc(stopAt,x,y,.08+.47*f,k*.047,0,TAU,tint,.79*k,24);
   if(!low)sparks(stopAt,.78,f,7,hue,tint,.41);
 }
 let frostAge=2,heading=0;
 const glacier=C(0x278fdf);
 function fracture(e){
   heading=e.face;
   origin.set(e.x,e.y,e.z);
   frostAge=0;
 }
 function shatter(dt){
   if(frostAge>=1)return;
   const f=frostAge,tail=1-ramp(f,.47,.91);
   const dx=sin(heading),dz=cos(heading);
   a.copy(origin);a.x+=dx*.82;a.y+=1.41;a.z+=dz*.82;
   const pulse=1-ramp(f,0,.36);
   ellipse(a,x,y,1.75,1.49,ice,pulse*.87);
   if(pulse>.01){
     arc(a,x,y,.39+1.84*(1-pulse),.073*pulse,-.52,TAU,snow,pulse*.86,38);
     flare(a,1.73*pulse,ice,pulse,.21);
   }
   // Ice flies off the plates and lands in an arc, with a short bounce.
   const n=low?9:34;
   for(let i=0;i<n;i++){
     const spin=2.39996*i;
     const u=sin(spin),v=cos(spin),roll=sin(4.711*i+.58);
     const tall=1.41+Math.abs(v)*1.37;
     const push=low?.4:1;
     const across=u*(1.03+f*push*(2.14+1.17*sin(i*7.81)));
     const along=.74+v*(.81+f*push*2.53);
     const velocity=push*(2.08+1.9*roll);
     const landing=(velocity+Math.sqrt(velocity*velocity+29.4*tall))/14.7;
     const step=Math.max(0,f-landing);
     const h=f<landing?tall+velocity*f-7.35*f*f:Math.max(0,step*(1.54-step*7.35));
     b.copy(origin);b.x+=dz*across+dx*along;b.z+=dz*along-dx*across;b.y+=.071+h;
     const r=(.093+.096*Math.abs(u)+.079*roll)*tail;
     const theta=spin+f*push*(3+roll*6);
     chip(b,x,y,r*1.57,r*.53,theta,glacier,tail,ice);
     chip(b,x,y,r*1.27,r*.24,theta,ice,.91*tail,snow);
     if(i%4===0)flare(b,.162*tail,ice,tail,theta);
   }
   frostAge+=dt*(f<.13?.74:1.21);
 }
 function reset(){burst=ray=null;split=2;edge.reset();special.reset();sectors.reset();elapsed=1;frostAge=2}
 return {
   reset,fracture,unleash:special.start,
   hit(e,p,art,combo){
     const gem=e.contact?.gem;
     if(gem?.shattered){split=0;shards.copy(gem)}
     if(art==='sword'&&combo>3)special.hit(e,combo);
     if(art!=='spell'&&art!=='sword')return;
     burst=e.contact;age=0;
     if(burst.dive)dive.stamp(p);
     foot.set(e.x,e.y+.05,e.z);
     bang.set(e.x,heartHeight(e),e.z);direction.set(p.x-e.x,0,p.z-e.z).normalize();
     bang.addScaledVector(direction,e.tern?.79:e.boss?.84:.47);
     if(gem){bang.copy(gem);foot.copy(gem);foot.y-=.64}
   },
   frame(state,p,t,dt,active,spell,floor,master,anchor){
     if(!active){reset();finish();return}
     low=quiet.matches;
     x.set(1,0,0).applyQuaternion(camera.quaternion);
     y.set(0,1,0).applyQuaternion(camera.quaternion);
     view.set(0,0,1).applyQuaternion(camera.quaternion);
     const arm=state.arm;
     if(state.hp&&(state.trial||state.foe?.id===2&&state.foe.mode==='wind'))wallGuide(state.wallSite,t,state.foe.y);
     shatter(dt);
     if(master?.meet(arms.blade,state.foe?.tern?state.foe.clash:0,bang)){
       flare(bang,low?.206:.417,butter,1,-.14);
     }
     master?.mail?.fly(state.foe,master,arms,t,low);
     sectors.draw(state.foe,master,t,dt,low);
     shot(arm,p,dt,master);reload(arm);stop(state.barrier);
     if(state.hp){
       sight(arm,state.foe,t,p,anchor);
       atlas(state.foe,p,t,dt);
       if(arms.flower.visible&&!state.shot)gathering(arm);
       if(state.shot?.art==='spell')trail(arms.from(state.shot)?arms.flower:spell,state.shot,t);
       special.draw(state,p,dt,floor,low);
       if(low)edge.reset();else{
         dive.ribbons(state.dive,state.angle);
         edge.draw(state,p,arms.blade,dt);
       }
     }
     impact(dt);
     finish();
   }
 };
}
