import * as THREE from 'three';
import {setTable} from '../sphere/TerrainCore.js';

// 직접 설계한 능선이다. 원작 게임의 높이 계산을 복원한 것이 아니다.
// 자리 번호는 이 변형을 켜기 전의 높이장에서 먼저 고른다. 계산은 terrain.cpp의 reliefHeight다.
export function createLandscape(planet,peaks,spec,protectedSites,trailSamples){
  const R=planet.R,deg=Math.PI/180;
  const profiles=peaks.map((p,i)=>{
    const dir=planet.latLonToPos(p.lat,p.lon).normalize(),east=new THREE.Vector3(0,1,0).cross(dir).normalize(),north=dir.clone().cross(east).normalize(),angle=i*2.399963;
    return{...p,dir,east,north,cos:Math.cos(p.r*deg*1.35),rad:p.r*deg,ca:Math.cos(angle),sa:Math.sin(angle),phase:i*.73};
  });
  setTable('ridges',profiles.map(p=>[...p.dir,...p.east,...p.north,p.cos,p.rad,p.h,p.s,p.ca,p.sa,p.phase,1+.15*Math.sin(p.phase)]));
  setTable('kept',protectedSites.map(d=>[...d,spec.preserveSiteInner,spec.preserveSiteOuter,Math.cos(spec.preserveSiteOuter/R)]));
  // 길을 지키지 않을 때는 닿을 수 없는 코사인을 준다.
  const trailCos=trailSamples.length?Math.cos(spec.preserveFirstTrailOuter/R):2;
  setTable('relief',[[spec.ridgeAspect,spec.capRadius,spec.gullyAmplitude,spec.terraceAmplitude,spec.maximumHeightDelta,spec.preserveFirstTrailInner,spec.preserveFirstTrailOuter,trailCos]]);
  return{spec,profiles};
}
