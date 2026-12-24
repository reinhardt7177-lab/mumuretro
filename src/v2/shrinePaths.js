import * as T from 'three';
import {palette,V} from './paint.js';
import {ground} from './ground.js';
import {routes,dock,ridge,canVisit} from '../core/Journey.js';
import {signboard,starIsle} from './afar.js';

const PIER=1.5,FLOOR=.13,SPRING=2.86;
// 물돌마을 문은 나무 바닥 끝에 서 있어 둥근 단을 좁힌다.
const wide=g=>g.id==='water'?1.96:2.62;
const pale=[0xd9c9a3,0xcdbb94,0xe3d4b0,0xc4b18c],dark=0x7d7462,trim=0xffc45b,milk=0xffefc4;

// 둥근 단 위에 돌기둥 둘과 홍예. 문마다 다른 것은 칠 색과 머리 위 문장뿐이다.
function archway(kit,g,ink){
  const {put,beam}=kit,R=wide(g)*2,moss=g.ice?[0xf3fbff,0xe2f1fb]:[0x5f8f3a,0x7ea743];
  put('pole',dark,0,-.42,0,R+.16,.96,R+.16);
  put('pole',pale[1],0,-.02,0,R,.24,R);
  put('pole',pale[2],0,FLOOR-.03,0,R*.93,.05,R*.93);
  put('pole',trim,0,FLOOR-.02,0,R*.70,.05,R*.70);
  put('pole',ink,0,FLOOR-.012,0,R*.67,.05,R*.67);
  put('pole',pale[2],0,FLOOR-.004,0,R*.50,.05,R*.50);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    put('box',i%2?ink:trim,Math.sin(a)*R*.125,FLOOR+.022,Math.cos(a)*R*.125,i%2?.09:.14,.02,R*(i%2?.17:.24),0,a,0);
  }
  for(const s of [-1,1]){
    const x=s*PIER;
    put('box',dark,x,.24,0,1.06,.34,1.06);
    put('box',pale[0],x,.47,0,.94,.16,.94);
    put('box',trim,x,.585,0,.86,.07,.86);
    for(let i=0;i<4;i++)put('box',pale[(i*2+(s>0))%4],x,.62+.25+i*.5,0,.72-(i%2)*.03,.485,.72-(i%2)*.03);
    for(const f of [-1,1]){
      put('box',trim,x,1.62,f*.352,.42,1.62,.05);
      put('box',ink,x,1.62,f*.366,.32,1.5,.05);
      for(const y of [1.16,1.62,2.08])put('box',milk,x,y,f*.385,.13,.13,.04,0,0,.785);
    }
    put('box',trim,x,2.655,0,.84,.08,.84);
    put('box',pale[2],x,2.76,0,.98,.15,.98);
    // 바깥쪽에 늘어뜨린 깃발
    beam(trim,V(s*1.9,2.62,0),V(s*2.5,2.74,0),.08);
    put('box',ink,s*2.24,2.12,0,.46,.98,.05);
    put('box',trim,s*2.24,1.61,0,.46,.07,.06);
    put('box',milk,s*2.24,2.2,0,.17,.17,.08,0,0,.785);
    // 단 앞뒤의 돌등
    if(R>4.5)for(const f of [-1,1]){
      const u=s*1.92,z=f*1.42;
      put('taper',pale[1],u,.36,z,.4,.5,.4);put('box',dark,u,.64,z,.42,.07,.42);
      put('box',0xfff0a8,u,.8,z,.25,.26,.25);put('box',ink,u,.96,z,.44,.07,.44);
      put('cone',pale[0],u,1.1,z,.46,.24,.46);
    }
    for(let i=0;i<5;i++)put('bud',moss[i%2],s*(PIER+.42*Math.sin(i*2.1)),.12+.04*(i%2),.52*Math.cos(i*2.1),.42,.2,.36);
    for(let i=0;i<3;i++)put('bud',moss[(i+1)%2],s*(PIER+.1*i-.1),2.86+.03*i,-.3+.28*i,.34,.13,.3);
  }
  const n=11,at=(i,r)=>V(-Math.cos(i*Math.PI/n)*r,SPRING+Math.sin(i*Math.PI/n)*r,0);
  for(let i=0;i<n;i++){
    const p=at(i+.5,PIER),angle=Math.PI/2-(i+.5)*Math.PI/n;
    put('box',pale[(i*3)%4],p.x,p.y,0,.485,.62,.7,0,0,angle);
    const q=at(i+.5,PIER-.33),o=at(i+.5,PIER+.33);
    put('box',ink,q.x,q.y,0,.36,.07,.56,0,0,angle);put('box',trim,o.x,o.y,0,.54,.08,.78,0,0,angle);
  }
  // 머리 위의 둥근 문장
  const top=SPRING+PIER+.62;
  put('box',pale[0],0,top-.55,0,.9,.4,.8);
  for(const f of [0,1])put('pole',f?ink:trim,0,top,0,f?1.32:1.52,f?.34:.26,f?1.32:1.52,Math.PI/2,0,0);
  for(const s of [-1,1])put('peak',trim,s*1.62,SPRING+.42,0,.3,.66,.3,0,0,-s*.12);
  emblem(kit,g.id,(x,y)=>V(x*.62,top+(y-.52)*.62,0));
}
function emblem({beam,put},id,to){
  const bar=(x,y,u,v,w=.085)=>beam(milk,to(x,y),to(u,v),w*.8,.42);
  if(id==='balance'){
    bar(0,.06,0,.97);bar(-.72,.72,.72,.72);
    for(const s of [-1,1]){bar(.58*s,.72,.58*s,.39);bar(.36*s,.36,.80*s,.36,.13)}
  }else if(id==='shadow'){
    for(let i=0;i<9;i++)bar(Math.sin(i*.42)*.5,.52-Math.cos(i*.42)*.5,Math.sin((i+1)*.42)*.5,.52-Math.cos((i+1)*.42)*.5,.17);
  }else if(id==='sift'){
    for(let i=-1;i<=1;i++)for(let j=0;j<3;j++){const p=to(i*.4,.12+j*.4);put('bud',milk,p.x,p.y,0,.17,.17,.46)}
  }else if(id==='water'){
    for(let i=0;i<3;i++){const a=i*Math.PI/3+Math.PI/6;bar(-.62*Math.cos(a),.52-.62*Math.sin(a),.62*Math.cos(a),.52+.62*Math.sin(a),.12)}
  }else if(id==='fire'){
    for(const s of [-1,1])bar(.68*s,.05,.15*s,.72,.2);
    const p=to(0,.95);put('bud',trim,p.x,p.y,0,.2,.32,.46);
  }else{
    for(const y of [.12,.92])bar(-.5,y,.5,y,.12);
    bar(-.46,.12,.46,.92,.1);bar(-.46,.92,.46,.12,.1);
  }
}
// 문 안쪽에 드리운 빛의 막. 위로 갈수록 옅다.
function veil(ink){
  const r=PIER-.38,shape=new T.Shape();
  shape.moveTo(-r,FLOOR);shape.lineTo(-r,SPRING);shape.absarc(0,SPRING,r,Math.PI,0,true);shape.lineTo(r,FLOOR);
  const geo=new T.ShapeGeometry(shape,10),{position}=geo.attributes,color=new Float32Array(position.count*4),c=new T.Color(ink).lerp(new T.Color(0xffffff),.45);
  for(let i=0;i<position.count;i++)color.set([c.r,c.g,c.b,position.getY(i)<1?.62:.12],i*4);
  geo.setAttribute('color',new T.BufferAttribute(color,4));
  const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide}));
  mesh.name='빛의 막';mesh.renderOrder=2;return mesh;
}

