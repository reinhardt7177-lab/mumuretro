import * as T from '../../vendor/three/build/three.module.js';

// Distance along the current lens, in metres for a 58° vertical field of view.
// Zooming the lookout glass must restore the nearby version of the subject.
export function lensDistance(camera){
 return 1.804/Math.max(.01,camera.projectionMatrix.elements[5]);
}

export function villageLevel(previous,metres){
 if(metres>77)return 2;
 if(metres<42)return 0;
 if(previous===0&&metres<47||previous===2&&metres>71)return previous;
 return 1;
}

// All instances of a species share a root and the very same wind uniforms.
// Only the short integer positions need unpacking here, once per species.
const geometryCache=new WeakMap();
export function inMetres(part){
 if(!part)return;
 const baked=part.geometry;
 if(!geometryCache.has(baked)){
   const source=baked.attributes.position,g=new T.BufferGeometry();
   for(const key in baked.attributes)g.setAttribute(key,baked.attributes[key]);
   const pos=new T.Float32BufferAttribute(new Float32Array(source.count*3),3);
   for(let i=0;i<source.count;i++)pos.setXYZ(i,source.getX(i)*part.scale.x,
     source.getY(i)*part.scale.y,source.getZ(i)*part.scale.z);
   g.setAttribute('position',pos);g.setIndex(baked.index);g.computeBoundingSphere();
   geometryCache.set(baked,g);
 }
 return geometryCache.get(baked);
}

export function distantRow(row,library){
 const {mesh,ids}=row;
 const key=mesh.userData.horizon;
 if(!key||!library?.has(key[0])||row.far)return;
 const geometry=inMetres(library.get(key[0]));
 const far=new T.InstancedMesh(geometry,mesh.material,ids.length);
 far.matrix.copy(mesh.matrix);far.matrixAutoUpdate=false;
 far.name=mesh.name+' · 원경';far.receiveShadow=mesh.receiveShadow;
 if(mesh.userData.bed==='vista')far.raycast=mesh.raycast;
 far.boundingSphere=mesh.boundingSphere.clone();far.boundingSphere.radius+=1;
 far.boundingBox=mesh.boundingBox.clone().expandByScalar(1);
 far.instanceMatrix.setUsage(T.DynamicDrawUsage);
 if(mesh.instanceColor){
   far.instanceColor=mesh.instanceColor.clone();
   far.instanceColor.setUsage(T.DynamicDrawUsage);
 }
 far.count=0;far.visible=false;mesh.parent.add(far);
 row.meters=key[1];row.distant=new Uint8Array(ids.length);
 row.far={mesh:far,matrices:far.instanceMatrix,colors:far.instanceColor,ids:new Int32Array(ids.length).fill(-1)};
}
