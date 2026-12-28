import * as T from 'three';
import {crownPoint} from './crown.js';

const {sin,cos}=Math;
const smooth=(x,a,b)=>T.MathUtils.smoothstep(x,a,b);

// At night the old direct sun is almost gone. The blue edge of the nap
// picks up skylight, while the saturated pigment stays dark in the fold.
function velvet(){
 const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 m.onBeforeCompile=s=>{
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
     float shoulder=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
     vec3 edge=vec3(.17,.165,.33)*shoulder*shoulder;
     outgoingLight=outgoingLight*.83+diffuseColor.rgb*.53+edge*(.25+diffuseColor.b);
     #include <opaque_fragment>
   `);
 };
 return m;
}

// Bend the perimeter, its veins and the gold jewellery together. Coordinates
// are in the original right wing; the left is mirrored by the object matrix.
function silk(clock){
 const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 m.onBeforeCompile=s=>{
   s.uniforms.flap=clock;
   s.vertexShader='uniform vec3 flap; varying vec3 veil;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     float distal=smoothstep(.25,3.79,position.x);
     float arc=flap.y-.81*position.x+.42*position.y;
     transformed.z+=distal*flap.z*(.41*sin(arc)+.069*sin(arc*2.));
     transformed.y+=distal*flap.z*(.092*cos(arc)-.076);
     veil=vec3(position.xy,flap.x);
   `);
   s.fragmentShader='varying vec3 veil;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
     float d=length(veil.xy*vec2(.97,1.3));
     float sky=smoothstep(.03,.46,diffuseColor.b-diffuseColor.r*.79);
     float lustre=.5+.5*cos(3.69*d-veil.z*1.89+sin(2.*veil.y));
     float grain=.5+.5*cos(81.*d+7.*sin(2.3*veil.x+4.*veil.y));
     float grazing=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
     vec3 pearl=mix(vec3(.066,.41,.57),vec3(.48,.108,.39),smoothstep(.35,1.72,-veil.y));
     vec3 wash=diffuseColor.rgb*(.60+.1*grain+.3*grazing)+outgoingLight*.76;
     wash+=sky*(.48*lustre*lustre*lustre+.25*grazing)*pearl;
     outgoingLight=wash;
     #include <opaque_fragment>
   `);
 };
 return m;
}

function aureole(){
 const lamp=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`varying vec2 xy;
     void main(){
       xy=position.xy*2.;
       vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);
       p.xy+=position.xy*2.64;
       p.z-=.104;
       gl_Position=projectionMatrix*p;
     }`,
   fragmentShader:`varying vec2 xy;
     void main(){
       float r=max(0.,1.-length(xy));
       gl_FragColor=vec4(1.,.53,.067,.75*r*r*r);
       #include <colorspace_fragment>
     }`
 }));
 lamp.frustumCulled=false;
 return lamp;
}

export function moonMoth(root,body,parts){
 const fur=velvet(),clock={value:new T.Vector3()},membrane=silk(clock);
 const gold=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
 const glass=[-1,1].map(()=>gold.clone()),glow=aureole();
 function piece(key,parent=body,material=fur,s=1,x=0,y=0,z=0){
   const part=new T.Mesh(parts['Lumi'+key],material);
   part.name='Lumi'+key+(s<0?'L':'');
   part.scale.x=s;part.position.set(s*x,y,z);
   part.castShadow=material===fur||material===membrane;
   parent.add(part);
   return part;
 }
 piece('Body');
 const head=piece('Head',body,fur,1,0,.238,.351);
 const collar=piece('Collar');
 const sides=[-1,1].map((s,i)=>{
   const lid=piece('Lid',head,gold,s,.368,.058,.855);
   const eye=piece('Eye',head,gold,s,.368,.058,.855);
   lid.rotation.y=eye.rotation.y=s*.275;
   const fern=piece('Fern',head,fur,s,.19,.811,.115);
   const foot=piece('Boot',body,fur,s,.34,-1.04,.193);
   const hand=piece('Paw',body,fur,s,.696,-.794,.798);
   const fore=piece('Fore',body,membrane,s,.34,-.39,-.221);
   const hind=piece('Hind',body,membrane,s,.34,-.382,-.30);
   const socket=piece('Socket',root,gold,s);
   const amber=piece('Amber',root,glass[i],s);
   amber.add(i?glow:glow.clone());
   return {s,eye,lid,fern,foot,hand,fore,hind,socket,amber};
 });
 let phase=0,clockwise=0;
 return (e,t,dt,waiting,lift,wind,beat,spread,power,recoil,open,quiet)=>{
   const calm=quiet?.27:1,dim=e.phase===2&&!waiting&&!e.calm?1:0;
   const sleepy=sin(t*2.44),pitch=1-lift;
   // Integrate phase to avoid a jump when the gale or the second phase starts.
   phase+=dt*(2.1+2.43*lift+1.3*dim+3.86*beat)*(quiet?.6:1);
   clockwise+=dt*(.8+1.7*beat+1.46*dim);
   const flex=calm*(.36+.64*lift+.28*beat);
   clock.value.set(clockwise,phase,flex);
   const hit=Math.min(.9,e.hurt*3.6);
   membrane.emissive.setRGB(.095*dim+.45*hit,.054*power,.012+.096*power+.038*dim);
   fur.emissive.setRGB(.57*hit+.013*dim,.265*hit,.14*hit);
   head.rotation.set(.039+.092*pitch-.14*open+.051*sleepy+.13*wind-.34*recoil,
     .081*sin(t*1.43)*calm,.032*cos(1.73*t)+.072*open);
   collar.scale.set(1+.032*sleepy,1-.038*sleepy,1+.034*beat);
   const blink=open>.94?1-smooth(Math.abs((t+1.82)%4-.25),.012,.115):1-smooth(open,.07,.81);
   for(let i=0;i<2;i++){
     const {s,eye,lid,fern,foot,hand,fore,hind,socket,amber}=sides[i];
     const reach=(1-.93*spread)*calm,k=sin(phase-.41);
     const stroke=.37*lift+.23*beat+.13;
     fore.rotation.set(-.05*beat,s*(.28+reach*(.49*wind+stroke*sin(phase))),
       s*(.34*spread+.085*cos(phase)*calm-.04*pitch-.09*beat),'ZXY');
     hind.rotation.set(.09*beat,s*(.392+reach*(.48*wind+stroke*k)),s*(.44*pitch+.17*spread+.073*k*flex),'ZXY');
     fern.rotation.z=s*(.05*sleepy+.081*cos(phase+.62*s)*flex+.19*recoil);
     fern.rotation.x=.063+flex*(.067*sin(phase-.71)+.16*beat);
     hand.position.y=-.79+.073*sleepy+.393*wind-.114*open+.13*beat;
     hand.position.x=s*(.696+.174*wind+.14*open+.13*(1-lift));
     hand.rotation.x=-.23-.17*sleepy-.31*beat;
     foot.rotation.x=.33*lift+.16*sin(phase+.34*s)*flex-.15*wind;
     foot.rotation.z=s*(.071+.13*pitch+.06*sleepy);
     eye.visible=blink<.97;eye.scale.y=Math.max(.01,1-blink);
     lid.visible=blink>.72;lid.scale.y=Math.max(.12,(blink-.72)/.28);
     amber.visible=socket.visible=waiting||e.air&&i<e.feathers;
     if(!amber.visible)continue;
     crownPoint(e,amber.position,i).sub(root.position);
     socket.position.copy(amber.position);
     socket.rotation.y=e.face;
     amber.rotation.y=e.face+calm*(.25*sin(t*2.31+.5*s)+hit*4);
     const facet=!waiting&&i===e.feathers-1?(e.facets||0):0;
     amber.material.color.setRGB(1.53,1.25+.19*facet,.93+.38*facet);
   }
 };
}
