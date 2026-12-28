import * as T from 'three';

// The notebook unclips when reading. Put its travel-only rotation and
// scale on the socket, so carrying it never changes the reading pose.
export function navigatorBelt(socket,body,bones){
  const fitted=!!body.getObjectByName('MarinerUniform');
  const bookSlot=socket('Notebook hip socket',...(fitted?[-.103,.742,.145]:[-.145,.73,.04]));
  const scopeSlot=socket('Telescope hip socket',...(fitted?[.126,.732,.117]:[.14,.70,.02]));
  if(!fitted){
    classicLoops(bookSlot,scopeSlot);
    return {bookSlot,scopeSlot};
  }
  bookSlot.rotateY(-.41).rotateX(-.16).rotateZ(-.061);
  scopeSlot.rotateY(.59).rotateX(-.18);
  bookSlot.scale.multiplyScalar(.84);
  scopeSlot.scale.multiplyScalar(.87);
  anchor(bookSlot,bones,0,-.035);
  anchor(scopeSlot,bones,-.023,-.017);
  harnesses(bookSlot,scopeSlot);

  // Measure at the palm, not the wrist. Preserve the sampled elbow bend,
  // shoulder-to-palm length and stride. Only rotate an arm out while its
  // natural swing would take the hand through the belt or the coat.
  const waist=socket('Waist plane',0,.73,0);
  const palm=new T.Vector3(),shoulder=new T.Vector3(),goal=new T.Vector3();
  const turn=new T.Quaternion(),local=new T.Quaternion(),frame=new T.Quaternion();
  const inverse=new T.Matrix4();
  function swing(side,sign,weight,grip){
    if(!grip||weight<.001)return;
    const arm=bones[side+'Arm'],hand=bones[side+'Hand'];
    hand.updateWorldMatrix(true,false);
    waist.updateWorldMatrix(false,false);
    inverse.copy(waist.matrixWorld).invert();
    // The rig uses centimetres. The hand's bind frame points down the fingers.
    palm.set(0,0,7.1).applyQuaternion(grip.quaternion).applyMatrix4(hand.matrixWorld).applyMatrix4(inverse);
    const near=1-T.MathUtils.smoothstep(palm.z,sign<0?.173:.145,.36);
    const lower=1-T.MathUtils.smoothstep(palm.y,.14,.32);
    // The wider notebook on the right needs room for the exposed thumb.
    const outside=.068+(sign<0?.209:.181)*near*lower;
    if(sign*palm.x>=outside)return;
    shoulder.setFromMatrixPosition(arm.matrixWorld).applyMatrix4(inverse);
    goal.copy(palm);
    goal.x=outside*sign;
    palm.sub(shoulder);
    goal.sub(shoulder);
    const h=Math.hypot(goal.y,goal.z);
    if(h<.001||Math.abs(goal.x)>=palm.length())return;
    const ratio=Math.sqrt(Math.max(0,palm.lengthSq()-goal.x*goal.x))/h;
    goal.y*=ratio;
    goal.z*=ratio;
    turn.setFromUnitVectors(palm.normalize(),goal.normalize());
    arm.parent.getWorldQuaternion(local).invert();
    local.multiply(waist.getWorldQuaternion(frame));
    turn.premultiply(local).multiply(local.invert()).multiply(arm.quaternion);
    arm.quaternion.slerp(turn,weight);
  }
  return {bookSlot,scopeSlot,swing};
}

// Match the jacket's two waist weights. Compute the hook in the spine frame
// whenever Three visits the bones (walk, late combat IK or journal pose).
// Blend at the clasp so a twisting waist cannot stretch the book or scope.
function anchor(slot,bones,x,z){
  const hip=bones.Hips,spine=bones.Spine02;
  const pivot=new T.Group();
  pivot.name=slot.name+' clasp';
  pivot.position.set(x,.219,z);
  slot.add(pivot);
  spine.updateWorldMatrix(true,false);
  slot.updateWorldMatrix(true,true);
  const hipLocal=hip.matrixWorld.clone().invert().multiply(pivot.matrixWorld);
  spine.attach(pivot);
  pivot.attach(slot);
  const rest=pivot.position.clone(),rotation=pivot.quaternion.clone();
  const other=new T.Matrix4(),p=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3();
  pivot.updateMatrix=function(){
    other.copy(spine.matrixWorld).invert().multiply(hip.matrixWorld).multiply(hipLocal);
    other.decompose(p,q,s);
    this.position.lerpVectors(rest,p,.33);
    this.quaternion.slerpQuaternions(rotation,q,.33);
    this.matrix.compose(this.position,this.quaternion,this.scale);
    this.matrixWorldNeedsUpdate=true;
  };
}

