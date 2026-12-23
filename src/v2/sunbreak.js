import * as T from 'three';
import {planes} from './highlands.js';

// 구름 그늘이 땅 위를 지나가게 한다.
export function dapple(town,art){
 const seen=new Set(),{shaders,wind,pigment}=art;
 town.traverse(o=>{
   const m=o.material;
   // 나뭇잎 재질은 해안과 별들판이 함께 쓴다. 두 번 덧씌우면 셰이더가 깨진다.
   if(!m?.isMeshLambertMaterial||seen.has(m)||m.userData.dappled||o.isSkinnedMesh)return;
   seen.add(m);m.userData.dappled=true;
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
}
export function sunbreak(town,art){
 if(!art)return;
 dapple(town,art);
 const {shaders,wind,pigment}=art;
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   uniforms:{sky:{value:pigment},clock:wind},
   vertexShader:shaders['shaft.vert'],fragmentShader:shaders['shaft.frag']});
 planes(town,art,6,'구름 사이 햇살',mat,.47).renderOrder=2;
}
