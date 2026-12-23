// 느린 기기에서 무엇부터 내려놓을지 정한다. 오르내리면 출렁이므로 되돌리지 않는다.
// 태블릿은 칠하는 일보다 시키는 일(CPU)에서 먼저 막힌다. 그래서 그림을 흐리기 전에 일감부터 줄인다.
export function pacer(){
 const frames=[],lates=[];let rest=2;
 return {
   light:false,
   // 할 일이 있으면 'light'나 'blur'를 돌려준다.
   feed(seconds){
     // 장면 전환과 로딩은 원래 튄다. 잠깐 쉬었다가 90프레임을 보고, 셋 중 하나가 늦으면 줄인다.
     if((rest-=seconds)>0||seconds>.4){frames.length=0;return ''}
     if(frames.push(seconds)<90)return '';
     const late=frames.sort((a,b)=>a-b)[60];frames.length=0;
     if(late<1/45)return '';
     rest=3;
     if(!this.light){this.light=true;return 'light'}
     // 두 번 흐렸는데도 그대로면 칠하는 양이 문제가 아니다. 한 번으로는 화면 주기에 가려 모른다.
     if(lates.length>1&&late>lates.at(-2)*.93)return '';
     lates.push(late);return 'blur';
   }
 };
}
// 멀어서 점만 해진 것은 그리지 않는다. 나루에서는 그리기 332번 가운데 130번이 그런 것이었다.
// 0번 층에서만 빼므로 숨기고 보이는 놀이의 규칙(visible)과 엉키지 않는다.
export function thin(){
 const rows=[];let beat=8,seen=null,at=null;
 return {
   add(root){
     root.traverse(o=>{
       if(!o.isMesh||o.isSkinnedMesh||!o.frustumCulled||!o.layers.isEnabled(0))return;
       const g=o.isInstancedMesh?o:o.geometry;
       if(!g.boundingSphere)g.computeBoundingSphere();
       rows.push([o,g.boundingSphere.center.clone(),g.boundingSphere.radius]);
     });
   },
   look(camera,least){
     // 카메라가 움직였을 때와, 움직이는 물건을 위해 여덟 프레임마다.
     if(++beat<8&&seen.distanceToSquared(camera.position)<1)return;
     beat=0;(seen??=camera.position.clone()).copy(camera.position);at??=camera.position.clone();
     for(const [o,center,radius] of rows){
       const size=radius*o.matrixWorld.getMaxScaleOnAxis(),far=at.copy(center).applyMatrix4(o.matrixWorld).distanceTo(camera.position);
       // 크기가 0인 것은 이제 막 자라날 것이다. 미리 켜 둔다.
       if(size&&size<far*least)o.layers.disable(0);else o.layers.enable(0);
     }
   }
 };
}
