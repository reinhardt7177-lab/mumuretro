import * as THREE from 'three';
import { sfx } from '../core/Audio.js';
import { toon } from '../render/Toon.js';
import { landmarkFrame } from './LandmarkAssets.js';
import { buildMeshGroundCollider } from './MeshGroundCollider.js';
import { fieldworkPart, whenFieldworkReady } from './FieldworkAssets.js';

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

export function buildWindDiscovery(planet, plan, carpet) {
  const dir = planet.latLonToPos(14, 5).normalize();
  const frame = landmarkFrame(planet, dir, d => carpet.liftAt(d));
  const front = planet.surfaceAt(plan.overlook).sub(frame.position).projectOnPlane(frame.normal).normalize();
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
    dir, group, record: RECORD, resolve: collider.resolve,
    get discovered() { return discovered; },
    restore(value) { discovered = value === true; resonance = 0; },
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
    },
    update(dt, player) {
      const foundNow = !discovered && player.grounded
        && player.position.dot(dir) > player.position.length() * nearbyDot;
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
      return foundNow;
    },
  };
}
