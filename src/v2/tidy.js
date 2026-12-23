import * as T from 'three';
import {plain} from './paint.js';

// 렉의 정체는 그리는 양이 아니라 설정을 다시 만드는 일이었다. three는 한 재료를 다른 방식으로 번갈아
// 그리면 그때마다 셰이더 설정을 통째로 다시 짠다. 번갈아 쓰이지 않게만 갈라 준다. 그림은 그대로다.
const shade=()=>new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});
const many=shade(),painted=shade();
// 느린 태블릿에서는 그리기 시간의 절반이 재료를 갈아 끼우는 일이었다. 나루에서 167번 갈아 끼우는데
// 정말 다른 것은 63가지였다. 낱개 묶음과 통짜를 한 재료로 섞으면 매번 다시 짜므로 그것도 가른다.
// 나눠 쓴 재료의 처음 색. 누가 나중에 바꾸면 그 색이 엉뚱한 데 번지므로 브라우저 검사가 지켜본다.
export const shared=[];
export const look=m=>[m.color.getHex(),m.emissive.getHex(),m.emissiveIntensity,m.opacity,m.transparent,m.side].join();
function share(root){
 const kept=new Map();
 root.traverse(o=>{
   const m=o.material;
   if(!o.isMesh||!plain.has(m)||m.opacity!==1||m.emissiveIntensity!==1)return;
   const key=[m.type,m.color.getHex(),m.emissive.getHex(),m.side,m.transparent,m.alphaTest,m.vertexColors,m.fog,m.map?.uuid,!!o.isInstancedMesh,!!o.instanceColor,o.receiveShadow,m.customProgramCacheKey()].join('|');
   const one=kept.get(key);
   if(one===m)return;
   shared.push([m,look(m)]);
   if(one)o.material=one;else kept.set(key,m);
 });
}
export function tidy(root){
 share(root);
 root.traverse(o=>{
   // 등불 하나만 반사(3번 층)에서 빠져도 빛의 수가 달라져 모든 재료가 다시 짜인다.
   if(o.isLight)o.layers.enable(3);
   for(const m of [].concat(o.material??[])){
     // 양면이고 비치는 재료는 앞뒤를 따로 그리느라 매 프레임 두 번씩 새로 고쳐진다.
     if(m.transparent&&m.side===T.DoubleSide)m.forceSinglePass=true;
   }
   if(o.isInstancedMesh&&!o.customDepthMaterial&&![].concat(o.material).some(m=>m.alphaTest>0||m.alphaMap))o.customDepthMaterial=o.instanceColor?painted:many;
 });
 return root;
}
// 물 반사는 428×256이다. 사람 손이나 우편함 못까지 그려도 한 점도 안 되면서 네 프레임마다 15ms를 썼다.
export function dimReflection(root,small=1.1){
 const size=new T.Vector3();
 root.updateMatrixWorld(true);
 root.traverse(o=>{
   if(!o.isMesh)return;
   const g=o.isInstancedMesh?o:o.geometry;
   if(!g.boundingSphere)g.computeBoundingSphere();
   if(g.boundingSphere.radius*o.getWorldScale(size).length()/1.732<small)o.layers.disable(3);
 });
}
