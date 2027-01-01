import * as T from 'three';

// Keep the near hardware from covering the traveller. Project the actual
// feet-to-head segment towards the eye and soften just its outer contour.
// This runs on the bench, never on the physical floor shadows of room one.
const sight=`
 uniform vec3 benchActor;
 void keepInSight(vec3 point){
   if(point.z< -49.2||point.z> -16.8||abs(point.x)>8.4)return;
   vec3 span=benchActor-cameraPosition;
   vec3 rel=point-cameraPosition;
   float t=dot(rel.xz,span.xz)/max(.0001,dot(span.xz,span.xz));
   if(t<0.||t>.963)return;
   vec3 gap=rel-span*t;
   gap.y-=clamp(gap.y,.29*t,1.486*t);
   float rim=length(gap)-(.394*t+.074);
   if(rim<0.)discard;
   if(rim<.17){
     float grain=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
     if(smoothstep(0.,.17,rim)<grain)discard;
   }
 }`;

// Valley geometry already supplies world space P. The two legacy circular
// inserts have no world-space varying and use non-instanced basic materials.
function clearSight(mat,actor,scenery=false){
  const build=mat.onBeforeCompile,base=mat.customProgramCacheKey();
  mat.customProgramCacheKey=()=>base+'-through-the-bench';
  mat.onBeforeCompile=(shader,renderer)=>{
    build.call(mat,shader,renderer);
    shader.uniforms.benchActor=actor;
    if(scenery){
      shader.fragmentShader=sight+'\n'+shader.fragmentShader.replace('vec3 V=normalize(cameraPosition-P);',
        'keepInSight(P);\n      vec3 V=normalize(cameraPosition-P);');
    }else{
      const vary='varying vec3 benchPoint;\n';
      shader.vertexShader=vary+shader.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        benchPoint=(modelMatrix*vec4(transformed,1.)).xyz;
      `);
      shader.fragmentShader=vary+sight+'\n'+shader.fragmentShader.replace('#include <opaque_fragment>',
        'keepInSight(benchPoint);\n#include <opaque_fragment>');
    }
  };
}

// Keep the original illumination, gate occlusion, dynamic colours and near-camera
// fade. This pass only paints the surface of the existing optical component.
function finish(material,name,paint){
  const prepare=material.onBeforeCompile;
  const base=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>base+'-moon-'+name;
  material.onBeforeCompile=(shader,renderer)=>{
    prepare.call(material,shader,renderer);
    const uv='varying vec2 benchUv;\n';
    shader.vertexShader=uv+shader.vertexShader.replace('#include <uv_vertex>',
      '#include <uv_vertex>\nbenchUv=uv;');
    shader.fragmentShader=uv+shader.fragmentShader.replace('#include <opaque_fragment>',
      '{\n'+paint+'\n}\n#include <opaque_fragment>');
  };
}

// A reflected ray meets a small analytic copy of the gallery. Only the glass
// pixels do this work. No second camera, scene traversal or reflection buffer.
// The exact mirrors, centres and rotations used by the puzzle are unchanged.
function silver(material,seg){
  finish(material,'silver',`
    vec2 local=(benchUv-.5)*vec2(1.7,1.08);
    vec3 w=vec3(inverseTransformDirection(normalize(vViewPosition),viewMatrix));
    vec3 n=inverseTransformDirection(normal,viewMatrix);
    vec3 ray=reflect(-w,n);
    vec3 point=cameraPosition-w*length(vViewPosition);
    vec3 at=point-benchRoom.xyz;
    vec2 hit=vec2(benchRoom.w,7.)-at.xz*sign(ray.xz);
    vec2 range=hit/max(abs(ray.xz),vec2(.0001));
    vec3 wall=at+ray*min(range.x,range.y);
    float x=range.x<range.y?wall.z:wall.x;
    float arc=abs(fract(x/3.1+.5)-.5)*3.1;
    float height=wall.y-3.15;
    float arch=length(vec2(arc,max(0.,height)));
    float aa=min(.3,max(.018,fwidth(arch)));
    float edge=1.-smoothstep(.09,.09+aa,abs(arch-1.445));
    float trim=1.-smoothstep(.022,.022+aa,abs(arch-1.343));
    float light=max(0.,1.-abs(wall.y-1.05)*1.3);
    vec3 sky=mix(vec3(.055,.133,.302),vec3(.105,.452,.641),.5+.5*sin(ray.y*3.+.4));
    vec3 stone=mix(vec3(.042,.089,.207),vec3(.156,.204,.344),.5+.5*cos(ray.x*8.+2.*ray.z));
    vec3 gallery=mix(sky,stone,smoothstep(1.22,1.57,arch));
    gallery=mix(gallery,stone*.51,edge);
    gallery+=vec3(.344,.213,.121)*trim+vec3(.083,.157,.206)*light;
    float floorHit=1.-smoothstep(-.25,.18,wall.y);
    vec3 tile=mix(vec3(.155,.205,.353),vec3(.036,.089,.183),clamp(-ray.y*1.46,0.,1.));
    tile+=vec3(.077,.089,.151)*(.5+.5*cos(9.*ray.x-6.*ray.y+8.*ray.z));
    vec3 reflection=mix(gallery,tile,floorHit);
    float edgeLight=pow(max(0.,1.-abs(dot(w,n))),3.);
    float slash=local.x-.52*local.y+ray.x*.4-ray.z*.13;
    float sweep=exp(-83.*slash*slash)+.45*exp(-620.*(slash+.205)*(slash+.205));
    float rim=min(.85-abs(local.x),.54-abs(local.y));
    float line=1.-smoothstep(.004,.004+max(.003,fwidth(rim)),abs(rim-.043));
    vec2 tip=abs(local);
    float star=abs(tip.x-.718)*1.38+abs(tip.y-.418);
    float etch=max(line,1.-smoothstep(.045,.066,star));
    vec3 c=reflection+vec3(.41,.66,.78)*(.32+.68*edgeLight)*(.34+.65*sweep);
    outgoingLight=mix(c,vec3(.68,.926,.948),etch*.67);
  `);
  const compile=material.onBeforeCompile;
  const centre=new T.Vector4((seg.x0+seg.x1)/2,0,(seg.z0+seg.z1)/2,(seg.x1-seg.x0)/2);
  material.onBeforeCompile=(s,r)=>{
    compile(s,r);
    s.fragmentShader='uniform vec4 benchRoom;\n'+s.fragmentShader;
    s.uniforms.benchRoom={value:centre};
  };
}

const target=`
  vec2 p=benchUv*2.-1.;
  float radius=length(p),aa=clamp(fwidth(radius),.005,.095);
  float reach=max(abs(p.x),abs(p.y));
  float star=min(abs(p.x)+2.2*abs(p.y),abs(p.y)+2.2*abs(p.x));
  float line=min(abs(radius-.84),abs(radius-.52));
  float reticle=1.-smoothstep(.016,.016+aa,line);
  float crosshair=(1.-smoothstep(.46,.46+aa,star))*(1.-smoothstep(.07,.07+aa,min(abs(p.x),abs(p.y))-.18*(.47-reach)));
  float needle=(1.-smoothstep(.011,.011+aa,min(abs(p.x),abs(p.y))))*smoothstep(.37,.44,reach);
  float fired=step(.62,max(diffuseColor.r,diffuseColor.g));
  vec3 brass=mix(vec3(1.,.607,.192),vec3(.79,1.,1.),fired);
  vec3 enamel=mix(vec3(.013,.031,.09),vec3(.033,.221,.416),1.-radius);
  vec3 ring=mix(enamel,brass,max(max(reticle*.81,crosshair),needle));
  outgoingLight=ring+brass*(.12+.42*fired)*exp(-4.*radius)+vec3(0.,.36,.45)*fired;
`;

// The paper is a measuring field. All marks stay behind the original target,
// the two real projected silhouettes and the thin shadow of the carriage stem.
const parchment=`
  vec2 p=(benchUv-.5)*4.;
  vec2 q=abs(p);
  float r=length(q),edge=max(q.x,q.y),along=min(q.x,q.y);
  float aa=clamp(fwidth(edge),.003,.049);
  float grain=.5+.5*sin(158.*p.x+2.65*sin(26.*p.y)+.44*cos(28.*p.x+4.*p.y));
  float fleck=(1.-smoothstep(.012,.052,aa))*(grain-.5)*.027;
  vec3 c=mix(vec3(.948,.829,.612),vec3(.561,.686,.713),.82*smoothstep(1.16,2.72,r));
  c+=fleck+vec3(.087,.081,.055)*exp(-1.6*r*r);
  float line=abs(fract(along*4.+.5)-.5)*.25;
  float ticks=(1.-smoothstep(.007,.007+aa,line))*step(mix(1.90,1.827,step(.49,fract(along*2.+.5))),edge);
  float border=min(abs(edge-1.944),abs(edge-1.788));
  float rim=1.-smoothstep(.008,.008+aa,border);
  float fleur=abs(q.x-1.662)+abs(q.y-1.662);
  float pin=1.-smoothstep(.043,.043+aa,fleur);
  pin+=1.-smoothstep(.011,.011+aa,abs(fleur-.153));
  float ruler=min(abs(fract(p.x*2.+.5)-.5),abs(fract(p.y*2.+.5)-.5))*.5;
  float l=1.-smoothstep(.001,.001+aa,ruler);
  float star=1.-smoothstep(.006,.006+aa,max(abs(fract(p.x*2.+.5)-.5),abs(fract(p.y*2.+.5)-.5))*.5);
  c=mix(c,vec3(.217,.328,.383),(.072*l+.19*star)*(1.-smoothstep(1.6,1.8,edge)));
  c=mix(c,vec3(.103,.167,.242),clamp(ticks+rim*.73+pin,0.,1.)*.76);
  c*=1.-.25*smoothstep(1.872,2.05,edge);
  outgoingLight=c;
`;

const reticle=`
  vec2 p=abs(benchUv-.5);
  float border=max(p.x,p.y);
  float line=1.-smoothstep(.235,.469,border);
  float complete=step(.885,diffuseColor.r);
  vec3 trace=mix(vec3(.777,.292,.025),vec3(.019,.605,.579),complete);
  outgoingLight=mix(vec3(.208,.056,.023),trace,line)+line*vec3(.214,.17,.065);
`;

const silhouette=`
  vec2 p=(benchUv-.5)*2.;
  float edge=max(abs(p.x),abs(p.y)),r=length(p),aa=clamp(fwidth(r),.004,.055);
  float circle=1.-smoothstep(.016,.016+aa,abs(r-.665));
  float eight=min(abs(p.x)+abs(p.y),1.31*max(abs(p.x),abs(p.y)));
  float border=1.-smoothstep(.014,.014+aa,abs(eight-.774));
  float s=abs(p.x)*1.37+abs(p.y);
  float star=1.-smoothstep(.131,.131+aa,s*.47+min(abs(p.x),abs(p.y))*.96);
  float seam=1.-smoothstep(.009,.009+aa,abs(edge-.83));
  vec3 foil=mix(vec3(.416,.209,.064),vec3(.92,.638,.181),.52+.48*cos((p.x+p.y)*4.1));
  vec3 c=mix(vec3(.018,.04,.108),vec3(.047,.105,.167),.69+.31*cos(6.*r));
  c=mix(c,foil,min(1.,border+circle*.87+seam+star));
  outgoingLight=c+outgoingLight*.16;
`;

// Cut the 45° bearings into the floor beneath the real five seats. Light
// spreads only under mirrors that are currently reached by the gold ray.
const dial=`
  vec3 w=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
  vec2 p=(cameraPosition-w*length(vViewPosition)).xz;
  vec2 q=vec2(12.);
  float strength=0.;
  for(int i=0;i<5;i++){
    vec2 d=p-opticSeats[i].xy;
    if(dot(d,d)<dot(q,q)){q=d;strength=opticSeats[i].z;}
  }
  float r=length(q),aa=clamp(fwidth(r),.002,.083);
  if(r<1.32){
    float lit=clamp(strength,0.,1.);
    float ring=min(abs(r-.868),abs(r-1.058));
    float contour=1.-smoothstep(.009,.009+aa,ring);
    float radial=min(min(abs(q.x),abs(q.y)),abs(abs(q.x)-abs(q.y))*.7071);
    float tick=radial*1.28+abs(r-.978)*.628;
    float mark=1.-smoothstep(.047,.047+aa,tick);
    float fade=1.-smoothstep(.652,.95,r);
    vec3 c=outgoingLight;
    c*=1.-.49*fade;
    c=mix(c,vec3(.038,.048,.133),.62*(1.-smoothstep(1.034,1.143,r)));
    vec3 gold=mix(vec3(.472,.321,.146),vec3(.953,.629,.194),lit);
    float inlay=min(1.,.79*contour+mark);
    c=mix(c,gold,inlay*(1.-smoothstep(.033,.097,aa)));
    c+=lit*vec3(.135,.067,.012)*exp(-30.*(r-.96)*(r-.96));
    outgoingLight=c;
  }`;

const yard=`
  vec3 w=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
  vec2 p=(cameraPosition-w*length(vViewPosition)).xz-projector.xy;
  float x=abs(p.x);
  float s=abs(p.y-projector.z);
  float aa=clamp(fwidth(p.x)+fwidth(p.y),.001,.062);
  float side=abs(x-.831);
  float trim=min(abs(x-.809),abs(x-.907));
  float marks=min(abs(x-.326),trim);
  float line=1.-smoothstep(.012,.012+aa,marks);
  float v=abs(fract((p.y+.12)*2.+.5)-.5)*.5;
  float tick=1.-smoothstep(.011,.011+aa,v);
  float runway=(1.-smoothstep(-.55,-.422,p.y)) * smoothstep(-9.926,-9.779,p.y);
  vec3 c=mix(outgoingLight,vec3(.033,.052,.118),
      .68*(1.-smoothstep(.872,1.,x))*runway);
  float scale=max(.59*line, .7*tick*(1.-smoothstep(.078,.117,side)));
  c=mix(c,mix(vec3(.51,.344,.16),vec3(.73,.56,.218),1.-smoothstep(.17,.7,s)),
    runway*scale*(1.-smoothstep(.033,.075,aa)));
  float beam=1.-smoothstep(.08,.73,length(vec2(p.x,p.y-projector.z+.11)));
  float base=1.-smoothstep(.44,.89,length(p-vec2(0.,.16)));
  c*=1.-max(.54*beam,.47*base);
  outgoingLight=c;`;

function bed(room,gate,panel){
  const points=room.gallery.artSlots.pedestalPositions.map(({x,z})=>new T.Vector3(x,z,0));
  const track=new T.Vector3(panel.objX,panel.lampZ,panel.objZ-panel.lampZ);
  for(const item of room.moonCourts?.courts??[]){
    const floor=item.item.floor;
    if(floor!=='MirrorFloor'&&floor!=='PanelFloor')continue;
    const bench=floor==='MirrorFloor';
    item.models[1].traverse(o=>{
      if(!o.isMesh||o.material?.name!=='Courts floor'||!o.material.isMeshLambertMaterial)return;
      const m=o.material;
      finish(m,bench?'mirror-bed':'workshop-bed',bench?dial:yard);
      const install=m.onBeforeCompile;
      m.onBeforeCompile=(s,r)=>{
        install(s,r);
        const decl=bench?'uniform vec3 opticSeats[5];':'uniform vec3 projector;';
        s.fragmentShader=decl+'\n'+s.fragmentShader;
        if(bench)s.uniforms.opticSeats={value:points};
        else s.uniforms.projector={value:track};
      };
    });
  }
  let previous;
  return ()=>{
    track.z=panel.objZ-panel.lampZ;
    if(previous===gate.traceSegments)return;
    previous=gate.traceSegments;
    for(const point of points)point.z=0;
    points[3].z=1;points[4].z=gate.hit?1:0;
    for(const part of previous)if(part.end==='mirror')points[part.mirror].z=1;
  };
}

export function paintInstruments(room){
  if(!room.shadowBoards)return;
  const {artSlots,gate}=room.gallery;
  const theatre=room.silhouetteCourt,panel=room.gates[2].gate;
  const glass=new Set(artSlots.mirrors.map(item=>item.glassPane.material));
  for(const material of glass)silver(material,gate.seg);
  const update=bed(room,gate,panel);
  const actor=room.mood.benchActor={value:new T.Vector3()};
  // The route can approach the sensor from either end of the gallery.
  // Solve checks a radius, so its rear face needs the same visible mark.
  artSlots.disc.material.side=T.DoubleSide;
  finish(artSlots.disc.material,'iris',target);
  clearSight(artSlots.disc.material,actor);
  // The emitter shares its material with all ray cores. Limit masking to
  // the housing itself so that the course of the beam is always visible.
  artSlots.lens.material=artSlots.lens.material.clone();
  clearSight(artSlots.lens.material,actor);
  finish(theatre.screenFace.material,'paper',parchment);
  finish(panel.holeMat,'target',reticle);
  finish(theatre.modernTargets[0][0].material,'target',reticle);
  // The carriage and stem used to share a lacquer. Restrict the engraving
  // to the square that actually casts the shadow, even in the fallback rig.
  const dark=panel.obj.material,coat=dark.clone();
  coat.onBeforeCompile=dark.onBeforeCompile;
  coat.customProgramCacheKey=dark.customProgramCacheKey;
  panel.obj.material=coat;
  finish(coat,'foil',silhouette);
  for(const lamp of panel.pips)finish(lamp.material,'witness',`
    vec2 p=benchUv*2.-1.;
    float r=length(p);
    float lit=step(.38,max(diffuseColor.g,diffuseColor.r));
    vec3 glass=mix(vec3(.024,.043,.135),vec3(.19,1.,.885),lit);
    outgoingLight=glass*(1.31-.48*r)+vec3(.75,.825,.895)*exp(-24.*dot(p-vec2(-.29,.31),p-vec2(-.29,.31)));
  `);
  return at=>{actor.value.copy(at);update()};
}

// All dependencies are local. Missing scenery leaves the original apparatus
// and its controls in place. Nothing decorative participates in ray tests.
export function fitInstruments(room,piece,material){
  if(!room.shadowBoards)return;
  clearSight(material,room.mood.benchActor,true);
  const seats=room.gallery.artSlots,gate=room.gallery.gate;
  const {silhouetteCourt:theatre,shadowArt}=room,panel=room.gates[2].gate;
  const foot=piece('OpticFoot'),frame=piece('Speculum'),eye=piece('Oculus');
  const hood=piece('LightCase'),arch=piece('ProjectionFrame'),bezel=piece('Witness'),wheel=piece('CompassWheel');
  const watch=piece('NightWatch');
  const copy=asset=>{
    const o=asset.clone();o.raycast=asset.raycast;
    return o;
  };
  if(foot){
    const positions=seats.pedestalPositions;
    const set=new T.InstancedMesh(foot.geometry,foot.material,positions.length);
    set.name=foot.name;set.raycast=foot.raycast;
    const transform=new T.Matrix4();
    positions.forEach(({x,z},i)=>set.setMatrixAt(i,transform.makeTranslation(x,0,z)));
    gate.group.add(set);
    for(const m of shadowArt.models)if(m.userData.shadowArt==='MirrorPedestal')m.visible=false;
    for(const m of seats.oldPedestals)m.visible=false;
  }
  for(const slot of seats.mirrors){
    if(frame){
      for(const m of slot.frameParts)m.visible=false;
      for(const m of slot.pivot.children)if(m.userData.shadowArt==='MirrorFrame')m.visible=false;
      const rim=copy(frame);rim.position.copy(slot.glassPane.position);
      slot.pivot.add(rim);
    }
    if(wheel){
      const turn=slot.mirror.controlHandle;
      turn.add(copy(wheel));
    }
  }
  if(wheel)theatre.wheel.add(wheel);
  const cap=piece('BeaconCap'),stand=piece('SurveyStand'),cart=piece('Trolley'),track=piece('Track');
  if(cap)for(const head of theatre.sourceHeads)head.add(copy(cap));
  if(stand)theatre.sourceStand.add(stand);
  if(cart)theatre.carriage.add(cart);
  if(track)room.panelWorkshop.rail.add(track);
  if(eye){
    seats.rim.visible=false;seats.receiver.add(eye);
  }
  if(hood){
    hood.position.copy(seats.lens.position);hood.rotation.copy(seats.lens.rotation);
    seats.emitter.visible=false;gate.group.add(hood);
  }
  if(arch){
    for(const m of theatre.artSlots.device)m.visible=false;
    // The last bridge masks the paper when looking through the previous room.
    // Three does not inherit layers from a parent. The surround and inserts
    // must follow their host layer when the camera crosses back, too.
    arch.layers=theatre.screenFace.layers;
    arch.position.copy(theatre.screenFace.position);theatre.group.add(arch);
    if(watch){
      watch.layers=arch.layers;arch.add(watch);
      theatre.nightWatch=watch;
    }
  }
  // The legacy three-size exercise still has all three indicators. A fresh
  // game has two trials, so centre that pair in the same crown.
  if(bezel)for(const [i,source] of panel.pips.entries()){
    if(theatre.mode==='twin')source.position.x=panel.objX+.34*(i-.5);
    const ring=copy(bezel);ring.layers=source.layers;source.add(ring);
  }
}
