import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const UP = new THREE.Vector3(0, 1, 0);
const PERIOD = 19.5;
const BIRDS = [
  {phase:.10, height:.0, scale:1.0, period:1.00},
  {phase:.19, height:1.65, scale:.92, period:1.045},
  {phase:.40, height:.76, scale:.88, period:.96},
];

function flightPath(group, planet, descent) {
  // The first bend in the descent puts the flock beyond the crest in the
  // approaching player's view. Altitude follows the actual sculpted surface.
  const outward=group.worldToLocal(planet.groundSurfaceAt(descent));
  outward.y=0;
  outward.normalize();
  const across=new THREE.Vector3(outward.z,0,-outward.x);
  const knots=[];
  for (let i=0;i<16;i++) {
    const a=i*Math.PI*2/16;
    const local=outward.clone().multiplyScalar(18+Math.cos(a)*8.5)
      .addScaledVector(across,2.5+Math.sin(a)*6.5);
    const direction=group.localToWorld(local).normalize();
    const point=planet.groundSurfaceAt(direction).addScaledVector(direction,7.8+1.25*Math.sin(2*a+.56));
    knots.push(group.worldToLocal(point));
  }
  return new THREE.CatmullRomCurve3(knots,true);
}

function flightMesh(source,clock,path) {
  const geometry=source.geometry.clone();
  const stroke=geometry.morphAttributes.position?.[0];
  if (!stroke || !geometry.morphTargetsRelative) throw Error('Missing relative wing stroke');
  geometry.setAttribute('wingStroke',stroke);
  const normal=geometry.morphAttributes.normal?.[0];
  if (normal) geometry.setAttribute('wingNormal',normal);
  geometry.morphAttributes={};
  geometry.setAttribute('birdPhase',new THREE.InstancedBufferAttribute(
    Float32Array.from(BIRDS,b=>b.phase*Math.PI*2),1));
  const material=source.material.clone();
  material.userData.outlineParameters={visible:false};
  material.onBeforeCompile=shader=>{
    shader.uniforms.ridgeFlightTime=clock;
    shader.vertexShader=shader.vertexShader.replace('#include <common>',`
      #include <common>
      attribute vec3 wingStroke;
      ${normal ? 'attribute vec3 wingNormal;' : ''}
      attribute float birdPhase;
      uniform float ridgeFlightTime;
      float birdStrokeAmount() {
        float phase=fract(ridgeFlightTime*.146+birdPhase*.24);
        float run=smoothstep(.07,.18,phase)*(1.-smoothstep(.48,.67,phase));
        float beat=.5-.5*cos(ridgeFlightTime*13.+birdPhase*2.);
        return .05 + run*beat*.94;
      }
    `);
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ntransformed += wingStroke * birdStrokeAmount();');
    if (normal) shader.vertexShader=shader.vertexShader.replace('#include <beginnormal_vertex>',
      '#include <beginnormal_vertex>\nobjectNormal += wingNormal * birdStrokeAmount();');
  };
  material.customProgramCacheKey=()=>normal?'mumu-ridge-wings-normals':'mumu-ridge-wings';
  const mesh=new THREE.InstancedMesh(geometry,material,BIRDS.length);
  mesh.name='Ridge swallows';mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.boundingSphere=new THREE.Sphere().setFromPoints(path.getPoints(64));
  mesh.boundingSphere.radius+=3; // Highest individual offset plus half a wingspan.
  mesh.userData.cameraOccluder=false;
  return mesh;
}

export function buildRidgeFlight(scene,planet,ridge,descent,bell) {
  const root=new THREE.Group();
  root.name='바람고개 선회 무리';root.userData.cameraOccluder=false;
  const foot=planet.groundSurfaceAt(ridge),frame=planet.frameAt(foot,0);
  root.position.copy(foot);root.quaternion.copy(frame.quaternion);scene.add(root);root.updateMatrixWorld();
  const path=flightPath(root,planet,descent),clock={value:0};
  const pose=new THREE.Object3D(),ahead=new THREE.Vector3(),look=new THREE.Matrix4();
  let flock=null,echo=null;
  const calm=matchMedia('(prefers-reduced-motion: reduce)');
  // The response starts behind the eaves, then fans out over the clearing.
  function answer(seconds) {
    if (!bell || !flock) return;
    if (seconds<=0 || calm.matches) { if(echo)echo.visible=false;return; }
    if(!echo){
      echo=new THREE.InstancedMesh(flock.geometry,flock.material,BIRDS.length);
      echo.frustumCulled=false;
      echo.name='제비의 노래';
      echo.userData.cameraOccluder=false;
      echo.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      bell.add(echo);
    }
    echo.visible=true;
    const sweep=(i,t,p)=>{
      const a=5.5*t+i*2.1,r=1.2+t*6;
      p.set(Math.cos(a)*r,3.65+5*t+.36*Math.sin(2*a),Math.sin(a)*r);
    };
    BIRDS.forEach((bird,i)=>{
      const t=THREE.MathUtils.clamp((5-seconds-i*.26)/4.45,0,1);
      sweep(i,t,pose.position);sweep(i,t+.005,ahead);
      pose.quaternion.setFromRotationMatrix(look.lookAt(pose.position,ahead,UP));
      pose.rotateZ(-.35);
      pose.scale.setScalar(bird.scale*Math.min(1,t*10,(1-t)*8));
      pose.updateMatrix();echo.setMatrixAt(i,pose.matrix);
    });
    echo.instanceMatrix.needsUpdate=true;
  }
  function poseBirds() {
    for(let i=0;i<BIRDS.length;i++) {
      const bird=BIRDS[i];
      const phase=(clock.value/(PERIOD*bird.period)+bird.phase)%1;
      const next=(phase+.001)%1;
      path.getPoint(phase,pose.position);
      path.getPoint(next,ahead);
      pose.position.y+=bird.height+.15*Math.sin(phase*4*Math.PI+i);
      ahead.y+=bird.height+.15*Math.sin(next*4*Math.PI+i);
      pose.quaternion.setFromRotationMatrix(look.lookAt(pose.position,ahead,UP));
      pose.rotateZ(-.26+.13*Math.sin(phase*2*Math.PI+i));
      pose.scale.setScalar(bird.scale);
      pose.updateMatrix();
      flock.setMatrixAt(i,pose.matrix);
    }
    flock.instanceMatrix.needsUpdate=true;
  }
  const ready=new GLTFLoader().loadAsync('assets/models/adventure/ridge-swallow-v01.glb')
    .then(({scene:asset})=>{
      let source;asset.traverse(obj=>{if(obj.isMesh)source=obj;});
      if(!source)throw Error('Missing gliding bird mesh');
      flock=flightMesh(source,clock,path);root.add(flock);poseBirds();return true;
    }).catch(error=>{console.warn('[바람고개 새]',error.message);return false;});
  return {root,ready,update(dt,actor,chorus=0) {
    answer(chorus);
    root.visible=actor.position.distanceToSquared(root.position)<58*58;
    if (!flock || !root.visible) return;
    clock.value+=Math.max(0,dt);poseBirds();
  }};
}
