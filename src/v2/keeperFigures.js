// Static Blender sculptures. Only the models accepted by the four-view
// inspection are listed here. Classic mode keeps its own display objects.
import * as T from 'three';
import {GLTFLoader} from './RoomModelLoader.js';
import {installStaticRaycastTree} from '../render/StaticRaycastTree.js';
import {approved} from './keeperEditions.js';

const heights={balance:5.65,water:4.86,fire:5.13,strata:13.14,shadow:2.5,sift:4.10};
const gaze={
  // Half-spacing, eye height and light radius, in model space.
  shadow:[.181,1.419,.102],sift:[.147,1.405,.069],fire:[.046,1.68,.038],
  balance:[0,1.62,.089],water:[.029,1.625,.027],strata:[.046,1.494,.038]
};
export async function loadFigure(id){
  if(!Object.hasOwn(approved,id))return null;
  try{
    const path='assets/models/keeper-figures/'+id;
    const [{scene},table]=await Promise.all([
      new GLTFLoader().loadAsync(path+'.glb'),
      id==='shadow'?fetch(path+'.json').then(r=>r.json()):null
    ]);
    const mesh=scene.getObjectByName('enamel');
    if(!mesh?.material?.map||!mesh.geometry?.attributes.uv||!mesh.geometry.attributes.normal)throw Error('Missing painted enamel');
    const bands=table?.bands;
    if(id==='shadow'){
      if(table?.edition!==approved[id]||table?.targets?.length!==24)throw Error('Owl outline edition');
      const points=mesh.geometry.attributes.position;
      if(!bands.length||bands.some(g=>g.length<6||g.some(i=>!Number.isInteger(i)||i<0||i>=points.count)))throw Error('Projection bands');
    }
    mesh.removeFromParent();
    mesh.name='Keeper';
    mesh.userData.edition=approved[id];
    mesh.userData.bands=bands;
    if(table)mesh.userData.outlines=table;
    return mesh;
  }catch(error){
    console.warn('수호자 전신 모형을 불러오지 못해 이전 조각을 씁니다',id,error.message);
    return null;
  }
}
export function bandsOf(mesh){
  const {position}=mesh.geometry.attributes;
  mesh.updateWorldMatrix(true,false);
  return mesh.userData.bands.map(row=>row.map(i=>new T.Vector3().fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld)));
}