// A rounded, folded strap in the socket's local frame. Millimetres below.
// All pieces are static within each slot. v2 batches them into one draw.
function harnesses(book,scope){
  const hide=new T.MeshStandardMaterial({color:0x713f28,roughness:.81});
  const seam=new T.MeshStandardMaterial({color:0xc1894e,roughness:.81});
  const metal=new T.MeshStandardMaterial({color:0xe7af61,metalness:.43,roughness:.33});
  const add=(slot,name,geo,mat,x=0,y=0,z=0)=>{
    const o=new T.Mesh(geo,mat);
    o.name=name;
    o.position.set(x*.001,y*.001,z*.001);
    o.castShadow=o.receiveShadow=true;
    slot.add(o);
    return o;
  };
  function strap(slot,x,width,path){
    const edge=width/2;
    const vertices=[],tri=[],track=[[],[]];
    path.forEach(([y,z],i)=>{
      const [a,b]=path[i?i-1:0],[c,d]=path[i+1]||path[i];
      const span=Math.hypot(c-a,d-b),ny=(b-d)/span,nz=(c-a)/span;
      for(const [u,v] of [[-edge+2,4],[edge-2,4],[edge,2],[edge,-2],
                          [edge-2,-4],[-edge+2,-4],[-edge,-2],[-edge,2]]){
        vertices.push((x+u)*.001,(y+v*ny)*.001,(z+v*nz)*.001);
      }
      for(let side=0;side<2;side++)track[side].push(new T.Vector3(
        x+(2*side-1)*(edge-3.2),y+ny*4,z+nz*4).multiplyScalar(.001));
      if(!i)return;
      for(let j=0;j<8;j++){
        const p=8*i+j,q=8*i+(j+1)%8;
        tri.push(p-8,q-8,p,p,q-8,q);
      }
    });
    const end=(path.length-1)*8;
    for(let j=1;j<7;j++)tri.push(0,j+1,j,end,end+j,end+j+1);
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.setIndex(tri);
    geo.computeVertexNormals();
    add(slot,'Belt attachment strap',geo,hide);
    for(const line of track){
      add(slot,'Saddle stitching',new T.TubeGeometry(
        new T.CatmullRomCurve3(line),line.length*2,.00073,4),seam);
    }
  }
  function fasten(slot,x,y,z){
    const loop=new T.TorusGeometry(.014,.00325,7,20);
    loop.scale(1.14,1,1);
    add(slot,'Brass link',loop,metal,x,y,z);
    add(slot,'Belt rivet',new T.SphereGeometry(.0056,10,6),metal,
      x,215,slot===book?-18:-4).scale.z=.54;
  }
  strap(book,0,32,[[147,-30],[154,-27],[189,-25],[220,-22],[235,-23],
                   [243,-27],[246,-34],[246,-44],[241,-54],[219,-63]]);
  strap(book,0,22,[[69,-27],[100,-28],[118,-30],[124,-31]]);
  fasten(book,0,135,-29);
  strap(scope,-23,27,[[168,-10],[180,-10],[218,-8],[235,-7],[243,-11],
                      [248,-18],[247,-26],[241,-33],[218,-41]]);
  strap(scope,-23,22,[[77,-12],[94,-11],[128,-10],[145,-10]]);
  fasten(scope,-23,157,-10);
  const collar=new T.TorusGeometry(.033,.0058,7,24);
  add(scope,'Barrel collar',collar,hide,5,80,0).rotation.x=Math.PI/2;
}

// Keep the slimmer v02/v03 sockets and dimensions when the fitted hero
// isn't available. The old jacket sits higher and closer to the legs.
function classicLoops(book,scope){
  const strap=new T.MeshStandardMaterial({color:0x654129,roughness:.9});
  const ring=new T.MeshStandardMaterial({color:0xb58b43,metalness:.55,roughness:.5});
  function hang(slot,x,y,width,height,a,b){
    const tab=new T.Mesh(new T.BoxGeometry(width,height,.014),strap);
    tab.name='Belt attachment strap';
    tab.position.set(x,y,0);
    const buckle=new T.Mesh(new T.TorusGeometry(width*.55,.004,6,16),ring);
    buckle.position.set(x,y+height*.22,.009);
    const delta=b.clone().sub(a);
    const cord=new T.Mesh(new T.CylinderGeometry(.009,.009,delta.length(),8),strap);
    cord.name='Leather belt tether';
    cord.position.copy(a).add(b).multiplyScalar(.5);
    cord.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());
    slot.add(tab,buckle,cord);
  }
  hang(scope,-.012,.11,.026,.14,new T.Vector3(-.035,.15,-.015),new T.Vector3(0,.08,0));
  hang(book,0,.12,.035,.095,new T.Vector3(.035,.12,-.03),new T.Vector3(0,.055,0));
  const collar=new T.Mesh(new T.TorusGeometry(.033,.006,6,24),strap);
  collar.rotation.x=Math.PI/2;
  collar.position.y=.08;
  scope.add(collar);
}
