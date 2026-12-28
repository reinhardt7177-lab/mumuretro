// Blender encodes the finish in U. All hardware shares one vertex-colour
// draw, including the two lenses. No screen copy, environment map or tick.
export function navigatorGoggles(body){
  const gear=body.getObjectByName('MarinerHardware');
  if(!gear?.geometry.attributes.uv)return;
  const mat=gear.material;
  mat.defines={...mat.defines,USE_UV:''};
  mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        float lensMask=step(.76,vUv.x);
        float brassMask=step(.25,vUv.x)-lensMask;
        roughnessFactor=.75-.41*brassMask-.49*lensMask;
        diffuseColor.rgb*=mix(vec3(1.),vec3(.38,.51,.57),lensMask);
      `)
      .replace('#include <metalnessmap_fragment>',`
        #include <metalnessmap_fragment>
        metalnessFactor=.04+.39*brassMask+.06*lensMask;
      `)
      .replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        vec3 look=normalize(vViewPosition);
        vec3 ray=reflect(-look,normal);
        float fresnel=pow(1.-max(0.,min(1.,dot(look,normal))),3.);
        float sky=smoothstep(.24,.91,ray.y);
        float halo=exp(-14.*pow(abs(ray.y-.58),2.))*smoothstep(-.65,.4,ray.x);
        vec3 sheen=vec3(.024,.083,.11)*sky+vec3(.18,.30,.38)*fresnel;
        sheen+=vec3(.116,.127,.122)*halo;
        float flare=max(0.,dot(normal,normalize(vec3(-.19,.64,.76))));
        float stripe=ray.y-.2*ray.x-.72;
        sheen+=vec3(.86,.94,1.)*pow(flare,215.);
        sheen+=vec3(.23,.39,.46)*exp(-268.*stripe*stripe)*smoothstep(-.08,.48,-ray.x);
        float bevel=pow(max(0.,dot(normal,normalize(vec3(.32,.51,.8)))),24.);
        totalEmissiveRadiance+=lensMask*sheen+brassMask*(.048+bevel*.44)*vec3(1.,.59,.21);
      `);
  };
  mat.customProgramCacheKey=()=> 'navigator-brass-glass-v04';
}
