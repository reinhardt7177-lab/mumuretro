import * as T from 'three';

// Paint in the original gores' UV coordinates. Apart from the narrow brass
// keel, port and starboard share each mark. Derivatives soften small lines
// when the entire wing is a few dozen pixels high in the distance.
function enamel(part){
 const m=part.material=part.material.clone();
 m.customProgramCacheKey=()=>'fairwind-gore-v1';
 if(m.map)m.map.anisotropy=4;
 m.onBeforeCompile=s=>{
   s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
     #include <map_fragment>
     {
       vec2 q=vec2(abs(2.*vMapUv.x-1.),vMapUv.y);
       float u=q.x, v=q.y;
       vec3 sky=vec3(.022,.214,.256),night=vec3(.011,.073,.116);
       vec3 sun=vec3(1.,.502,.083),linen=vec3(1.,.855,.556);
       vec3 poppy=vec3(.861,.134,.032);
       vec3 canvas=diffuseColor.rgb;
       vec3 paint=canvas;
       float line=clamp(fwidth(v)*.65,.009,.15);
       float crest=.21+.54*u*u;
       // Dark leading edge and gold selvedge.
       paint=mix(paint,mix(sky,night,smoothstep(.21,.98,u)),1.-smoothstep(crest-line,crest+line,v));
       paint=mix(paint,sun,1.-smoothstep(.008,.029+line,abs(v-crest)));
       float curl=.9-.46*u+.067*sin(7.2*u);
       float bend=smoothstep(.14,.48,u);
       float plume=(1.-smoothstep(.005,.06+line,abs(v-curl)-.12*bend))*smoothstep(.2,.55,u);
       paint=mix(paint,poppy,plume);
       paint=mix(paint,linen,plume*(1.-smoothstep(.008,.028+line,abs(v-curl+.038))));
       // Twin feather eyes and the two halves of the compass rose.
       float diamond=abs((u-.47)*1.3)+abs((v-.59)*.46);
       paint=mix(paint,night,1.-smoothstep(.066,.082,diamond));
       paint=mix(paint,sun,1.-smoothstep(.023,.045,diamond));
       vec2 centre=(q-vec2(0.,.707))*vec2(1.,.455);
       float r=length(centre);
       paint=mix(paint,night,1.-smoothstep(.216,.226,r));
       paint=mix(paint,sky,1.-smoothstep(.166,.204,r));
       paint=mix(paint,sun,1.-smoothstep(.008,.016+line*.3,abs(r-.185)));
       vec2 spoke=abs(centre);
       float star=max(spoke.x,spoke.y)+2.15*min(spoke.x,spoke.y);
       paint=mix(paint,mix(sun,linen,step(centre.y,0.)),1.-smoothstep(.151,.178,star));
       float hem=1.-smoothstep(.025,.045+line,1.-v);
       paint=mix(paint,mix(sun,night,step(.88,u)),hem);
       // Keep the printed warp and the shadows over the battens.
       float cloth=.84+.28*texture2D(map,vMapUv).g;
       diffuseColor.rgb=paint*cloth;
     }
   `);
 };
}

const canopy=wing=>wing.children.find(o=>o.isMesh&&o.name.startsWith('Windseed')&&o.material.map&&o.geometry.attributes.uv);
export async function primeSail(wing,clasp,renderer,camera,scene){
 const kit=new T.Group(),cloth=canopy(wing);
 if(cloth){
   enamel(cloth);
   renderer.initTexture(cloth.material.map);
 }
 kit.add(wing);
 if(clasp)kit.add(clasp);
 // Compile both the enamel and the metal fasteners against outdoor lights.
 // The meshes remain off scene until the asynchronous link has completed.
 await renderer.compileAsync(kit,camera,scene);
 kit.clear();
}

// Only the canvas, flexible ribs and their stays move. Rest positions are
// never changed on the original GLB. Use the very same mesh for shadows.
export function fairwind(wing){
 const mesh=[],tips=[new T.Vector3(),new T.Vector3()];
 let set=false,spread=0,settled=false;
 function rig(){
   if(!canopy(wing))return;
   for(const part of wing.children){
     if(!part.isMesh)continue;
     const rest=part.geometry.attributes.position;
     part.geometry=part.geometry.clone();
     const pos=part.geometry.attributes.position.setUsage(T.DynamicDrawUsage);
     const points=[];
     for(let i=0;i<rest.count;i++){
       const x=rest.getX(i),y=rest.getY(i),z=rest.getZ(i),arm=Math.max(0,Math.abs(x)-.55);
       if(y<1.42||!arm)continue;
       points.push(i,x,y,arm,Math.sign(x),Math.max(0,.35-z)*arm);
     }
     mesh.push([pos,new Float32Array(points)]);
     part.geometry.computeBoundingSphere();part.geometry.boundingSphere.radius+=.63;
   }
   set=true;
 }
 const fallback=()=>{
   for(let i=0;i<2;i++)tips[i].set((i?1:-1)*1.231,1.61,-.342);
   return tips;
 };
 return (open,clock,dt,lean,quiet)=>{
   if(!set)rig();
   if(!open){spread=0;return null}
   if(!set)return fallback();
   if(quiet&&settled)return tips;
   settled=quiet;
   spread=quiet?1:Math.min(1,spread+dt/.255);
   const pulse=1-spread;
   const fold=1.26*pulse*pulse-.116*Math.sin(Math.PI*spread)*Math.sin(4*spread);
   const tuck=Math.cos(fold)-1;
   const breeze=quiet?0:Math.sin(4.74*clock)*.052+.016*Math.sin(8.53*clock);
   const curl=quiet?0:.078*Math.sin(clock*6.7-.95);
   const rise=Math.sin(fold)+breeze;
   const bank=quiet?0:lean*.26;
   for(const [pos,data] of mesh){
     for(let j=0;j<data.length;j+=6){
       const i=data[j],arm=data[j+3],side=data[j+4];
       pos.setXY(i,data[j+1]+side*arm*tuck,data[j+2]+arm*(rise+side*bank)+data[j+5]*curl);
     }
     pos.needsUpdate=true;
   }
   for(let i=0;i<2;i++){
     const side=i?1:-1;
     tips[i].set(side*(1.231+.681*tuck),1.61+.681*(rise+side*bank+.692*curl),-.342);
   }
   return tips;
 };
}
