import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export async function loadFieldSpecimens() {
  const library = new Map();
  try {
    const {scene} = await new GLTFLoader().loadAsync('assets/models/adventure/mumu-field-specimens.glb');
    scene.traverse(mesh => {
      if (!mesh.isMesh || !mesh.geometry.attributes.color) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData.fieldSpecimen = mesh.name;
      library.set(mesh.name, mesh);
    });
  } catch (error) {
    console.warn('[채집] 기본 표본으로 표시합니다.', error.message);
  }
  return library;
}
