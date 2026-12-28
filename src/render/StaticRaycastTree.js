import * as T from 'three';
import {core,borrow,put,view} from '../sphere/TerrainCore.js';

// A local triangle BVH for static authored meshes. It changes search order,
// never geometry, collision silhouettes, material sides or near/far limits.
const cache=new WeakMap();
const installed=new WeakMap();
export function staticRaycastBounds(mesh){
  const record=installed.get(mesh);
  return record&&record.all===mesh.raycast&&record.any===mesh.raycastAny?treeFor(mesh.geometry).root.box:null;
}
const booleanHits=[];
// Visibility needs one valid hit, not sorted distances/UVs from every object.
// Unregistered meshes retain their normal Three.js raycast implementation.
export function hasRayHit(raycaster,meshes){
  if(meshes.rayQuery)return meshes.rayQuery.any(raycaster);
  for(const mesh of meshes){
    if(!raycaster.layers.test(mesh.layers))continue;
    if(mesh.raycastAny){if(mesh.raycastAny(raycaster))return true;}
    else{booleanHits.length=0;mesh.raycast(raycaster,booleanHits);if(booleanHits.length)return true;}
  }
  return false;
}
function treeFor(geometry){
  const p=geometry.attributes.position,index=geometry.index,old=cache.get(geometry);
  const positionArray=p.array||p.data?.array,indexArray=index?.array;
  if(old&&old.p===p&&old.index===index&&old.positionArray===positionArray&&old.indexArray===indexArray&&old.positionCount===p.count&&old.indexCount===index?.count&&old.positionVersion===p.version&&old.indexVersion===index?.version)return old;
  const count=Math.floor((index?index.count:p.count)/3);
  let points=p.array;
  if(!(points instanceof Float32Array)||p.isInterleavedBufferAttribute||p.itemSize!==3){
    points=new Float32Array(p.count*3);
    for(let i=0;i<p.count;i++){points[i*3]=p.getX(i);points[i*3+1]=p.getY(i);points[i*3+2]=p.getZ(i);}
  }
  let ids,nodes,root;
  borrow(()=>{
    const vertices=put(points),corners=index?put(new Uint32Array(index.array)):0,order=core.alloc(count*4);
    nodes=core.tree(vertices,corners,count,order);ids=view(Uint32Array,order,count).slice();
    // terrain.cpp의 Node: 상자 float 6개 뒤에 from, to, left, right.
    const at=core.tree_nodes(),box=view(Float32Array,at,nodes*10),link=view(Uint32Array,at,nodes*10);
    const list=Array.from({length:nodes},(_,i)=>{const k=i*10;return{box:new T.Box3(new T.Vector3().fromArray(box,k),new T.Vector3().fromArray(box,k+3)),from:link[k+6],to:link[k+7]};});
    list.forEach((node,i)=>{const left=link[i*10+8];if(left){node.left=list[left];node.right=list[link[i*10+9]];}});
    root=list[0]||{box:new T.Box3(),from:0,to:0};
  });
  const tree={root,ids,p,index,triangles:count,nodes,positionArray,indexArray,positionCount:p.count,indexCount:index?.count,positionVersion:p.version,indexVersion:index?.version};cache.set(geometry,tree);return tree;
}

