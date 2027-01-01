import {installCraft} from './planetCraft.js';
import * as T from 'three';
import {lensDistance,villageLevel} from './coastDetail.js';
import {villageBuilder} from './villageBuilder.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const tau = Math.PI * 2;
const V = (x,y,z) => new T.Vector3(x,y,z);
const timber = 0x814633, bark = 0x502f2b, oak = 0xae633b, brass = 0xf6ad3d;
const cream = 0xffe8b7, ochre = 0xffb024, red = 0xb94328, teal = 0x28767b;

// A family of fired clays and glazed slate. Cap and ridge pick up the
// same hue as their tiles. The landmark colours also work from the water.
const kiln={
  apple:[0xb63824,0xe77b3c,0xd8542c,0xc94328,0xe56438,0xde572b,0xea6b32],
  ember:[0x973228,0xd96234,0xb9412c,0xc54330,0xbd3325,0xd65332,0xc74727],
  pear:[0x265559,0x689d8c,0x3b7880,0x47817f,0x4a9090,0x50887a,0x408381],
  plum:[0x473e4e,0x956369,0x77515d,0x744855,0x88555b,0x784254,0x8b5b54]
};

export function buildVillage(scene,models) {
  const stalls=[],hardware=[];
  function mount(name,x,y,z,scale=1){
    const p=V(x,y,z).applyMatrix4(frame);
    hardware.push([name,p.x,p.y,p.z,Math.atan2(frame.elements[8],frame.elements[10]),scale]);
  }
  const blocks = [];
  const solid = (x,z,w,d,h) => blocks.push({x,z,w,d,h});
  let seed = 407;
  const rand = () => (seed = Math.imul(seed,1664525) + 1013904223 >>> 0) / 4294967296;
  const pick = a => a[Math.floor(rand()*a.length)];
  const pieces = villageBuilder();
  const material = new T.MeshLambertMaterial({vertexColors:true});
  const unit = new T.BoxGeometry().toNonIndexed();
  const pebble = new T.IcosahedronGeometry(1,0);
  const leaf = new T.OctahedronGeometry(1);
  const petal = new T.CircleGeometry(1,10).toNonIndexed();
  const buds = petal.attributes.position;
  for(let i=0;i<buds.count;i++){
    const x=buds.getX(i),y=buds.getY(i),a=Math.atan2(y,x);
    const rim=.791+.214*Math.cos(5*a);
    buds.setXYZ(i,x*rim,y*rim,x||y?.37:0);
  }
  petal.computeVertexNormals();
  petal.rotateX(-.47);
  let small=false;
  const round = new T.CylinderGeometry(1,1,1,10).toNonIndexed();
  const up = V(0,1,0);
  const frame = new T.Matrix4();
  const paint = new T.Color();

  // Lower edges pick up warm reflected wood and occlusion. All colours are linear here.
  function part(base, color, x,y,z, w,h,d, rotation, surface) {
    const tile=surface==='tile'&&!small;
    const lod=small?2:!tile&&(base===leaf||base===pebble||base===round&&w<.2||
            base===unit&&Math.max(w,h)<.18)?1:0;
    const {g,p,page,offset}=pieces.begin(base,lod,tile);
    const {color:cols,plank:grain}=page;
    paint.setHex(color).multiplyScalar(.92 + rand()*.15);
    for (let i=0;i<p.count;i++) {
      const k = Math.min(1.06,.89 + .27*p.getY(i) - .055*p.getX(i));
      cols[offset+3*i] = paint.r*k;
      cols[offset+3*i+1] = paint.g*k;
      cols[offset+3*i+2] = paint.b*(.1+.9*k);
      const a=w*p.getX(i),b=h*p.getY(i),c=d*p.getZ(i);
      if(surface){
        grain[offset+3*i]=surface==='tile'?p.getX(i):a;
        grain[offset+3*i+1]=surface==='deck'?z+c:surface==='tile'?p.getZ(i):b;
        grain[offset+3*i+2]=surface==='deck'?w+2:surface==='sail'?-1:surface==='pane'?-2:-3;
      }else{
        grain[offset+3*i]=x+(w>Math.max(d,h)?a:h>d?b:c);
        grain[offset+3*i+1]=z+(w>Math.max(d,h)?b+c:h>d?a+c:a+b);
        grain[offset+3*i+2]=base===unit?1:0;
      }
    }
    g.scale(w,h,d);
    if (typeof rotation === 'number') g.rotateZ(rotation);
    else if (rotation) g.applyQuaternion(rotation);
    g.translate(x,y,z).applyMatrix4(frame);
    page.position.set(g.attributes.position.array,offset);
    page.normal.set(g.attributes.normal.array,offset);
  }
  function batch(name,levels) {
    const mesh = new T.Mesh(pieces.finish(levels),material);
    mesh.name = name;
    mesh.receiveShadow = mesh.castShadow = true;
    scene.add(mesh);
    return mesh;
  }
  const box = (...args) => part(unit,...args);
  const dot = (c,x,y,z,r,h=r,d=r) => part(pebble,c,x,y,z,r,h,d);
  const post = (c,x,y,z,r,h) => part(round,c,x,y,z,r,h,r);
  function beam(c,a,b,w,d=w,base=unit) {
    const v = b.clone().sub(a);
    const mid = a.clone().lerp(b,.5);
    part(base,c,mid.x,mid.y,mid.z,w,v.length(),d,new T.Quaternion().setFromUnitVectors(up,v.normalize()));
  }
  function bunting(a,b,sag) {
    const n = Math.ceil(a.distanceTo(b)/.76);
    let p = a;
    for (let i=1;i<=n;i++) {
      const f=i/n;
      const q=a.clone().lerp(b,f);
      q.y-=4*f*(1-f)*sag;
      beam(timber,p,q,.036);
      const tip=p.clone().lerp(q,.42);
      tip.y-=.55+rand()*.25;
      tip.x-=.13;
      tip.z+=.18;
      const g=new T.BufferGeometry().setFromPoints([p,tip,q,p,q,tip]);
      g.computeVertexNormals();
      part(g,pick([ochre,ochre,cream,0xff7837]),0,0,0,1,1,1);
      p=q;
    }
  }

  // A narrow mill race is contained entirely within the wheel's solid footprint.
  box(bark,-7.25,1.24,-6,25.5,.26,22);
  box(bark,18.25,1.24,-6,3.5,.26,22);
  box(bark,11,1.24,-10.25,11,.26,13.5);
  box(bark,11,1.24,2.25,11,.26,5.5);
  for (let row=0;row<44;row++) {
    const z = 4.75-row*.5;
    const spans = z<-.5 && z>-3.5 ? [[-20,5.5],[16.5,20]] : [[-20,20]];
    for (const [start,end] of spans) {
      for (let a=start;a<end;) {
        let b = a+3.4+rand()*3.2;
        if (b>end-1.2) b=end;
        const c = pick([0xc48752,0xdca168,0xd49962,0xcc915b,0xe1ad77]);
        box(c,(a+b)/2,1.425,z,b-a-.022,.15,.48,0,'deck');
        if (rand()<.52) {
          const len = (b-a)*(.2+rand()*.42);
          box(pick([0xb77943,0xebb77d]),a+.3+len/2,1.501,z+rand()*.26-.13,len,.003,.012+rand()*.022);
        }
        a=b;
      }
    }
  }
  for (const z of [-16.7,-11,-5,.3,4.75]) {
    box(timber,0,.97,z,40,.54,.42);
    for (let x=-19.7;x<20;x+=3.94) {
      post(bark,x,.3,z,.26,2);
      post(oak,x,.95,z,.3,.21);
      if(z===4.75) beam(timber,V(x,.1,z),V(x+(x>0?-1:1),1,z),.22);
    }
  }
  for (const x of [-19.5,-15,-10.5,-6]) {
    post(oak,x,1.85,4.58,.22,1.75);
    for(const y of [2.38,2.5]) post(0xffda8f,x,y,4.58,.24,.1);
    solid(x,4.58,.44,.44,2.75);
    hardware.push(['TimberCap',x,2.718,4.58]);
  }
  batch('물돌 선착장');
  pieces.levels();

  function flowers(x,y,z,w) {
    if(w<2)mount('PlanterBand',x,y,z);
    box(oak,x,y,z,w,.31,.4);
    box(timber,x,y+.12,z,w+.09,.08,.47);
    for (let i=0;i<w*4;i++) {
      const u=x+rand()*w-w/2;
      part(leaf,pick([0x688e33,0x9ebd41,0x3a8053]),u,y+.22,z+.07,.32,.21,.27,u);
      small=true;
      for(let j=0;j<3;j++) {
        part(petal,pick([cream,0xff634c,ochre,0xff9681]),u+rand()*.35-.16,y+.26+rand()*.23,z+.278,.122,.122,.114,u+j);
      }
      small=false;
    }
  }

  // The local front of each facade faces +Z. Wrap the same joinery around the sides.
  function porchLantern(x,y,z){
    beam(bark,V(x,y+.44,z),V(x,y+.44,z+.68),.088);
    beam(timber,V(x,y+.17,z),V(x,y+.42,z+.31),.06);
    post(brass,x,y+.32,z+.54,.026,.28);
    mount('Sconce',x,y-.1,z+.54,1.11);
    // Keep the original seeded sequence for the roof tiles and market.
    for(let i=0;i<8;i++)rand();
  }
  function windowBay(x,y,z,boxGarden) {
    box(0x9c6448,x,y+.866,z+.065,1.55,.083,.23);
    box(bark,x,y,z,1.31,1.69,.14);
    box(pick([0xffc041,0xffde87,0xffa831]),x,y,z+.08,1.04,1.39,.04,0,'pane');
    box(0xffedb4,x,y+.466,z+.111,1.012,.37,.018);
    for(const s of [-1,1])box(oak,x+s*.38,y+.49,z+.133,.032,.5,.036,0,0,s*.47);
    box(timber,x,y,z+.13,.085,1.46,.08);
    box(timber,x,y+.22,z+.14,1.16,.09,.09);
    box(oak,x,y-.84,z+.11,1.55,.13,.36);
    if (boxGarden) flowers(x,y-.88,z+.34,1.65);
    else for (const s of [-1,1]) {
      box(teal,x+s*.84,y,z+.04,.34,1.53,.11);
      for(const t of [-1,1]) box(0x549593,x+s*.84,y+t*.48,z+.11,.33,.11,.065);
    }
  }
  function house(x,z,w,d,floors,turn=0,market=false,roof=kiln.ember) {
    const tiles=roof.slice(2);
    const eave = 1.5+floors*3.16;
    const rise = w*.336;
    const peak = eave+rise;
    const hw=w/2, hd=d/2;
    const margin = market ? 1.8 : .45;
    solid(x,z+margin/2,turn ? d+.55:w+.55,(turn ? w:d)+margin+.15,peak+.4);
    function face(a) {
      frame.makeRotationY(turn+a).setPosition(x,0,z);
    }
    face(0);
    if (x-hw < -20 || z-hd < -17) {
      box(oak,0,1.3,0,w+1.2,.39,d+1.2);
      for (const s of [-1,0,1]) for(const t of [-1,1]) {
        post(timber,s*hw,.33,t*hd,.26,2.1);
        beam(oak,V(s*hw,.1,t*hd),V(s*hw+(s===1?-1:1),1.29,t*hd),.24);
      }
    }
    const plaster = pick([0xffeac9,0xffe4b4,0xffefcf]);
    box(plaster,0,(eave+1.5)/2,0,w,eave-1.5,d);
    for (let f=0;f<=floors;f++) box(timber,0,1.61+3.16*f,0,w+.26,.23,d+.26);
    for (const s of [-1,1]) for (const t of [-1,1]) {
      box(timber,s*hw,(eave+1.5)/2,t*hd,.26,eave-1.5,.26);
    }
    for (let k=0;k<4;k++) {
      face(k*Math.PI/2);
      const side = k%2 ? hd : hw;
      const front = k%2 ? hw : hd;
      const count = side>=3.48 ? 3:2;
      const span=side*2/count;
      for(let i=1;i<count;i++) box(timber,-side+i*span,(eave+1.5)/2,front,.16,eave-1.5,.18);
      for(let i=0;i<count;i++) for(let f=0;f<floors;f++) {
        const u=-side+(i+.5)*span, y=3.07+f*3.16;
        if(k===0 && f===0 && i===1) {
          box(bark,u,2.8,front,1.76,2.61,.24);
          for(let j=-2;j<=2;j++) box(teal,u+j*.29,2.71,front+.14,.28,2.42,.08);
          mount('LetterTile',u,3.34,front+.19);
          mount('DoorPull',u+.5,2.53,front+.19);
          rand();rand();
        } else windowBay(u,y,front,k!==2 && (i+f)%2===0);
      }
      for (const s of [-1,1]) beam(timber,V(s*side,eave-1,front),V(s*(side-1),eave,front),.16);
    }
    face(0);
    if(!market)porchLantern(1.04,3.69,hd+.13);
    for(const s of [-1,1]){
      box(oak,s*(hw-.37),eave-.17,hd+.12,.68,.115,.24);
      box(brass,s*(hw-.37),eave-.17,hd+.252,.133,.133,.047,.785);
      beam(timber,V(s*(hw-.44),eave+.11,hd+.09),V(s*.61,eave+rise*.56,hd+.09),.126);
    }
    const gable = unit.clone();
    const p = gable.attributes.position;
    for(let i=0;i<p.count;i++) if(p.getY(i)>0) p.setX(i,0);
    gable.computeVertexNormals();
    part(gable,plaster,0,eave+rise/2,0,w,rise,d);
    for(const s of [-1,1]) {
      box(timber,0,eave+rise/2,s*hd,.17,rise,.16);
      box(bark,0,eave+.89,s*(hd+.09),.88,.88,.17,Math.PI/4);
      box(brass,0,eave+.89,s*(hd+.2),.56,.56,.1,Math.PI/4);
    }
    // Overlap tile courses and finish the verge with a timber fascia.
    const angle=Math.atan2(rise,hw);
    const length=(hw+.59)/Math.cos(angle);
    for(const s of [-1,1]) {
      const slope=-s*angle;
      const mx=s*length*.5*Math.cos(angle);
      const my=peak-length*.5*Math.sin(angle);
      box(roof[0],mx,my,0,length,.22,d+1.18,slope);
      for(const t of [-1,1]) box(timber,mx,my-.09,t*(hd+.6),length+.14,.31,.19,slope);
      const rows=Math.ceil(length/.77), cols=Math.ceil((d+1.25)/1.12);
      const step=length/rows, width=(d+1.25)/cols;
      for(let i=0;i<rows;i++) for(let j=0;j<cols;j++) {
        const a=(i+.5)*step;
        const b=(j+.5-cols/2)*width;
        box(pick(tiles),s*a*Math.cos(angle),peak+.17-a*Math.sin(angle)+rand()*.04,b,
            step+.07,.166,width-.009,slope+s*.08,'tile');
      }
      box(roof[0],s*(hw+.55),peak-length*Math.sin(angle),0,.26,.32,d+1.31);
    }
    beam(roof[1],V(0,peak+.17,-hd-.83),V(0,peak+.17,hd+.83),.235,.235,round);
    dot(brass,0,peak+.17,hd+.85,.18);
    box(cream,-hw*.6,peak-.46,-hd*.47,.7,2.54,.7);
    box(red,-hw*.6,peak+.77,-hd*.47,.9,.28,.9);
    if(market) {
      for(const s of [-1,1]) {
        post(oak,s*(hw-.2),2.92,hd+1.63,.089,2.84);
        dot(brass,s*(hw-.2),4.43,hd+1.63,.15);
      }
      if(models)stalls.push([x,z+hd,w]);
      else for(let i=0;i<9;i++) {
        const u=(i-4)*w/9, c=i%2?cream:ochre;
        box(c,u,4.44,hd+.85,w/9,.09,1.85,new T.Quaternion().setFromAxisAngle(V(1,0,0),.27));
        dot(c,u,4.12,hd+1.73,w/16,.29,.095);
      }
      box(oak,-hw/2,2.03,hd+1.45,hw-.35,1,.67);
      flowers(-hw/2,2.57,hd+1.45,hw-.24);
    }
    frame.identity();
  }
  house(-9,-2,7.2,6,1,0,true,kiln.apple);
  house(-17,-7.6,6.2,7.8,2,Math.PI/2,false,kiln.pear);
  house(-8,-13.7,6.6,6,2);
  house(-17.7,-18.8,7.8,6.3,3,0,false,kiln.apple);
  house(-25,-10.6,6.6,6.1,1,0,true);
  house(-27,-19.5,6.3,6.4,2,0,false,kiln.plum);
  house(-1.8,-21.5,7.3,6.4,1,0,false,kiln.pear);
  house(15.3,-15,7.4,6.7,2,0,false,kiln.plum);
  const cargo=[];
  // Keep the outline, windows and each tile's glazed face at every distance.
  // The extra five faces of a tile, ironwork and petals come back before
  // they fill a few pixels. One immutable index, still a single draw.
  const sizes=[];
  const houses=batch('기와 골목',sizes).geometry;
  houses.setDrawRange(0,sizes[0]);houses.computeBoundingBox();
  let alleyLevel=0;

  // Bell loft, with an open belfry and a swallow-tail weather vane.
  frame.makeTranslation(17.55,0,-9.65);
  solid(17.55,-9.65,3.55,3.5,16.9);
  box(cream,0,6.25,0,3.28,9.5,3.28);
  for(const s of [-1,1]) for(const t of [-1,1]) {
    box(timber,1.58*s,7.45,1.58*t,.28,11.9,.28);
  }
  for(const y of [1.77,4.9,8,11,13.42]) box(timber,0,y,0,3.72,.29,3.72);
  for (const y of [3.22,6.43,9.51]) windowBay(0,y,1.64,false);
  post(timber,0,13,0,.13,1);
  dot(brass,0,12.32,0,.82,.99,.82);
  post(ochre,0,11.93,0,.89,.18);
  dot(brass,0,11.62,0,.22);
  const spire = new T.ConeGeometry(1,1,4).rotateY(Math.PI/4).toNonIndexed();
  part(spire,red,0,14.42,0,3,2,3);
  for(const s of [-1,1]) for(const t of [-1,1]) beam(0xe77841,V(0,15.44,0),V(2.1*s,13.45,2.1*t),.14);
  post(brass,0,15.79,0,.08,2);
  box(brass,0,16.13,0,2.32,.11,.13);
  box(brass,1.13,16.13,0,.5,.5,.11,Math.PI/4);
  for(const t of [-1,1]) box(brass,-.97,16.13+t*.18,0,.72,.18,.11,-t*.5);
  dot(ochre,0,16.77,0,.21);
  frame.identity();

  for(const [x,z] of [[-16,2],[-14.75,2],[-16,.75],[8.35,-7],[9.5,-7],[-4.95,-6.8]]) {
    const stack = x===-16 || x===9.5 ? 2:1;
    solid(x,z,1.16,1.17,1.5+1.13*stack);
    for(let i=0;i<stack;i++) {
      cargo.push(['Consignment',x,1.5+i*1.13,z,0,1.054,1.046,1.054]);
      // The wooden core keeps its silhouette and shadow even without the fittings.
      box(oak,x,2.065+i*1.13,z,.98,1.08,.98);
      for(let n=0;n<6;n++)rand();
    }
  }
  post(oak,-18.8,4.03,3.95,.105,5.22);
  solid(-18.8,3.95,.23,.23,6.65);
  hardware.push(['Finial',-18.8,6.61,3.95,0,1.13]);rand();
  installCraft(scene,'coast',hardware,[],59);
  installCraft(scene,'coast',cargo,[],45);
  bunting(V(-18.8,6.46,3.95),V(-9,7.1,1.84),1.27);
  bunting(V(-18.8,6.46,3.95),V(-17,8,-4),1.08);
  bunting(V(-24,5,-6.9),V(-19,8,-5),.84);
  bunting(V(-8,8,-10),V(-1.8,7.1,-17.6),1.19);

  // Dry feed from the aqueduct, pitched towards the left shoulder of the rim.
  for(const z of [-16,-9,-4.5]) {
    const x = 6 + (20+z)*.08;
    for(const s of [-1,1]) {
      box(timber,x+s*.91,7,z,.34,11,.36);
      solid(x+s*.91,z,.34,.36,13);
      beam(oak,V(x+s*.91,10.6,z),V(x+s*.91,12.4,z+1.45),.22);
    }
    box(oak,x,12.18,z,2.64,.34,.48);
  }
  const pitch = new T.Quaternion().setFromEuler(new T.Euler(.02,.08,0,'YXZ'));
  // Leave a real gap for the hinged section on the maintenance walk.
  for(const [a,b] of [[-20.25,-11.65],[-9.55,-1.75]]) {
    const z=(a+b)/2,x=6+.08*(20+z),y=12.57-.02*(11+z);
    box(timber,x,y,z,2.08,.29,b-a,pitch);
    for(const s of [-1,1]) box(oak,x+s*.98,y+.42,z,.18,.69,b-a,pitch);
  }
  bunting(V(-5.75,8,-11),V(5.81,10,-9),1.78);

  // The bearing and the timber trestle stay put as the axle turns.
  solid(11,-2.21,13.14,4.17,13.2);
  for(const s of [-1,1]) {
    beam(timber,V(11+s*2.65,1.52,-3.94),V(11,6.78,-3.94),.65,.65);
    box(oak,11+s*2.65,1.82,-3.94,1.12,.62,.87);
  }
  box(timber,11,6.49,-3.94,2.1,1.72,.74);
  batch('종탑과 마른 홈통');

  // Rotor in axle space. Two deep timber rings, six bowed canvas vanes.
  const hub = (c,r,z,h) => beam(c,V(0,0,z-h/2),V(0,0,z+h/2),r,r,round);
  for(let i=0;i<36;i++) {
    frame.makeRotationZ(i*tau/36);
    for(const s of [-1,1]) {
      box(pick([0xaf462e,0xca5230,0xae4127]),5.54,0,.61*s,.99,.997,.46);
      for(const r of [5.13,5.94]) box(0xe57c45,r,0,.85*s,.093,r*.175,.085);
    }
    box(timber,5.52,0,0,.94,.144,1.31);
    dot(brass,5.54,0,.86,.091);
    if(i%3===0) box(oak,3.22,0,-.62,5.52,.35,.39);
    if(i%6!==0) continue;
    box(red,3.08,0,.91,5.36,.53,.36);
    box(0xe67842,2.04,.19,1.1,3.08,.07,.045);
    for(const s of [-1,1]) {
      beam(oak,V(3.42,.48*s,1.12),V(6.24,1.33*s,1.12),.11);
      dot(brass,6.24,1.33*s,1.12,.173);
      box(brass,3.42,s*.27,1.11,.38,.66,.33);
      dot(cream,3.42,s*.37,1.29,.075);
    }
    box(0xe69b44,6.24,0,1.12,.15,2.72,.17);
    const cloth=new T.PlaneGeometry(1,1,8,8);
    const pos=cloth.attributes.position;
    for(let j=0;j<pos.count;j++) {
      const u=pos.getX(j)+.5,v=2*pos.getY(j);
      pos.setXYZ(j,3.42+2.82*u-.13*u*(1-v*v),v*(.48+.85*u),
        1.13+.41*Math.sin(Math.PI*u)*(1-v*v));
    }
    cloth.computeVertexNormals();
    part(cloth.toNonIndexed(),0xffefc0,0,0,0,1,1,1,0,'sail');
    const order=cloth.index.array;
    for(let j=0;j<order.length;j+=3) {
      const a=order[j];order[j]=order[j+1];order[j+1]=a;
    }
    const normals=cloth.attributes.normal.array;
    for(let j=0;j<normals.length;j++)normals[j]*=-1;
    part(cloth.toNonIndexed(),cream,0,0,0,1,1,1,0,'sail');
  }
  frame.identity();
  hub(oak,.77,-.57,3.86);
  hub(bark,1.19,.07,1.85);
  hub(brass,1.15,1.14,.35);
  hub(0xbd6327,.89,1.34,.23);
  hub(brass,.66,1.52,.32);
  hub(0xffdb71,.38,1.71,.16);
  for(let i=0;i<10;i++) dot(bark,Math.cos(i*tau/10),Math.sin(i*tau/10),1.34,.085);
  const wheel = batch('물돌 여섯 날개');
  wheel.position.set(11,6.62,-2);
  wheel.rotation.z=.095;
  const billow=fitSeals(scene,wheel,models,stalls);
  let previous;
  return {blocks,wheel,update(t,active,camera) {
    if(camera){
      alleyLevel=villageLevel(alleyLevel,houses.boundingBox.distanceToPoint(camera.position)*lensDistance(camera));
      houses.drawRange.count=sizes[alleyLevel];
    }
    if(billow)billow.value=t;
    if(active && previous!==undefined) wheel.rotation.z+=Math.min(.1,Math.max(0,t-previous))*.48;
    previous=t;
  }};
}

