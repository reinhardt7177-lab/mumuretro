// 느린 기기에서 무엇부터 내려놓을지 정한다. 회복 여부는 display.js에서 더 길게 본다.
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

// The light has a fixed heading. Translate its centre only by whole texels
// in the two axes of the shadow map. A stationary post then covers the same
// samples even as the player crosses the old three-metre camera grid.
export function steadySun(lamp,offset){
 const {mapSize,camera}=lamp.shadow;
 const dx=(camera.right-camera.left)/mapSize.x,dy=(camera.top-camera.bottom)/mapSize.y;
 const right=offset.clone().set(offset.z,0,-offset.x).normalize();
 const top=offset.clone().cross(right).normalize();
 const align=(v,step)=>Math.round(v/step)*step-v;
 return ()=>{
   const center=lamp.target.position;
   const u=align(center.dot(right),dx),v=align(center.dot(top),dy);
   center.addScaledVector(right,u).addScaledVector(top,v);
   lamp.position.copy(center).add(offset);
 };
}
// 멀어서 점만 해진 것은 그리지 않는다. 나루에서는 그리기 332번 가운데 130번이 그런 것이었다.
// 언덕에 가린 것도 그리지 않는다. 나루에서는 고개 너머 마을이 282번 가운데 67번이었다.
// 0번 층에서만 빼므로 숨기고 보이는 놀이의 규칙(visible)과 엉키지 않는다.
const CELL=2,HALF=160,NEAR=40;
// 땅 높이를 2m 눈금으로 적어 둔다. 네 귀퉁이 가운데 낮은 쪽을 적어 덜 가리는 쪽으로 틀린다.
function relief(height){
 const n=HALF*2/CELL,grid=new Float32Array(n*n).fill(NaN);
 return (x,z)=>{
   const i=Math.floor((x+HALF)/CELL),j=Math.floor((z+HALF)/CELL);
   if(i<0||j<0||i>=n||j>=n)return -99;
   const k=j*n+i;if(grid[k]===grid[k])return grid[k];
   const a=i*CELL-HALF,b=j*CELL-HALF;
   return grid[k]=Math.min(height(a,b),height(a+CELL,b),height(a,b+CELL),height(a+CELL,b+CELL));
 };
}
// 물건의 꼭대기(peak)로 가는 시선이 폭을 따라 모두 땅에 막혀야 가려진 것이다. 시선 사이는 4m를 넘지 않는다.
export function buried(eye,c,radius,peak,land){
 const dx=c.x-eye.x,dz=c.z-eye.z,d=Math.hypot(dx,dz),reach=d-radius;
 // 가까운 것은 보이는 자리에 그림자를 드리울 수 있으니 그대로 둔다.
 if(reach<NEAR)return false;
 // 올려다볼 때는 앞쪽 끝이, 내려다볼 때는 뒤쪽 끝이 먼저 드러난다.
 const top=peak-eye.y,far=top>0?reach:d+radius,sx=-dz/d*radius/reach,sz=dx/d*radius/reach,rays=Math.max(2,Math.ceil(radius/2));
 for(let i=0;i<=rays;i++){
   const side=2*i/rays-1;let shut=false;
   for(let t=4;t<reach;t+=CELL){
     if(land(eye.x+(dx/d+sx*side)*t,eye.z+(dz/d+sz*side)*t)>eye.y+top*t/far+.4){shut=true;break}
   }
   if(!shut)return false;
 }
 return true;
}
// 돌려 놓은 상자의 가장 높은 곳
const peak=(m,[lo,hi])=>m[13]+Math.max(m[1]*lo[0],m[1]*hi[0])+Math.max(m[5]*lo[1],m[5]*hi[1])+Math.max(m[9]*lo[2],m[9]*hi[2]);
export function thin(){
 const rows=[];let turn=0,seen=null,at=null,zoom=1;
 return {
   add(root,height){
     const land=height&&relief(height);
     root.traverse(o=>{
       if(!o.isMesh||o.isSkinnedMesh||!o.frustumCulled||!o.layers.isEnabled(0))return;
       const g=o.isInstancedMesh?o:o.geometry;
       if(!g.boundingSphere)g.computeBoundingSphere();
       if(!g.boundingBox)g.computeBoundingBox();
       const box=g.boundingBox,tall=[box.min.toArray(),box.max.toArray()];
       rows.push([o,g.boundingSphere.center.clone(),g.boundingSphere.radius,land,o.layers.isEnabled(3),tall,root]);
     });
     return land;
   },
   remove(root){
     let n=0;
     for(const row of rows)if(row[6]!==root)rows[n++]=row;
     rows.length=n;seen=null;
   },
   look(camera,least){
     // 프레임마다 여덟에 하나씩 본다. 장면이 바뀌어 카메라가 건너뛰면 한꺼번에 본다.
     const eye=camera.position,all=!seen||seen.distanceToSquared(eye)>9||zoom!==camera.zoom;
     zoom=camera.zoom;least/=Math.max(1,zoom);
     (seen??=eye.clone()).copy(eye);at??=eye.clone();turn=(turn+1)%8;
     for(let i=all?0:turn;i<rows.length;i+=all?1:8){
       const [o,center,radius,land,mirrored,tall,root]=rows[i];
       if(!root.visible)continue;
       const size=radius*o.matrixWorld.getMaxScaleOnAxis(),far=at.copy(center).applyMatrix4(o.matrixWorld).distanceTo(eye);
       // 크기가 0인 것은 이제 막 자라날 것이다. 미리 켜 둔다.
       const shut=size&&land&&buried(eye,at,size,peak(o.matrixWorld.elements,tall),land);
       if(shut||size&&size<far*least)o.layers.disable(0);else o.layers.enable(0);
       // 물에 비친 시선은 더 낮게 지나므로 눈에서 가려진 것은 물에도 비치지 않는다.
       if(mirrored)if(shut)o.layers.disable(3);else o.layers.enable(3);
     }
   }
 };
}
