import {detail,load} from './artDirection.js';
import * as T from 'three';
import {palette,texture,V,noise} from './paint.js';
import {grass,road,smooth,clamp,paved} from './ground.js';
import {meadow as windField} from './meadow.js';
import {grassBed} from './grassBed.js';
import {border} from './wildflowers.js';
import {bushes} from './shore.js';
import {receiveGlow} from './weaponLight.js';
const {abs,sin,cos}=Math;
// Both meadows share the travelling player. Shade the actual triangles,
// including steep grades where a flat shadow decal can float or disappear.
const footsteps={value:new T.Vector4(0,0,0,0)};
const cloudTime={value:0};
export function groundShade(p,visible,time=0){
 cloudTime.value=time;
 footsteps.value.set(p.x,p.y,p.z,visible&&!p.swim?1:0);
}
// 풀밭과 흙길이 섞이는 땅의 재질. dirt 속성이 1인 곳은 흙이다.
export function turf(art,u,v){
 const meadow=texture('meadow.png');meadow.repeat.set(u,v);meadow.anisotropy=4;
 const mat=new T.MeshLambertMaterial({vertexColors:true,map:meadow});
 mat.onBeforeCompile=s=>{
   s.uniforms.walker=footsteps;s.uniforms.cloudTime=cloudTime;s.uniforms.artLevel=detail;
   s.vertexShader='attribute float dirt; varying vec4 soil;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsoil=vec4(position,dirt);');
   s.fragmentShader='varying vec4 soil; uniform vec4 walker; uniform float cloudTime,artLevel;\n'+s.fragmentShader.replace('#include <map_fragment>',`
     vec3 tex=texture2D(map,vMapUv).rgb;
     diffuseColor.rgb*=mix(tex,vec3(.68+tex.g*.5),soil.w);
     if(artLevel>=2.){
       float grit=texture2D(map,vMapUv*4.17+soil.zx*.039).g;
       float lip=4.*soil.w*(1.-soil.w);
       float closeUp=1.-smoothstep(12.,35.,distance(soil.xyz,cameraPosition));
       diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.79,.78,.75),vec3(1.13,1.1,1.01),smoothstep(.15,.77,grit)),closeUp);
       diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.67,1.08,.73),lip*smoothstep(.43,.72,grit)*closeUp);
     }
     // Sun breaks travel in world space, continuously across tile edges.
     vec2 q=soil.xz*vec2(.23,.15)-cloudTime*vec2(.29,.061);
     float sun=smoothstep(-.6,1.22,sin(q.x+.84*sin(q.y))+cos(q.y-.35*q.x));
     diffuseColor.rgb*=mix(vec3(.81,.88,.97),vec3(1.09,1.055,1.),sun);
     vec3 delta=soil.xyz-walker.xyz;
     float air=smoothstep(.13,1.5,abs(delta.y));
     vec2 span=delta.xz*vec2(1.47,1.82);
     float core=max(0.,1.-dot(span,span));
     float contact=core*core*(.29+.36*core)*(1.-air);
     diffuseColor.rgb*=1.-walker.w*contact*vec3(.86,1.,.79);
   `);
 };
 art?.surface(mat,'meadow');receiveGlow(mat);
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
   patch.boundingBox=bounds;
   const floor=new T.Mesh(patch,mat);
   floor.userData.groundTile={first:row*(cols+1)+col,stride:cols+1,width:cw,height:ch,box:bounds};
   floor.receiveShadow=true;scene.add(floor);
 }
}
export function valley(scene,blocks,art,flowers){
 const woods=art?.grove(scene);
 const random=noise(1357);
 const skyTex=texture('horizon.png');
 // 남쪽에서 각도가 한 바퀴 돌아 만나는 자리에 밉맵이 세로 점선을 남긴다.
 skyTex.generateMipmaps=false;skyTex.minFilter=T.LinearFilter;
 const sky=new T.Mesh(new T.SphereGeometry(390,60,36),new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,uniforms:{artLevel:detail,panorama:{value:skyTex},twilight:{value:0},breeze:{value:0}},
   vertexShader:`varying vec3 ray;
    void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`uniform sampler2D panorama;uniform float twilight,breeze,artLevel;varying vec3 ray;
   float prickle(vec2 xy){
     vec3 n=fract(vec3(xy.xyx)*vec3(.1031,.103,.0973));n+=dot(n,n.yzx+33.33);
     return fract((n.x+n.y)*n.z);
   }
   void main(){
    vec3 d=normalize(ray);
    float lat=asin(clamp(d.y,-1.,1.));
    vec2 uv=vec2(.5+atan(d.x,-d.z)*.63662,clamp(.11+lat*1.42,.002,.997));
    uv.x+=breeze*(.00057+.00031*clamp(d.y,0.,1.));
    vec3 col=texture2D(panorama,uv).rgb;
    vec3 low=vec3(.78,.91,.94),zenith=vec3(.037,.225,.57);
    float lift=smoothstep(.34,.91,d.y);
    vec3 day=mix(low,col,smoothstep(-.09,.19,d.y)*.88);
    day=mix(day*vec3(.84,.978,1.02),zenith,lift*.91);
    float rays=max(0.,dot(d,normalize(vec3(-.55,.47,-1.))));
    float glow=max(0.,dot(d,normalize(vec3(-39.,57.,29.))));
    day+=vec3(1.,.79,.45)*(.23*pow(rays,23.)+.47*pow(rays,160.)+.44*pow(glow,12.)+.61*pow(glow,159.));
    day+=vec3(1.,.97,.81)*smoothstep(.99945,.99969,glow);
    if(artLevel>=4.){
      float veil=1.-smoothstep(.01,.34,abs(d.y));
      day=mix(day,vec3(1.,.867,.661),veil*(.1+.44*pow(rays,6.)));
      day*=mix(vec3(1.),vec3(.74,.96,1.085),smoothstep(.2,.8,d.y));
    }
    vec3 sky=day;
    if(twilight>.002){
      vec2 cell=108.*d.xz/(.35+max(0.,d.y));
      float seed=prickle(floor(cell));
      float size=length(fract(cell)-.5);
      float star=(1.-smoothstep(.004,.14,size))*step(.986,seed)*smoothstep(.08,.31,d.y);
      vec3 night=day*vec3(.128,.102,.29)+mix(vec3(.21,.045,.15),vec3(.004,.011,.039),smoothstep(.0,.66,d.y));
      night+=star*vec3(1.,.91,.74)*(.7+.29*cos(breeze*1.21+seed*831.));
      if(artLevel>=4.){
        float dust=prickle(floor(uv*vec2(510.,620.)));
        float band=abs(dot(d,normalize(vec3(.52,-.27,.82)))+.14*sin(5.*d.x));
        night+=smoothstep(.06,.39,d.y)*exp(-band*band*37.)*
          (vec3(.034,.054,.114)*(.4+.6*dust)+step(.995,dust)*vec3(.34,.42,.62));
      }
      sky=mix(day,night,twilight);
    }
    gl_FragColor=vec4(sky,1.);
    #include <colorspace_fragment>
   }`
 }));
 sky.renderOrder=100;scene.add(sky);
 const terrain=new T.PlaneGeometry(150,190,250,320);
 terrain.rotateX(-Math.PI/2);terrain.translate(0,0,32);
 const pos=terrain.attributes.position,colors=[],dirt=[],bed=new Uint8Array(pos.count);
 const green=new T.Color(0xadc5a4),sand=new T.Color(0xe6ac61),rock=new T.Color(0x9c9076);
 for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),z=pos.getZ(i),y=grass(x,z);
   pos.setY(i,y);
   bed[i]=Math.round(clamp(.5+y*.16,0,1)*255);
   const path=smooth(1.96,1.16,road(x,z)+.22*sin(z*2.7+x*2)+random()*.42-.2);
   const shore=smooth(1.1,.4,y);
   dirt.push(Math.max(path,shore));
   const c=green.clone().multiplyScalar(.9+.13*sin(x*.52+z*.35)+.11*cos(z*.53-x*.14))
      .lerp(sand,path).lerp(rock,shore*.66).multiplyScalar(.83+random()*.26);
   colors.push(c.r,c.g,c.b);
 }
 terrain.computeVertexNormals();
 // Reuse the shore elevations. A single 79 kB red channel follows the actual
 // warped terrain all the way around the island and costs no extra geometry.
 const bottom=new T.DataTexture(bed,251,321,T.RedFormat);
 bottom.magFilter=bottom.minFilter=T.LinearFilter;bottom.needsUpdate=true;
 sky.userData.bottom=bottom;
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
   if(x>=-36&&x<=39&&z>=-17&&z<101)blocks.push({x,z,w:.43*s,d:.43*s,h:y+4*s,canopy:!!woods});
 }
 for(let i=0;i<520;i++){
  const x=random()*134-67,z=random()*163-49,y=grass(x,z);
  if(y<.92||road(x,z)<4 || (abs(x)<8&&z>=40) || (abs(x)<22&&z<9) || (z<42&&z>7&&abs(x-25)<4))continue;
  if(abs(x)<15 && z<60 || x>=27 && x<=39 && z>=4 && z<=13)continue;
  tree(x,y-.31,z,.72+random()*.95,random()<.43);
 }
 if(woods){
   for(const [x,z,h] of [[-11.6,83,7.4],[-9.2,77,5.9],[-10,72,8.4],[7.4,82,7.1],
     [8.4,71,6.3],[-8,62,6],[14.1,54.5,7.8],[-8.2,52,6.5],[-10,48,7]]){
     if(road(x,z)>3.6){
       const y=grass(x,z)-.12;
       shadeRoot(x,z,2.9);woods.add(0,x,y,z,h,true);blocks.push({x,z,w:.46,d:.46,h:y+h*.58,canopy:true});
     }
   }
   woods.finish();
 }
 const clumps=[];
 for(let i=0;i<940;i++){
   const x=random()*117-58,z=random()*115-14,y=grass(x,z);
   if(road(x,z)<2.2||y<-.86||z<12&&x<24||abs(x-25)<3&&z<43||abs(x)<6&&z>85)continue;
   const w=.24+random()**3*(road(x,z)>3.4?2.4:.62);
   const shrub=y>.61&&random()<.56;
   if(w>.68)shadeRoot(x,z,w*.89);
   const tint=shrub?(random()<.5?0x819b36:0x507d3a):(random()<.45?0xbdb396:0x9d967f);
   const turn=random()*.5,spin=random()*6;
   if(paved(x,z,w*.49))continue;
   if(shrub&&flowers&&abs(x)<34&&z<88)clumps.push([x,y-.081,z,.57*w,spin]);
   else put(shrub?'crown':w<.6?'rock':'boulder',tint,x,y-.06,z,w,w*.72,w*.77,turn,spin);
   if(w>1.25&&!shrub)blocks.push({x,z,w:w*.66,d:w*.6,h:y+w*.4});
 }
 finish();
 bushes(scene,flowers,clumps);
 const bend=windField(scene),blossom=flowers&&border(scene,flowers),sward=grassBed(scene,terrain);
 sky.userData.windField=(t,p,light,hit,camera)=>{bend(t,p);blossom?.(t,p);sward(t,p,light,hit,camera)};
 // Scatter the flowers independently of the moving grass.
 for(let i=0;i<4400;i++){
   const x=random()*70-32,z=40+random()*51,y=grass(x,z);
   if(road(x,z)<1.86||y<.7||z>85&&abs(x)<5)continue;
   const flower=random()<.18&&sin(x*1.1+z*.6)>.11;
   if(flower&&(!flowers||abs(x)>11)&&!paved(x,z)){
     put('blade',0x769030,x,y+.18,z,.022,.4,.022);
     put('bud',[0xffc32d,0xfff4d9,0xff8551,0xffdf42,0xfffaf0][i%5],x,y+.39,z,.18,.126,.18);
   }
 }
 for(let i=0;i<850;i++){
  const z=49+random()*36,x=(random()-.5)*4;
  if(road(x,z)<1.65)put('bud',i%3?0xf1d297:0xaf8752,x,grass(x,z)+.01,z,.1+random()*.1,.04,.11);
 }
 // Groups of wild daisies at the launch point and along the fork.
 for(let i=0;!flowers&&i<210;i++){
   const x=(2.25+random()*4.7)*(i%2?-1:1),z=(i%3?47:79)+random()*7;
   if(road(x,z)<1.88)continue;
   const y=grass(x,z),h=.21+random()*.4;
   if(paved(x,z))continue;
   put('blade',0x597524,x,y+h*.39,z,.034,h*1.38,.03);
   for(let k=0;k<5;k++){
     const a=k*1.257;
     put('bud',i%3?0xfff7cf:0xffac10,x+cos(a)*.078,y+h+sin(a)*.054,z-sin(a)*.055,.109,.076,.114,.5,a);
   }
   put('bud',0xf88711,x,y+h+.021,z+.032,.109,.08,.11);
 }
 art?.scatter(7,(kind,tint,x,y,z,...size)=>{
   if((!flowers||kind==='rock')&&!paved(x,z))put(flowers?'boulder':kind,tint,x,y,z,...size);
 },grass);
 finish(false);
 return sky;
}

export function lake(scene,renderer,camera,art,sky){
 // The water reflects the stilt houses and boat, not the whole landscape.
 // Reproject the last small texture between updates to keep the shore stable.
 const map=new T.WebGLRenderTarget(428,256,{depthBuffer:true});
 // 화면과 같은 색 형식으로 그린다. 다르면 마을의 모든 재료가 반사 때마다 셰이더 설정을 다시 만든다.
 map.isXRRenderTarget=true;map.texture.colorSpace=T.SRGBColorSpace;
 const mirror=new T.PerspectiveCamera(),dir=V(0,0,0),vp=new T.Matrix4();
 mirror.layers.set(3);mirror.up.set(0,-1,0);
 let stamp=-1,delayed=false;
 const priorEye=V(0,0,0),priorTurn=new T.Quaternion(),priorLens=new T.Matrix4();
 const sea=new T.PlaneGeometry(500,500);sea.rotateX(-Math.PI/2);
 const {breeze:clock,twilight}=sky.material.uniforms;
 const coast={value:1},swimmer={value:new T.Vector4()};
 const water=new T.Mesh(sea,new T.ShaderMaterial({
  defines:art?{HAS_SWELL:1}:{},
  uniforms:{artLevel:detail,time:clock,swimmer,twilight,coast,bed:{value:sky.userData.bottom},mirrorVP:{value:vp},reflection:{value:map.texture},swell:{value:art?.swell}},vertexShader:`
   varying vec3 vWorld;
   void main(){ vWorld=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader:`
   varying vec3 vWorld;uniform float twilight,artLevel;uniform float time;uniform mat4 mirrorVP;uniform sampler2D reflection;
   uniform sampler2D swell;
   uniform sampler2D bed;uniform float coast;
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
       float weight=.39+.39*edge;
       if(artLevel>=9.){
         float fresnel=pow(edge,3.);
         weight=mix(.49,.89,fresnel);
         weight*=smoothstep(0.,.045,.5-max(abs(uv.x-.5),abs(uv.y-.5)));
       }
       color=mix(color,m.rgb*vec3(.76,.9,.94)+vec3(0.,.045,.054),weight*m.a);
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
     // A line of broken foam follows the contour, then drains back to sea.
     vec2 shore=(p+vec2(75.,63.))/vec2(150.,190.);
     if(coast>.5 && nd<77. && all(lessThan(abs(shore-.5),vec2(.499)))){
       float depth=(.5-texture2D(bed,(shore*vec2(250.,320.)+.5)/vec2(251.,321.)).r)*6.25;
       float shallow=1.-smoothstep(0.,1.76,depth);
       float fade=1.-smoothstep(42.,77.,nd);
       float beat=sin(time*1.57+p.x*.86+p.y*.42+.72*shine);
       float wash=depth-.159-.11*beat+.29*(w-.5);
       float foam=1.-smoothstep(.018,.118,abs(wash));
       float lace=(1.-smoothstep(.028,.094,abs(wash-.32)))*smoothstep(.39,.61,shine);
       color=mix(color,vec3(.132,.703,.523),.44*shallow*fade);
       color+=vec3(.065,.158,.112)*smoothstep(.54,.71,w+.073*beat)*shallow;
       color=mix(color,vec3(.86,1.,.93),fade*(.78*foam+.57*lace)*(.56+.44*tide));
     }
     vec3 towards=normalize(vWorld-cameraPosition);
     float trail=dot(normalize(towards.xz+vec2(.00001)),vec2(-.802,.597));
     float gleam=smoothstep(.85,1.,trail)*(1.-smoothstep(.65,1.,-towards.y));
     color+=vec3(1.,.83,.45)*gleam*(.044+.77*smoothstep(.59,.75,w));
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
 return (t,onHill,p,light,bay,prepareMirror,fullShadow)=>{
   clock.value=t;coast.value=bay?1:0;
   const economical=load.pressure>0;
   const width=economical?320:detail.value>=9?560:428;
   if(width!==map.width){
     map.setSize(width,economical?192:width===560?336:256);
     stamp=-1;
   }
   if(p?.swim){
     const strength=1+Math.min(1,Math.hypot(p.vx,p.vz)/4);
     swimmer.value.set(p.x,p.z,Math.sin(p.face)*strength,Math.cos(p.face)*strength);
   }else swimmer.value.setScalar(0);
   const cut=stamp<0||priorEye.distanceToSquared(camera.position)>9||
     Math.abs(camera.quaternion.dot(priorTurn))<.98||!priorLens.equals(camera.projectionMatrix);
   if(!cut&&t-stamp<(onHill?.19:(light||economical)?.16:.06))return;
   // Don't pay for a full 2048px depth pass and the reflected village
   // in the same frame. Camera cuts always win, defer at most one tick.
   if(!cut&&fullShadow&&!delayed){delayed=true;return}
   priorEye.copy(camera.position);priorTurn.copy(camera.quaternion);priorLens.copy(camera.projectionMatrix);
   stamp=t;delayed=false;
   mirror.position.copy(camera.position);mirror.position.y*=-1;
   camera.getWorldDirection(dir);dir.y*=-1;
   mirror.lookAt(dir.add(mirror.position));
   mirror.projectionMatrix.copy(camera.projectionMatrix);
   mirror.updateMatrixWorld();
   vp.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
   const bg=scene.background,auto=renderer.shadowMap.autoUpdate,alpha=renderer.getClearAlpha();
   scene.background=null;renderer.setClearAlpha(0);renderer.shadowMap.autoUpdate=false;
   try{
     prepareMirror?.(mirror);
     renderer.setRenderTarget(map);renderer.render(scene,mirror);
   }finally{
     renderer.setRenderTarget(null);renderer.setClearAlpha(alpha);
     scene.background=bg;renderer.shadowMap.autoUpdate=auto;
   }
 };
}
