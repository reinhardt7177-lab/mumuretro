import * as T from 'three';
import {fitInstruments} from './moonInstruments.js';
import {glimmers} from './chasm.js';
import {layer} from './artDirection.js';

// The entrance is also the way home. The animated coast is part of the arch
// in local metres. It needs neither a second scene pass nor a network texture.
export const homeView=`
vec3 coast(vec2 p,float t,vec3 eye){
  p+=eye.xy*.115;
  vec2 q=vec2(p.x-.46,p.y-2.31);
  float r=length(q),px=max(.005,fwidth(r));
  float h=p.y-1.55;
  float y=max(.0,h);
  vec3 c=mix(vec3(.79,.35,.23),vec3(.17,.115,.35),smoothstep(.0,1.52,y));
  c=mix(c,vec3(.032,.061,.194),smoothstep(1.,3.,y));
  c+=vec3(.67,.43,.13)*exp(-2.07*r);
  c=mix(c,vec3(1.1,.939,.654),1.-smoothstep(.395-px,.395+px,r));
  c+=vec3(.37,.204,.071)*(1.-smoothstep(.003,.011+px,abs(r-.5)));
  float hills=h-.26*abs(p.x)+.145*sin(p.x*3.4)+.06*sin(p.x*11.+2.);
  vec3 ridge=mix(vec3(.069,.067,.22),vec3(.394,.238,.272),1.-smoothstep(.18,.62,h));
  c=mix(c,ridge,1.-smoothstep(.0,px,hills));
  float water=-h;
  float band=.5+.5*cos(water*67.-t*1.26+3.*sin(water*17.+t*.67+sin(p.x*7.)));
  if(h<0.){
    c=mix(vec3(.132,.30,.428),vec3(.021,.043,.16),smoothstep(.0,1.4,water));
    c+=vec3(.053,.119,.12)*band*band;
    float x=q.x+.09*sin(t+38.*water)+.071*cos(t*.49+57.*water);
    c+=vec3(.99,.49,.14)*exp(-abs(x)*3.69)*(.14+.77*band);
  }
  float bank=1.147+.154*sin(p.x*5.)+.071*sin(p.x*13.)+.11*cos(p.x*2.);
  c=mix(c,vec3(.018,.041,.105),smoothstep(bank,bank+px,abs(p.x)-abs(h-.075)));
  return c;
}`;

// Inlaid moonstone on the three connecting spans. No extra render pass or
// projected puddle on the puzzle floor. Only the rail lights have reflections.
export const causeway=`
uniform vec3 passage;
float crossed(float z){
  if(z>-9.)return 0.;
  vec2 span=z>-24.?vec2(-14.,passage.x):z>-43.?vec2(-34.,passage.y):vec2(-52.,passage.z);
  // A door opens toward negative Z. Keep the light on the bridge, never on the puzzle floor.
  float along=clamp(.5+(span.x-z)/6.,0.,1.);
  return smoothstep(along,along+.21,span.y*1.22);
}
float intaglio(float dist,float radius,float px){
  return 1.-smoothstep(max(0.,radius-px*.46),radius+px*.54,abs(dist));
}
vec3 moonstone(vec2 uv,float z,vec3 eye,float quality){
  vec2 q=abs(uv);
  float r=length(q),px=clamp(fwidth(r),.005,.085);
  float seen=1.-smoothstep(.022,.073,px);
  float wave=sin(uv.x*4.2+uv.y*5.3+1.8*cos(uv.y*2.6+uv.x));
  float fleck=.5+.5*sin(13.*uv.y-16.*uv.x+8.*wave);
  float v=.43+.19*wave+.086*fleck+.1*sin(uv.y*3.);
  vec3 c=mix(vec3(.018,.017,.058),vec3(.061,.072,.166),v);
  vec2 size=vec2(.895,.75);
  vec2 gap=abs(fract(uv/size+.5)-.5)*size;
  float seam=min(gap.x,gap.y);
  c*=1.-(.17+.21*seen)*intaglio(seam,.009,px);
  c+=vec3(.007,.006,.013)*intaglio(seam-.024,.006,px)*seen;
  float rim=min(1.77-q.x,2.8-q.y);
  c=mix(c,c*vec3(.39,.5,.66),1.-smoothstep(.13,.14,rim));
  // A mirror with two narrow gleams, two overlapping silhouettes, a crescent.
  vec2 slant=vec2(uv.x+uv.y,uv.x-uv.y)*.707;
  float etching=0.;
  if(z>-24.){
    etching=intaglio(length(slant*vec2(.9,1.26))-.44,.023,px)
      +intaglio(abs(uv.x-uv.y*.27)-.073,.021,px)*(1.-smoothstep(.155,.23,r));
  }else if(z>-43.){
    etching=intaglio(length(vec2(q.x-.168,q.y))-.314,.027,px);
  }else{
    float moon=max(length(uv)-.468,.415-length(uv-vec2(.163,.116)));
    etching=1.-smoothstep(-px,px,moon);
  }
  c=mix(c,vec3(.021,.019,.055)*(.85+.4*v),1.-smoothstep(.765,.79,r));
  float rings=intaglio(r-.806,.021,px)+intaglio(r-.713,.009,px)*seen;
  float phase=atan(q.y,max(.0001,q.x));
  float notch=smoothstep(.895,.99,cos(32.*phase))*intaglio(r-.88,.033,px);
  float points=intaglio(min(q.x,q.y)+.42*abs(r-.82),.093,px);
  float line=intaglio(rim,.018,px)+intaglio(rim-.118,.012,px)*seen;
  vec3 metal=vec3(.271,.152,.062)*(.56+.46*fleck);
  float polish=step(4.5,quality);
  vec2 reflected=uv-eye.xz*(1.13/max(.11,eye.y));
  vec2 spot=vec2(abs(reflected.x)-2.,(fract(reflected.y/1.5+.5)-.5)*.75);
  float streak=exp(-9.*dot(spot,spot))*(.58+.3*v)*polish;
  c=mix(c,mix(vec3(.108,.132,.24),metal,.51),min(1.,etching)*.81);
  c=mix(c,metal,min(1.,line+rings+notch*seen+points*.97));
  c+=vec3(.032,.129,.154)*(streak+.34*smoothstep(1.22,2.1,q.x)*(.68+.32*cos(uv.y*4.189)));
  float openWay=crossed(z);
  vec3 gold=vec3(.615,.342,.105);
  c+=openWay*gold*(.77*etching+.35*rings+.21*notch*seen+.47*points+.51*line);
  c+=openWay*vec3(.47,.288,.146)*exp(-13.*abs(r-.747))*.24;
  return c;
}`;

