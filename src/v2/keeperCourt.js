import * as T from 'three';
import {loadFigure,showFigure,bandsOf} from './keeperFigures.js';
import { GLTFLoader } from './RoomModelLoader.js';
import { installStaticRaycastTree } from '../render/StaticRaycastTree.js';

// Authored in metres. The ember court stands above the other five floors.
// [centre, floor, relief scale, halo scale, setback, accent, key]
const halls={
  shadow: [-63,0,1,1.56,6.65,0x60cfff,0xffdb9c],
  sift: [-56.52,0,1.59,1.84,.13,0xffbc42,0xffeba7],
  balance: [-60,0,1.44,1.65,1.26,0x43ffdf,0xffe9ae],
  water: [-76,0,1.38,1.66,.99,0x4fffff,0xe2fcff],
  fire: [-53,3.2,1.27,1.56,.35,0xff5b16,0xffc967],
  strata: [-75.4,0,3.46,3.85,1.84,0xac87ff,0xffd692]
};
let atlas;
async function regalia(id){
  try{
    const base='assets/models/guardian-regalia/';
    atlas??=new T.TextureLoader().loadAsync(base+'glaze.jpg').then(tex=>{
      tex.flipY=false;tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
      return tex;
    }).catch(e=>{atlas=null;throw e});
    const [{scene},map]=await Promise.all([new GLTFLoader().loadAsync(base+'dress-'+id+'.glb'),atlas]);
    const geo=scene.getObjectByName('dress-'+id)?.geometry;
    if(!geo?.attributes.uv1||!geo.attributes.color||!geo.attributes.uv)throw Error('Regalia attributes');
    geo.setAttribute('motif',geo.attributes.uv1);
    return {geo,map};
  }catch(e){
    console.warn('수호자 장식은 기존 형태를 유지합니다',id,e.message);
    return null;
  }
}
function chase(room,forms,root,y,z,scale){
  if(!forms.dress)return;
  const {geo,map}=forms.dress;
  const mat=new T.ShaderMaterial({
    name:'Champleve',side:T.DoubleSide,vertexColors:true,
    uniforms:{glaze:{value:map},flow:room.mood.flow},
    vertexShader:`
      attribute vec2 motif;
      varying vec2 st;
      varying vec3 N,P,tint;
      varying float materialId;
      void main(){
        P=(modelMatrix*vec4(position,1.)).xyz;
        N=mat3(modelMatrix)*normal;
        st=motif;
        tint=color.rgb;
        materialId=uv.y;
        gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
      }`,
    fragmentShader:`
      uniform sampler2D glaze;
      uniform float flow;
      varying vec2 st;
      varying vec3 N,P,tint;
      varying float materialId;
      void main(){
        vec3 V=normalize(cameraPosition-P);
        vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.);
        vec3 L=normalize(vec3(-.53,.83,.55));
        float rim=pow(1.-clamp(dot(V,n),0.,1.),3.);
        float flash=pow(max(0.,dot(n,normalize(V+L))),20.);
        float shade=clamp(dot(n,L)*.5+.5,0.,1.);
        vec3 c=tint*(.44+.75*shade);
        if(materialId>3.5){
          c=texture2D(glaze,st).rgb*(.69+.54*shade);
          c+=vec3(.18,.21,.34)*(flash+.28*rim);
        }else if(materialId>1.5){
          c=tint*(1.32+.16*sin(flow*2.1+P.y*3.))+.33*flash;
        }else{
          c+=vec3(1.,.83,.53)*(.52*flash+.16*rim);
        }
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  });
  const item=new T.Mesh(geo,mat);
  item.name='Regalia';item.position.set(0,y,z);item.scale.setScalar(scale);
  // Keep the owl's jewel clear of the wing in the high lamp projection.
  if(room.spec.id==='shadow')item.scale.set(scale*.985,scale,scale*1.04);
  mat.userData.outlineParameters={visible:false};
  root.add(item);
  return item;
}

export async function loadCourt(id){
  try{
    const [{scene},figure]=await Promise.all([
      new GLTFLoader().loadAsync('assets/models/keeper-court/'+id+'.glb'), loadFigure(id)
    ]);
    const forms={figure,dress:figure?null:await regalia(id)};
    const parts=['Keeper','Pavement','Orrery','Lantern','Pennant'];
    if(id==='shadow')parts.push('Capstan','Wheel','Slider','Cage');
    for(const part of parts){
      const geo=scene.getObjectByName(id+'_'+part)?.geometry;
      if(!geo&&part==='Keeper'&&id!=='shadow'&&id!=='sift')continue;
      if(!geo?.attributes.color||!geo.attributes.uv||!geo.attributes.normal)throw Error('Missing '+part);
      forms[part]=geo;
    }
    return forms;
  }catch(error){
    console.warn('[전당] 기존 장식을 유지합니다',id,error.message);
    return null;
  }
}

// UV.y is a finish index, independent of pigment. Brass has a narrow moving
// specular reflection. The glass iris reads the existing 1.5 s awakening.
function enamel(room,accent,key){
  const shadow=room.spec.id==='shadow';
  const uniforms={
    key:{value:new T.Color(key)},rim:{value:new T.Color(accent)},
    awake:{value:0},time:room.mood.flow,
    lamp:{value:shadow?room.final.lamp.position:new T.Vector3()},
    moon:{value:shadow?1:0}
  };
  const mat=new T.ShaderMaterial({
    name:'Keeper enamel',vertexColors:true,side:T.DoubleSide,uniforms,
    userData:{separateInstances:true},
    vertexShader:`
    varying vec3 N,P,pigment;
    varying float finish;
    void main(){
      vec4 p=vec4(position,1.);
      vec3 n=normal;
      #ifdef USE_INSTANCING
        p=instanceMatrix*p;
        n=mat3(instanceMatrix)*n;
      #endif
      P=(modelMatrix*p).xyz;
      N=normalize(mat3(modelMatrix)*n);
      pigment=color.rgb;
      finish=uv.y;
      gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
    }`,
    fragmentShader:`
    varying vec3 N,P,pigment;
    varying float finish;
    uniform vec3 key,rim,lamp;
    uniform float awake,time,moon;
    void main(){
      vec3 V=normalize(cameraPosition-P);
      vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.);
      vec3 L=normalize(mix(vec3(-.62,.84,.46),normalize(lamp-P),moon*.77));
      float nl=dot(n,L), nv=max(0.,dot(n,V));
      float bevel=pow(1.-clamp(nv,0.,1.),3.);
      float d=length(cameraPosition-P);
      float shine=clamp(dot(n,normalize(L+V)),0.,1.);
      float back=smoothstep(.15,1.,dot(n,normalize(vec3(.55,.42,-.81))));
      float light=.46+.29*smoothstep(-.09,.15,nl)+.36*max(nl,0.);
      vec3 c=pigment*(vec3(.56,.64,.87)+key*.36)*light*(.85+.15*n.y);
      c+=rim*(back*.17+bevel*.09)+key*.085*pow(shine,12.);
      if(finish>.5&&finish<1.5){
        float stripe=smoothstep(.88,1.,sin(8.*reflect(-V,n).y+1.2));
        c=c*.82+pigment*(.41*stripe+.27*bevel)+key*(.63*pow(shine,24.)+.19*pow(shine,7.));
      }else if(finish>1.5){
        float pulse=1.+.055*sin(2.*time+P.y*1.9);
        vec3 glow=pigment*(1.02+.23*nv)*pulse;
        if(finish>2.5)glow=mix(pigment*.33,vec3(1.52,.59,.074),awake);
        c=glow+key*.48*pow(shine,17.);
      }
      c=mix(c,rim*.20,.35*smoothstep(24.,68.,d));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`
  });
  mat.userData.outlineParameters={visible:false};
  return mat;
}

// Each connected convex shell has its own UV.x. Never hull the whole keeper:
// the negative space between the wings and the mask is part of the puzzle.
function opticalPieces(mesh){
  mesh.updateWorldMatrix(true,false);
  const {position,uv}=mesh.geometry.attributes,groups=new Map();
  for(let i=0;i<position.count;i++){
    const id=uv.getX(i);
    if(!groups.has(id))groups.set(id,new Map());
    const v=new T.Vector3().fromBufferAttribute(position,i);
    if(v.y<-.001||v.y>=4.16||Math.hypot(v.x,v.z)>1.5)throw Error('Optical bounds');
    const part=groups.get(id);
    const label=v.toArray().join(',');
    if(!part.has(label))part.set(label,v.applyMatrix4(mesh.matrixWorld));
  }
  if(groups.size<100||groups.size>500)throw Error('Optical piece count');
  return [...groups.values()].map(g=>[...g.values()]);
}

function mountKeeper(room,model,dress){
  const moon=room.spec.id==='shadow',court=moon?room.sanctum:room.siftSanctum;
  const old=new Set();
  const cast=dress?[model,dress]:[model];
  for(const mesh of cast)installStaticRaycastTree(mesh);
  if(moon){
    const parts=model.userData.bands?bandsOf(model):cast.flatMap(opticalPieces);
    court.statue.traverse(o=>{if(o.isMesh)old.add(o)});
    court.statue.visible=false;
    court.replaceOptics(model,parts,cast);
  }else{
    for(const o of room.architectureArt.models)if(o.userData.siftArchitecture==='SiftGuardian')old.add(o);
    court.group.traverse(o=>{if(room.final.eyes.mats.includes(o.material))old.add(o)});
    old.forEach(o=>o.visible=false);
  }
  // Preserve the original push-out circles, but aim camera rays at the new surface.
  for(const host of [room.dungeon.rects,court]){
    host.cameraOccluders=host.cameraOccluders.filter(o=>!old.has(o));
    host.cameraOccluders.push(...cast);
  }
}

function repeat(root,geometry,material,poses,name){
  const mesh=new T.InstancedMesh(geometry,material,poses.length);
  const anchor=new T.Object3D();
  poses.forEach(([x,y,z,scale,angle=0],i)=>{
    anchor.position.set(x,y,z);
    anchor.scale.setScalar(scale);anchor.rotation.y=angle;
    anchor.updateMatrix();
    mesh.setMatrixAt(i,anchor.matrix);
  });
  mesh.computeBoundingSphere();
  mesh.name=name;mesh.userData.bed=true;
  root.add(mesh);
}

// One transparent pass for the pool of shade around each plinth and the
// pool of light around each wick. No shadow maps or per-lamp point lights.
function pools(root,lamps,accent,flow,centre){
  const geometry=new T.PlaneGeometry(2,2);
  const mat=new T.ShaderMaterial({
    uniforms:{tint:{value:new T.Color(accent)},phase:flow},
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`
      varying vec2 q;
      varying float glow,fade;
      void main(){
        q=position.xy;
        vec4 view=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
        float radius=instanceMatrix[0].x;
        glow=instanceMatrix[1].y;
        fade=smoothstep(.55,2.,-view.z)*(1.-smoothstep(26.,52.,-view.z));
        if(glow>0.)view.xy+=q*radius;
        else view+=modelViewMatrix*vec4(q.x*radius,0.,q.y*radius,0.);
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader:`
      varying vec2 q;
      varying float glow,fade;
      uniform vec3 tint;
      uniform float phase;
      void main(){
        float r=dot(q,q);
        float fall=max(0.,1.-r);
        float pulse=.94+.06*sin(phase*2.8);
        gl_FragColor=glow>.5?vec4(tint,fade*pulse*fall*fall*.32):vec4(.007,.009,.03,fade*fall*fall*.62);
        #include <colorspace_fragment>
      }`
  });
  const m=new T.InstancedMesh(geometry,mat,lamps.length*2+(centre?1:0));
  const matrix=new T.Matrix4();
  let i=0;
  function put(x,y,z,s,glow){
    matrix.makeScale(s,glow?1:0,s).setPosition(x,y,z);
    m.setMatrixAt(i++,matrix);
  }
  for(const [x,y,z,s] of lamps){
    put(x,y+.035,z,s*.64,false);
    put(x,y+s*1.28,z,s*.83,true);
  }
  if(centre)put(...centre,false);
  m.computeBoundingSphere();m.name='등불 번짐';root.add(m);
}

export function dressCourt(room,forms){
  if(!forms)return;
  const id=room.spec.id,[z,y,scale,radius,setback,accent,key]=halls[id];
  const root=new T.Group(),material=enamel(room,accent,key);
  root.name='별빛 전당 · '+id;
  function place(name,size,depth){
    const m=new T.Mesh(forms[name],material);
    m.name=name;m.position.set(0,y,depth);m.scale.setScalar(size);root.add(m);
    return m;
  }
  const replace=id==='shadow'?room.moonSanctum?.loaded:room.architectureArt?.loaded;
  const full=(!forms.Keeper||replace)&&showFigure(room,root,forms.figure,y,z,accent);
  const dress=!full&&(!forms.Keeper||replace)?chase(room,forms,root,y,z,forms.Keeper?scale:1):null;
  if(forms.Keeper&&replace){
    const keeper=full?forms.figure:place('Keeper',scale,z);
    material.onBeforeRender=()=>{material.uniforms.awake.value=room.final.eyes.awake};
    mountKeeper(room,keeper,dress);
  }
  if(id==='shadow'&&room.sanctum){
    const f=room.final;
    // Follow the puzzle's actual transforms, including restore and restart.
    for(const [name,parent] of [['Capstan',f.leverA.grp],['Capstan',f.leverB.grp],['Wheel',room.sanctum.wheel],['Slider',f.leverB.knob],['Cage',f.lampBall.parent]]){
      const relief=new T.Mesh(forms[name],material);
      relief.name=name;parent.add(relief);
    }
  }
  place('Orrery',radius,z-setback);
  if(id!=='shadow')place('Pavement',scale,z);

  const lamps=[],silks=[];
  for(const s of [-1,1]){
    const entry=id==='fire'?[2.28,0,16.18]:[id==='balance'?2.84:2.14,0,id==='shadow'?5.53:id==='balance'?5.25:6.57];
    lamps.push([s*entry[0],entry[1],entry[2],.84]);
    const sides={shadow:6.22,sift:6.85,balance:5.05,water:4.86,fire:7.58,strata:6.31};
    const rear=id==='shadow'?z-7.68:id==='fire'?-56.3:id==='water'?-79.53:id==='balance'?-63.55:id==='strata'?-81.45:-57.69;
    lamps.push([s*sides[id],y,rear+.48,id==='strata'?1.47:1.02]);
    const size=id==='strata'?2.18:id==='sift'?1.02:1.23;
    silks.push([s*sides[id],y+size*1.84,rear,size]);
    for(const rect of room.dungeon.rects){
      if(!/^(r[123]|hub|foundry|fracture|steam)$/.test(rect.id))continue;
      const x=s>0?rect.x1-.42:rect.x0+.42;
      const size=id==='fire'?1.39:1.02;
      silks.push([x,1.84*size,rect.z0+1.05,size,-s*.85]);
      if(id!=='fire'&&id!=='water')lamps.push([x,0,rect.z0+1.51,.72]);
    }
  }
  repeat(root,forms.Lantern,material,lamps,'등롱');
  repeat(root,forms.Pennant,material,silks,'별자수 휘장');
  pools(root,lamps,accent,room.mood.flow,id==='shadow'?null:[0,y+.036,z,scale*1.91]);
  room.scene.add(root);
  room.shrineJewels={loaded:true,root,material};
}

// Keep the crown in view at the default approach angle. Pitch input, turning
// away, carrying an orb or stepping between the altars returns the ground view.
// Work in camera space to keep the travel heading and collision tests intact.
const crown=new T.Vector3(),feet=new T.Vector3();
const height={balance:6,water:5.3,fire:5.64,strata:14.75};
export function frameCourt(camera,actor,room,pitch,dt){
  const id=room.spec.id;
  if(!height[id])return;
  const [z,y]=halls[id],p=actor.position;
  const facing=Math.cos(actor.camYaw-Math.atan2(p.x,p.z-z));
  const smooth=T.MathUtils.smoothstep;
  const weight=smooth(facing,.71,.96)*(1-smooth(pitch,.43,.65))*
    (1-smooth(p.z-z,id==='strata'?14:5,id==='strata'?17:8));
  let rise=0;
  // The seated Keeper of Time reaches fourteen metres above the altar.
  // Widen only while looking down the centre aisle, before the orb stands.
  if(id==='strata'){
    const target=1-.355*weight*smooth(p.z-z,8.2,11.35);
    const next=dt?T.MathUtils.damp(camera.zoom,target,6,dt):target;
    if(Math.abs(camera.zoom-next)>.00001){
      camera.zoom=next;
      camera.updateProjectionMatrix();
    }
  }
  if(weight>0&&p.z>z){
    camera.updateMatrixWorld();
    crown.set(0,y+height[id],z).applyMatrix4(camera.matrixWorldInverse);
    feet.copy(p).applyMatrix4(camera.matrixWorldInverse);
    const half=Math.atan(Math.tan(T.MathUtils.degToRad(camera.fov)*.5)/camera.zoom);
    const headroom=Math.atan2(crown.y,-crown.z)-.83*half;
    const clearance=Math.atan2(feet.y,-feet.z)+.77*half;
    rise=weight*Math.max(0,Math.min(headroom,clearance,.246));
  }
  room.crownLift=dt?T.MathUtils.damp(room.crownLift??0,rise,7,dt):rise;
  if(room.crownLift>.0001)camera.rotateX(room.crownLift);
}
