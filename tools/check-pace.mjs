// 느린 기기에서 무엇부터 줄이는가: 일감 → 해상도 → 효과가 없으면 그만.
import assert from 'node:assert/strict';
import {pacer,thin,steadySun} from '../src/v2/pace.js';
import {blocked} from '../src/v2/travel.js';
import * as T from '../vendor/three/build/three.module.js';
import {displayScale} from '../src/v2/display.js';
import {clothNormals} from '../src/v2/clothNormals.js';
{
 // Repeated deformation, including a collapsed frame, must preserve
 // Three's area-weighted normals without carrying light across frames.
 const cloth=new T.PlaneGeometry(1,2,4,18),p=cloth.attributes.position.array;
 const normals=new Float32Array(p.length);
 for(let step=0;step<8;step++){
   for(let i=0;i<p.length;i+=3)p[i+2]=.3*Math.sin(i*.12+step);
   if(step===7)p.fill(0);
   cloth.computeVertexNormals();
   clothNormals(p,cloth.index.array,normals);
   assert.ok(normals.every((v,i)=>Math.abs(v-cloth.attributes.normal.array[i])<1e-6));
 }
}
{
 const lamp=new T.DirectionalLight(),offset=new T.Vector3(-39,57,29);
 lamp.shadow.mapSize.set(2048,2048);
 const camera=lamp.shadow.camera;
 Object.assign(camera,{left:-31,right:31,top:31,bottom:-31,near:2,far:166});
 camera.updateProjectionMatrix();
 const position=steadySun(lamp,offset);
 const point=new T.Vector3(.13,1.77,3.86),pixels=new T.Vector3(),prev=new T.Vector3();
 for(let j=0;j<100;j++){
   const center=new T.Vector3(Math.sin(j)*3,j*.051,7-j*.2);
   lamp.target.position.copy(center);position();
   assert(lamp.target.position.distanceTo(center)<.022);
   assert(lamp.position.clone().sub(lamp.target.position).distanceTo(offset)<1e-8);
   lamp.updateMatrixWorld();lamp.target.updateMatrixWorld();lamp.shadow.updateMatrices(lamp);
   pixels.copy(point).applyMatrix4(lamp.shadow.matrix).multiplyScalar(2048);
   if(j)for(const k of ['x','y']){
     const diff=pixels[k]-prev[k];
     assert(Math.abs(diff-Math.round(diff))<.000001,'shadow drift on '+k);
   }
   prev.copy(pixels);
 }
}
{
 const pace=displayScale();
 const force=(s,count)=>{for(let i=0;i<count;i++)pace.feed(s,1920,1080,1)};
 const hd=()=>pace.ratio(1920,1080,1);
 assert.equal(hd(),1);
 force(.05,135);assert(pace.light);assert.equal(hd(),1,'light first');
 force(.05,164);assert(hd()<.97);
 force(.0167,300);assert(hd()<.97,'no pulse after a short rest');
 force(.0167,1800);assert.equal(hd(),1,'return to native after a stable run');
 pace.select('detail');const scale=hd();
 assert(scale>1&&scale<1.5);
 force(.05,630);assert.equal(hd(),scale);
 pace.select('speed');assert(pace.light);assert(hd()<.75);
 pace.select('unknown');assert.equal(pace.mode,'auto');
 assert.equal(hd(),1);assert(!pace.light);
 assert(pace.ratio(390,844,3)<=1.65);
 assert(pace.ratio(3840,2160,2)<.53);
}
const run=(ms,seconds=60,p=pacer())=>{const out=[];for(let t=0;t<seconds;){const s=ms(out.length)/1000;t+=s;const r=p.feed(s);if(r)out.push(r)}return out};
assert.deepEqual(run(()=>16.7),[],'빠른 기기를 건드린다');
assert.deepEqual(run(()=>50),['light','blur','blur'],'효과가 없는데도 계속 흐린다');
assert.deepEqual(run(n=>[60,50,40,30,16.7][n]),['light','blur','blur','blur'],'효과가 있는데 멈춘다');
assert.deepEqual(run(n=>n?16.7:50),['light'],'일감만 줄여도 되는데 흐린다');
{ // 로딩으로 여러 번 길게 멎은 것은 세지 않는다.
 const p=pacer();let i=0;assert.deepEqual(run(()=>++i%90<40?500:16.7,90,p),[]);assert(!p.light);
}
{ // 먼 점만 빼고, 다가가면 돌려놓고, 다른 층과 숨김은 안 건드린다.
 const root=new T.Group(),ball=new T.SphereGeometry(.5),big=new T.Mesh(ball),dot=new T.Mesh(ball),seed=new T.Mesh(ball),hidden=new T.Mesh(ball);
 dot.scale.setScalar(.1);dot.layers.enable(3);seed.scale.setScalar(0);hidden.visible=false;root.add(big,dot,seed,hidden);root.updateMatrixWorld(true);
 const camera=new T.PerspectiveCamera(),s=thin(),on=o=>o.layers.isEnabled(0);s.add(root);
 camera.position.z=30;s.look(camera,.003);assert(on(big)&&!on(dot)&&on(seed)&&!hidden.visible&&dot.visible&&dot.layers.isEnabled(3));
 camera.position.z=5;s.look(camera,.003);assert(on(dot),'다가가도 안 나타난다');
 camera.position.z=30;s.look(camera,.003);dot.scale.setScalar(1);root.updateMatrixWorld(true);for(let i=0;i<8;i++)s.look(camera,.003);assert(on(dot),'자라나도 안 나타난다');
}
assert(blocked(0,0,0,[{x:9,z:0,w:1,d:1,h:2},{x:0,z:0,w:1,d:1,h:2}])&&!blocked(0,0,0,[{x:0,z:0,w:1,d:1,h:2,step:true}])&&!blocked(0,0,2,[{x:0,z:0,w:1,d:1,h:2}])&&blocked(.8,0,0,[{x:0,z:0,w:1,d:1,h:2}])&&!blocked(.85,0,0,[{x:0,z:0,w:1,d:1,h:2}]));
console.log('PASS 느린 기기: 일감 먼저, 흐리기는 효과가 있을 때만 · 먼 점은 빼고 다가가면 돌려놓음');
