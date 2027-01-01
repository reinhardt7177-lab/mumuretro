import * as T from 'three';
import { GLTFLoader } from './RoomModelLoader.js';
import {installGallery,homeView,causeway} from './shrineGallery.js';
import {detail} from './artDirection.js';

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
  balance:0xffeec7, shadow:0x445898, sift:0xffdb97,
  water:0xbfedff, fire:0xf88a60, strata:0xcbbadc
};

export function dressVista(room,scene){
  if(!scene)return;
  const id=room.spec.id;
  const parts=['Range','Vale','Court'].map(part=>scene.getObjectByName(id+'_'+part));
  if(!parts.every(o=>o?.geometry?.attributes.color&&o.geometry.attributes.uv))return;
  const passage={value:new T.Vector3()};
  if(id==='shadow')room.mood.passage=passage;
  const mat=new T.ShaderMaterial({
    name:'Valley light',side:T.DoubleSide,vertexColors:true,
    userData:{separateInstances:true},
    uniforms:{passage,uDetail:detail,mist:{value:new T.Color(skies[id])},flow:room.mood.flow,dusk:{value:room.mood.dusk}},
    vertexShader:`
    uniform float flow,uDetail;
    varying vec3 N,P,tint,local;
    varying float finish;
    void main(){
      mat4 world=modelMatrix;
      #ifdef USE_INSTANCING
        world=modelMatrix*instanceMatrix;
      #endif
      local=position;
      N=mat3(world)*normal;
      tint=color.rgb;
      finish=uv.x;
      if(finish>9.5&&finish<10.5&&uDetail>9.5){
        // Turn the blade, its spars and its normals as one rigid assembly.
        float angle=flow*.314+world[3].x*.23+world[3].z*.16;
        mat2 wheel=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
        vec3 heading=normal;
        local.xy=wheel*local.xy;heading.xy=wheel*heading.xy;
        N=mat3(world)*heading;
      }
      P=(world*vec4(local,1.)).xyz;
      if(finish>6.5&&finish<7.5&&uDetail>9.5){
        float sweep=sin(flow*1.17+P.z*.69+P.x*.57);
        P.x+=.042*sweep;P.z+=.024*sweep;
      }
      gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
    }`,
    fragmentShader:`
    uniform vec3 mist;
    uniform float flow,dusk,uDetail;
    varying vec3 N,P,tint,local;
    varying float finish;
    ${homeView}
    ${causeway}
    void main(){
      vec3 V=normalize(cameraPosition-P);
      vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.);
      vec3 L=normalize(vec3(-.78,.83,.33));
      float d=distance(cameraPosition,P);
      if(d<2.3&&smoothstep(.82,2.3,d)<fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))))discard;
      float wide=clamp(dot(n,L)*.59+.51,0.,1.);
      vec3 shade=mix(vec3(.35,.42,.65),vec3(1.32,1.11,.89),wide);
      vec3 c=tint*shade*mix(1.,.72,dusk);
      if(finish>10.5){
        float openWay=crossed(P.z);
        float rim=1.-clamp(abs(dot(n,V)),0.,1.);
        vec3 bloom=mix(tint,vec3(1.12,.615,.194)*(.29+.73*tint.b),openWay);
        c=bloom*(.85+wide*.28+.084*sin(flow*1.47+P.z))+.095*rim*rim;
      }else if(finish>9.5){
        c=tint*(vec3(.57,.49,.46)+vec3(.69,.68,.61)*abs(dot(n,L)));
      }else if(finish>8.5){
        c=moonstone(local.xz,P.z,V,uDetail);
      }else if(finish>7.5){
        c=coast(local.xy,flow,V);
      }else if(finish>6.5){
        c=tint*(.75+wide*.31)+tint*.19*pow(max(0.,1.-abs(dot(n,V))),2.);
      }else if(finish>5.5){
        // Ribbons move down the lip, then disappear under the indigo cloud layer.
        float x=local.x+.016*sin(local.y*3.4+flow*2.6+local.x*7.);
        float drift=(local.y-local.z)*2.13+flow*4.85;
        float thread=sin(33.*x+.23*sin(drift)+1.07*cos(14.*x));
        float run=.5+.5*cos(drift+thread*3.18+31.*x+sin(x*57.));
        float foam=smoothstep(.62,.998,run)*(.5+.5*thread);
        float white=1.-smoothstep(.01,.41,abs(local.z-3.35));
        c=tint*(.49+.18*thread+.18*run)+vec3(.54,.86,1.)*(foam*.43+white*.47);
        c*=.37+.58*smoothstep(-8.,.1,local.y);
      }else if(finish>4.5){
        // Folded leaves catch cool moonlight above a dark, patchy under-canopy.
        vec2 leaf=vec2(local.x+.47*local.z,local.z+.78*local.y);
        float branch=.5+.5*sin(leaf.x*12.+2.5*sin(leaf.y*8.7+1.6*sin(leaf.x*16.)));
        float speckle=.5+.5*sin(leaf.y*49.+3.*cos(leaf.x*27.+leaf.y*11.));
        float nearLeaf=(1.-smoothstep(13.,24.,d))*step(1.5,uDetail);
        float fold=nearLeaf*(.27*branch+.23*speckle-.235);
        float edge=1.-clamp(abs(dot(n,V)),0.,1.);
        c=tint*(.55+.36*wide+fold)+.11*tint*max(0.,dot(n,-L));
        c+=vec3(.023,.035,.074)*edge*edge*(.28+branch);
        c+=vec3(.041,.084,.107)*smoothstep(.80,.98,branch*speckle)*nearLeaf;
      }else if(finish>3.5){
        c=tint*(1.25+.12*sin(flow*1.39+P.z*.43))+.23*pow(max(0.,1.-abs(dot(n,V))),3.);
      }else if(finish>2.5){
        float fall=P.y*1.7+flow*3.7+sin(P.x*35.);
        c=tint*(1.04+.45*pow(max(0.,cos(fall)),6.));
      }else if(finish>1.5){
        c=tint*(1.17+.09*sin(flow*1.45+P.x*.64));
      }else if(finish>.5){
        float polish=step(4.5,uDetail);
        float rim=1.-clamp(abs(dot(n,V)),0.,1.);
        float glint=pow(max(0.,dot(n,normalize(L+V))),39.);
        float wax=.57+.13*sin(P.x*3.08+P.y*6.75+P.z*4.1);
        c+=tint*mix(.12,.038,dusk)+polish*vec3(.65,.50,.32)*glint;
        c+=polish*(wax*.28*rim*rim*rim*vec3(.92,.68,.32)+.13*max(0.,n.y)*tint);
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
      vec3 fog=mist;
      if(dusk>.08&&dusk<.46){
        // Warm high sandstone and cool shade beneath the floating shelves.
        float gully=1.-smoothstep(-11.,1.,P.y);
        float dust=smoothstep(6.,44.,d);
        fog=mix(mist,mix(vec3(.42,.211,.151),vec3(.265,.152,.361),smoothstep(.2,.39,dusk)),gully);
        aerial=mix(.079*clamp((d-10.)/20.,0.,1.),aerial,.32+.68*dust);
        low=gully*.72*dust;
      }
      if(dusk>.98){
        float depth=1.-smoothstep(-11.,-1.3,P.y+1.18*sin(P.x*.6+P.z*.24));
        float level=uDetail>3.5?.22*sin(P.z*.46+flow*.21)+.21*cos(P.x*.59-flow*.145):0.;
        fog=mix(mist,vec3(.035,.197,.315),depth);
        fog=mix(fog,vec3(.213,.141,.399),smoothstep(3.,20.,P.y));
        aerial=.13*smoothstep(8.,23.,d)+.34*smoothstep(20.,43.,d)+.5*smoothstep(23.,78.,d);
        float cool=smoothstep(15.,33.,d);
        c*=mix(vec3(1.),vec3(.53,.62,.8),cool*.87);
        low=smoothstep(-.55,1.03,depth+.34*level)*.77*smoothstep(6.,29.,d);
        c+=vec3(.016,.07,.10)*depth*(1.-smoothstep(4.,16.,-P.y));
      }
      gl_FragColor=vec4(mix(c,fog,max(aerial,low)),1.);
      #include <colorspace_fragment>
    }`
  });
  for(const mesh of parts){
    mesh.material=mat;
    mesh.userData.landscapeSurface=true;
    // These inaccessible backgrounds must never intercept puzzle interaction rays.
    mesh.raycast=()=>{};
  }
  const detailModels=installGallery(room,scene,mat);
  for(const o of room.shrineCraft?.children??[])if(/^Horizon/.test(o.name))o.visible=false;
  room.scene.add(scene);
  room.vista=scene;
  return detailModels;
}
