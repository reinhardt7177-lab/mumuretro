import * as T from 'three';
import {planes} from './highlands.js';

export function sunbreak(town,art){
 if(!art)return;
 const seen=new Set(),{shaders,wind,pigment}=art;
 town.traverse(o=>{
   const m=o.material;
   if(!m?.isMeshLambertMaterial||seen.has(m)||o.isSkinnedMesh)return;
   seen.add(m);
   const prepare=m.onBeforeCompile,key=m.customProgramCacheKey();
   m.customProgramCacheKey=()=>key+'-sunbreak';
   m.onBeforeCompile=function(shader,renderer){
     prepare.call(this,shader,renderer);
     shader.uniforms.passingSky={value:pigment};
     shader.uniforms.sunTime=wind;
     shader.vertexShader='varying vec3 dayPoint;\n'+shader.vertexShader.replace(
       '#include <logdepthbuf_vertex>',shaders['light-position']);
     shader.fragmentShader='varying vec3 dayPoint;uniform sampler2D passingSky;uniform float sunTime;\n'+
       shader.fragmentShader.replace('#include <opaque_fragment>',shaders['light-paint']);
   };
 });
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   uniforms:{sky:{value:pigment},clock:wind},
   vertexShader:shaders['shaft.vert'],fragmentShader:shaders['shaft.frag']});
 planes(town,art,6,'구름 사이 햇살',mat,.47).renderOrder=2;
}
