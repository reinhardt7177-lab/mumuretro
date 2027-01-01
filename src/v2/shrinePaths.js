import {gatehouse} from './shrineVista.js';
import {chimes} from './observatories.js';
import * as T from 'three';
import {ageStone,cabochon,halo,lightCurtain} from './archLight.js';
import {palette,V} from './paint.js';
import {ground,gateAxis} from './ground.js';
import {routes,dock,ridge,canVisit} from '../core/Journey.js';
import {signboard,starIsle,transitDial} from './afar.js';

const PIER=1.5,FLOOR=.13,SPRING=2.86;
// 물돌마을 문은 나무 바닥 끝에 서 있어 둥근 단을 좁힌다.
const wide=g=>g.id==='water'?1.96:2.62;
const trim=0xefb557,milk=0xffefc4;
// Local stone and burnished enamel. The indoor inlays use these same
// families of slate, sandstone, fired brick, sea glass and shell.
const quarry={
  balance:[0xe3cfaa,0xb19d77,0xf4dfb0,0xccb38e,0x635445,0x245650],
  shadow:[0xb7bddb,0x747eac,0xd4d3ed,0x8b93b6,0x3c4262,0x412865],
  sift:[0xe9c896,0xc19562,0xffdfaa,0xdfb586,0x74513e,0x2d503d],
  water:[0xcde8e0,0x86b6b5,0xe5f3eb,0x96cfcf,0x416067,0x06436b],
  fire:[0xbca18e,0x71646c,0xe3b88f,0x997d76,0x4a3540,0x60211a],
  strata:[0xbac3bb,0x969587,0xffedcd,0xaaac9e,0x565862,0x543830]
};