function pigment(mesh,room,accent){
  const id=room.spec.id,texture=mesh.material.map;
  texture.anisotropy=4;texture.colorSpace=T.SRGBColorSpace;
  const lamps=Array.from({length:5},()=>new T.Color(0));
  const uniforms={ink:{value:texture},flow:room.mood.flow,awakening:{value:0},duel:{value:new T.Vector2()},
    gaze:{value:new T.Vector3(...gaze[id])},tint:{value:new T.Color(accent)},lanterns:{value:lamps}};
  const mat=new T.ShaderMaterial({
    name:'Keeper · fired enamel',uniforms,side:T.DoubleSide,
    defines:{['COURT_'+id.toUpperCase()]:1},
    vertexShader:`
      varying vec2 st;
      varying vec3 P,N,local;
      void main(){
        local=position;st=uv;
        P=(modelMatrix*vec4(position,1.)).xyz;
        N=normalize(mat3(modelMatrix)*normal);
        gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
      }`,
    fragmentShader:`
      uniform sampler2D ink;
      uniform float flow,awakening;
      uniform vec2 duel;
      uniform vec3 tint,gaze,lanterns[5];
      varying vec2 st;
      varying vec3 P,N,local;
      void main(){
        vec3 v=normalize(cameraPosition-P);
        vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.);
        vec3 l=normalize(vec3(-.44,.8,.7));
        vec3 base=texture2D(ink,st).rgb;
        float lit=clamp(dot(n,l)*.5+.5,0.,1.);
        float fresnel=pow(1.-clamp(dot(n,v),0.,1.),3.);
        float gold=smoothstep(.04,.42,base.r-base.b)*smoothstep(.09,.38,base.g);
        float gloss=pow(max(0.,dot(n,normalize(l+v))),30.);
        vec3 c=base*(.69+.49*lit)+(.045+.24*gold)*gloss*vec3(1.,.83,.59);
        c+=fresnel*tint*(.042+.1*lit)*smoothstep(.04,.5,local.y);
        c*=.74+.26*smoothstep(0.,.17,local.y);
        if(local.z>0.){
          vec2 offset=vec2(abs(local.x),local.y)-gaze.xy;
          #ifdef COURT_STRATA
          offset.y=1.8*(offset.y-offset.x*.22);
          #endif
          float eyes=length(offset);
          float rate=1.-smoothstep(.22,1.,eyes/gaze.z);
          c+=rate*awakening*vec3(1.1,.57,.11)*(.86+.14*sin(flow*3.));
          #ifdef COURT_STRATA
          for(int i=0;i<5;i++){
            float x=float(i)-2.;
            // Same five shapes and order as MARKS and the altar puzzle.
            vec2 seal=vec2(.009+x*.126,1.242+x*x*.014);
            vec2 p=(local.xy-seal)/.048;
            float d=length(p);
            float core=1.-smoothstep(.88,1.05,d);
            float shape;
            if(i==0)shape=max(abs(p.x)-.66,abs(p.y)-.14);
            else if(i==1)shape=d-.49;
            else if(i==2)shape=length(p*vec2(1.,2.35))-.68;
            else if(i==3)shape=abs(p.x)+abs(p.y)-.72;
            else shape=max(abs(p.x)+.57*p.y-.36,-p.y-.45);
            float mark=1.-smoothstep(-.065,.065,shape);
            float litSeal=smoothstep(.06,.14,max(max(lanterns[i].r,lanterns[i].g),lanterns[i].b));
            vec3 enamel=lanterns[i]*(1.08+.12*cos(flow*2.))+c*.09;
            vec3 icon=mix(vec3(.84,.64,.37),vec3(.026,.014,.035),litSeal);
            c=mix(c,mix(enamel,icon,mark),core);
          }
          #endif
          #ifdef COURT_FIRE
          float ember=1.-smoothstep(.04,.11,distance(local.xy,vec2(-.227,1.325)));
          c+=ember*vec3(.66,.21,.022)*(1.+.19*cos(flow*5.));
          #endif
        }
        if(duel.x>0.){
          float veil=.5+.5*cos(15.*local.y+sin(local.x*12.+flow*2.)+flow*2.8);
          c+=vec3(.72,.024,.26)*duel.x*(.56*fresnel+pow(veil,8.)*.26);
        }
        c+=vec3(1.,.71,.33)*duel.y*(.47+fresnel);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  });
  mat.userData.outlineParameters={visible:false};
  mat.onBeforeRender=()=>{
    const f=room.final;
    uniforms.awakening.value=f?.eyes?.awake??f?.awake??(f?.solved?1:0);
    if(id==='fire')uniforms.awakening.value=room.world.sanctum.figureEyes.visible?1:0;
    if(id==='strata')f.memorySeals.forEach((s,i)=>lamps[i].copy(s.material.color));
  };
  mesh.material=mat;
}

export function showFigure(room,root,mesh,y,z,accent){
  if(!mesh)return false;
  const f=room.final,id=room.spec.id;
  let old=[];
  if(id==='balance')old=[room.dungeon.sculpture,room.dungeon.god,room.dungeon.blessing];
  if(id==='water')old=[f.detail?.lod,f.deity,f.fallback,...(f.trimmings??[])];
  if(id==='fire'){
    const {deity,orb}=room.world.sanctum;
    old=[deity.children[0]];
    // Retain reward motion. The old eye meshes inherit an invisible parent.
    const eyes=deity.children[1];
    const hidden=new T.Group();
    hidden.visible=false;
    deity.add(hidden);hidden.add(eyes);
    room.world.sanctum.figureEyes=eyes;
    // The new hand holds the fire on the opposite side. Move the pivot
    // rather than the animated local Y value that the puzzle owns.
    const cradle=new T.Group();
    deity.add(cradle);
    const centre=new T.Box3().setFromObject(orb,true).getCenter(new T.Vector3());
    deity.worldToLocal(centre);
    cradle.position.set(-.582,3.396,.97).sub(centre);
    cradle.add(orb);
  }
  if(id==='strata'){
    if(!f?.art||f.memorySeals?.length!==5)return false;
    old=[f.art];
  }
  if(old.length&&!old.some(Boolean))return false;
  mesh.position.set(0,y,z);
  mesh.scale.setScalar(heights[id]/2);
  // Separate near-tangent feather tips in the high diagonal projection.
  if(id==='shadow')mesh.scale.x*=.995;
  pigment(mesh,room,accent);
  root.add(mesh);
  if(old.length){
    const hidden=new Set();
    for(const obj of old)if(obj){
      obj.visible=false;
      obj.traverse(o=>{if(o.isMesh)hidden.add(o)});
    }
    installStaticRaycastTree(mesh);
    for(const host of [room.dungeon?.rects,f]){
      if(!host?.cameraOccluders?.some(o=>hidden.has(o)))continue;
      host.cameraOccluders=host.cameraOccluders.filter(o=>!hidden.has(o));
      host.cameraOccluders.push(mesh);
    }
  }
  return true;
}
