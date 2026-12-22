import * as THREE from 'three';

// Trace the furthest spar on each side, including the folded kit's async replacement.
function findTips(sail) {
  const extremes = [new THREE.Vector3(),new THREE.Vector3()];
  const v = new THREE.Vector3();
  sail.updateWorldMatrix(true,true);
  const inverse = sail.matrixWorld.clone().invert(), transform = new THREE.Matrix4();
  sail.traverse(part=>{
    if (!part.isMesh) return;
    transform.multiplyMatrices(inverse,part.matrixWorld);
    const pos=part.geometry.attributes.position;
    for (let i=0;i<pos.count;i++) {
      v.fromBufferAttribute(pos,i).applyMatrix4(transform);
      if(v.x<extremes[0].x)extremes[0].copy(v);
      if(v.x>extremes[1].x)extremes[1].copy(v);
    }
  });
  return extremes;
}

export function buildSailWake(root) {
  const length=26;
  const pos=new THREE.BufferAttribute(new Float32Array(length*4*3),3).setUsage(THREE.DynamicDrawUsage);
  const colors=[],indices=[];
  const history=[[],[]];
  for(let edge=0;edge<2;edge++)for(let i=0;i<length;i++) {
    history[edge].push(new THREE.Vector3());
    const k=edge*length*2+i*2;
    const a=i/(length-1);
    for(let j=0;j<2;j++)colors.push(1,.97,.68+.32*a,.82*(1-a)**1.5);
    if(i)indices.push(k-2,k,k-1,k,k+1,k-1);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',pos);
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,4));
  geo.setIndex(indices);
  const mat=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,side:THREE.DoubleSide,depthWrite:false});
  mat.userData.outlineParameters={visible:false};
  mat.forceSinglePass=true;
  const wake=new THREE.Mesh(geo,mat);
  wake.name='활공막 끝의 바람결';wake.frustumCulled=false;
  wake.visible=false;root.add(wake);
  let tips,model;
  const side=new THREE.Vector3();
  return (player,active)=>{
    const sail=player.body?.userData.glider;
    if(!active||!player.gliding||!sail?.visible){wake.visible=false;return;}
    if(model!==sail.children[0]){
      model=sail.children[0];tips=findTips(sail);
      wake.visible=false;
    }
    if (!tips) return;
    sail.updateWorldMatrix(true,false);
    side.subVectors(tips[1],tips[0]).transformDirection(sail.matrixWorld);
    for(let edge=0;edge<2;edge++){
      const path=history[edge],head=path.pop();
      head.copy(tips[edge]).applyMatrix4(sail.matrixWorld);
      if(!wake.visible||head.distanceToSquared(path[0])>1)for(const p of path)p.copy(head);
      path.unshift(head);
      for(let i=0;i<length;i++){
        const p=path[i],k=edge*length*2+i*2,a=i/(length-1);
        const width=.026*(1-a), spread=(edge*2-1)*a*a*.46;
        for(let j=0;j<2;j++){
          const s=spread+width*(2*j-1);
          pos.setXYZ(k+j,p.x+side.x*s,p.y+side.y*s,p.z+side.z*s);
        }
      }
    }
    pos.needsUpdate=true;
    wake.visible=true;
  };
}
