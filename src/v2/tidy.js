import * as T from 'three';

// 렉의 정체는 그리는 양이 아니라 설정을 다시 만드는 일이었다. three는 한 재료를 다른 방식으로 번갈아
// 그리면 그때마다 셰이더 설정을 통째로 다시 짠다. 번갈아 쓰이지 않게만 갈라 준다. 그림은 그대로다.
const shade=()=>new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});
const many=shade(),painted=shade();
export function tidy(root){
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
