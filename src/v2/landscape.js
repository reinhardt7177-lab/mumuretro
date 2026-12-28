import * as T from 'three';
import {patternBook} from './patterns.js';

// Motion owns mutable joint angles and interleaved glove buffers. A paused
// player and the inspection puppet must never advance the same instance.
function pilotMotion(api){
 return {
   motion:api.motion_held??api.motion,
   wrist:api.wrist,
   correction:new Float32Array(api.memory.buffer,api.wrist(0,0,1,0),4),
   joints:new Float32Array(api.memory.buffer,api.motion(0,0,5,0,0,0,0,0,0,0,0,0,0),40),
   glove(side){
     const data=new T.InterleavedBuffer(new Float32Array(api.memory.buffer,
       api.glove_vertices(side),api.glove_capacity()*9),9).setUsage(T.DynamicDrawUsage);
     const geo=new T.BufferGeometry();
     for(const [i,key] of ['position','normal','color'].entries())
       geo.setAttribute(key,new T.InterleavedBufferAttribute(data,3,3*i));
     geo.setIndex(new T.BufferAttribute(new Uint16Array(api.memory.buffer,
       api.glove_indices(side),api.glove_count(side)),1));
     let revision=api.glove_revision(side);
     return {geo,update(){
       const next=api.glove_revision(side);
       if(next!==revision){revision=next;data.needsUpdate=true}
     }};
   },
 };
}

