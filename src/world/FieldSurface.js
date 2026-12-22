import * as THREE from 'three';
import { quality } from '../render/Quality.js';

const fieldInk = {value:null};
export async function loadFieldSurface() {
  try {
    const texture = await new THREE.TextureLoader().loadAsync('assets/textures/fieldwork-ground-v01.png');
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = 4;
    fieldInk.value=texture;
    updateStrength();
  } catch (error) {
    console.warn('[fieldwork] Using the base terrain colour:', error.message);
  }
}

const detailStrength={value:0};
function updateStrength() {
  detailStrength.value = fieldInk.value ? (({high:1,mid:1,low:.64,min:0})[quality.name] ?? 0) : 0;
}
updateStrength();
quality.onChange(updateStrength);

export function fieldSurfaceShader(shader) {
  shader.uniforms.uFieldInk = fieldInk;
  shader.uniforms.uFieldStrength = detailStrength;
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
    uniform sampler2D uFieldInk;
    uniform float uFieldStrength;
    vec3 fieldDetail(vec3 albedo, vec3 spot, float route, float exposed) {
      // A repeatable surface tile in planet coordinates gives the projected
      // marks the same physical size at the poles and the equator.
      float nearInk = 1.0 - smoothstep(.10,.53,length(fwidth(spot)));
      if (nearInk*uFieldStrength < .001) return albedo;
      vec3 normal = normalize(spot);
      vec3 axis = pow(abs(normal),vec3(5.));
      axis /= dot(axis,vec3(1.));
      vec3 uv = spot*.305;
      vec3 ink = texture2D(uFieldInk,uv.yz).rgb*axis.x
        + texture2D(uFieldInk,uv.zx).rgb*axis.y
        + texture2D(uFieldInk,uv.xy).rgb*axis.z - vec3(.502);
      float margin = smoothstep(.05,.94,clamp(route+ink.r*.69,0.,1.));
      vec3 grass = albedo*(1.+ink.r*.54+ink.b*.63);
      grass *= vec3(1.025,.965,.925);
      vec3 earth = albedo*vec3(.955,.962,1.04)*(1.+ink.r*.78+ink.g*.94);
      earth += max(ink.g,0.)*vec3(.052,.062,.069);
      vec3 paint = mix(grass,earth,margin);
      paint += (margin-route)*vec3(.22,-.028,-.018);
      if (exposed > 0.) {
        float height=length(spot);
        float bedding=sin(height*17.+dot(spot,vec3(.31,-.17,.23))+ink.r*3.);
        float layer=smoothstep(.50,.93,bedding);
        vec3 stone=albedo*vec3(1.065,1.008,.951)*(1.+ink.r*.61+ink.g*.54-.095*layer);
        paint=mix(paint,stone,exposed);
      }
      return mix(albedo,max(vec3(0.),paint),nearInk*uFieldStrength);
    }`);
  return 'diffuseColor.rgb=fieldDetail(diffuseColor.rgb,vMeadowPosition,fieldSample.a,rockFinish.a);';
}