// Keep the path through the centre walkable. Only the piers collide with the traveller.
export function shrinePaths(port,snow,blocks,iceBlocks,book){
  const gold=0xffc45b, stone=0x345452, ivory=0xffe7ae;
  const markers=[];
  const across=new T.Group();across.name='바다 건너 별들판';port.add(across);starIsle(across);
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
      signboard(group,g.name,0,2.9,0);
      if(g===ridge){
        for(const side of [-1,1])for(let i=0;i<4;i++){
          const x=side*(.45+i*.15),y=1.93+i*.08;
          beam(i%2?ivory:gold,V(x,y,0),V(x+side*.52,y+.24+i*.07,0),.11,.14);
        }
      }
      blocks.push({x:g.x,z:g.z,w:.63,d:.63,h:height+1.25});
    }else{
      archway(kit,g,ink);
      const R=wide(g),into=g.ice?iceBlocks:blocks;
      for(const side of [-1,1])into.push({x:g.x+side*PIER,z:g.z,w:.86,d:.86,h:height+3.2});
      into.push({x:g.x,z:g.z,w:R*1.45,d:R*1.45,h:height+FLOOR,step:true});
      group.add(veil(ink));
    }
    kit.finishLandmark();
    const gem=new T.Mesh(new T.OctahedronGeometry(pier?.27:.33),new T.MeshStandardMaterial({color:ink,emissive:ink,emissiveIntensity:.55}));
    const ring=new T.Mesh(new T.TorusGeometry(pier?.45:.65,.044,7,32),new T.MeshBasicMaterial({color:gold}));
    ring.position.y=pier?1.96:2.5;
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