// One WebAssembly instance serves both banks. Keep the old construction
// paths available on devices where the browser blocks WebAssembly.
export async function landscape(canopies){
 try{
   const response=await fetch(new URL('../../assets/v2/landscape.wasm',import.meta.url));
   if(!response.ok)throw Error(response.statusText);
   const {instance,module}=await WebAssembly.instantiate(await response.arrayBuffer());
   const api=instance.exports;
   const source=new TextDecoder().decode(new Uint8Array(api.memory.buffer,api.shaders(),api.shader_size()));
   const shaders=Object.fromEntries(source.split('\0').filter(Boolean).map(entry=>{
     const i=entry.indexOf('\n'),name=entry.slice(0,i),code=entry.slice(i+1);
     // 절벽과 폭포는 빛을 스스로 칠하므로, 밤빛도 셰이더 안에서 하늘과 같은 색으로 내린다.
     return [name,/^(range|ice|falls|mist|spray)\.frag/.test(name)?'uniform float nightfall;\n'+code.replace('#include <colorspace_fragment>',
       'gl_FragColor.rgb=mix(gl_FragColor.rgb,gl_FragColor.rgb*vec3(.27,.23,.5)+vec3(.012,.006,.03),nightfall);\n#include <colorspace_fragment>'):code];
   }));
   const camera=new Float32Array(api.memory.buffer,api.overlook(0,0,0,1,0,0),4);
   function overlook(...args){api.overlook(...args);return camera}
   function grid(cols,rows){
     const ptr=api.grid(cols,rows);
     if(!ptr)throw RangeError('Invalid surface grid');
     return new T.BufferAttribute(new Uint16Array(api.memory.buffer,ptr,cols*rows*6).slice(),1);
   }
   function batch(id){
     const count=api.scenery(id);
     if(!count)throw RangeError('Missing native geometry');
     return new T.InterleavedBuffer(new Float32Array(api.memory.buffer,api.vertices(),count*6).slice(),6);
   }
   function geometry(id,attribute='color'){
     const g=new T.BufferGeometry(),data=batch(id);
     g.setAttribute('position',new T.InterleavedBufferAttribute(data,3,0));
     g.setAttribute(attribute,new T.InterleavedBufferAttribute(data,attribute==='uv'?2:3,3));
     return g;
   }
   function scatter(id,put,ground){
     const shapes=['rock','blade','bud','peak','cone'];
     const commands=batch(id).array;
     for(let i=0;i<commands.length;i+=12){
       const [type,tint,rotation,x,y,z,w,h,d]=commands.subarray(i,i+9);
       put(shapes[type],tint,x,y+(ground?.(x,z)??0),z,w,h,d,0,rotation);
     }
   }
   const pigment=new T.DataTexture(new Uint8Array(api.memory.buffer,api.pigment(),256*256*4).slice(),256,256);
   pigment.wrapS=pigment.wrapT=T.RepeatWrapping;pigment.generateMipmaps=true;
   pigment.minFilter=T.LinearMipmapLinearFilter;pigment.magFilter=T.LinearFilter;pigment.needsUpdate=true;
   function ridge(layer,cols,rows){
     const ptr=api.ridge(layer,cols,rows);
     if(!ptr)throw RangeError('Invalid mountain grid');
     return new Float32Array(api.memory.buffer,ptr,(cols+1)*(rows+1)*3).slice();
   }
   const swell=new T.DataTexture(new Uint8Array(api.memory.buffer,api.ripples(),256*256*4).slice(),256,256);
   swell.wrapS=swell.wrapT=T.RepeatWrapping;swell.generateMipmaps=true;
   swell.minFilter=T.LinearMipmapLinearFilter;swell.needsUpdate=true;
   const cloth=new Float32Array(api.memory.buffer,api.scarf(0,0,0,0),2*19*5*3);
   function silk(t,lift,turn,gust){api.scarf(t,lift,turn,gust);return cloth}
   const tex=new T.DataTexture(new Uint8Array(api.memory.buffer,api.surface(),256*256*4).slice(),256,256);
   tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=true;
   tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.anisotropy=4;tex.needsUpdate=true;
   const canopy=new T.TextureLoader().load('assets/textures/fieldwork-canopy-v01.png');
   canopy.colorSpace=T.SRGBColorSpace;
   const sprays=new T.MeshLambertMaterial({vertexColors:true,map:canopy,alphaTest:.33,alphaToCoverage:true,side:T.DoubleSide});
   const wind={value:0};
   // 숲속에서 카메라와 주인공 사이에 낀 잎을 점점이 비운다. 0이면 그대로 둔다.
   const veil={value:0};
   const leaves=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
   leaves.onBeforeCompile=shader=>{
     shader.uniforms.breeze=wind;shader.uniforms.veil=veil;shader.uniforms.flecks={value:tex};
     shader.fragmentShader='uniform float veil;uniform sampler2D flecks; varying vec4 bough;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
       float grain=fract(52.9829*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584))));
       if(1./gl_FragCoord.w<veil-1.8*grain)discard;
      `).replace('#include <color_fragment>',`
        #include <color_fragment>
        {
          vec2 p=bough.xz+vec2(.18,-.81)*bough.y;
          vec3 fleck=texture2D(flecks,p*.36).rgb;
          float leafWash=smoothstep(.36,.62,fleck.x+.15*fleck.y);
          float sun=clamp(leafWash*.74+fleck.z*.36,0.,1.);
          diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.73,.85,.99),vec3(1.32,1.16,.94),sun),bough.w);
        }
     `);
     shader.vertexShader='attribute float flex; uniform float breeze;varying vec4 bough;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
       #include <begin_vertex>
       float phase=dot(instanceMatrix[3].xz,vec2(.62,.31))+breeze*1.65;
        vec4 rooted=instanceMatrix*vec4(position,1.);
        bough=vec4(rooted.xyz,flex);
        float movement=.74*sin(phase)+.38*sin(phase*1.73+position.z*8.);
        float ripple=sin(phase*3.24+dot(rooted.xyz,vec3(.93,1.5,.66)));
        transformed.x+=flex*position.y*(.014*movement+.003*ripple);
        transformed.y+=flex*position.y*(.004*movement+.002*ripple);
     `);
   };
   sprays.onBeforeCompile=leaves.onBeforeCompile;
   const library=new Map(),orchard=await canopies;
   // Reuse the first game's 4x4 leaf atlas. Graft one spray at the tip of
   // each mature oak twig, sharing the wind phase with the solid canopy.
   // With sculpted boughs, place sprays on outward-facing vertices only.
   function sprayGeometry(g){
     const p=g.attributes.position,pos=[],colors=[],uv=[],idx=[];
     for(let i=0;i<p.count;i+=orchard?1:12){
       let d,tip;
       if(orchard){
         if(!g.attributes.flex.getX(i)||i%3===0)continue;
         tip=new T.Vector3().fromBufferAttribute(p,i);
         d=new T.Vector3().fromBufferAttribute(g.attributes.normal,i);
         if(d.x*tip.x+d.z*tip.z<.038||d.y<-.63)continue;
         d.y=.22+.64*d.y+.4*Math.sin(i*3.41);d.normalize();
       }else{
         while(i<p.count&&!g.attributes.flex.getX(i))i+=3;
         if(i+2>=p.count)break;
         tip=new T.Vector3().fromBufferAttribute(p,i+2);
         const base=new T.Vector3().fromBufferAttribute(p,i);
         d=tip.clone().sub(base).normalize();
       }
       const w=new T.Vector3(-d.z,0,d.x).normalize().multiplyScalar(orchard?.046:.071);
       if(orchard)w.applyAxisAngle(d,1.24*Math.cos(i*2.74));
       const k=pos.length/3,v=(k/4)%16;
       const c=g.attributes.color;
       for(const [u,t] of [[0,0],[1,0],[1,1],[0,1]]){
         const b=tip.clone().addScaledVector(d,orchard?t*.111-.038:t*.153-.057).addScaledVector(w,u*2-1);
         b.y+=t*(orchard?.011:.043);
         pos.push(b.x,b.y,b.z);
         colors.push(c.getX(i)*1.87,c.getY(i)*1.67,c.getZ(i)*1.78);
         uv.push((v%4+u)/4,(Math.floor(v/4)+t)/4);
       }
       idx.push(k,k+1,k+2,k+2,k+3,k);
     }
     const geo=new T.BufferGeometry();
     geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
     geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
     geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
     geo.setAttribute('flex',new T.BufferAttribute(new Float32Array(pos.length/3).fill(1),1));
     geo.setIndex(idx);geo.computeVertexNormals();return geo;
   }
   function model(kind,near){
     const key=kind*2+Number(near);
     if(orchard?.[key])return orchard[key];
     if(library.has(key))return library.get(key);
     const n=api.tree(kind,+near,1343+key*19);
     const verts=new Float32Array(api.memory.buffer,api.branches(),n*7);
     const geo=new T.BufferGeometry();
     const pos=new Float32Array(n*3),color=new Float32Array(n*3),flex=new Float32Array(n);
     for(let i=0;i<n;i++){
       for(let k=0;k<3;k++){
         pos[3*i+k]=verts[7*i+k];color[3*i+k]=verts[7*i+3+k];
       }
       flex[i]=verts[7*i+6];
     }
     geo.setAttribute('position',new T.BufferAttribute(pos,3));
     geo.setAttribute('color',new T.BufferAttribute(color,3));
     geo.setAttribute('flex',new T.BufferAttribute(flex,1));
     geo.computeVertexNormals();library.set(key,geo);return geo;
   }
   function grove(parent){
     const groups=new Map();
     let oakSprays;
     function add(kind,x,y,z,h,near){
       // Let both the eye and the sun cull whole stretches of each bank.
       // Reuse geometry across cells so the split never changes a tree's shape.
       const cell=[kind,+near,x<0,Math.floor((z+49)/(near?28:55))].join('/');
       if(!groups.has(cell))groups.set(cell,{geo:model(kind,near),items:[],near,kind});
       groups.get(cell).items.push({x,y,z,h});
     }
     function finish(){
       const obj=new T.Object3D();
       for(const {geo,items,near,kind} of groups.values()){
         const trees=new T.InstancedMesh(geo,leaves,items.length);
         trees.name=['참나무','전나무','설송'][kind]+(near?' · 근경':' · 원경');
         items.forEach(({x,y,z,h},i)=>{
           const a=x*167+z*81,w=h*(.91+.115*Math.sin(a));
           obj.position.set(x,y,z);obj.scale.set(w,h,w);obj.rotation.y=a;
           obj.updateMatrix();trees.setMatrixAt(i,obj.matrix);
           const v=.92+.09*Math.sin(a*3.3);
           trees.setColorAt(i,new T.Color(v*(1+.12*Math.cos(a)),v,v*(1+.11*Math.sin(a))));
         });
         trees.castShadow=near;trees.receiveShadow=true;
         parent.add(trees);
         if(near&&kind===0){
           oakSprays??=sprayGeometry(geo);
           const foliage=new T.InstancedMesh(oakSprays,sprays,items.length);
           foliage.instanceMatrix=trees.instanceMatrix;foliage.instanceColor=trees.instanceColor;
           foliage.receiveShadow=true;foliage.name='산들잎';parent.add(foliage);
         }
       }
       groups.clear();
     }
     return {add,finish};
   }
   function surface(material,kind){
     const prepare=material.onBeforeCompile;
     material.customProgramCacheKey=()=>kind+'-r1';
     material.onBeforeCompile=function(s,r){
       prepare.call(this,s,r);s.uniforms.strata={value:tex};
       s.vertexShader='varying vec3 region;\n'+s.vertexShader.replace('#include <project_vertex>',`
         #ifdef USE_INSTANCING
           region=(instanceMatrix*vec4(transformed,1.)).xyz;
         #else
           region=transformed;
         #endif
         #include <project_vertex>
       `);
       const blocks={
         snow:`vec4 a=texture2D(strata,region.xz*.094);
           vec4 b=texture2D(strata,region.zx*.43);
           diffuseColor.rgb*=vec3(.83,.89,.94)+vec3(.35,.25,.15)*(a.r+.63*b.b-.23);
           diffuseColor.rgb+=vec3(.9,.97,1.)*b.a*max(.0,sin(region.x*7.+region.z*5.+cameraPosition.z*1.6));`,
         meadow:`vec4 a=texture2D(strata,region.xz*.132);
           diffuseColor.rgb*=.66+.47*a.b+.18*texture2D(strata,region.zx*.024).r;
           diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.72,1.02,1.24),smoothstep(.39,.68,a.r)*.49);`,
         rock:`vec2 coord=vec2(region.x+.47*region.z,region.y+.26*region.z);
           vec4 a=texture2D(strata,coord*vec2(.066,.116));
           float edge=smoothstep(.56,.86,a.r);
           diffuseColor.rgb*=.67+.61*a.g+.13*texture2D(strata,coord*.3).b;
           diffuseColor.rgb+=edge*vec3(.06,.10,.12);`
       };
       s.fragmentShader='varying vec3 region;uniform sampler2D strata;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+blocks[kind]);
     };
     return material;
   }
   const effects={
     ...pilotMotion(api),
     patterns:patternBook(api),
     dashDistance:api.dash_distance,tempo:api.tempo,contact:api.contact,
     feedbackTick:api.feedback_tick,feedbackFrame:api.feedback_frame,recoil:api.recoil,
     sweep:api.sweep,
     frame:api.star_frame,
     pose:new Float32Array(api.memory.buffer,api.fx_pose(),9),
     stream:new Float32Array(api.memory.buffer,api.fx_vertices(),api.fx_capacity()*7)
   };
   const portraitMotion=()=>pilotMotion(new WebAssembly.Instance(module).exports);
   return {veil,grove,surface,swell,silk,ridge,pigment,wind,nightfall:{value:0},shaders,batch,geometry,grid,overlook,scatter,effects,portraitMotion,
     update(time){wind.value=time}};
 }catch(error){console.warn('기본 지형을 사용합니다.',error);return null}
}
