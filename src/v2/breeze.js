import * as T from 'three';
import {clothNormals} from './clothNormals.js';

// The eyes span several UV islands. Use the bind-space surface for the
// lids and the original tilted atlas for the lips and brow.
function expressions(body){
 const mood={value:new T.Vector3()};
 const mat=body.material=body.material.clone();
 mat.customProgramCacheKey=()=>'navigator-breeze-v2';
 mat.onBeforeCompile=s=>{
   s.uniforms.mood=mood;
   s.vertexShader='varying vec3 restFace;\n'+s.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\nrestFace=position*1000.;');
   s.fragmentShader='varying vec3 restFace;uniform vec3 mood;\n'+s.fragmentShader.replace('#include <map_fragment>',`
     vec2 atlas=vMapUv*2048.;
     vec2 ex=vec2(.612,.791),ey=vec2(.791,-.612);
     float halfFace=sign(restFace.x);
     vec2 lid=restFace.xy-vec2(halfFace*40.-1.,1314.);
     float front=smoothstep(30.,44.,restFace.z)*(1.-smoothstep(81.,90.,restFace.z));
     float mask=(1.-smoothstep(.77,1.1,length(lid/vec2(26.,22.))))*front;
     float focus=mood.y,smile=mood.z;
     vec2 lip=atlas-vec2(976.,595.);
     vec2 mouth=vec2(dot(lip,ex),dot(lip,ey));
     float grin=smile*smoothstep(1.,16.,abs(mouth.x))*(1.-smoothstep(12.,24.,length(mouth)));
     float narrowing=focus*front*(1.-smoothstep(7.,17.,length(lid-vec2(0.,26.))));
     vec2 sampleUV=vMapUv-ey*(grin*3.1-narrowing*(3.-halfFace*lid.x*.19))/2048.;
     vec4 base=texture2D(map,sampleUV);
     float shut=mood.x;
     if(mask>.001 && shut>.01){
       float crease=-2.+.015*lid.x*lid.x+smile*(4.-.027*lid.x*lid.x);
       float line=1.-smoothstep(.56,1.9,abs(lid.y-crease));
       vec3 skin=mix(vec3(.53,.335,.258),vec3(.635,.432,.347),smoothstep(-15.,11.,-lid.y));
       skin=mix(skin,vec3(.055,.021,.013),line*(1.-smoothstep(12.,18.,abs(lid.x))));
       base.rgb=mix(base.rgb,skin,shut*min(1.,mask*1.4));
     }
     float cheek=1.-smoothstep(2.,17.,length(lid-vec2(halfFace*8.,-19.)));
     base.rgb+=vec3(.13,.018,.008)*front*cheek*(.34+.66*smile);
     diffuseColor*=base;
   `).replace('#include <emissivemap_fragment>','totalEmissiveRadiance*=base.rgb;')
     .replace('#include <opaque_fragment>',`
       float trim=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.);
       outgoingLight+=vec3(.39,.28,.15)*trim*max(.0,normal.y+.35);
       outgoingLight+=.115*base.rgb;
       #include <opaque_fragment>
     `);
 };
 return mood.value;
}

