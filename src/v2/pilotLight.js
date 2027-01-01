import {detail} from './artDirection.js';
import * as T from 'three';
import {lightActor} from './weaponLight.js';

// The traveller crosses seven scenes without changing clothes or bones.
// Reflected colour on the shaded side keeps navy sleeves readable under
// moonlight. One shared uniform avoids lights or extra character passes.
const places={
  field:[.99,.86,.51,.2],
  coast:[.96,.74,.43,.14],ice:[.69,.95,1.,.19],sail:[1.,.79,.42,.23],
  shadow:[.46,.81,1.,.52],fire:[1.,.49,.21,.31],water:[.53,.98,.94,.25],
  balance:[1.,.81,.45,.22],sift:[1.,.83,.54,.22],strata:[1.,.73,.4,.25]
};
export function pilotLight(avatar){
 const rim={value:new T.Vector4(...places.coast)},seen=new Set();
 avatar.traverse(o=>{
   if(!o.isSkinnedMesh)return;
   for(const material of [].concat(o.material)){
     if(seen.has(material)||!material.isMeshStandardMaterial)continue;
     seen.add(material);
     const compile=material.onBeforeCompile,key=material.customProgramCacheKey();
     material.customProgramCacheKey=()=>key+'-pilot-edge';
     material.onBeforeCompile=function(shader,renderer){
       compile.call(this,shader,renderer);
       shader.uniforms.skyEdge=rim;shader.uniforms.surfaceGrade=detail;
       shader.fragmentShader='uniform vec4 skyEdge;uniform float surfaceGrade;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
         {
           float slope=1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);
           float facing=smoothstep(-.42,.91,dot(normal,vec3(-.67,.71,.09)));
           float velvet=smoothstep(.29,.94,slope);
           float shade=1.-smoothstep(.014,.29,dot(outgoingLight,vec3(.21,.72,.07)));
           vec3 reflected=diffuseColor.rgb*(.43+.57*skyEdge.rgb);
           outgoingLight+=skyEdge.w*(skyEdge.rgb*(.24+.76*facing)*velvet
             +shade*(.54*reflected+skyEdge.rgb*(.023+.054*facing)));
           if(surfaceGrade>=4.){
             float seam=smoothstep(.54,.87,slope)*(.32+.68*facing);
             outgoingLight+=skyEdge.rgb*seam*(.039+.066*shade);
             outgoingLight+=diffuseColor.rgb*shade*vec3(.035,.07,.114);
           }
         }
         #include <opaque_fragment>
       `);
     };
   }
 });
 lightActor(avatar);
 let last;
 return place=>{
   if(last===place)return;
   last=place;rim.value.fromArray(places[place]??places.coast);
 };
}