function fixtures(room,scene,material){
  const piece=key=>{
    const m=scene.getObjectByName(room.spec.id+'_'+key);
    if(!m)return null;
    m.removeFromParent();m.material=material;m.raycast=()=>{};return m;
  };
  fitInstruments(room,piece,material);
  const carriage=piece('Carriage');
  if(carriage)room.gates[0].gate.lampBall.add(carriage);
  const tablet=piece('Tablet'),feet=piece('Feet');
  if(tablet)for(const [name,boards] of Object.entries(room.shadowBoards||{})){
    for(const {tablet:{group,back,post}} of Object.values(boards)){
      if(name==='shrine'&&feet){
        const support=feet.clone();support.raycast=feet.raycast;group.add(support);
      }
      const frame=tablet.clone();frame.raycast=tablet.raycast;group.add(frame);
      back.visible=false;if(post)post.visible=false;
    }
  }
  room.dialBack=piece('Reverse');
  const model=piece('Rail');
  if(!model)return;
  const sections=[];
  for(const rail of room.dungeon.surroundings?.rails||[]){
    const {width,depth}=rail.geometry.parameters;
    if(!rail.visible||width!==.1)continue;
    const count=Math.max(2,Math.round(depth/1.6)),pitch=depth/count;
    for(let i=0;i<count;i++)sections.push([rail.position.x,rail.position.y-.95,rail.position.z-depth*.5+pitch*(i+.5),pitch]);
  }
  if(!sections.length)return;
  const mesh=new T.InstancedMesh(model.geometry,material,sections.length);
  mesh.name=model.name;mesh.raycast=model.raycast;mesh.userData.bed='vista';
  mesh.userData.sightLimit=27;
  const matrix=new T.Matrix4();
  sections.forEach(([x,y,z,pitch],i)=>mesh.setMatrixAt(i,matrix.makeScale(1,1,pitch).setPosition(x,y,z)));
  scene.add(mesh);
}

// Blender exports the original meshes once and their five-number placements in extras.
export function installGallery(room,scene,material){
  fixtures(room,scene,material);
  const id=room.spec.id,matrix=new T.Matrix4(),scale=new T.Vector3(),lamps=[];
  const distant=new Map();
  const reach={Moonwell:25,Beacon:21,Lustre:24,Wisteria:15,Orchard:17,Cable:24,Aqueduct:38,GrainMill:29,FossilGate:34};
  for(const model of [...scene.children]){
    if(!model.name.endsWith('_Far'))continue;
    distant.set(model.name,model);model.removeFromParent();
  }
  for(const model of [...scene.children]){
    if(!model.userData.stations||!model.isMesh)continue;
    const rows=JSON.parse(model.userData.stations);
    const group=new T.InstancedMesh(model.geometry,material,rows.length);
    group.name=model.name;group.userData.bed='vista';
    if(group.name===id+'_Understory'||group.name===id+'_Rill')group.userData.sightLimit=28;
    if(group.name===id+'_Pearl')group.userData.sightLimit=22;
    const far=model.name+'_Far';
    if(distant.has(far))group.userData.horizon=[far,reach[model.name.slice(id.length+1)]??22];
    // The base of a hanging pier reaches far below the valley. Use its crown
    // for detail selection so that the height never forces nearby detail.
    if(group.userData.horizon)group.userData.focusRadius=4;
    group.raycast=()=>{};
    if(group.name===id+'_Home')room.homeArch=group;
    rows.forEach(([x,y,z,yaw,s],i)=>{
      group.setMatrixAt(i,matrix.makeRotationY(yaw).scale(scale.setScalar(s)).setPosition(x,y,z));
      if(model.name===id+'_Lustre')lamps.push([x,y-s,z,2.49*s,2.69*s]);
    });
    model.removeFromParent();scene.add(group);
  }
  if(!lamps.length)return;
  const light=new T.Group();
  light.name='풍경의 등불';scene.add(layer(light,7));
  glimmers(light,room.mood.flow,lamps,({shadow:0x43c4ff,sift:0xffb854,water:0x68ebff,strata:0xff95d9})[id]);
  for(const mesh of light.children)mesh.raycast=()=>{};
  return distant.size?distant:null;
}
