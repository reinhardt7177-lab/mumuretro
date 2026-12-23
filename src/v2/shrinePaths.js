import * as T from 'three';
import {palette,V} from './paint.js';
import {ground} from './ground.js';
import {routes,dock,ridge,canVisit} from '../core/Journey.js';

// Six stone compasses, each cut to a different silhouette. Keep the path
// through the centre walkable. Only the piers collide with the traveller.
export function shrinePaths(port,snow,blocks,iceBlocks,book){
  const gold=0xffc45b, stone=0x345452, ivory=0xffe7ae;
  const markers=[];
  for(const g of routes){
    const pier=g===dock||g===ridge, group=new T.Group(), kit=palette(group);
    const {put,beam}=kit, ink=g.color||0x1b8589;
    const height=g.ice?1.5:ground(g.x,g.z);
    group.position.set(g.x,height,g.z);
    (g.ice?snow:port).add(group);
    group.name=g.name;
    if(pier){
      put('pole',stone,0,.52,0,.62,1.04,.62);
      put('taper',gold,0,1.05,0,.88,.17,.88);
      put('pole',ink,0,1.16,0,.62,.15,.62);
      if(g===ridge){
        for(const side of [-1,1])for(let i=0;i<4;i++){
          const x=side*(.45+i*.15),y=1.93+i*.08;
          beam(i%2?ivory:gold,V(x,y,0),V(x+side*.52,y+.24+i*.07,0),.11,.14);
        }
      }
      blocks.push({x:g.x,z:g.z,w:.63,d:.63,h:height+1.25});
    }else{
      for(const side of [-1,1]){
        const x=side*1.26;
        const base=g.ice?0:Math.min(0,ground(g.x+x,g.z)-height)-.52;
        put('taper',stone,x,(2.64+base)/2,0,.58,2.64-base,.6);
        for(const y of [.23,.46,2.32,2.58])put('pole',y===.46?ink:gold,x,y,0,.64,.095,.65);
        put('box',ink,x,1.4,.22,.21,1.56,.065);
        put('box',ivory,x,1.42,.26,.16,.16,.08,0,0,.785);
        (g.ice?iceBlocks:blocks).push({x:g.x+x,z:g.z,w:.56,d:.56,h:height+2.8});
        beam(stone,V(x*1.27,2.54,0),V(0,3.26,0),.45,.6);
        beam(gold,V(x*1.3,2.76,0),V(0,3.49,0),.09,.7);
        for(let i=0;i<3;i++)put('box',i===1?gold:ink,side*(1.2-i*.32),2.98+i*.15,0,.24,.52,.44,0,0,-side*.36);
        put('cone',gold,side*1.58,2.96,0,.22,.64,.22);
        put('box',ink,side*1.52,2.08,0,.24,.85,.08);
      }
      put('pole',stone,0,.01,0,2.1,.08,2.1);
      put('pole',gold,0,.055,0,1.92,.035,1.92);
      put('pole',ink,0,.076,0,1.77,.02,1.77);
      // Heraldry above each lintel, drawn in local metres on both sides.
      const badge=kit;
      const bar=(x,y,u,v,w=.085)=>badge.beam(ivory,V(x,y+3.45,0),V(u,v+3.45,0),w,.28);
      if(g.id==='balance'){
        bar(0,0,0,.97);bar(-.72,.62,.72,.62);
        for(const s of [-1,1]){bar(.58*s,.62,.58*s,.29);bar(.39*s,.29,.77*s,.29)}
      }else if(g.id==='shadow'){
        for(let i=0;i<9;i++)bar(Math.sin(i*.42)*.5,.52-Math.cos(i*.42)*.5,Math.sin((i+1)*.42)*.5,.52-Math.cos((i+1)*.42)*.5,.16);
      }else if(g.id==='sift'){
        for(let i=-1;i<=1;i++)for(let j=0;j<3;j++)badge.put('bud',ivory,i*.36,.23+j*.33+3.45,0,.25,.25,.25);
      }else if(g.id==='water'){
        for(let i=0;i<3;i++){const a=i*Math.PI/3;bar(-.56*Math.cos(a),.52-.56*Math.sin(a),.56*Math.cos(a),.52+.56*Math.sin(a))}
      }else if(g.id==='fire'){
        for(const s of [-1,1])bar(.68*s,.15,.17*s,.8,.18);
        badge.put('bud',gold,0,4.53,0,.32,.6,.32);
      }else{
        for(const y of [.18,.84]){bar(-.52,y,.52,y);bar(-.52,y,.52,1.02-y)}
      }
    }
    kit.finishLandmark();
    const gem=new T.Mesh(new T.OctahedronGeometry(pier?.27:.33),new T.MeshStandardMaterial({color:ink,emissive:ink,emissiveIntensity:.55}));
    const ring=new T.Mesh(new T.TorusGeometry(pier?.45:.65,.044,7,32),new T.MeshBasicMaterial({color:gold}));
    ring.position.y=pier?1.96:2.13;
    group.add(ring,gem);markers.push({g,ring,gem});
  }
  const quiet=matchMedia('(prefers-reduced-motion:reduce)');
  function update(t,ice){
    for(const {g,gem,ring} of markers){
      if(g.ice!==ice)continue;
      const phase=quiet.matches?0:t;
      const selected=book.waypoint===g, cleared=book.cleared.includes(g.id);
      gem.position.y=ring.position.y+.09*Math.sin(phase*2);
      gem.rotation.y=phase*.93;
      gem.scale.y=1.41;
      gem.material.emissiveIntensity=selected?1.3:cleared?.08:.56;
      gem.material.color.setHex(cleared?0x84edd5:g.color||0x20b9ad);
      ring.material.color.setHex(selected?0xfffdbe:cleared?0x75dfbb:canVisit(g.id,book.cleared)?gold:0x827d85);
      // 다섯 지킴이가 깨어난 뒤의 시간의 문.
      if(g.id==='strata')ring.rotation.y=canVisit(g.id,book.cleared)?phase*.8:0;
      ring.scale.setScalar(selected?1.1+.12*Math.sin(phase*3):1);
    }
  }
  function near(p,ice){
    if(!p.grounded||p.swim)return;
    return routes.find(g=>ice===g.ice&&Math.hypot(p.x-g.x,p.z-g.z)<(g===dock?2.32:2.64));
  }
  return {update,near};
}
