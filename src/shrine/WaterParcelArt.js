import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { TRANSFORM_TIME } from './WaterAdventureState.js';

const finishes = {
  IceBlock: 'Glacial ice', LiquidParcel: 'Stream water', VapourParcel: 'Condensed mist',
  IceBridge: 'Glacial ice', WaterBridge: 'Stream water', TankWater: 'Stream water', ChannelDrop: 'Travelling drop',
};
let pending;

function load() {
  if (!pending) {
    pending = new GLTFLoader().loadAsync('assets/models/adventure/mumu-water-parcel.glb').then(({scene}) => {
      const parts = {};
      for (const [name, finish] of Object.entries(finishes)) {
        const part = scene.getObjectByName(name);
        if (!part?.children.some(m => m.isMesh && m.material.name === finish)
            || !part.children.every(m => m.geometry?.attributes.color)) throw Error('Water sculpture ' + name);
        for (const m of part.children) {
          m.material.depthWrite = false;
          m.material.side = THREE.FrontSide;
          m.material.envMapIntensity = .65;
          m.material.userData.outlineParameters = { visible: false };
          m.userData.cameraIgnored = true;
          m.userData.waterParcel = name;
          m.receiveShadow = true;
          m.castShadow = false;
          if ((finish === 'Stream water' || name === 'VapourParcel') && m.morphTargetInfluences?.length !== 2) {
            throw Error('Water sculpture has no Blender motion keys');
          }
        }
        parts[name] = part;
      }
      return parts;
    }).catch(error => {
      pending = null;
      console.warn('[물의 팔찌] 기존 물 조형을 사용합니다.', error.message);
      return null;
    });
  }
  return pending;
}

// Keep the same Mesh object. Placement, overhead carrying and shrine state all
// use this object as their transform, including the tall ice in the glass tank.
function dress(node, source) {
  const part = source.clone(true);
  const main = part.children.find(m => m.material.name === finishes[source.name]);
  node.clear();
  node.geometry = main.geometry;
  node.material = main.material.clone();
  node.castShadow = false;
  node.receiveShadow = true;
  node.userData.waterParcel = source.name;
  node.updateMorphTargets();
  for (const detail of [...part.children]) if (detail !== main) node.add(detail);
  return node;
}

export function registerWaterParcelArt(room) {
  const art = room.waterParcelArt = {loaded:false};
  room.ready = Promise.all([room.ready, load()]).then(([ready, parts]) => {
    if (!parts) return ready;
    for (const {gate} of room.gates) {
      dress(gate.ice, parts.IceBlock);
      gate.iceMat = gate.ice.material;
      const liquid = dress(gate.liquid, parts.LiquidParcel);
      const ripples = [liquid, ...liquid.children];
      const mist = parts.VapourParcel.clone(true);
      gate.cloud.clear();
      gate.cloud.add(mist);
      for (const bead of gate.glints.children) {
        const drop = parts.ChannelDrop.children[0];
        bead.geometry = drop.geometry;
        bead.material = drop.material;
        bead.castShadow = false;
        bead.userData.waterParcel = 'ChannelDrop';
      }
      if (gate.kind === 'cycle') {
        dress(gate.bridgeIce, parts.IceBridge);
        const river = dress(gate.bridgeWater, parts.WaterBridge);
        ripples.push(river, ...river.children);
      }
      if (gate.kind === 'flow') {
        // The native tank stretches its 1 cm starting layer 256 times when full.
        const column = parts.TankWater.clone(true);
        column.scale.y = .01 / 2.56;
        gate.tank.material.visible = false;
        gate.tank.add(column);
        ripples.push(...column.children);
      }
      const paint = gate.paint.bind(gate);
      gate.paint = () => {
        paint();
        const change = gate.state.transition;
        if (gate.bridgeIce) {
          gate.bridgeIce.material.emissive.copy(gate.iceMat.emissive);
          gate.bridgeIce.material.emissiveIntensity = gate.iceMat.emissiveIntensity;
          // The melted sheet gathers at the mouth of its drain while the
          // original parcel travels down the glass pipe to the lower bowl.
          const drain = gate.state.zone === 'bridge' && gate.state.motion?.zone === 'bowl'
            ? Math.min(1, gate.state.motion.t / (gate.state.motion.duration * .7)) : 0;
          gate.bridgeWater.scale.set(1 - drain * drain, 1 - .8 * drain, (1 - drain) ** 2);
          if (drain === 1) gate.bridgeWater.visible = false;
        }
        // Freezing damps the surface over the same .85 seconds as the bracelet.
        // Ice becomes walkable or movable only when the original state changes.
        const moving = change?.to === 'ice' ? Math.max(0, 1 - change.t / TRANSFORM_TIME) : 1;
        const a = (.5 + .5 * Math.sin(gate.time * 1.64)) * moving;
        const b = (.5 + .5 * Math.cos(gate.time * 1.17 + .47)) * moving;
        for (const m of ripples) {
          m.morphTargetInfluences[0] = a;
          m.morphTargetInfluences[1] = b;
        }
        if (gate.cloud.visible) for (const m of mist.children) {
          m.morphTargetInfluences[0] = .5 + .5 * Math.sin(gate.time * 1.58);
          m.morphTargetInfluences[1] = .5 + .5 * Math.sin(gate.time * 1.92 + 1.13);
        }
      };
      gate.paint();
    }
    art.loaded = true;
    return ready;
  });
  return room;
}
