import * as T from 'three';
import {voyage,sail,lights,nearest} from './engine.js';
// 별바다를 직접 모는 구간. 규칙은 engine.js, 여기서는 고리와 돌과 내릴 곳의 불빛을 그린다.
const SPEED=24,names={first:'모험의 별',dock:'별돛나루',field:'별들판',ice:'쌍봉 빙하'},hues={first:0xffd06a,dock:0xff9a4a,field:0x9be06a,ice:0x8fdcff};
function sign(text){
 const c=document.createElement('canvas');c.width=512;c.height=128;const g=c.getContext('2d');
 g.fillStyle='#123f4dee';g.beginPath();g.roundRect(8,14,496,100,26);g.fill();g.fillStyle='#fff0cf';g.font='bold 66px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(text,256,66);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;return new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false}));
}
export function starflight(scene){
 const root=new T.Group();root.name='별고리';scene.add(root);root.visible=false;
 const hoop=new T.TorusGeometry(6.4,.24,10,56),rings=Array.from({length:8},()=>{const m=new T.Mesh(hoop,new T.MeshBasicMaterial({color:0xffd06a,transparent:true}));root.add(m);return m});
 // 울퉁불퉁한 돌. 같은 자리의 꼭짓점은 같은 만큼 밀려 틈이 안 생긴다.
 const rock=new T.IcosahedronGeometry(1.55,2),ink=new T.Color();{
   const p=rock.attributes.position,v=new T.Vector3(),tint=[];
   for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const n=Math.sin(v.x*2.3+1)*Math.sin(v.y*2.9)+Math.sin(v.z*2.6+v.x)*.7,pit=Math.max(0,Math.sin(v.x*3.7+v.y*2)*Math.sin(v.z*3.9-v.y)-.35);v.multiplyScalar(1+n*.13-pit*.34);p.setXYZ(i,v.x,v.y,v.z);tint.push(...ink.setHex(pit>.12?0x4f4a86:n>.75?0xd8b8e8:0x8d86c4).toArray())}
   rock.setAttribute('color',new T.Float32BufferAttribute(tint,3));
 }
 const stone=new T.MeshLambertMaterial({vertexColors:true,flatShading:true,emissive:0x1c1840}),rocks=Array.from({length:7},()=>{const m=new T.Mesh(rock,stone);root.add(m);return m});
 const gates=Object.fromEntries(Object.keys(names).map(id=>{
   const g=new T.Group(),ring=new T.Mesh(new T.TorusGeometry(5.6,.34,10,56),new T.MeshBasicMaterial({color:hues[id],transparent:true})),s=sign(names[id]);
   s.scale.set(9,2.25,1);s.position.y=8;g.add(ring,s);g.userData.ring=ring;root.add(g);return [id,g];
 }));
 let f=null;
 return {
  get now(){return f},names,
  start(ports){f=voyage(ports);root.visible=true;return f},
  stop(){f=null;root.visible=false},
  step(x,y,dt){return sail(f,x,y,dt)},
  update(clock){
    if(!f)return;
    const far=z=>Math.min(1,Math.max(0,(118+z)/30));
    rings.forEach((m,i)=>{
      const r=f.rings[i],z=r?(f.t-r.t)*SPEED:99;m.visible=!!r&&z>-118&&z<14;if(!m.visible)return;
      m.position.set(r.x,r.y,z);m.rotation.z=clock;const next=f.rings.find(r=>r.t>f.t)===r;
      m.material.color.setHex(r.hit?0xffffff:r.hit===false?0x6f78a8:next?0xffd06a:0xd99a4a);m.material.opacity=far(z)*(r.hit?Math.max(0,1-z/12):1);m.scale.setScalar(r.hit?1+z*.05:next?1+.03*Math.sin(clock*6):1);
    });
    rocks.forEach((m,i)=>{const r=f.rocks[i],z=r?(f.t-r.t)*SPEED:99;m.visible=!!r&&z>-118&&z<20;if(m.visible){m.position.set(r.x,r.y,z);m.rotation.set(clock*.5+i,clock*.7,i)}});
    const spots=lights(f.ports.length),mine=nearest(f);
    for(const [id,g] of Object.entries(gates)){
      const i=f.ports.indexOf(id),z=(f.t-f.gate)*SPEED;g.visible=i>=0&&z>-118&&z<14;if(!g.visible)continue;
      g.position.set(spots[i],0,z);const on=i===mine;g.scale.setScalar(on?1.08+.04*Math.sin(clock*7):.86);g.userData.ring.material.opacity=far(z)*(on?1:.45);g.children[1].material.opacity=far(z)*(on?1:.6);
    }
  }
 };
}
