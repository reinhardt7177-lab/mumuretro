import * as THREE from 'three';
import { sfx } from '../core/Audio.js';
import { toon } from '../render/Toon.js';
import { landmarkFrame } from './LandmarkAssets.js';
import { buildMeshGroundCollider } from './MeshGroundCollider.js';
import { fieldworkPart, whenFieldworkReady } from './FieldworkAssets.js';
import { createWindSong } from './WindSong.js';
import { buildWindGrove } from './WindGrove.js';

const RECORD = {
  key: 'trail-wind-bell',
  text: '바람고개 기슭에서 바람종을 발견했다. 길이가 다른 세 종이 바람에 차례로 울렸다.',
};
const DISCOVERY_RADIUS = 3.1;
const MAST_TOP = 6.2;

function supportOnSlope(footing, planet, carpet, material) {
  // A shared rail keeps both piers upright. Extend only the exposed footing
  // into its own hillside, following gravity at each point around the hexagon.
  const {radiusBottom,height,radialSegments}=footing.geometry.parameters;
  const corners=Array.from({length:radialSegments},(_,i)=>{
    const a=-i*2*Math.PI/radialSegments;
    return new THREE.Vector3(radiusBottom*Math.sin(a),-height/2,radiusBottom*Math.cos(a));
  });
  const top=[],bottom=[];
  let exposure=0;
  for(let i=0;i<corners.length;i++){
    for(let j=0;j<4;j++){
      const lip=corners[i].clone().lerp(corners[(i+1)%corners.length],j/4);
      const world=footing.localToWorld(lip.clone()),up=world.clone().normalize();
      const ground=planet.R+planet.groundHeightAt(up)+carpet.liftAt(up);
      const gap=world.length()-ground;
      exposure=Math.max(exposure,gap);
      top.push(lip);
      bottom.push(footing.worldToLocal(world.addScaledVector(up,-Math.max(0,gap)-.10)));
    }
  }
  if(exposure<.015)return;
  const positions=[],indices=[];
  for(let i=0;i<top.length;i++){
    const j=(i+1)%top.length,offset=positions.length/3;
    for(const p of [top[i],top[j],bottom[j],bottom[i]])positions.push(p.x,p.y,p.z);
    indices.push(offset,offset+1,offset+2,offset,offset+2,offset+3);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  const foundation=new THREE.Mesh(geometry,material);
  foundation.name='wind-bell-slope-foundation';
  foundation.castShadow=foundation.receiveShadow=true;
  footing.add(foundation);
}

function buildBanner(parent, name, color, height, length) {
  const pennon=fieldworkPart(name);
  if(pennon){
    const geometry=pennon.geometry.clone(),rest=pennon.geometry.attributes.position;
    const p=geometry.attributes.position,uv=geometry.attributes.uv;
    p.setUsage(THREE.DynamicDrawUsage);
    const mat=pennon.material.clone();
    mat.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',
        '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse+=diffuseColor.rgb*.24;');
    };
    const fabric=new THREE.Mesh(geometry,mat);
    fabric.name=name;fabric.position.y=height;fabric.frustumCulled=false;fabric.userData.cameraOccluder=false;
    parent.add(fabric);
    return time=>{
      for(let i=0;i<p.count;i++){
        const u=uv.getX(i),v=uv.getY(i);
        const rise=Math.sin(time*3.2-u*7)*.16*u;
        const curl=Math.sin(time*2.25-u*5+v*.85)*.21*u;
        p.setXYZ(i,rest.getX(i)*length,rest.getY(i)+rise,rest.getZ(i)+curl);
      }
      p.needsUpdate=true;
      geometry.computeVertexNormals();
    };
  }
  const panels = 14;
  const positions = new THREE.BufferAttribute(new Float32Array((panels + 1) * 6), 3);
  positions.setUsage(THREE.DynamicDrawUsage);
  const faces = [];
  for (let i = 0; i < panels * 2; i += 2) faces.push(i, i + 1, i + 2, i + 2, i + 1, i + 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', positions);
  geometry.setIndex(faces);
  const fabric = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
  fabric.position.y = height;
  fabric.frustumCulled = false;
  fabric.userData.cameraOccluder = false;
  parent.add(fabric);
  return time => {
    for (let i = 0; i <= panels; i++) {
      const u = i / panels;
      const lift = Math.sin(time * 4.1 - u * 7) * .26 * u - .34 * u;
      const width = .36 * (1 - .8 * u);
      const side = Math.sin(time * 2.3 - u * 4) * .22 * u;
      positions.setXYZ(i * 2, u * length, lift + width, side);
      positions.setXYZ(i * 2 + 1, u * length, lift - width, side - .12 * u);
    }
    positions.needsUpdate = true;
  };
}

