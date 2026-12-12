import * as THREE from 'three';

const varyings = 'varying vec3 vColumnNormal; varying vec3 vColumnEye; varying vec3 vColumnAxis;';
const viewFrame = `
  vColumnNormal=normalMatrix*normalize(vec3(position.x,0.,position.z));
  vColumnAxis=normalize((modelViewMatrix*vec4(0.,1.,0.,0.)).xyz);
  vColumnEye=-mvPosition.xyz;`;

// The apparent thickness of a round column tapers to zero at its edges.
// Projecting the eye ray onto its transverse plane also works uphill.
const profile = `
  vec3 crossView=vColumnEye-vColumnAxis*dot(vColumnEye,vColumnAxis);
  float chord=clamp(abs(dot(normalize(vColumnNormal),crossView))/max(.001,length(crossView)),0.,1.);
  float transverse2=1.-chord*chord;`;

export function shrineBeam(height) {
  return new THREE.ShaderMaterial({
    vertexColors:true, transparent:true, depthWrite:false, side:THREE.FrontSide,
    fog:false, uniforms:{uNearOpacity:{value:1}},
    vertexShader:`
      varying float vT; varying vec3 vC; ${varyings}
      void main(){
        vT=position.y/${height.toFixed(1)}+.5;
        vC=color;
        vec4 mvPosition=modelViewMatrix*vec4(position,1.);
        ${viewFrame}
        gl_Position=projectionMatrix*mvPosition;
      }`,
    fragmentShader:`
      varying float vT; varying vec3 vC; uniform float uNearOpacity; ${varyings}
      void main(){
        ${profile}
        float core=exp(-10.5*transverse2);
        float skirt=chord*chord*chord;
        float rise=smoothstep(0.,.034,vT)*pow(max(0.,1.-vT),1.55);
        float alpha=rise*(.50*core+.14*skirt)*uNearOpacity;
        gl_FragColor=vec4(mix(vC,vec3(.94,1.,.93),core*.105),alpha);
      }`,
  });
}

export function featherShrineHalo(material) {
  material.side=THREE.FrontSide;
  material.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\n'+varyings+'\nvarying float vHaloHeight;')
      .replace('#include <project_vertex>','#include <project_vertex>\n'+viewFrame+'\nvHaloHeight=uv.y;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\n'+varyings+'\nvarying float vHaloHeight;')
      .replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
        ${profile}
        diffuseColor.a*=chord*chord*chord*smoothstep(0.,.22,vHaloHeight)*(1.-smoothstep(.24,.99,vHaloHeight));`);
  };
}

export function featherShrinePool(material) {
  material.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vPoolUv;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvPoolUv=uv*2.-1.;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vPoolUv;')
      .replace('#include <alphatest_fragment>','#include <alphatest_fragment>\ndiffuseColor.a*=1.-smoothstep(.16,1.,length(vPoolUv));');
  };
}