function fitSeals(port,wheel,models,stalls){
 if(!models)return;
 const iron=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
 const set=(geo,x,y,z,s)=>geo.clone().translate(0,-.78,0).scale(s,s,s).translate(x,y,z);
 const buildings=new T.Mesh(mergeGeometries([
   set(models.BakerySeal,-9,5.54,1.33,.954),
   set(models.RoseClock,17.55,9.5,-7.55,1.47)
 ]),iron);
 buildings.name='시장 빵집과 종루 시계';buildings.receiveShadow=true;
 port.add(buildings);
 // The launch drum projects 1.16 m beyond the quay origin. Its shaft
 // turns in phase with the wheel at z=-2, even when the cable is slack.
 const brasswork=new T.Mesh(set(models.WaterRose,0,0,3.23,.83),iron);
 brasswork.name='여섯 꽃잎의 물빛 중심축';brasswork.receiveShadow=true;
 wheel.add(brasswork);
 const linen=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 const gust={value:0};
 linen.onBeforeCompile=shader=>{
   shader.uniforms.gust=gust;
   shader.vertexShader='uniform float gust; varying vec2 seaming;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     float dst=position.z/1.76;
     float phase=instanceMatrix[3].x*.69+position.x*.49;
     float flutter=sin(gust*2.2+phase)+.37*sin(gust*4.3-phase);
     transformed.y+=smoothstep(.04,.99,dst)*flutter*.037;
     transformed.z+=(1.-smoothstep(.07,.52,position.y))*flutter*.086;
     seaming=vec2(position.x,position.z-position.y*.45);
   `);
   shader.fragmentShader='varying vec2 seaming;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     float shine=1.-smoothstep(.021,.056,abs(seaming.x));
     float thread=smoothstep(.44,.484,abs(seaming.x))*(1.-smoothstep(.98,1.,abs(seaming.x*2.)));
     diffuseColor.rgb=diffuseColor.rgb*(1.+.052*shine-.34*thread)+vec3(.061,.037,.009)*thread;
   `);
 };
 const shade=new T.InstancedMesh(models.SugarScallop,linen,9*stalls.length);
 const m=new T.Matrix4(),color=new T.Color();
 stalls.forEach(([x,z,w],k)=>{
   for(let i=0;i<9;i++){
     const n=k*9+i;
     shade.setMatrixAt(n,m.makeScale(w/9+.001,1,1).setPosition(x+(i-4)*w/9,3.78,z));
     shade.setColorAt(n,color.setHex(i%2?0xfff7da:k?0x38999c:0xffb820));
   }
 });
 shade.name='밀가루빛 시장 차양';shade.castShadow=shade.receiveShadow=true;
 port.add(shade);
 return gust;
}