function archway(kit,g,ink,relief){
  const pale=quarry[g.id],dark=pale[4],enamel=pale[5];
  const {put,beam}=kit,R=wide(g)*2,moss=g.ice?[0xf3fbff,0xe2f1fb]:[0x5f8f3a,0x7ea743];
  put('pole',dark,0,-.47,0,R+.16,.97,R+.16);
  put('pole',pale[1],0,-.02,0,R,.24,R);
  put('pole',enamel,0,.018,0,R+.039,.061,R+.039);
  put('pole',trim,0,.052,0,R+.047,.018,R+.047);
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
    put('box',pale[3],x,.248,0,1.091,.108,1.091);
    put('box',trim,x,.324,0,1.077,.03,1.077);
    put('box',pale[0],x,.47,0,.94,.16,.94);
    put('box',trim,x,.585,0,.86,.07,.86);
    put('box',dark,x,1.62,0,.674,2,.674);
    for(let i=0;i<4;i++)put('box',pale[(i*2+(s>0))%4],x,.62+.25+i*.5,0,.72-(i%2)*.03,.483,.72-(i%2)*.03);
    for(const f of [-1,1]){
      put('box',enamel,x,1.62,f*.358,.47,1.79,.047);
      put('box',trim,x,1.62,f*.376,.403,1.71,.036);
      put('box',ink,x,1.62,f*.393,.343,1.645,.033);
      put('box',enamel,x,1.62,f*.416,.025,1.24,.023);
      for(const y of [1.045,1.62,2.195]){
        const w=y===1.62?.214:.108;
        put('box',trim,x,y,f*.422,w,w,.036,0,0,.785);
        put('box',y===1.62?enamel:milk,x,y,f*.44,w*.71,w*.71,.024,0,0,.785);
      }
      put('bud',milk,x,1.62,f*.465,.108,.175,.099);
    }
    put('box',enamel,x,2.557,0,.798,.121,.798);
    put('box',trim,x,2.655,0,.84,.08,.84);
    put('box',pale[2],x,2.76,0,.98,.15,.98);
    // 바깥쪽에 늘어뜨린 깃발
    beam(trim,V(s*1.9,2.62,0),V(s*2.5,2.74,0),.08);
    put('box',enamel,s*2.24,2.12,0,.46,1.075,.05);
    put('box',ink,s*2.24,2.13,0,.401,1.025,.063);
    for(const y of [2.51,1.74,1.665])put('box',trim,s*2.24,y,0,.45,.031,.073);
    put('box',trim,s*2.24,2.2,0,.213,.213,.073,0,0,.785);
    put('box',enamel,s*2.24,2.2,0,.147,.147,.08,0,0,.785);
    put('bud',milk,s*2.24,2.2,0,.104,.194,.114);
    for(const v of [-1,0,1])put('cone',trim,s*2.24+v*.154,1.502+Math.abs(v)*.033,0,.057,.193,.057,Math.PI);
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
    for(const f of [-1,1]){
      put('box',enamel,p.x,p.y,f*.352,.361,.461,.032,0,0,angle);
      put('box',i%2===0?ink:pale[1],p.x,p.y,f*.373,.312,.406,.019,0,0,angle);
      put('box',trim,p.x,p.y,f*.396,.14,.14,.038,0,0,angle+.785);
      put('bud',milk,p.x,p.y,f*.418,.083,.128,.096,0,0,angle);
    }
  }
  // 머리 위의 둥근 문장
  const top=SPRING+PIER+.62;
  put('box',pale[0],0,top-.55,0,.9,.4,.8);
  for(const [r,d,c] of [[1.488,.667,dark],[1.412,.761,trim],[1.299,.842,ink],[1.222,.89,enamel]])
    put('pole',c,0,top,0,r,d,r,Math.PI/2,0,0);
  for(const s of [-1,1]){
    put('peak',trim,s*1.77,SPRING+.396,0,.282,.691,.278,0,0,-s*.144);
    put('bud',enamel,s*1.795,SPRING+.831,0,.235,.396,.235);
  }
  if(!relief)emblem(kit,g.id,(x,y)=>V(x*.62,top+(y-.52)*.62,0));
}
function emblem({beam,put},id,to){
  const bar=(x,y,u,v,w=.085)=>beam(milk,to(x,y),to(u,v),w*.8,.944);
  if(id==='balance'){
    bar(0,.06,0,.97);bar(-.72,.72,.72,.72);
    for(const s of [-1,1]){bar(.58*s,.72,.58*s,.39);bar(.36*s,.36,.80*s,.36,.13)}
  }else if(id==='shadow'){
    for(let i=0;i<9;i++)bar(Math.sin(i*.42)*.5,.52-Math.cos(i*.42)*.5,Math.sin((i+1)*.42)*.5,.52-Math.cos((i+1)*.42)*.5,.17);
  }else if(id==='sift'){
    for(let i=-1;i<=1;i++)for(let j=0;j<3;j++){const p=to(i*.4,.12+j*.4);put('bud',milk,p.x,p.y,0,.2,.2,1.24)}
  }else if(id==='water'){
    for(let i=0;i<3;i++){const a=i*Math.PI/3+Math.PI/6;bar(-.62*Math.cos(a),.52-.62*Math.sin(a),.62*Math.cos(a),.52+.62*Math.sin(a),.12)}
  }else if(id==='fire'){
    for(const s of [-1,1])bar(.68*s,.05,.15*s,.72,.2);
    const p=to(0,.95);put('bud',trim,p.x,p.y,0,.2,.32,1.24);
  }else{
    for(const y of [.12,.92])bar(-.5,y,.5,y,.12);
    bar(-.46,.12,.46,.92,.1);bar(-.46,.92,.46,.12,.1);
  }
}
// Keep the path through the centre walkable. Only the piers collide with the traveller.
export function shrinePaths(port,snow,blocks,iceBlocks,book,reliefs,pigment,dial,wings){
  const gold=0xffc45b, stone=0x345452, ivory=0xffe7ae;
  const markers=[],glass=cabochon(),goldwork=halo();
  const across=new T.Group();across.name='바다 건너 별들판';port.add(across);starIsle(across);
  for(const g of routes){
    const pier=g===dock||g===ridge, group=new T.Group(), kit=palette(group);
    const {put,beam}=kit, ink=g.color||0x1b8589;
    const height=g.ice?1.5:ground(g.x,g.z);
    group.position.set(g.x,height,g.z);
    (g.ice?snow:port).add(group);
    group.name=g.name;
    let curtain;
    if(pier){
      signboard(group,g.name,0,2.9,0);
      blocks.push({x:g.x,z:g.z,w:.63,d:.63,h:height+1.25});
      if(g===dock&&dial){
        markers.push({g,spin:transitDial(group,dial)});
        continue;
      }
      put('pole',stone,0,.52,0,.62,1.04,.62);
      put('taper',gold,0,1.05,0,.88,.17,.88);
      put('pole',ink,0,1.16,0,.62,.15,.62);
      if(g===ridge){
        for(const side of [-1,1])for(let i=0;i<4;i++){
          const x=side*(.45+i*.15),y=1.93+i*.08;
          beam(i%2?ivory:gold,V(x,y,0),V(x+side*.52,y+.24+i*.07,0),.11,.14);
        }
      }
    }else{
      archway(kit,g,ink,reliefs?.[g.id]);
      const R=wide(g),into=g.ice?iceBlocks:blocks;
      gatehouse(wings,group,g,into);
      const along=gateAxis(g)==='x';
      if(along)group.rotation.y=Math.PI/2;
      for(const side of [-1,1])into.push({x:g.x+(along?0:side*PIER),z:g.z+(along?side*PIER:0),w:.86,d:.86,h:height+3.2});
      into.push({x:g.x,z:g.z,w:R*1.45,d:R*1.45,h:height+FLOOR,step:true});
      curtain=lightCurtain(ink,FLOOR,SPRING,PIER-.38);
      group.add(curtain.mesh);
    }
    const masonry=kit.finishLandmark(reliefs?.[g.id]);
    if(!pier)ageStone(masonry,pigment);
    const gem=new T.Mesh(glass,new T.MeshStandardMaterial({color:ink,vertexColors:true,emissive:ink,
      emissiveIntensity:.21,metalness:.17,roughness:.21}));
    const ring=new T.Mesh(goldwork,new T.MeshBasicMaterial({color:gold}));
    if(pier)gem.scale.set(.8,1.12,.8);
    else gem.scale.y=1.41;
    ring.position.y=pier?1.96:2.5;
    group.add(ring,gem);markers.push({g,ring,gem,curtain,pier});
  }
  const quiet=matchMedia('(prefers-reduced-motion:reduce)');
  function dress(kit){
    for(const mark of markers)if(!mark.spin&&!mark.pier)mark.chime=chimes(mark.gem.parent,kit);
  }
  function update(t,ice,purified){
    for(const {g,gem,ring,curtain,pier,spin,chime} of markers){
      if(g.ice!==ice)continue;
      const phase=quiet.matches?0:t;
      const selected=book.waypoint===g, cleared=book.cleared.includes(g.id);
      if(spin){spin(t,selected);continue}
      const answered=cleared&&purified?.has(g.id)===true;
      chime?.(answered,phase);
      gem.position.y=ring.position.y+.09*Math.sin(phase*2);
      gem.rotation.y=phase*.93;
      const locked=!cleared&&!canVisit(g.id,book.cleared);
      curtain?.update(phase,selected,cleared,locked);
      gem.material.emissiveIntensity=selected?.55:answered?.31:cleared?.12:.21;
      gem.material.color.setHex(answered?0xffcb68:cleared?0x84edd5:locked?0x737991:g.color||0x20b9ad);
      gem.material.emissive.copy(gem.material.color);
      ring.material.color.setHex(selected?0xfffdbe:answered?0xffedab:cleared?0x75dfbb:canVisit(g.id,book.cleared)?gold:0x827d85);
      // 다섯 지킴이가 깨어난 뒤의 시간의 문.
      if(g.id==='strata')ring.rotation.y=canVisit(g.id,book.cleared)?phase*.8:0;
      ring.rotation.z=.11*Math.sin(phase*.86);
      ring.scale.setScalar((pier?.737:1)*(selected?1.1+.095*Math.sin(phase*3):1));
    }
  }
  function near(p,ice){
    if(!p.grounded||p.swim)return;
    return routes.find(g=>ice===g.ice&&Math.hypot(p.x-g.x,p.z-g.z)<(g===dock?2.32:2.64));
  }
  return {update,near,dress};
}
