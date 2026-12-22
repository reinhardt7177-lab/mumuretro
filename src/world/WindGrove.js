import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { buildSailWake } from './SailWake.js';

const UP = new THREE.Vector3(0, 1, 0);
const TAU = Math.PI * 2;
function randomSequence() {
  let seed = 713;
  return () => ((seed = (Math.imul(seed,1664525)+1013904223) >>> 0) / 4294967296);
}

// A single batch per plant species. Use the same ground as the player's feet,
// including the meadow lift. No separate flat landing platform on the slope.
function plantBanks(root, asset, site, plan, clock) {
  const random = randomSequence();
  const kinds = ['SilkOat','SkyLupin','SunDaisy','MossShelf'];
  const sets = kinds.map(()=>[]);
  const dummy = new THREE.Object3D();
  const add = (id, t, side, scale) => {
    const {dir,ground} = site(t,side);
    if (plan.pathAt(dir)>.55) return;
    const across=site(t,side+.22).ground.sub(ground);
    const down=site(t+.02,side).ground.sub(ground);
    const normal=across.cross(down).normalize();
    if (normal.dot(dir)<0) normal.negate();
    if(normal.dot(dir)<(id===3 ? .87 : .67))return;
    dummy.position.copy(ground).addScaledVector(dir, id===3 ? -.11 : -.038);
    dummy.quaternion.setFromUnitVectors(UP,normal);
    dummy.rotateY(random()*TAU);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    sets[id].push(dummy.matrix.clone());
  };
  // Exposed stone shoulders, alternating patches of oat and alpine flowers.
  const bands = [
    [-.39,2.35,1],[-.38,-1.85,0],[-.22,-3.7,2],[-.1,2.55,2],
    [.14,-3.55,1],[.21,2.25,0],[.32,-3.45,0],[.39,3.6,1],
    [.54,-2.65,2],[.63,2.7,0],[.76,-3.7,1],[.91,2.2,2],
    [1.1,-2.6,0],[1.15,3,1],[1.37,-1.8,2],[1.53,1.2,0],
    [1.72,1.25,1],[1.8,-2.65,1],[1.97,-.55,2],
    [1.61,-5.4,2],[2.02,-6.4,0],[1.95,-7.95,1],[1.64,-7.7,0],
    [-.6,-3.8,1],[-.58,2.5,0],[-.22,4.3,1],[.1,4,0],
  ];
  for (const [t,side,id] of bands) {
    add(3,t,side,.78+random()*.65);
    for (let i=0;i<22;i++) {
      const a=random()*TAU, r=.44+random()*1.22;
      add(i%5===0?(id+1)%3:id,t+Math.cos(a)*r*.111,side+Math.sin(a)*r,.66+random()*.62);
    }
  }
  sets.forEach((matrices,i)=>{
    if (!matrices.length) return;
    const part=asset.getObjectByName(kinds[i]);
    const material=part.material.clone();
    material.userData.outlineParameters={visible:false};
    if (i!==3) {
      material.onBeforeCompile=shader=>{
        shader.uniforms.windridgeTime=clock;
        shader.vertexShader='uniform float windridgeTime;\n'+shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\ntransformed.x += .14 * pow(max(0.,position.y),2.) * sin(windridgeTime*2.1+dot(instanceMatrix[3].xyz,vec3(.4,1.2,.55)));');
      };
    }
    const batch=new THREE.InstancedMesh(part.geometry,material,matrices.length);
    batch.name='Ridge '+kinds[i];
    matrices.forEach((matrix,j)=>batch.setMatrixAt(j,matrix));
    batch.userData.cameraOccluder=false;
    batch.receiveShadow=true;
    root.add(batch);
  });
}

// Draw all the loose pollen, rising eddies and the closing burst in one call.
function pollen(root, sites, bell) {
  const count=126, pos=new THREE.BufferAttribute(new Float32Array(count*3),3);
  pos.setUsage(THREE.DynamicDrawUsage);
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',pos);
  const mat=new THREE.PointsMaterial({size:.092,color:0xffe687,transparent:true,depthWrite:false,opacity:.94});
  mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
      'diffuseColor.a *= 1.-smoothstep(.06,.50,length(gl_PointCoord-.5));\n#include <opaque_fragment>');
  };
  const dots=new THREE.Points(geo,mat);
  dots.frustumCulled=false;
  dots.name='바람에 실린 꽃가루';
  root.add(dots);
  const temp=new THREE.Vector3(),side=bell.right,front=bell.front;
  return (time,song,enabled,burst)=>{
    for(let i=0;i<count;i++){
      const j=i%3, s=sites[j], a=i*2.4+time*.98, u=(i*.618+time*.32)%1;
      const streaming=enabled&&!song.has(j)&&i<69;
      const closing=burst>0&&i>=69;
      const origin=closing?bell:s;
      const radius=closing ? .4+2.9*(1-burst) : streaming ? .3+u*.36 : 1.6+2.6*Math.sin(i*18.3);
      const height=closing ? 2+(1-burst)*(3+u*3) : streaming ? u*s.height+.22 : .35+u*.7;
      temp.copy(origin.ground).addScaledVector(origin.dir,height)
        .addScaledVector(side,Math.sin(a)*radius).addScaledVector(front,Math.cos(a)*radius);
      pos.setXYZ(i,temp.x,temp.y,temp.z);
    }
    pos.needsUpdate=true;
  };
}

