import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// The mosaic occupies the entrance approach. The three retables flank their
// guardian, leaving the face, puzzle slots and reward animation in the centre.
const settings = {
  balance: { entryZ: 11.35, crestZ: 7.9, entryWidth: 1.12, crestScale: 1.12,
    walls: [[2.976, 2.68, 8.8], [6.976, 3.1, -3.8], [6.976, 3.1, -23.4]],
    retable: [0, 0, -63.72] },
  shadow:  { entryZ: 11.35, crestZ: 8.05, entryWidth: 1.09, crestScale: 1.18 },
  sift:    { entryZ: 11.35, crestZ: 8.05, entryWidth: 1.09, crestScale: 1.18,
    retable: [0, 0, -58.28] },
  water:   { entryZ: 11.35, crestZ: 8.05, entryWidth: 1.10, crestScale: 1.20,
    walls: [[2.495, 2.54, 9.25]], retable: [0, 0, -79.97] },
  fire:    { entryZ: 23.0, crestZ: 21.0, entryWidth: 1.42, crestScale: 1.50 },
  strata:  { entryZ: 11.35, crestZ: 8.05, entryWidth: 1.09, crestScale: 1.18 },
};

const cache = new Map();
const landscapePaint = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
const deviceParts = {
  balance: ['BalanceDial', 'BalancePointer'], shadow: ['ColumnInlay'],
  sift: [], water: ['Aqueduct'], fire: ['FurnaceLining'], strata: ['Bedding', 'KeeperStole'],
};
function load(theme) {
  if (!cache.has(theme)) {
    const pending = new GLTFLoader().loadAsync('assets/models/shrine-craft/' + theme + '.glb')
      .then(({ scene }) => {
        const expected = ['Crest', 'Pavement', ...deviceParts[theme]];
        if (settings[theme].retable) expected.push('Retable');
        for (const name of expected) {
          const part = scene.getObjectByName(name);
          if (!part?.children.length || !part.children.every(mesh => mesh.isMesh && mesh.geometry.getAttribute('color'))) {
            throw Error('Missing shrine carving ' + name);
          }
        }
        scene.traverse(mesh => {
          if (!mesh.isMesh) return;
          const distant = mesh.parent.name.startsWith('Horizon');
          if (distant) {
            // Landscape faces carry their own directional shading from Blender.
            // Local puzzle lamps do not illuminate distant sandstone or basalt.
            mesh.material = landscapePaint;
          } else if (['ColumnInlay', 'KeeperStole'].includes(mesh.parent.name)) {
            mesh.material = mesh.material.clone();
            mesh.material.side = THREE.DoubleSide;
          }
          if (!distant && theme === 'shadow') {
            // Moonlight on the inlay. This only affects the new stone and metal.
            mesh.material.onBeforeCompile = shader => {
              shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>',
                '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * 0.24;');
            };
          }
          mesh.material.userData.outlineParameters = { visible: false };
          mesh.userData.cameraIgnored = true;
          mesh.userData.shrineCraft = true;
          mesh.castShadow = false;
          mesh.receiveShadow = !distant;
        });
        return scene;
      }).catch(error => {
        cache.delete(theme);
        console.warn('[shrine-craft] 기존 신전 미술을 유지합니다.', error);
        return null;
      });
    cache.set(theme, pending);
  }
  return cache.get(theme);
}

function instanceRepeatedParts(group) {
  group.updateMatrixWorld(true);
  for (const name of ['Crest', 'Aqueduct', 'FurnaceLining']) {
    const copies = group.children.filter(object => object.name === name);
    if (copies.length < 3) continue;
    // GLB export packs one rigid mesh per finish under each named part.
    for (const [index, part] of copies[0].children.entries()) {
      const batch = new THREE.InstancedMesh(part.geometry, part.material, copies.length);
      batch.name = name + ' ' + part.material.name;
      batch.receiveShadow = part.receiveShadow;
      batch.userData.shrineCraft = true;
      batch.userData.cameraIgnored = true;
      copies.forEach((object, i) => batch.setMatrixAt(i, object.children[index].matrixWorld));
      batch.computeBoundingSphere();
      group.add(batch);
    }
    group.remove(...copies);
  }
}