export function buildWindDiscovery(planet, plan, carpet, preview = false) {
  const descent = planet.latLonToPos(14,5).normalize();
  const flank = descent.clone().cross(plan.overlook).normalize();
  // A level shelf below the terraced cliff, opposite the last plume.
  const dir = plan.overlook.clone().lerp(descent,1.84).addScaledVector(flank,-6.35/planet.R).normalize();
  const frame = landmarkFrame(planet, dir, d => carpet.liftAt(d));
  const front = flank.clone().addScaledVector(plan.overlook.clone().projectOnPlane(dir).normalize(),.38)
    .projectOnPlane(frame.normal).normalize();
  const right = frame.normal.clone().cross(front).normalize();
  const group = new THREE.Group();
  group.name = 'ridgeside-wind-bell';
  group.position.copy(frame.position);
  group.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, frame.normal, front));

  const stonework = new THREE.Group();
  group.add(stonework);
  const slate = toon(0x63787a);
  const stoneEdge = toon(0xb1b49a);
  const darkOak = toon(0x4f392a);
  const bronze = new THREE.MeshStandardMaterial({ color: 0xd09343, metalness: .42, roughness: .36 });
  const patina = new THREE.MeshStandardMaterial({ color: 0x4dbaaa, metalness: .24, roughness: .4, emissive: 0x257d70, emissiveIntensity: .18 });

  function add(parent, geometry, material, x, y, z) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = parent === stonework;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  for (const side of [-1, 1]) {
    const x = side * 1.16;
    const footing = add(stonework, new THREE.CylinderGeometry(.43, .59, .42, 6), stoneEdge, x, .04, 0);
    footing.rotation.y = .28 * side;
    supportOnSlope(footing,planet,carpet,slate);
    const pier = add(stonework, new THREE.CylinderGeometry(.23, .38, 3.05, 6), slate, x - side * .09, 1.53, 0);
    pier.rotation.z = side * .06;
    add(stonework, new THREE.CylinderGeometry(.32, .35, .19, 6), stoneEdge, x - side * .17, 2.83, 0);
  }
  const beam = add(stonework, new THREE.BoxGeometry(2.66, .19, .31), darkOak, 0, 2.99, 0);
  beam.rotation.z = .035;
  const mastBase = 3;
  add(stonework, new THREE.CylinderGeometry(.05, .095, MAST_TOP - mastBase, 8), darkOak, -.94, (MAST_TOP + mastBase) / 2, 0);
  const marker = add(group, new THREE.OctahedronGeometry(.24), patina, -.94, MAST_TOP, 0);
  marker.name = 'wind-bell-emblem';
  add(group, new THREE.TorusGeometry(.39, .041, 6, 24), bronze, -.94, MAST_TOP, 0);

  const banner = new THREE.Group();
  banner.position.x = -.94;
  banner.rotation.y = .67;
  group.add(banner);
  let animateGold = buildBanner(banner, 'OchrePennon', 0xeab049, 5.76, 2.55);
  let animateTeal = buildBanner(banner, 'ReedPennon', 0x55b9a9, 5.05, 1.65);

  const fallbackBells=[];
  const bells = [-.59, 0, .59].map((x, index) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 2.88, 0);
    group.add(pivot);
    const length = .66 + index * .16;
    const profile = [[.105, -length + .12], [.16, -length], [.21, -length], [.14, -length + .13], [.15, -.11], [.085, 0]];
    add(pivot, new THREE.CylinderGeometry(.017, .017, .37, 5), darkOak, 0, -.16, 0);
    const casting=fieldworkPart('RidgeBell');
    if(casting){
      const bell=add(pivot,casting.geometry,casting.material,0,-.33,0);
      bell.scale.set(1+index*.055,length/.65,1+index*.055);
    }else{
      const shell=add(pivot, new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 14), bronze, 0, -.33, 0);
      const clapper=add(pivot, new THREE.OctahedronGeometry(.105), patina, 0, -.4 - length, 0);
      fallbackBells.push({shell,clapper,index,length});
    }
    return pivot;
  });

  const collider = buildMeshGroundCollider(planet, stonework);
  const song = createWindSong();
  const grove = buildWindGrove(planet,plan,carpet,descent,dir,group,song);
  const inReach = position => position.dot(dir) > position.length() * nearbyDot;
  let chorus = 0, turn = null, showSong = false;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const nearbyDot = Math.cos(DISCOVERY_RADIUS / planet.R);
  const cameraSiteDot = Math.cos(5.5 / planet.R);
  const focus = new THREE.Vector3();
  const sample = new THREE.Vector3();
  let discovered = false;
  let time = 0;
  let resonance = 0;
  animateGold(0);
  animateTeal(.8);
  if(fallbackBells.length)whenFieldworkReady(()=>{
    const casting=fieldworkPart('RidgeBell');
    if(!casting)return;
    for(const {shell,clapper,index,length} of fallbackBells){
      shell.geometry.dispose();shell.geometry=casting.geometry;shell.material=casting.material;
      shell.scale.set(1+index*.055,length/.65,1+index*.055);
      clapper.visible=false;clapper.removeFromParent();clapper.geometry.dispose();
    }
    fallbackBells.length=0;
    for(const cloth of [...banner.children]){
      cloth.removeFromParent();cloth.geometry.dispose();cloth.material.dispose();
    }
    animateGold=buildBanner(banner,'OchrePennon',0xeab049,5.76,2.55);
    animateTeal=buildBanner(banner,'ReedPennon',0x55b9a9,5.05,1.65);
    animateGold(time);animateTeal(time+.8);
  });

  return {
    dir, group, grove, song, preview, record: RECORD, resolve: collider.resolve,
    get chorus() { return chorus; },
    get remaining() { return grove.sites.find((site,i)=>!song.has(i)); },
    get discovered() { return discovered; },
    restore(state) {
      discovered = state.windBell === true;
      song.restore(state);
      resonance = chorus = 0;
      turn = null;
    },
    prompt(position) {
      if (chorus>0 || !inReach(position) || song.count !== 3) return null;
      return song.complete ? 'E — 제비의 노래 다시 듣기' : 'E — 제비깃 세 장으로 바람종 울리기';
    },
    ring() {
      if (chorus > 0) return null;
      discovered = true;
      const first = song.perform();
      resonance = 2.6;
      chorus = 5;
      showSong = !calm.matches;
      sfx('swallow_song');
      return {kind:'wind-song',message:first?'세 종이 화음을 이뤘다. 제비들이 대답하듯 날아오른다.':'바람종 위로 제비가 다시 날아오른다.'};
    },
    // The pickup introduces the view only while idle. Never steer a moving player.
    reveal(input) {
      if (!calm.matches && !song.complete) turn = {time:0,pitch:input.camPitch,dist:input.camDist};
    },
    frameView(dt, player, engine, input, intent) {
      if (intent.x || intent.y || intent.jump || input.turning || calm.matches) showSong=false;
      if (!turn) return;
      if (intent.x || intent.y || intent.jump || input.turning || turn.pitch!==input.camPitch
        || turn.dist!==input.camDist || calm.matches || !player.grounded) { turn=null; return; }
      const angle = Math.atan2(descent.dot(engine.camRight),descent.dot(engine.camFwd));
      const step = Math.min(1,dt*4.8,dt/Math.max(.001,1.1-turn.time));
      engine.camFwd.applyAxisAngle(player.up,THREE.MathUtils.clamp(angle*step,-dt*2.25,dt*2.25));
      turn.time+=dt;
      if(turn.time>=1.6 || Math.abs(angle)<.001)turn=null;
    },
    clearCamera(camera, player, lookHeight) {
      if (player.up.dot(dir) < cameraSiteDot) return;
      focus.copy(player.position).addScaledVector(player.up, lookHeight);
      let rise = 0;
      // The rocky lip can hide the player even with the camera above the terrain.
      for (let i = 1; i <= 12; i++) {
        const t = i / 12;
        sample.copy(focus).lerp(camera.position, t);
        const radius = sample.length();
        sample.multiplyScalar(1 / radius);
        const surface = planet.R + planet.groundHeightAt(sample) + carpet.liftAt(sample);
        rise = Math.max(rise, (surface + .52 - radius) / t);
      }
      if (rise > 0) {
        camera.position.addScaledVector(player.up, rise);
        camera.lookAt(focus);
      }
      if (showSong && chorus>0) {
        const weight=THREE.MathUtils.smoothstep(Math.min(5-chorus,chorus),0,.85);
        camera.lookAt(focus.lerp(sample.copy(frame.position).addScaledVector(dir,3.25),weight*.70));
      }
    },
    update(dt, player, equipped) {
      chorus = Math.max(0,chorus-dt);
      const picked=grove.update(dt,player,equipped,calm.matches,Math.max(0,(chorus-2)/3));
      const foundNow = !discovered && player.grounded && inReach(player.position);
      if (foundNow) {
        discovered = true;
        resonance = 1.65;
        sfx('wind_bell');
      }
      resonance = Math.max(0, resonance - dt);
      if (!calm.matches) {
        time += dt;
        animateGold(time);
        animateTeal(time + .8);
        bells.forEach((bell, i) => {
          bell.rotation.z = Math.sin(time * (2 + i * .34) + i) * (.09 + resonance * .12);
        });
        marker.rotation.y = time * .6;
      }
      patina.emissiveIntensity = discovered ? .8 + resonance * .4 : .28 + .19 * Math.sin(time * 2.2);
      if(picked>=0){
        sfx(['wind_low','wind_mid','wind_high'][picked]);
        return song.count===3 ? '제비깃 세 장을 모았다. 금빛 천 아래에서 바람종을 울려 보자.'
          : '제비깃 '+song.count+'/3 · '+this.remaining.label+'에 또 한 장이 반짝인다.';
      }
      return foundNow ? RECORD.text : null;
    },
  };
}