export function buildWindGrove(planet,plan,carpet,dir,bellDir,bellGroup,song) {
  const root=new THREE.Group();
  root.name='제비깃 꽃길';
  root.visible=false;
  const front=plan.overlook.clone().projectOnPlane(dir).normalize();
  const right=dir.clone().cross(front).normalize();
  function site(t,offset) {
    const normal=plan.overlook.clone().lerp(dir,t).addScaledVector(right,offset/planet.R).normalize();
    const ground=planet.groundSurfaceAt(normal).addScaledVector(normal,carpet.liftAt(normal));
    return {dir:normal,ground};
  }
  const bell={ground:bellGroup.position,dir:bellDir,front,right};
  const sites=[
    {...site(.32,-.35),height:1.62,label:'능선의 억새밭'},
    {...site(.71,.48),height:2.65,label:'금빛 천 위쪽 비탈'},
    {...site(1.72,-.8),height:1.4,label:'기슭의 보랏빛 꽃밭'},
  ];
  const clock={value:0},loader=new GLTFLoader();
  const quills=sites.map(({dir,ground,height},i)=>{
    const pivot=new THREE.Group();
    pivot.name='제비깃 '+(i+1);
    pivot.position.copy(ground).addScaledVector(dir,height);
    pivot.quaternion.setFromUnitVectors(UP,dir);
    const tip=new THREE.Mesh(new THREE.OctahedronGeometry(.29),new THREE.MeshBasicMaterial({color:0xffc346}));
    tip.scale.y=1.8;
    tip.userData.cameraOccluder=false;
    pivot.add(tip);root.add(pivot);
    return {pivot,tip,pulse:0};
  });
  const updatePollen=pollen(root,sites,bell);
  const updateWake=buildSailWake(root);
  let loading;
  function load(){
    const loadPart=(file,attach)=>loader.loadAsync('assets/models/adventure/'+file+'.glb')
      .then(({scene})=>{attach(scene);return true;})
      .catch(error=>{console.warn('[바람고개] '+file,error.message);return false;});
    return loading??=Promise.all([
      loadPart('windridge-botanics-v01',asset=>{
        const feather=asset.getObjectByName('SunQuill');
        const mat=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
        mat.userData.outlineParameters={visible:false};
        for (const {tip} of quills) {
          tip.geometry.dispose();tip.material.dispose();
          tip.geometry=feather.geometry;tip.material=mat;tip.scale.setScalar(.9);
        }
        plantBanks(root,asset,site,plan,clock);
      }),
      loadPart('swallow-eaves-v01',asset=>{
        asset.traverse(m=>{if(m.isMesh){m.castShadow=m.receiveShadow=true;m.userData.cameraOccluder=false;}});
        bellGroup.add(asset);
      }),
    ]);
  }
  const reach=Math.cos(1.85/planet.R), near=Math.cos(39/planet.R);
  const normal=new THREE.Vector3(),look=new THREE.Vector3();
  return {
    root,sites,load,
    update(dt,player,enabled,calm,burst) {
      normal.copy(player.position).normalize();
      root.visible=dir.dot(normal)>near;
      updateWake(player,root.visible && !calm);
      if (!root.visible) return -1;
      if (!loading) load();
      if (!calm) clock.value+=dt;
      const time=clock.value;
      let picked=-1;
      quills.forEach(({pivot,tip},i)=>{
        const s=sites[i];
        const inside=s.dir.dot(normal)>reach;
        if(enabled&&inside&&(player.grounded||player.gliding&&player.jumpH<11)&&song.collect(i)){
          picked=i;
          quills[i].pulse=.42;
        }
        const q=quills[i];
        q.pulse=Math.max(0,q.pulse-dt);
        pivot.visible=enabled&&(!song.has(i)||q.pulse>0);
        if(!pivot.visible)return;
        const phase=time*2.45+i*1.87;
        const dy=calm?0:.13*Math.sin(phase);
        // Each rising feather can be caught from the air or picked up on foot.
        let height=s.height;
        if(player.gliding){
          const distance=normal.angleTo(s.dir)*planet.R;
          const lift=1-THREE.MathUtils.smoothstep(distance,1.9,8.2);
          height+=Math.max(0,player.position.length()+player.jumpH+.9-s.ground.length()-height)*lift;
        }
        pivot.position.copy(s.ground).addScaledVector(s.dir,height+dy);
        if (q.pulse>0&&!calm) {
          const t=1-q.pulse/.42;
          pivot.position.lerp(look.copy(player.position).addScaledVector(normal,player.jumpH+1.3),t);
        }
        pivot.scale.setScalar(q.pulse>0?q.pulse/.42:1);
        look.copy(player.position).sub(pivot.position).projectOnPlane(s.dir).normalize();
        pivot.up.copy(s.dir);
        pivot.lookAt(look.add(pivot.position));
        tip.rotation.z=-.42+.14*Math.sin(phase*.7);
      });
      updatePollen(time,song,enabled,calm?0:burst);
      return picked;
    },
  };
}