export function registerShrineCraft(room) {
  const theme = room.spec.id, spec = settings[theme];
  if (!spec) return room;
  room.ready = Promise.all([room.ready, load(theme)]).then(([ready, source]) => {
    if (!source) return ready;
    const group = new THREE.Group();
    group.name = 'Shrine craft ' + theme;
    const add = (name, position, parent = group) => {
      const object = source.getObjectByName(name).clone(true);
      object.position.fromArray(position);
      parent.add(object);
      return object;
    };
    const floor = (name, z, width, length, height) => {
      const inlay = add(name, [0, height, z]);
      inlay.rotation.x = -Math.PI / 2;
      inlay.scale.set(width, length, .10);
    };
    // The balance hall already has dressed paving. Keep its native floor and
    // insert the heraldry alone. Other entrances have an exposed base slab.
    if (theme !== 'balance') floor('Pavement', spec.entryZ, spec.entryWidth, 1.02, .011);
    floor('Crest', spec.crestZ, spec.crestScale, spec.crestScale, .021);
    for (const [halfWidth, y, z] of spec.walls || []) {
      for (const side of [-1, 1]) {
        const inset = add('Crest', [side * halfWidth, y, z]);
        inset.rotation.y = -side * Math.PI / 2;
        inset.scale.set(1.06, 1.06, .27);
      }
    }
    if (spec.retable) add('Retable', spec.retable);
    if (theme === 'balance' && room.balanceArt?.loaded) {
      for (const { gate } of room.gates) {
        const { beam, root } = gate.balanceMechanism;
        add('BalanceDial', [0, beam.position.y, .245], root);
        add('BalancePointer', [0, 0, .32], beam);
      }
    }
    if (theme === 'shadow') {
      const pillars = room.gates[0].gate.pillars;
      const inlay = source.getObjectByName('ColumnInlay').children[0];
      const columns = new THREE.InstancedMesh(inlay.geometry, inlay.material, pillars.length);
      columns.name = 'Moon carved pillar faces';
      columns.receiveShadow = true;
      columns.userData.shrineCraft = columns.userData.cameraIgnored = true;
      const matrix = new THREE.Matrix4();
      pillars.forEach((p, i) => columns.setMatrixAt(i, matrix.makeTranslation(p.x, 0, p.z)));
      columns.computeBoundingSphere();
      group.add(columns);
    }
    if (theme === 'water') {
      const carry = room.gates[0].gate;
      for (const [point, width, depth] of [[carry.ledge, 4.8, 3.6], [carry.bonusPoint, 2.5, 2.6]]) {
        const front = add('Aqueduct', [point.x, 0, point.z + depth / 2 + .002]);
        front.scale.set(width / 4.8, 1, .16);
        for (const side of [-1, 1]) {
          const end = add('Aqueduct', [point.x + side * (width / 2 + .002), 0, point.z]);
          end.rotation.y = side * Math.PI / 2;
          end.scale.set(depth / 4.8, 1, .16);
        }
      }
    }
    if (theme === 'fire') {
      for (const x of [-28, 28]) add('FurnaceLining', [x, 0, -11.62]);
      add('FurnaceLining', [0, 3.2, -56.59]);
    }
    if (theme === 'strata') {
      if (room.strataInlays?.wall) add('Bedding', [0, 0, .161], room.strataInlays.wall);
      if (room.final.art) {
        // The cloak's artistic pigment is stored in its vertices. A cool
        // skylight tint brings out the folds around the separate dark face.
        room.final.art.traverse(mesh => {
          const m = mesh.material;
          if (m?.name === 'Chronicle violet basalt') m.color.setRGB(1.17, 1.30, 1.55);
          if (m?.name === 'Chronicle sandstone strata') m.color.setRGB(1.26, 1.20, 1.10);
        });
        add('KeeperStole', [0, 0, 0], room.final.art);
      }
    }
    for (const piece of source.children.filter(o => o.name.startsWith('Horizon'))) {
      group.add(piece.clone(true));
    }
    if (group.getObjectByName('Horizon0') && room.dungeon.surroundings) {
      const { rocks, clouds } = room.dungeon.surroundings;
      for (const object of [...rocks, ...clouds]) object.visible = false;
    }
    instanceRepeatedParts(group);
    room.scene.add(group);
    room.shrineCraft = group;
    return ready;
  });
  return room;
}