function ribbons(socket,silk){
 const geo=new T.BufferGeometry(),idx=[],uv=[];
 for(let k=0;k<2;k++)for(let i=0;i<=18;i++)for(let j=0;j<5;j++){
   const a=uv.length/2;
   uv.push(j/4,i/18);
   if(j<4&&i<18)idx.push(a,a+1,a+5,a+1,a+6,a+5);
 }
 const attr=new T.BufferAttribute(new Float32Array(uv.length/2*3),3).setUsage(T.DynamicDrawUsage);
 geo.setAttribute('position',attr);geo.setIndex(idx);
 const normals=new T.BufferAttribute(new Float32Array(attr.array.length),3).setUsage(T.DynamicDrawUsage);
 geo.setAttribute('normal',normals);
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 const mat=new T.MeshLambertMaterial({side:T.DoubleSide,color:0xdb371c,emissive:0x300801});
 mat.defines={USE_UV:''};
 mat.extensions={derivatives:true};
 mat.onBeforeCompile=s=>{
   s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
     // The same woven hem runs down both tails. Filter the narrow thread
     // and fold out the small stitches when a whole ribbon is a few pixels.
     float u=vUv.x;
     float v=vUv.y;
     float edge=abs(u-.5);
     float dx=clamp(.55*fwidth(u),.004,.3);
     float dy=clamp(.55*fwidth(v),.001,.18);
     float close=1.-smoothstep(.045,.12,dx);
     float fold=.8+.11*cos(10.4*u+2.5*v)+.065*sin(22.*u-3.*v);
     fold+=.1*smoothstep(.31,.44,edge)-.08*smoothstep(.45,.5,edge);
     diffuseColor.rgb*=fold*mix(.66,1.,smoothstep(.0,.27,v));
     float selvage=smoothstep(.432-dx,.432+dx,edge)*(1.-smoothstep(.479-dx,.479+dx,edge));
     float hem=1.-smoothstep(.009-dy,.009+dy,abs(v-.9));
     float dash=1.-smoothstep(.01-dx,.01+dx,abs(edge-.39));
     dash*=close*(1.-smoothstep(.003,.013,dy))*smoothstep(.1,.48,abs(fract(v*32.)-.5));
     vec2 q=vec2(edge,abs(v-.766)*4.4);
     float aa=clamp(dx+4.4*dy,.009,.22);
     float border=1.-smoothstep(.025-aa,.025+aa,abs(q.x+q.y-.278));
     float compass=min(q.x,q.y)+.29*max(q.x,q.y);
     float pin=1.-smoothstep(.055-aa*.5,.055+aa*.5,compass);
     vec3 thread=mix(vec3(.66,.29,.058),vec3(1.,.73,.285),fold);
     float stitches=max(dash*.62,max(selvage,hem));
     float rose=max(border,pin*close)*mix(.6,1.,close);
     diffuseColor.rgb=mix(diffuseColor.rgb,thread,clamp(max(stitches,rose),0.,1.));
   `);
 };
 const scarf=new T.Mesh(geo,mat);
 scarf.name='별돛 스카프';scarf.position.set(0,-.039,-.013);
 scarf.frustumCulled=false;scarf.castShadow=true;socket.add(scarf);
 let lift=0,turn=0,last=null,trimmed=false;
 return (p,dt,t,quiet)=>{
   // The original kit is loaded asynchronously. Preserve its brass clasp.
   if(!trimmed&&socket.getObjectByName('NavigatorClasp')){
     for(const child of socket.getObjectByName('NavigatorClasp').children)
       if(/Flax_thread|Oxide_silk_lining/.test(child.name))child.visible=false;
     trimmed=true;
   }
   const target=p.swim?0:p.gliding?1:Math.min(.94,Math.hypot(p.vx,p.vz)*.114);
   lift+=(target-lift)*(1-Math.exp(-dt*6));
   const delta=(last??p.face)-p.face;last=p.face;
   turn+=(T.MathUtils.clamp(Math.sin(delta)*4,-.7,.7)-turn)*(1-Math.exp(-dt*10));
   attr.array.set(silk(t,lift,turn,quiet?.06:.52+.42*lift));
   clothNormals(attr.array,geo.index.array,normals.array);
   attr.needsUpdate=normals.needsUpdate=true;
 };
}

export function breeze(actor,art){
 const body=actor.getObjectByName('Navigator_body')??actor.getObjectByProperty('isSkinnedMesh',true);
 if(!body?.material.map)return;
 const face=actor.userData.face,mood=face?null:expressions(body);
 const updateCloth=art&&ribbons(actor.getObjectByName('Cape clasp'),art.silk);
 actor.userData.breeze=(p,a,dt,t,quiet)=>{
   updateCloth?.(p,dt,t,quiet);
   if(face){face.step(p,a,dt,t,quiet);return}
   const phase=(t+1.13)%4.67;
   const closed=a.hurt>.17||!a.hp?1:1-T.MathUtils.smoothstep(Math.abs(phase-.13),.028,.105);
   const k=quiet&&p.portrait?1:1-Math.exp(-dt*7);
   mood.x=p.printing||quiet&&p.portrait?0:closed;
   mood.y+=((a.foe?1:0)-mood.y)*k;
   mood.z+=((a.foe||a.hurt?0:p.gliding?1:.71)-mood.z)*k;
 };
}
