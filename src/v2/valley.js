import * as T from 'three';
import {palette,texture,V,noise} from './paint.js';
import {grass,road,smooth,clamp} from './ground.js';
import {meadow as windField} from './meadow.js';
const {abs,sin,cos}=Math;
// 풀밭과 흙길이 섞이는 땅의 재질. dirt 속성이 1인 곳은 흙이다.
export function turf(art,u,v){
 const meadow=texture('meadow.png');meadow.repeat.set(u,v);meadow.anisotropy=4;
 const mat=new T.MeshLambertMaterial({vertexColors:true,map:meadow});
 mat.onBeforeCompile=s=>{
   s.vertexShader='attribute float dirt; varying float pathMix;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npathMix=dirt;');
   s.fragmentShader='varying float pathMix;\n'+s.fragmentShader.replace('#include <map_fragment>',
     'vec3 tex=texture2D(map,vMapUv).rgb; diffuseColor.rgb*=mix(tex,vec3(.68+tex.g*.5),pathMix);');
 };
 art?.surface(mat,'meadow');
 return mat;
}
export function tiles(scene,terrain,mat,cols,rows,cw,ch){
 const pos=terrain.attributes.position;
 // Shared grid and normals keep shadow edges continuous across patch borders.
 // Each patch has its own bounds so slopes behind the camera can be skipped.
 const cell=V(),grid=terrain.index.array;
 for(let row=0;row<rows;row+=ch)for(let col=0;col<cols;col+=cw){
   const patch=new T.BufferGeometry(),bounds=new T.Box3(),triangles=[];
   for(const [key,attribute] of Object.entries(terrain.attributes))patch.setAttribute(key,attribute);
   for(let j=row;j<=row+ch;j++){
     for(let i=col;i<=col+cw;i++)bounds.expandByPoint(cell.fromBufferAttribute(pos,j*(cols+1)+i));
     if(j<row+ch){
       const first=(j*cols+col)*6;
       triangles.push(...grid.subarray(first,first+cw*6));
     }
   }
   patch.setIndex(triangles);patch.boundingSphere=bounds.getBoundingSphere(new T.Sphere());
   const floor=new T.Mesh(patch,mat);floor.receiveShadow=true;scene.add(floor);
 }
}
export function valley(scene,blocks,art){
 const woods=art?.grove(scene);
 const random=noise(1357);
 const skyTex=texture('horizon.png');
 // 남쪽에서 각도가 한 바퀴 돌아 만나는 자리에 밉맵이 세로 점선을 남긴다.
 skyTex.generateMipmaps=false;skyTex.minFilter=T.LinearFilter;
 const sky=new T.Mesh(new T.SphereGeometry(390,60,36),new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,uniforms:{panorama:{value:skyTex},twilight:{value:0}},
   vertexShader:`varying vec3 ray;
    void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`uniform sampler2D panorama;uniform float twilight;varying vec3 ray;
   void main(){
    vec3 d=normalize(ray);
    vec2 uv=vec2(.5+atan(d.x,-d.z)*.63662,clamp(.11+asin(d.y)*1.42,.002,.997));
    vec3 col=texture2D(panorama,uv).rgb;
     vec3 day=mix(vec3(.64,.86,.93),col,smoothstep(-.09,.14,d.y)*.86);
     float rays=max(0.,dot(d,normalize(vec3(-.55,.47,-1.))));
     day=day*vec3(.83,.945,1.04)+vec3(1.,.76,.39)*(.26*pow(rays,23.)+.51*pow(rays,160.));
     gl_FragColor=vec4(mix(day,day*vec3(.24,.14,.49)+vec3(.12,.025,.095),twilight),1.);
    #include <colorspace_fragment>
   }`
 }));
 sky.renderOrder=100;scene.add(sky);
 const terrain=new T.PlaneGeometry(150,190,250,320);
 terrain.rotateX(-Math.PI/2);terrain.translate(0,0,32);
 const pos=terrain.attributes.position,colors=[],dirt=[];
 const green=new T.Color(0xadc5a4),sand=new T.Color(0xe6ac61),rock=new T.Color(0x9c9076);
 for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),z=pos.getZ(i),y=grass(x,z);
   pos.setY(i,y);
   const path=smooth(1.96,1.16,road(x,z)+.22*sin(z*2.7+x*2)+random()*.42-.2);
   const shore=smooth(1.1,.4,y);
   dirt.push(Math.max(path,shore));
   const c=green.clone().multiplyScalar(.9+.13*sin(x*.52+z*.35)+.11*cos(z*.53-x*.14))
      .lerp(sand,path).lerp(rock,shore*.66).multiplyScalar(.83+random()*.26);
   colors.push(c.r,c.g,c.b);
 }
 terrain.computeVertexNormals();
 terrain.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 terrain.setAttribute('dirt',new T.Float32BufferAttribute(dirt,1));
 const mat=turf(art,13,16);
 tiles(scene,terrain,mat,250,320,50,64);
 // Bake soft root shadows into the existing ground grid, including trees
 // outside the moving shadow map. The triangles follow the slope exactly.
 const groundTint=terrain.attributes.color;
 function shadeRoot(x,z,r){
   const col=(x+75)*250/150,row=(z+63)*320/190,k=Math.ceil(1.7*r);
   for(let j=Math.max(0,Math.floor(row)-k);j<=Math.min(320,row+k);j++)
    for(let i=Math.max(0,Math.floor(col)-k);i<=Math.min(250,col+k);i++){
     const a=j*251+i;
     const dark=.54*smooth(r,0,Math.hypot(pos.getX(a)-x,pos.getZ(a)-z));
     groundTint.setXYZ(a,groundTint.getX(a)*(1-dark),groundTint.getY(a)*(1-.78*dark),groundTint.getZ(a)*(1-.35*dark));
    }
 }
 const {put,beam,finish}=palette(scene);
 // Limestone ledges, upright firs and broad deciduous crowns.
 function tree(x,y,z,s,evergreen){
   shadeRoot(x,z,2.65*s);
   if(woods){
     woods.add(evergreen?1:0,x,y,z,6.55*s,Math.abs(x)<36&&z>12&&z<96);
     // Preserve the original tree and collision sequence, including the
     // seven crown widths and the six satellite branch positions.
     if(!evergreen)for(let i=0;i<19;i++)random();
   }else put('peak',0x65422c,x,y+1.64*s,z,.48*s,3.6*s,.48*s);
   if(!woods&&evergreen){
    for(let i=0;i<4;i++){
     const w=s*(3.1-i*.52);
     put('cone',[0x1c5645,0x24654a,0x3f8050,0x65904a][i],x,y+s*(2.22+i*.86),z,w,s*(2.5-i*.12),w,0,i*.6);
    }
   }else if(!woods){
    for(let i=0;i<7;i++){
     const a=i*2.4,r=i===0?0:(.92+random()*.6)*s;
     const tx=x+cos(a)*r,tz=z+sin(a)*r,ty=y+(i===0?5:3.4+random())*s;
     if(i%2)beam(0x684938,V(x,y+1.54*s,z),V(tx,ty,tz),.17*s);
     const w=(2+random()*1.6)*s;
     put('crown',[0xb1c442,0x739633,0x82ab3b,0x699432,0x458643,0x589433,0x97b340][i],tx,ty,tz,w,w*.77,w,0,a,.2);
    }
   }
   if(x>=-36&&x<=39&&z>=-17&&z<101)blocks.push({x,z,w:.43*s,d:.43*s,h:y+4*s});
 }
 for(let i=0;i<520;i++){
  const x=random()*134-67,z=random()*163-49,y=grass(x,z);
  if(y<.92||road(x,z)<4 || (abs(x)<8&&z>=40) || (abs(x)<22&&z<9) || (z<42&&z>7&&abs(x-25)<4))continue;
  if(abs(x)<15 && z<60 || x>=27 && x<=39 && z>=4 && z<=13)continue;
  tree(x,y-.31,z,.72+random()*.95,random()<.43);
 }
 if(woods){
   for(const [x,z,h] of [[-7.9,83,7.4],[-6.6,77,5.9],[-10,72,8.4],[7.4,82,7.1],
     [8.4,71,6.3],[-8,62,6],[10,56,7.8],[-8.2,52,6.5],[-10,48,7]]){
     if(road(x,z)>3.6){
       const y=grass(x,z)-.12;
       shadeRoot(x,z,2.9);woods.add(0,x,y,z,h,true);blocks.push({x,z,w:.46,d:.46,h:y+h*.58});
     }
   }
   woods.finish();
 }
 for(let i=0;i<940;i++){
   const x=random()*117-58,z=random()*115-14,y=grass(x,z);
   if(road(x,z)<2.2||y<-.86||z<12&&x<24||abs(x-25)<3&&z<43||abs(x)<6&&z>85)continue;
   const w=.24+random()**3*(road(x,z)>3.4?2.4:.62);
   const shrub=y>.61&&random()<.56;
   if(w>.68)shadeRoot(x,z,w*.89);
   put(shrub?'crown':w<.6?'rock':'boulder',shrub?(random()<.5?0x819b36:0x507d3a):(random()<.45?0xbdb396:0x9d967f),
    x,y-.06,z,w,w*.72,w*.77,random()*.5,random()*6);
   if(w>1.25&&!shrub)blocks.push({x,z,w:w*.66,d:w*.6,h:y+w*.4});
 }
 finish();
 sky.userData.windField=windField(scene);
 // Scatter the flowers independently of the moving grass.
 for(let i=0;i<4400;i++){
   const x=random()*70-32,z=40+random()*51,y=grass(x,z);
   if(road(x,z)<1.86||y<.7||z>85&&abs(x)<5)continue;
   const flower=random()<.18&&sin(x*1.1+z*.6)>.11;
   if(flower){
     put('blade',0x769030,x,y+.18,z,.022,.4,.022);
     put('bud',[0xffc32d,0xfff4d9,0xff8551,0xffdf42,0xfffaf0][i%5],x,y+.39,z,.18,.126,.18);
   }
 }
 for(let i=0;i<850;i++){
  const z=49+random()*36,x=(random()-.5)*4;
  if(road(x,z)<1.65)put('bud',i%3?0xf1d297:0xaf8752,x,grass(x,z)+.01,z,.1+random()*.1,.04,.11);
 }
 // Groups of wild daisies at the launch point and along the fork.
 for(let i=0;i<210;i++){
   const x=(2.25+random()*4.7)*(i%2?-1:1),z=(i%3?47:79)+random()*7;
   if(road(x,z)<1.88)continue;
   const y=grass(x,z),h=.21+random()*.4;
   put('blade',0x597524,x,y+h*.39,z,.034,h*1.38,.03);
   for(let k=0;k<5;k++){
     const a=k*1.257;
     put('bud',i%3?0xfff7cf:0xffac10,x+cos(a)*.078,y+h+sin(a)*.054,z-sin(a)*.055,.109,.076,.114,.5,a);
   }
   put('bud',0xf88711,x,y+h+.021,z+.032,.109,.08,.11);
 }
 art?.scatter(7,put,grass);
 finish(false);
 return sky;
}

export function lake(scene,renderer,camera,art,twilight={value:0}){
 // The water reflects the stilt houses and boat, not the whole landscape.
 // Reproject the last small texture between updates to keep the shore stable.
 const map=new T.WebGLRenderTarget(428,256,{depthBuffer:true});
 // 화면과 같은 색 형식으로 그린다. 다르면 마을의 모든 재료가 반사 때마다 셰이더 설정을 다시 만든다.
 map.isXRRenderTarget=true;map.texture.colorSpace=T.SRGBColorSpace;
 const mirror=new T.PerspectiveCamera(),dir=V(0,0,0),vp=new T.Matrix4();
 mirror.layers.set(3);mirror.up.set(0,-1,0);
 let stamp=-1;
 const sea=new T.PlaneGeometry(500,500);sea.rotateX(-Math.PI/2);
 const clock={value:0},swimmer={value:new T.Vector4()};
 const water=new T.Mesh(sea,new T.ShaderMaterial({
  defines:art?{HAS_SWELL:1}:{},
  uniforms:{time:clock,swimmer,twilight,mirrorVP:{value:vp},reflection:{value:map.texture},swell:{value:art?.swell}},vertexShader:`
   varying vec3 vWorld;
   void main(){ vWorld=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader:`
   varying vec3 vWorld;uniform float twilight;uniform float time;uniform mat4 mirrorVP;uniform sampler2D reflection;
   uniform sampler2D swell;
   uniform vec4 swimmer;
   float rand(vec2 p){return fract(sin(dot(p, vec2(34.17, 83.59)))*14712.19);}
   float noise(vec2 p){
     vec2 f=fract(p); f=f*f*(3.-2.*f); vec2 a=floor(p);
     return mix(mix(rand(a),rand(a+vec2(1.,0.)),f.x),mix(rand(a+vec2(0.,1.)),rand(a+1.),f.x),f.y);
   }
   void main(){
     vec2 p=vWorld.xz;float t=time*.51;
     float nd=length(cameraPosition-vWorld);
     #ifdef HAS_SWELL
     vec4 swellA=texture2D(swell,p*.092+vec2(.038,-.069)*t);
     vec4 swellB=texture2D(swell,mat2(.208,.073,-.073,.208)*p+vec2(-.047,.117)*t);
     vec2 slope=mix(swellA.rg,swellB.rg,.39)-.5;
     float shine=.5+slope.y;
     float tide=.5+slope.x;
     #else
     float shine=noise(p*vec2(1.8,9.)+vec2(t,-t*1.7));
     float tide=noise(p*vec2(.78,3.)+vec2(-t,t));
     #endif
     float w=shine*.6+tide*.4;
     vec3 color=mix(vec3(.003,.075,.153),vec3(.039,.527,.388),.13+.54*noise(.08*p)+.34*tide);
     float dist=length(max(abs(p-vec2(0.,-6.))-vec2(20.,11.),0.));
     color*=.44+.56*smoothstep(0.,4.,dist+.87*w);
     vec4 clip=mirrorVP*vec4(vWorld,1.);
     vec2 uv=.5+.5*clip.xy/max(clip.w,.001);
     float edge=1.-clamp(cameraPosition.y/max(nd,.01),0.,1.);
     uv+=vec2(tide-.5,shine-.5)*vec2(.017,.04)*(1.-.75*smoothstep(14.,75.,nd));
     color=mix(color,vec3(.32,.65,.85),.54*pow(edge,4.));
     if(clip.w>0.&&all(lessThan(abs(uv-.5),vec2(.499)))){
       vec4 m=texture2D(reflection,uv);
       m.rgb=mix(m.rgb/12.92,pow((m.rgb+.055)/1.055,vec3(2.4)),step(.04045,m.rgb));
       color=mix(color,m.rgb*vec3(.76,.9,.94)+vec3(0.,.045,.054),(.39+.39*edge)*m.a);
     }
     #ifdef HAS_SWELL
     float lines=swellB.b*swellA.b;
     float glitter=smoothstep(.254,.354,slope.y+.47*slope.x)*(.42+.58*swellB.a);
     color+=vec3(1.,.93,.69)*(glitter+.39*lines)*(1.-smoothstep(16.,63.,nd));
     color+=vec3(.02,.087,.091)*(swellA.b+swellB.b);
     #else
     color+=smoothstep(.76,.96,w)*vec3(1.1,1.05,.9)*(1.-smoothstep(50.,100.,nd));
     #endif
     color+=vec3(.065,.11,.12)*smoothstep(.55,.74,w);
     vec2 offset=p-swimmer.xy;
     if(dot(swimmer.zw,swimmer.zw)>.5 && dot(offset,offset)<10.){
       vec2 axis=normalize(swimmer.zw);
       float speed=clamp(length(swimmer.zw)-1.,0.,1.);
       float back=-dot(offset,axis);
       float side=abs(dot(offset,vec2(axis.y,-axis.x)));
       float d=length(offset)+.048*(w-.5);
       float rings=pow(max(0.,cos(15.*d-5.5*time)),6.)*(1.-smoothstep(.28,1.46,d));
       float foam=abs(side-.33-.27*back+.11*(w-.5));
       float wake=(1.-smoothstep(.018,.14,foam))*smoothstep(-.42,.25,back)*(1.-smoothstep(.4,2.8,back));
       color=mix(color,vec3(.72,1.,.97),(.51*rings+.81*speed*wake)*(.52+.45*tide));
     }
     color=mix(color,vec3(.6,.86,.94),smoothstep(56.,178.,nd));
     // 밤에는 하늘과 같은 보랏빛으로 가라앉는다.
     gl_FragColor=vec4(mix(color,color*vec3(.24,.17,.49)+vec3(.05,.02,.07),twilight),1.);
     #include <colorspace_fragment>
   }`
 }));
 scene.add(water);
 return (t,onHill,p,light)=>{
   clock.value=t;
   if(p?.swim){
     const strength=1+Math.min(1,Math.hypot(p.vx,p.vz)/4);
     swimmer.value.set(p.x,p.z,Math.sin(p.face)*strength,Math.cos(p.face)*strength);
   }else swimmer.value.setScalar(0);
   if(t-stamp<(onHill?.19:light?.16:.06))return;
   stamp=t;
   mirror.position.copy(camera.position);mirror.position.y*=-1;
   camera.getWorldDirection(dir);dir.y*=-1;
   mirror.lookAt(dir.add(mirror.position));
   mirror.projectionMatrix.copy(camera.projectionMatrix);
   mirror.updateMatrixWorld();
   vp.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
   const bg=scene.background,auto=renderer.shadowMap.autoUpdate,alpha=renderer.getClearAlpha();
   scene.background=null;renderer.setClearAlpha(0);renderer.shadowMap.autoUpdate=false;
   try{
     renderer.setRenderTarget(map);renderer.render(scene,mirror);
   }finally{
     renderer.setRenderTarget(null);renderer.setClearAlpha(alpha);
     scene.background=bg;renderer.shadowMap.autoUpdate=auto;
   }
 };
}