export function installStaticRaycastTree(mesh){
  if(!mesh.geometry?.attributes.position||Array.isArray(mesh.material))return false;
  const original=mesh.raycast,instance=new T.Matrix4(),localRay=new T.Ray(),transforms=[];
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),hit=new T.Vector3(),worldHit=new T.Vector3(),boxHit=new T.Vector3(),bary=new T.Vector3();
  const uvA=new T.Vector2(),uvB=new T.Vector2(),uvC=new T.Vector2(),stack=[],rawHits=[];
  // The coastal camera fades obstructing architecture in its shader. Many
  // of its meshes never receive a ray. Build the exact same tree on the
  // first bounds query, hit test or explicit request for the node count.
  const geometry=mesh.geometry;
  const stats=mesh.userData.staticRaycastTree={
    triangles:Math.floor((geometry.index??geometry.attributes.position).count/3),
    get nodes(){return treeFor(geometry).nodes},
    queries:0,triangleTests:0,rawQueries:0,anyQueries:0,anyTriangleTests:0,matrixBuilds:0
  };
  function query(raycaster,intersections,firstOnly=false){
    if(this.userData.disableRaycastTree){stats.rawQueries++;if(!firstOnly)return original.call(this,raycaster,intersections);original.call(this,raycaster,intersections);return intersections.length>0;}
    if(firstOnly)stats.anyQueries++;
    stats.queries++;const tree=treeFor(this.geometry),count=this.isInstancedMesh?this.count:1,material=this.material,near=raycaster.near,far=raycaster.far;
    const start=this.geometry.drawRange.start,end=start+this.geometry.drawRange.count,uv=this.geometry.attributes.uv;
    for(let id=0;id<count;id++){
      if(this.isInstancedMesh)this.getMatrixAt(id,instance);
      const transform=transforms[id]??={valid:false,parent:new T.Matrix4(),instance:new T.Matrix4(),world:new T.Matrix4(),inverse:new T.Matrix4()},world=transform.world,inverse=transform.inverse;
      // Compare actual matrix elements, including edits without a GPU update flag.
      // No time/position tolerance: any changed transform rebuilds immediately.
      if(!transform.valid||!transform.parent.equals(this.matrixWorld)||(this.isInstancedMesh&&!transform.instance.equals(instance))){
        transform.parent.copy(this.matrixWorld);transform.instance.copy(instance);
        if(this.isInstancedMesh)world.multiplyMatrices(this.matrixWorld,instance);else world.copy(this.matrixWorld);
        inverse.copy(world).invert();transform.valid=true;stats.matrixBuilds++;
      }
      localRay.copy(raycaster.ray).applyMatrix4(inverse);stack.length=0;stack.push(tree.root);
      while(stack.length){const node=stack.pop();if(!localRay.intersectBox(node.box,boxHit))continue;
        // An origin inside a node may hit triangles before the box exit.
        if(!node.box.containsPoint(localRay.origin)&&boxHit.applyMatrix4(world).distanceToSquared(raycaster.ray.origin)>far*far)continue;
        if(node.left){stack.push(node.left,node.right);continue;}
        for(let k=node.from;k<node.to;k++){
          const triangle=tree.ids[k],offset=triangle*3;if(offset<start||offset+2>=end)continue;
          const ai=tree.index?tree.index.getX(offset):offset,bi=tree.index?tree.index.getX(offset+1):offset+1,ci=tree.index?tree.index.getX(offset+2):offset+2;
          a.fromBufferAttribute(tree.p,ai);b.fromBufferAttribute(tree.p,bi);c.fromBufferAttribute(tree.p,ci);stats.triangleTests++;
          if(firstOnly)stats.anyTriangleTests++;
          const found=material.side===T.BackSide?localRay.intersectTriangle(c,b,a,true,hit):localRay.intersectTriangle(a,b,c,material.side!==T.DoubleSide,hit);if(!found)continue;
          worldHit.copy(hit).applyMatrix4(world);const distance=worldHit.distanceTo(raycaster.ray.origin);if(distance<near||distance>far)continue;
          if(firstOnly)return true;
          const result={distance,point:worldHit.clone(),object:this,faceIndex:triangle,face:{a:ai,b:bi,c:ci,normal:T.Triangle.getNormal(a,b,c,new T.Vector3()),materialIndex:0}};
          if(this.isInstancedMesh)result.instanceId=id;
          if(uv){T.Triangle.getBarycoord(hit,a,b,c,bary);uvA.fromBufferAttribute(uv,ai);uvB.fromBufferAttribute(uv,bi);uvC.fromBufferAttribute(uv,ci);result.uv=uvA.multiplyScalar(bary.x).addScaledVector(uvB,bary.y).addScaledVector(uvC,bary.z).clone();}
          intersections.push(result);
        }
      }
    }
    return false;
  }
  mesh.raycast=function(raycaster,intersections){return query.call(this,raycaster,intersections);};
  mesh.raycastAny=function(raycaster){rawHits.length=0;return query.call(this,raycaster,rawHits,true);};installed.set(mesh,{all:mesh.raycast,any:mesh.raycastAny});return true;
}
