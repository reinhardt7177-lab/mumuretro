import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Plane, Quaternion, Vector3 } from 'three';

const common = ['body', 'head', 'tail', 'foreL', 'foreR'];
const fourLegs = [...common, 'hindL', 'hindR', 'earL', 'earR'];
const anatomy = {
  rabbit: fourLegs, deer: fourLegs, boar: fourLegs,
  chicken: [...common, 'wingL', 'wingR'],
};
const rigs = new WeakMap();
let templates;
let trackSources;
let beastsReady, tracksReady;

/** Return false when the field should keep its lightweight procedural animals. */
export function loadFieldWildlife(onReady) {
  if (!beastsReady) {
    const loader = new GLTFLoader(), dir = 'assets/models/adventure/';
    tracksReady = loader.loadAsync(dir + 'field-tracks-v01.glb')
      .then(({ scene }) => {
        const sources = Object.create(null);
        for (const id of Object.keys(anatomy)) {
          const mesh = scene.getObjectByName('trail_' + id);
          if (!mesh?.isMesh || !mesh.geometry.attributes.color) throw new Error('Missing field evidence: ' + id);
          mesh.material.userData.outlineParameters = { visible: false };
          sources[id] = mesh;
        }
        trackSources = sources;
        return true;
      })
      .catch(error => console.warn('[field wildlife] Using the original field tracks.', error));
    beastsReady = loader.loadAsync(dir + 'field-wildlife-v01.glb')
      .then(({ scene }) => {
        const models = Object.create(null);
        for (const [id, parts] of Object.entries(anatomy)) {
          const model = scene.getObjectByName('field_' + id);
          if (!model || !parts.every(key => model.getObjectByName(id + '_' + key)?.isMesh)) {
            throw new Error('Missing field animal joints: ' + id);
          }
          model.traverse(part => {
            if (!part.isMesh) return;
            part.castShadow = part.receiveShadow = true;
            part.material.userData.outlineParameters = { visible: false };
          });
          models[id] = model;
        }
        templates = models;
        return true;
      })
      .catch(error => {
        console.warn('[field wildlife] Using the original field animals.', error);
        return false;
      });
  }
  if (onReady) {
    tracksReady.then(loaded => { if (loaded) onReady('tracks'); });
    beastsReady.then(loaded => { if (loaded) onReady('beasts'); });
  }
  return Promise.all([beastsReady, tracksReady]).then(([loaded]) => loaded);
}

/** Soil and carpet share vertex directions and triangle order. Read the visible
 * surface at a field point even where the carpet fades below the soil. */
export function fieldTrackSurface(planet, carpet, site) {
  const index = planet.meshGroundIndex?.(), mesh = carpet?.mesh;
  if (!index || !mesh || mesh.geometry.attributes.position.count !== index.position.count) return null;
  mesh.updateWorldMatrix(true, false);
  site.updateWorldMatrix(true, false);
  const geometry = mesh.geometry, position = geometry.attributes.position;
  const rock = geometry.attributes.aExposedRock, planes = new Map(), hit = {};
  const a = new Vector3(), b = new Vector3(), c = new Vector3();
  const base = new Vector3(), direction = new Vector3();
  const up = new Vector3(0, 1, 0).transformDirection(site.matrixWorld);
  function grassPlane(triangle) {
    if (planes.has(triangle)) return planes.get(triangle);
    const first = triangle * 3, indices = geometry.index;
    const i = indices ? indices.getX(first) : first;
    let plane = null;
    if (!rock || rock.getX(i) < .5) {
      a.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld);
      b.fromBufferAttribute(position, indices ? indices.getX(first + 1) : first + 1).applyMatrix4(mesh.matrixWorld);
      c.fromBufferAttribute(position, indices ? indices.getX(first + 2) : first + 2).applyMatrix4(mesh.matrixWorld);
      plane = new Plane().setFromCoplanarPoints(a, b, c);
    }
    planes.set(triangle, plane);
    return plane;
  }
  return (x, z) => {
    base.set(x, 0, z).applyMatrix4(site.matrixWorld);
    let height = 0;
    for (let i = 0; i < 3; i++) {
      direction.copy(base).addScaledVector(up, height);
      const radius = direction.length();
      direction.divideScalar(radius);
      const soil = index.radiusAt(direction, hit);
      let surface = soil;
      if (hit.triangle >= 0) {
        const plane = grassPlane(hit.triangle);
        if (plane) surface = Math.max(soil, -plane.constant / plane.normal.dot(direction));
      } else {
        surface = planet.R + planet.heightAt(direction) + carpet.liftAt(direction);
      }
      const gap = surface - radius;
      height += gap / direction.dot(up);
      if (Math.abs(gap) < .0001) break;
    }
    return height;
  };
}

