import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// The Blender file lays the specimens out side by side. Runtime placement and
// growth axes are local to the root of each specimen.
const parts = new Map();
const tuftNames = ['Windgrass', 'Bents', 'Chamomile', 'Oat'];
let loading;
export let fieldworkBark = null;
export let fieldworkCanopy = null;
const modelListeners = new Set();
const barkListeners = new Set();
const canopyListeners = new Set();

// Registering a scene part never starts a download. The boot sequence opens
// these requests once the models and modules needed to play are available.
export function whenFieldworkReady(apply) {
  if (parts.size) apply();
  else modelListeners.add(apply);
}

export function whenWoodlandTexturesReady(bark, canopy) {
  if (fieldworkBark) bark(fieldworkBark);
  else barkListeners.add(bark);
  if (fieldworkCanopy) canopy(fieldworkCanopy);
  else canopyListeners.add(canopy);
}

function notify(listeners, value) {
  for (const fn of listeners) {
    try { fn(value); }
    catch (error) { console.error('[fieldwork] Could not attach scene artwork:', error); }
  }
  listeners.clear();
}

export function loadFieldworkAssets() {
  return loading ??= Promise.all([loadSpecimens(),new THREE.TextureLoader().loadAsync('assets/textures/fieldwork-bark-v01.jpg').then(texture=>{
    texture.colorSpace=THREE.SRGBColorSpace;
    texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
    texture.flipY=false;
    texture.anisotropy=4;
    fieldworkBark=texture;
    notify(barkListeners, texture);
  }).catch(error=>console.warn('[fieldwork] Using the original bark grain:',error.message)),
    new THREE.TextureLoader().loadAsync('assets/textures/fieldwork-canopy-v01.png').then(texture=>{
      texture.colorSpace=THREE.SRGBColorSpace;
      texture.flipY=false;
      texture.anisotropy=4;
      fieldworkCanopy=texture;
      notify(canopyListeners, texture);
    }).catch(error=>console.warn('[fieldwork] Using the original leaf sprays:',error.message))]);
}

function loadSpecimens() {
  return new GLTFLoader().loadAsync('assets/models/adventure/wayfarer-fieldwork-v01.glb').then(({ scene }) => {
    scene.updateMatrixWorld(true);
    for (const name of [...tuftNames, 'Waxmyrtle', 'SurveyRack', 'Stormfold', 'RidgeBell', 'OchrePennon', 'ReedPennon', 'WaxmyrtleDistance']) {
      const mesh = scene.getObjectByName(name);
      if(name==='WaxmyrtleDistance'&&!mesh)continue;
      if (!mesh?.isMesh || !mesh.geometry.attributes.color) throw Error('Missing field specimen ' + name);
      const geometry = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
      const origin = mesh.getWorldPosition(new THREE.Vector3());
      geometry.translate(-origin.x, -origin.y, -origin.z);
      geometry.computeBoundingBox();
      geometry.computeBoundingSphere();
      if (tuftNames.includes(name)) {
        const p = geometry.attributes.position, h = geometry.boundingBox.max.y;
        const weight = Float32Array.from({length: p.count}, (_, i) => THREE.MathUtils.clamp(p.getY(i) / h, 0, 1));
        geometry.setAttribute('bendWeight', new THREE.BufferAttribute(weight, 1));
        geometry.userData.nativeHeight = h;
      }
      mesh.material.userData.outlineParameters = {visible: false};
      parts.set(name, { geometry, material: mesh.material });
    }
    notify(modelListeners);
  }).catch(error => {
    parts.clear();
    console.warn('[fieldwork] Original field assets retained:', error.message);
  });
}

export function fieldworkTufts() {
  return parts.size ? tuftNames.map(name => parts.get(name).geometry) : null;
}

export function fieldworkPart(name) {
  return parts.get(name);
}
