// Blender-made cookware is optional. The original camp remains playable when
// loading fails. Field specimens share their geometry with the foraging sites.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { INGREDIENTS, RECIPES } from '../data/recipes.js';

const specimensByKey = {
  fruit: ['fruit_ripe', .74], mushroom: ['mushroom_umbrella_ring', .42],
  herb: ['herb_paired_toothed', .39], salt: ['shard_cube', 1.13],
};

export async function loadKitchenCraft() {
  try {
    const {scene} = await new GLTFLoader().loadAsync('assets/models/adventure/mumu-landing-kitchen.glb');
    const expected = ['Range', 'HearthStone', 'Firebed', 'IngredientPlate', 'FlameOuter', 'FlameInner',
      ...RECIPES.map(r => r.id), ...Object.keys(INGREDIENTS).filter(key => !specimensByKey[key])];
    const templates = new Map();
    for (const name of expected) {
      const part = scene.getObjectByName(name);
      if (!part?.children.length || !part.children.every(m => m.isMesh && m.geometry.attributes.color)) {
        throw Error('Missing kitchen model ' + name);
      }
      part.traverse(mesh => {
        if (!mesh.isMesh) return;
        mesh.castShadow = name === 'Range' || name === 'HearthStone';
        mesh.receiveShadow = true;
        mesh.userData.cameraOccluder = name === 'Range';
        mesh.material.userData.outlineParameters = { visible: false };
        mesh.userData.kitchenCraft = name;
      });
      templates.set(name, part);
    }
    return { attach: options => attach(templates, options) };
  } catch (error) {
    console.warn('[부엌] 모닥불의 기본 조형을 사용합니다.', error.message);
    return null;
  }
}

function attach(templates, {group, plates, fallback, broth, groundY, specimens}) {
  const floor = groundY(0, 0);
  const picked = new Map();
  function setSpecimens(library) {
    for (const [key, [name]] of Object.entries(specimensByKey)) {
      const fieldMesh = library?.get(name);
      if (!fieldMesh || picked.has(key)) continue;
      const template = fieldMesh.clone();
      if (key === 'fruit') {
        // The picked fruit keeps its calyx, leaf, and a short segment of stem.
        const geometry = fieldMesh.geometry.clone();
        const positions = geometry.attributes.position;
        for (let i = 0; i < positions.count; i++) {
          const y = positions.getY(i);
          if (y > .210) positions.setY(i, .210 + (y - .210) * .25);
        }
        geometry.computeVertexNormals();
        geometry.computeBoundingSphere();
        geometry.computeBoundingBox();
        template.geometry = geometry;
      }
      if (!template.geometry.boundingBox) template.geometry.computeBoundingBox();
      picked.set(key, template);
    }
    for (const p of plates) if (picked.has(p.key) && !p.carving) p.shownKey = undefined;
  }
  setSpecimens(specimens);
  function add(name, x, y, z) {
    const part = templates.get(name).clone(true);
    part.position.set(x, y, z);
    group.add(part);
    return part;
  }
  group.remove(...fallback);
  add('Range', 0, floor, 0);
  add('Firebed', 0, floor, 0);
  const sourceStone = templates.get('HearthStone').children[0];
  const stones = new THREE.InstancedMesh(sourceStone.geometry, sourceStone.material, 8);
  stones.name = 'Hearthstone ring';
  stones.castShadow = stones.receiveShadow = true;
  stones.userData.cameraOccluder = false;
  stones.userData.kitchenCraft = 'HearthStone';
  const frame = new THREE.Object3D();
  for (let i = 0; i < stones.count; i++) {
    const angle = i * Math.PI / 4, x = .604 * Math.sin(angle), z = -.604 * Math.cos(angle);
    frame.position.set(x, groundY(x, z), z);
    frame.rotation.y = -angle;
    frame.scale.set(.96 + .04 * (i % 3), .89 + .09 * (i % 3), 1);
    frame.updateMatrix();
    stones.setMatrixAt(i, frame.matrix);
  }
  stones.computeBoundingSphere();
  group.add(stones);
  const flame = add('FlameOuter', 0, floor + .212, 0);
  const heart = add('FlameInner', .014, floor + .22, .018);
  for (const parent of [flame, heart]) {
    for (const m of parent.children) {
      m.receiveShadow = false;
      m.material = new THREE.MeshBasicMaterial({ vertexColors: true });
      m.material.userData.outlineParameters = { visible: false };
    }
  }
  for (const p of plates) {
    p.dishFloor = groundY(p.x, p.z);
    add('IngredientPlate', p.x, p.dishFloor, p.z);
    p.ring.position.y = p.dishFloor + .163;
    p.ring.scale.set(.997, .997, .30);
  }
  // The original interactive well stays visible around finished food. The
  // prepared recipe is served inside the same cauldron and its tasting cup.
  broth.position.y = floor + 1.246;
  let served = null;
  const servings = [];
  const sync = (recipe) => {
    for (const p of plates) {
      p.ring.visible = !!p.key;
      if (p.key === p.shownKey) {
        if (p.carving) p.item.visible = false;
        continue;
      }
      if (p.carving) group.remove(p.carving);
      p.carving = null;
      p.shownKey = p.key;
      if (!p.key) continue;
      const field = specimensByKey[p.key];
      const template = field ? picked.get(p.key) : templates.get(p.key);
      if (!template) continue;
      const carving = template.clone(true);
      carving.traverse(mesh => {
        if (!mesh.isMesh) return;
        mesh.userData.cameraOccluder = false;
        mesh.castShadow = false;
        mesh.receiveShadow = true;
      });
      const scale = field ? field[1] : 1;
      carving.scale.setScalar(scale);
      const bottom = field ? template.geometry.boundingBox.min.y : 0;
      carving.rotation.y = .28 * p.i;
      carving.position.set(p.x, p.dishFloor + .079 - bottom * scale, p.z);
      group.add(carving);
      p.carving = carving;
      p.item.visible = false;
    }
    const id = recipe?.id || null;
    if (served === id) return;
    for (const object of servings) group.remove(object);
    servings.length = 0;
    served = id;
    if (!id) return;
    servings.push(add(id, 0, floor + 1.255, 0));
    const cup = add(id, -.572, floor + .956, .134);
    cup.scale.setScalar(.46);
    servings.push(cup);
  };
  return { flame, heart, sync, setSpecimens };
}
