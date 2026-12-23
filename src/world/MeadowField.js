import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MEADOW,PATH,GROUND,FIELD_TONE} from '../data/lighting.js';
import {core,borrow,put,view} from '../sphere/TerrainCore.js';
import {terrainColor} from '../sphere/Planet.js';
import {MEADOW_LAYERS,plantPatchAt,fieldCoverAt} from './MeadowLayers.js';
import { fieldSurfaceShader } from './FieldSurface.js';

export const meadowAssets={clusters:[],texture:null,metadata:null,modelLoaded:false,surfaceLoaded:false};
let loading;
export function prepareMeadowUV(geometry){
  const p=geometry.attributes.position,index=geometry.index,count=index?.count||p?.count;
  if(!p||!Number.isInteger(count)||count%3)return false;
  const existing=geometry.getAttribute('meadowUV');
  if(index&&(!existing||existing.itemSize!==3||existing.count!==p.count))return false;
  const corners=index?new Float32Array(count*3):p.array;
  if(index)for(let i=0;i<count;i++){const v=index.getX(i);corners[i*3]=p.getX(v);corners[i*3+1]=p.getY(v);corners[i*3+2]=p.getZ(v);}
  const values=borrow(()=>{const at=put(corners),out=core.alloc(count*12);return core.meadow_uv(at,count,out)?view(Float32Array,out,count*3).slice():null;});
  if(!values)return false;
  if(!index){geometry.setAttribute('meadowUV',new THREE.BufferAttribute(values,3));return true;}
  // Indexed finalization already preserves every triangle's exact UV corner.
  // A re-call validates it; unsupported indexed inputs fail without mutation.
  for(let i=0;i<count;i++){const v=index.getX(i);if(existing.getX(v)!==values[i*3]||existing.getY(v)!==values[i*3+1]||existing.getZ(v)!==values[i*3+2])return false;}
  return true;
}
export function surfaceSignature(planet,first,world){
  const round=x=>Math.round(x*1e6),coords=d=>d.toArray().map(round),heightSamples=[];
  for(let i=0;i<64;i++){const y=1-2*(i+.5)/64,angle=i*2.399963229728653,dir=new THREE.Vector3(Math.sqrt(1-y*y)*Math.cos(angle),y,Math.sqrt(1-y*y)*Math.sin(angle));heightSamples.push(round(planet.heightAt(dir)));}
  const data={plantLayers:MEADOW_LAYERS,plantPatchSource:plantPatchAt.toString().replace(/\r\n/g,'\n'),fieldCoverSource:fieldCoverAt.toString().replace(/\r\n/g,'\n'),terrainContract:planet.terraces?.contract||null,terraceColourSource:planet.terraces?.colorAt.toString().replace(/\r\n/g,'\n')||null,arrivalSupport:planet.arrivalSupport?{height:planet.arrivalSupport.height,inner:planet.arrivalSupport.inner,outer:planet.arrivalSupport.outer}:null,levelSites:planet.levelSites.map(s=>({id:s.id,dir:coords(s.dir),height:round(s.height),inner:s.inner,outer:s.outer})),radius:planet.R,first:first.samples.map(coords),routes:world.routes.map(r=>({id:r.id,dirs:r.dirs.map(coords)})),heightSamples,colourSource:(terrainColor.toString()+'\n'+planet.colorAt.toString()).replace(/\r\n/g,'\n'),palette:{meadow:MEADOW,soil:PATH.soil,ground:GROUND}};
  const text=JSON.stringify(data);let hash=2166136261;for(let i=0;i<text.length;i++)hash=Math.imul(hash^text.charCodeAt(i),16777619);return(hash>>>0).toString(16);
}
export function loadMeadowFieldAssets(){
  return loading??=(async()=>{
    try{
      const response=await fetch('assets/models/adventure/arrival-groundcover-v02.json');if(!response.ok)throw Error('HTTP '+response.status);const meta=await response.json();
      if(meta.version!==1||meta.variants?.length!==4||meta.surface?.width!==1024||meta.surface?.height!==512||typeof meta.routeSignature!=='string')throw Error('Invalid meadow contract');meadowAssets.metadata=meta;
      await Promise.allSettled([
        new GLTFLoader().loadAsync('assets/models/adventure/arrival-groundcover-v02.glb').then(gltf=>{
          gltf.scene.updateMatrixWorld(true);const clusters=[];for(let i=0;i<4;i++){
            const mesh=gltf.scene.getObjectByName('MeadowTuft_'+i);if(!mesh?.isMesh||!mesh.geometry.attributes.uv)throw Error('Missing authored tuft '+i);
            const geometry=mesh.geometry.clone().applyMatrix4(mesh.matrixWorld),origin=new THREE.Vector3().setFromMatrixPosition(mesh.matrixWorld);geometry.translate(-origin.x,-origin.y,-origin.z);geometry.computeBoundingBox();geometry.computeBoundingSphere();
            const box=geometry.boundingBox,count=(geometry.index?.count||geometry.attributes.position.count)/3;
            if(Math.abs(box.min.y)>1e-5||Math.abs(box.max.y-meta.variants[i].height)>1e-5||(count!==meta.variants[i].triangles||count>110))throw Error('Tuft dimensions do not match contract');
            const uv=geometry.attributes.uv,positions=geometry.attributes.position,weights=new Float32Array(uv.count);let roots=0,rootV=0;for(let j=0;j<uv.count;j++)if(Math.abs(positions.getY(j))<1e-6){roots++;rootV+=uv.getY(j);}const flipped=roots>0&&rootV/roots>.5;
            const accents=new Float32Array(uv.count);for(let j=0;j<weights.length;j++){weights[j]=THREE.MathUtils.clamp(flipped?1-uv.getY(j):uv.getY(j),0,1);accents[j]=uv.getX(j)>1.5?1:0;}geometry.setAttribute('bendWeight',new THREE.BufferAttribute(weights,1));geometry.setAttribute('plantAccent',new THREE.BufferAttribute(accents,1));geometry.userData.nativeHeight=meta.variants[i].height;clusters.push(geometry);
          }
          meadowAssets.clusters=clusters;meadowAssets.modelLoaded=true;
        }).catch(error=>console.warn('[meadow] Legacy leaves retained:',error.message)),
        new THREE.TextureLoader().loadAsync('assets/models/adventure/arrival-coherent-field-v02.png').then(texture=>{
          if(texture.image.width!==meta.surface.width||texture.image.height!==meta.surface.height)throw Error('Meadow field dimensions differ');
          texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=THREE.RepeatWrapping;texture.wrapT=THREE.ClampToEdgeWrapping;texture.anisotropy=4;
          meadowAssets.texture=texture;meadowAssets.surfaceLoaded=true;
        }).catch(error=>console.warn('[meadow] Vertex surface retained:',error.message))
      ]);
    }catch(error){console.warn('[meadow] Previous meadow retained:',error.message);}
    return meadowAssets;
  })();
}
export function applyMeadowField(meshes,planet,first,world){
  const signature=world?surfaceSignature(planet,first,world):null,matched=signature===meadowAssets.metadata?.routeSignature,record={loaded:!!meadowAssets.texture&&matched,signature,expected:meadowAssets.metadata?.routeSignature,materials:0};
  if(!record.loaded)return record;
  if(meshes.some(mesh=>!prepareMeadowUV(mesh.geometry))){record.loaded=false;record.reason='unsupported terrain UV topology';return record;}
  for(const[index,mesh]of meshes.entries()){
    const material=mesh.material,previous=material.onBeforeCompile;
    material.onBeforeCompile=shader=>{
      previous?.(shader);shader.uniforms.uMeadowField={value:meadowAssets.texture};
      shader.uniforms.uFieldTone={value:[new THREE.Vector3(...FIELD_TONE.grass),...[FIELD_TONE.stone,FIELD_TONE.sand].map(c=>new THREE.Vector3().setFromColor(new THREE.Color(c)))]};
      const detail=fieldSurfaceShader(shader);
      const rockAttribute=mesh.geometry.hasAttribute('aRockSurface');
      shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\n'+(rockAttribute?'attribute vec4 aRockSurface;':'')+'\nattribute vec3 meadowUV; varying vec3 vMeadowUV; varying vec3 vMeadowPosition; varying vec4 vMeadowRock;').replace('#include <begin_vertex>','#include <begin_vertex>\nvMeadowUV=meadowUV;vMeadowPosition=position;vMeadowRock='+(rockAttribute?'aRockSurface':'vec4(0.)')+';');
      // The ground stays rigid; wind belongs to the actual authored leaves.
      shader.vertexShader=shader.vertexShader.replace('float gw = aGrass;','float gw = 0.0;');
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vMeadowUV; varying vec3 vMeadowPosition; varying vec4 vMeadowRock; uniform sampler2D uMeadowField; uniform vec3 uFieldTone[3];').replace('#include <color_fragment>',`#include <color_fragment>
        vec2 fieldUV=vMeadowUV.xy;
        if(vMeadowUV.z>.5){vec3 d=normalize(vMeadowPosition);fieldUV=vec2(atan(d.z,d.x)*.15915494309189535+.5,asin(clamp(d.y,-1.,1.))*.3183098861837907+.5);}
        vec4 fieldSample=texture2D(uMeadowField,fieldUV);
        // 지도에서 바위만 푸른 기가 돌고, 길은 알파에 들어 있다. 흐린 경계는 들쭉날쭉하게 끊어 붓질처럼 보이게 한다.
        vec3 spot=vMeadowPosition;float ragged=sin(spot.x*2.9+2.*sin(spot.z*2.1))*sin(spot.z*2.6+spot.y*3.1);
        float bare=smoothstep(-.10,-.045,fieldSample.b-fieldSample.g+ragged*.022),shade=dot(fieldSample.rgb,vec3(.2126,.7152,.0722));
        vec3 mumuFieldColour=mix(fieldSample.rgb*uFieldTone[0],uFieldTone[1]*(.42+shade*1.7),bare);
        // 넓은 풀밭이 한 가지 초록으로 보이지 않게 볕 든 자리와 촉촉한 자리를 섞는다.
        float drift=.5+.5*sin(spot.x*.23+2.*sin(spot.z*.16))*sin(spot.z*.21+spot.y*.17+1.3*sin(spot.x*.11));
        mumuFieldColour*=mix(mix(vec3(.80,.93,1.12),vec3(1.24,1.10,.80),drift),vec3(1.),bare);
        mumuFieldColour=mix(mumuFieldColour,uFieldTone[2]*(.94+.1*ragged),smoothstep(.34,.60,fieldSample.a+ragged*.09));
        vec4 rockFinish=vMeadowRock*(1.-fieldSample.a);
        diffuseColor.rgb=mumuFieldColour*(1.-rockFinish.a)+rockFinish.rgb;
        ${detail}`);
    };
    material.customProgramCacheKey=()=> 'mumu-fieldwork-surface-v01-'+index;material.needsUpdate=true;material.userData.meadowField=signature;record.materials++;
  }
  return record;
}
