import * as THREE from 'three';
import {core,setTable} from '../sphere/TerrainCore.js';

// Mumu's low limestone contour benches. IDs and scatter are chosen beforehand.
// The protected main path keeps its original heights; short side jumps are optional.
// 높이 계산은 terrain.cpp의 benchHeight다. 첫 탐사길 표는 planFirstTrail이 채운다.
export function createTerracedRelief(planet,spec,protectedSites){
  const radius=planet.R,centre=planet.latLonToPos(...spec.centre).normalize(),cosOuter=Math.cos(spec.outerRadius/radius);
  const smooth=THREE.MathUtils.smoothstep;
  const limestone=new THREE.Color('#d4cbb0'),shadow=new THREE.Color('#96957f');
  const east=new THREE.Vector3(0,1,0).cross(centre).normalize(),north=centre.clone().cross(east).normalize();
  // Erosion cuts long contour lines into unequal outcrops. Broad turf ramps
  // connect their ends; this is deliberately not one staircase round the hill.
  const patches=[{x:10,z:-9,rx:6,rz:4},{x:-3,z:-10,rx:8,rz:4.3},{x:12,z:1,rx:6.5,rz:5},{x:-6,z:0,rx:6,rz:5},{x:8,z:10,rx:7,rz:4},{x:-9,z:11,rx:7,rz:5},{x:-14,z:-13,rx:5,rz:3.6}];
  setTable('patches',patches.map(p=>[p.x,p.z,p.rx,p.rz]));
  setTable('spared',protectedSites.map(s=>[...s.dir,s.radius,s.radius+2,Math.cos((s.radius+2)/radius)]));
  setTable('bench',[[...centre,...east,...north,cosOuter,spec.innerRadius,spec.outerRadius,spec.minimumHeight,spec.stepHeight,spec.faceStart,spec.faceEnd,spec.maximumHeightDelta,spec.trailInner,spec.trailOuter,Math.cos(spec.trailOuter/radius)]]);
  const influence=d=>core.influence(d.x,d.y,d.z);
  function colorAt(d,height,slope,out,weight=influence(d)){if(!weight)return out;
    // Faces expose limestone. Benches keep living turf; no contour outline props.
    const exposure=weight*smooth(slope,16,38),strata=.5+.5*Math.sin(height*19+d.x*17+d.z*13);
    out.lerp(limestone,exposure*.98).lerp(shadow,exposure*(.05+.07*strata));return out;
  }
  const refinementSites=patches.map(p=>({dir:centre.clone().addScaledVector(east,p.x/radius).addScaledVector(north,p.z/radius).normalize(),outer:Math.max(p.rx,p.rz)+1,rounds:spec.refinementRounds}));
  return{contract:{version:2,...spec,shapeRevision:6,profile:"local-plane-clamped-linear",planeNormal:{east:.07,north:-.035},phaseOffset:.13,creaseDegrees:25,refinementProfile:"preserved-cubic-reference",adaptiveEdgeError:.012,outcropPatches:patches,limestone:'#d4cbb0',shadow:'#96957f'},influence,colorAt,refinementSites};
}
