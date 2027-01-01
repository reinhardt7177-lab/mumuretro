import {rollingGrass} from './terrainDetail.js';
import * as T from 'three';
import {noise} from './paint.js';
import {paved} from './ground.js';
import {clearOfRelief} from './afterglow.js';

// A fixed number of blades wrap around the walker. The roots stay on a
// world lattice. They change sides only beyond the feathered drawing radius.
// Source elevations come from the exact grid used for the terrain, including
// the terraces around shrines. RG is a 16-bit height, B a planting mask,
// A the existing root / rock occlusion. Filtering each byte is linear.
export function growingGround(terrain,clearing){
 const {position:p,color:t,dirt}=terrain.attributes;
 const {widthSegments:cols,heightSegments:rows,width, height}=terrain.parameters;
 const data=new Uint8Array(p.count*4);
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   if(y<.54||y>18.5)continue;
   const h=Math.round((y+4)*2048);
   data[4*i]=h>>>8;data[4*i+1]=h&255;
   const bare=clearing?clearing(x,z):z<6||z>85&&Math.abs(x)<6||paved(x,z,.55)||!clearOfRelief(x,z);
   data[4*i+2]=bare?0:Math.round(255*(1-dirt.getX(i)));
   data[4*i+3]=Math.min(255,Math.round(381*t.getY(i)));
 }
 const map=new T.DataTexture(data,cols+1,rows+1);
 map.minFilter=map.magFilter=T.LinearFilter;map.needsUpdate=true;
 const scaleX=cols/width/(cols+1),scaleZ=rows/height/(rows+1);
 return {map,pick:new T.Vector4(scaleX,scaleZ,.5/(cols+1)-p.getX(0)*scaleX,.5/(rows+1)-p.getZ(0)*scaleZ)};
}

const plant=`
  attribute vec4 cell;
  uniform vec4 fieldPick;
  uniform vec4 slashWake;
  uniform vec3 stride,heel;
  uniform sampler2D fieldHeight;
  uniform float breezeAt;
`;
const grow=`
  // Keep each root fixed as the camera pans. No transparent sorting,
  // discard or per-frame geometry uploads are needed.
  vec2 centre=floor(stride.xz);
  vec2 relative=mod(cell.xy-centre+19.,38.)-19.;
  vec2 root=relative+centre;
  vec4 bed=texture2D(fieldHeight,root*fieldPick.xy+fieldPick.zw);
  float level=dot(bed.xy,vec2(65280.,255.))/2048.-4.;
  vec2 reach=root-stride.xz;
  float spread=1.-smoothstep(144.,306.25,dot(reach,reach));
  float planted=spread*smoothstep(.38,.92,bed.b+.19*cell.z);
  float wave=sin(dot(root,vec2(.62,.31))+breezeAt*1.65);
  float curl=sin(root.x*1.72+root.y*2.34+breezeAt*3.1);
  float gust=pow(max(0.,wave*.74+curl*.26),2.);
  float cluster=sin(root.x*.48+root.y*.14)*sin(root.y*.76-root.x*.19);
  vec3 foot=vec3(root.x,level,root.y);
  vec3 path=stride-heel;
  float back=clamp(dot(stride-foot,path)/(.001+dot(path,path)),0.,1.);
  vec3 d=foot-stride+path*back;
  float press=(1.-smoothstep(.022,.48,dot(d,d)))*(1.-back*.64);
  vec2 bend=vec2(.053+.057*wave+.092*gust,.04*curl)+d.xz*press*.87;
  // A wave travels from the contact instead of following the player.
  // It is shared by the whole batch and only lives for half a second.
  if(slashWake.w>0.){
    vec2 away=root-slashWake.xy;
    float radius=length(away);
    float u=slashWake.z;
    float edge=u*(2.-u)*(1.65+slashWake.w*1.84);
    float kick=(1.-smoothstep(.01,1.04,abs(radius-edge)))*(1.-u)*slashWake.w;
    bend+=away*(kick*.54/max(.1,radius));
    press=max(press,kick);
    gust+=.54*kick;
  }
  vec3 blade=position;
  float tip=blade.y;
  float size=.75+.5*cell.z+.24*cluster;
  blade.xz=mat2(cell.w,cell.z*2.-1.,1.-cell.z*2.,cell.w)*blade.xz;
  blade.xz+=bend*tip*.81;
  blade.y=tip*size*(.34-.174*press-.048*gust)-.061;
  vec3 transformed=foot+blade*planted;
  float shade=bed.a*(.87+.21*cell.z+.11*cluster);
  vec3 hue=mix(vec3(.143,.293,.026),vec3(.34,.43,.045),.53+.45*cluster);
  vColor=hue*shade*color*(1.+tip*(.11+.33*gust));
`;

export function grassBed(parent,terrain,clearing){
 const {map,pick}=growingGround(terrain,clearing);
 const rand=noise(35101),rows=92,count=rows*rows,span=38/rows;
 const geometry=new T.InstancedBufferGeometry();
 const all=new Float32Array(count*4),pos=[],colors=[];
 for(let i=0;i<4;i++){
   const a=i*2.41,x=.137*Math.cos(a),z=.137*Math.sin(a),w=.033+.022*rand();
   const dx=w*Math.cos(a+.96),dz=w*Math.sin(a+.96);
   pos.push(x-dx,0,z-dz,x+dx,0,z+dz,x*1.45,.67+.54*rand(),z*1.45);
   colors.push(.26,.40,.42,.38,.56,.40,1.59,1.45,1.06);
 }
 for(let i=0;i<count;i++){
   // A reduced instance count still covers the full area.
   const j=i*379%count;
   all[4*i]=(j%rows+rand())*span;
   all[4*i+1]=(Math.floor(j/rows)+rand())*span;
   const theta=rand()*Math.PI*2;
   all[4*i+2]=.5+.5*Math.sin(theta);
   all[4*i+3]=Math.cos(theta);
 }
 geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geometry.setAttribute('normal',new T.Float32BufferAttribute(pos.map((_,i)=>i%3===1?1:0),3));
 geometry.setAttribute('cell',new T.InstancedBufferAttribute(all,4));
 geometry.instanceCount=count;
 const stride=new T.Vector3(),heel=new T.Vector3(),time={value:0},wake=new T.Vector4(0,0,0,0);
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 mat.customProgramCacheKey=()=>'rolling-grass';
 mat.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{stride:{value:stride},heel:{value:heel},fieldPick:{value:pick},
     fieldHeight:{value:map},breezeAt:time,slashWake:{value:wake}});
   s.vertexShader=plant+s.vertexShader.replace('#include <begin_vertex>',grow);
   s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal*=faceDirection;');
 };
 const patch=new T.Mesh(geometry,mat);
 patch.name='바람을 따라 눕는 풀이삭';patch.frustumCulled=false;patch.receiveShadow=true;
 geometry.addEventListener('dispose',()=>map.dispose());
 parent.add(patch);
 const submit=rollingGrass(geometry,map,pick);
 let last;
 return (t,p,light,hit,camera)=>{
   patch.visible=!!clearing||p.z>-10&&p.z<104;
   if(!patch.visible){last=undefined;return}
   submit(camera,p,light?count*.5:count);
   time.value=t;
   if(hit&&t-hit.at<.52)wake.set(hit.x,hit.z,(t-hit.at)/.52,hit.power);
   else wake.w=0;
   stride.set(p.x,p.y,p.z);
   if(last===undefined||t-last>.25||heel.distanceToSquared(stride)>9)heel.copy(stride);
   else heel.lerp(stride,1-Math.exp(-6.4*(t-last)));
   last=t;
 };
}
