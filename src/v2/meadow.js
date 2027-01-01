import * as T from 'three';
import {noise} from './paint.js';
import {grass,road,paved} from './ground.js';
import {clearOfRelief} from './afterglow.js';

// Bundle a fan of blades around each root. All bending happens in world
// space after instancing, so neighbouring grasses lean in the same gust.
// plan은 해안이 아닌 땅의 풀밭이다. root(rand)가 [x,z]를 고르고 height·bare가 높이와 빈터를 정한다.
export function meadow(scene,plan=null){
 const rand=noise(21312),tip=[],colors=[],pos=[],indices=[];
 for(let i=0;i<7;i++){
   const a=i*2.4,r=.117*rand(),x=r*Math.sin(a),z=r*Math.cos(a);
   const w=.013+.024*rand(),h=.15+.22*rand(),dx=w*Math.cos(a),dz=-w*Math.sin(a);
   const n=tip.length;
   pos.push(x-dx,-.04,z-dz, x+dx,-.04,z+dz, x*1.37-dx*.64,h*.54,z*1.37-dz*.64,
            x*1.37+dx*.64,h*.54,z*1.37+dz*.64, x*2.29,h,z*2.29);
   tip.push(0,0,.34,.34,1);
   colors.push(.28,.4,.28,.28,.4,.28,.75,.85,.56,.75,.85,.56,1.54,1.38,.95);
   indices.push(n,n+1,n+2,n+2,n+1,n+3,n+2,n+3,n+4);
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geo.setAttribute('bend',new T.Float32BufferAttribute(tip,1));
 geo.setIndex(indices);geo.computeVertexNormals();
 const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,emissive:plan?.moon?0x101d32:0x151b03});
 const breeze={value:0},walker={value:new T.Vector3()};
 mat.onBeforeCompile=s=>{
   s.uniforms.gust=breeze;s.uniforms.walker=walker;
   s.vertexShader='attribute float bend;uniform float gust;uniform vec3 walker;\n'+s.vertexShader
    .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal=vec3(0.,1.,0.);')
    .replace('#include <project_vertex>',`
     vec4 root=instanceMatrix[3];
     vec3 gap=root.xyz-walker;
     float sway=sin(dot(root.xz,vec2(.62,.31))+gust*1.65);
     float strength=.078+.068*sway+.038*sin(root.z*3.2+root.x*1.2+gust*3.4);
     float tread=1.-smoothstep(.1,.69,length(gap));
     vec4 mvPosition=instanceMatrix*vec4(transformed,1.);
     mvPosition.xz+=bend*(vec2(strength,.032*sway)+gap.xz*tread*.83);
     mvPosition.y-=bend*(strength*.24+.143*tread);
     mvPosition=modelViewMatrix*mvPosition;
     gl_Position=projectionMatrix*mvPosition;`);
   s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',
    '#include <normal_fragment_begin>\nnormal*=faceDirection;');
 };
 const groups=new Map(),obj=new T.Object3D(),color=new T.Color();
 for(let i=0;i<(plan?.count??7800);i++){
   const [x,z]=plan?plan.root(rand):(u=>[(rand()-.5)*(i<4700?17:62),u])(40+rand()*47);
   const y=(plan?.height??grass)(x,z);
   if(plan?plan.bare(x,z,y):road(x,z)<1.83||y<.78||z>85&&Math.abs(x)<5)continue;
   const field=Math.sin(x*1.19+z*.44)*Math.cos(z*1.13-x*.4);
   if(field<-.29&&rand()<.73)continue;
   const k=plan?Math.floor(z/20)*100+Math.floor(x/20):Math.floor(z/12)*3+(x< -9?0:x>9?2:1);
   if(!groups.has(k))groups.set(k,[]);
   const scale=.58+rand()*.7+.23*field;
   obj.position.set(x,y-.014,z);obj.rotation.y=rand()*6.28;obj.scale.setScalar(scale);obj.updateMatrix();
   color.setHSL((plan?.moon?.456:.206)+field*.034+rand()*.04,.64+rand()*.19,.25+.118*rand());
   if(!plan&&(paved(x,z)||!clearOfRelief(x,z)))continue;
   groups.get(k).push([obj.matrix.clone(),color.clone()]);
 }
 for(const batch of groups.values()){
   const m=new T.InstancedMesh(geo,mat,batch.length);m.name='바람고개 풀밭';m.userData.bed=true;
   batch.forEach(([matrix,c],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,c)});
   m.receiveShadow=true;scene.add(m);
 }
 return (t,p)=>{breeze.value=t;walker.value.set(p.x,p.y,p.z)};
}