/** Fit each editable track mesh to its site's carpet, including the sample stone. */
export function createFieldTracks(id, yaw, groundAt) {
  const source = trackSources?.[id];
  if (!source) return null;
  const mesh = source.clone();
  // Regrowth owns this fitted copy. Do not tilt the source shared by other sites.
  mesh.geometry = mesh.geometry.clone().rotateY(yaw);
  const points = mesh.geometry.attributes.position;
  const heights = new Map();
  const stone = mesh.geometry.getAttribute('_sample_stone');
  const centre = new Vector3(), vertex = new Vector3(), tilt = new Quaternion();
  if (stone) {
    // The food and its stone are rigid. Only the earth, fibres and crumbs drape
    // across individual terrain triangles.
    const [sx, sz] = source.userData.sampleOrigin;
    const up = new Vector3(0, 1, 0), radius = .24;
    centre.set(sx, 0, sz).applyAxisAngle(up, yaw);
    const dx = (groundAt(centre.x + radius, centre.z) - groundAt(centre.x - radius, centre.z)) / (2 * radius);
    const dz = (groundAt(centre.x, centre.z + radius) - groundAt(centre.x, centre.z - radius)) / (2 * radius);
    tilt.setFromUnitVectors(up, vertex.set(-dx, 1, -dz).normalize());
    centre.y = groundAt(centre.x, centre.z);
  }
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i), z = points.getZ(i);
    if (stone?.getX(i)) {
      vertex.set(x - centre.x, points.getY(i), z - centre.z).applyQuaternion(tilt).add(centre);
      points.setXYZ(i, vertex.x, vertex.y + .006, vertex.z);
    } else {
      const key = x + ' ' + z;
      if (!heights.has(key)) heights.set(key, groundAt(x, z));
      points.setY(i, points.getY(i) + heights.get(key) + .006);
    }
  }
  points.needsUpdate = true;
  mesh.geometry.computeVertexNormals();
  mesh.geometry.computeBoundingBox();
  mesh.geometry.computeBoundingSphere();
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  mesh.userData.cameraOccluder = false;
  return mesh;
}

export function createFieldBeast(id) {
  const template = templates?.[id];
  if (!template) return null;
  const beast = template.clone(true);
  const rig = { id };
  for (const key of anatomy[id]) rig[key] = beast.getObjectByName(id + '_' + key);
  beast.visible = false;
  rigs.set(beast, rig);
  return beast;
}

/** Pose local pivots from the trap's seven-second approach. Forage owns the root. */
export function poseFieldBeast(beast, progress) {
  const rig = rigs.get(beast);
  if (!rig) return;
  const k = Math.max(0, Math.min(1, progress));
  const rate = rig.id === 'rabbit' ? 15 : rig.id === 'chicken' ? 34 : 22;
  const phase = k * rate, step = Math.sin(phase), lift = Math.abs(step);
  if (rig.id === 'rabbit') {
    // Ears lag the bound; hind legs draw forward together as the forefeet reach.
    rig.hindL.rotation.x = rig.hindR.rotation.x = -.66 * lift;
    rig.foreL.rotation.x = rig.foreR.rotation.x = .40 * lift;
    rig.head.rotation.x = -.09 * lift;
    rig.earL.rotation.x = .27 * lift;
    rig.earR.rotation.x = .24 * lift + .04 * step;
    rig.tail.rotation.x = -.19 * lift;
  } else if (rig.id === 'chicken') {
    rig.foreL.rotation.x = .53 * step;
    rig.foreR.rotation.x = -.53 * step;
    rig.head.rotation.x = .105 * Math.sin(phase * 2);
    rig.wingL.rotation.z = -.07 * lift;
    rig.wingR.rotation.z = .07 * lift;
    rig.tail.rotation.x = -.09 * lift;
  } else {
    const deer = rig.id === 'deer';
    const swing = step * (deer ? .34 : .25);
    rig.foreL.rotation.x = rig.hindR.rotation.x = swing;
    rig.foreR.rotation.x = rig.hindL.rotation.x = -swing;
    rig.head.rotation.x = (deer ? -.045 : .08) * lift;
    rig.earL.rotation.z = .055 * step;
    rig.earR.rotation.z = -.042 * step;
    rig.tail.rotation.z = (deer ? .14 : .22) * step;
  }
}
