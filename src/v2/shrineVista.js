import * as T from 'three';
import { GLTFLoader } from './RoomModelLoader.js';

// Keep the original architecture if an optional scenery transfer fails.
export async function loadVista(name){
  try{
    const {scene}=await new GLTFLoader().loadAsync('assets/models/shrine-vistas/'+name+'.glb');
    return scene;
  }catch(e){
    console.warn('사당 주변 풍경을 불러오지 못했습니다',name,e.message);
    return null;
  }
}

export function gatehouse(scene,root,gate,blocks){
  const wings=scene?.getObjectByName(gate.id+'_Gate');
  if(!wings)return;
  const stone=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  // Fade the whole wing together when a neighbouring gate lies between
  // the camera and the avatar. Per-pixel depth alone strands the roof edge.
  stone.onBeforeCompile=s=>{
    const header='varying float glass,gateDepth;\n';
    s.vertexShader=header+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      glass=step(1.5,uv.x);
      gateDepth=-(modelViewMatrix*vec4(0.,2.,0.,1.)).z;
    `);
    s.fragmentShader=header+s.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      float depthToGate=min(1./gl_FragCoord.w,gateDepth);
      if(depthToGate<3.85){
        float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
        if(smoothstep(3.1,3.85,depthToGate)<=grain)discard;
      }
      totalEmissiveRadiance+=glass*diffuseColor.rgb*.81;
    `);
  };
  wings.material=stone;
  wings.receiveShadow=wings.castShadow=true;
  root.add(wings);
  if(gate.id==='water')return;
  for(const s of [-1,1]){
    // The flag and eave are overhead. Only the two solid lantern pedestals block travel.
    blocks.push({x:gate.x+s*2.94,z:gate.z-.04,w:1.57,d:1.46,h:root.position.y+3.8});
  }
}

// Keep distance colours consistent across an entire valley. The forecourt
// retains its brasswork even when the mountain silhouettes fade into haze.
const skies={
  balance:0xffeec7, shadow:0x8975b6, sift:0xffdb97,
  water:0xbfedff, fire:0xf88a60, strata:0xcbbadc
};
export function dressVista(room,scene){
  if(!scene)return;
  const id=room.spec.id;
  const parts=['Range','Vale','Court'].map(part=>scene.getObjectByName(id+'_'+part));
  if(!parts.every(o=>o?.geometry?.attributes.color&&o.geometry.attributes.uv))return;
  const mat=new T.ShaderMaterial({
    name:'Valley light',side:T.DoubleSide,vertexColors:true,
    uniforms:{mist:{value:new T.Color(skies[id])},flow:room.mood.flow,dusk:{value:room.mood.dusk}},
    vertexShader:`
    varying vec3 N,P,tint;
    varying float finish;
    void main(){
      N=mat3(modelMatrix)*normal;
      tint=color.rgb;
      finish=uv.x;
      P=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
    }`,
    fragmentShader:`
    uniform vec3 mist;
    uniform float flow,dusk;
    varying vec3 N,P,tint;
    varying float finish;
    void main(){
      vec3 V=normalize(cameraPosition-P);
      vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.);
      vec3 L=normalize(vec3(-.78,.83,.33));
      float d=distance(cameraPosition,P);
      if(d<2.3&&smoothstep(.82,2.3,d)<fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))))discard;
      float wide=clamp(dot(n,L)*.59+.51,0.,1.);
      vec3 shade=mix(vec3(.35,.42,.65),vec3(1.32,1.11,.89),wide);
      vec3 c=tint*shade*mix(1.,.72,dusk);
      if(finish>2.5){
        float fall=P.y*1.7+flow*3.7+sin(P.x*35.);
        c=tint*(1.04+.45*pow(max(0.,cos(fall)),6.));
      }else if(finish>1.5){
        c=tint*(1.17+.09*sin(flow*1.45+P.x*.64));
      }else if(finish>.5){
        c+=tint*.24+vec3(.59,.48,.33)*pow(max(dot(n,normalize(L+V)),0.),24.);
      }else{
        float seam=P.y*2.83+1.34*sin(P.x*.52)+sin(P.z*.72);
        float strata=sin(seam+.21*sin(seam*2.3+P.x*.7));
        float edge=1.-smoothstep(.08,.36,fwidth(seam));
        float sediment=.5+.5*sin(seam*4.7+.62*sin(P.z+P.x));
        float wash=.5+.5*sin(P.x*1.8+P.z*.74+1.2*cos(P.y*.83));
        float striation=smoothstep(.64,.89,strata);
        float lip=smoothstep(.91,.99,strata);
        float shelf=.86+.10*striation+.07*lip+.09*wash+edge*(sediment-.5)*.086;
        c*=mix(1.,shelf,(1.-abs(n.y))*smoothstep(11.,29.,d));
        c+=mist*.036*max(0.,n.y);
      }
      float aerial=smoothstep(7.,104.,d)*.79;
      float band=exp(-.075*abs(P.y-2.9+1.14*sin(.23*P.x)+.86*sin(.36*P.z)));
      aerial+=.22*band*smoothstep(14.,42.,d)*(1.-aerial);
      float low=.67*(1.-smoothstep(-17.,3.,P.y))*smoothstep(10.,40.,d);
      gl_FragColor=vec4(mix(c,mist,max(aerial,low)),1.);
      #include <colorspace_fragment>
    }`
  });
  for(const mesh of parts){
    mesh.material=mat;
    mesh.userData.landscapeSurface=true;
    // These inaccessible backgrounds must never intercept puzzle interaction rays.
    mesh.raycast=()=>{};
  }
  for(const o of room.shrineCraft?.children??[])if(/^Horizon/.test(o.name))o.visible=false;
  room.scene.add(scene);
  room.vista=scene;
}
