import * as T from 'three';

// Reuse the outer texels between complete updates while the sun matrix
// is stationary. The original sampler and projection stay in use. The
// scissor limits writes, the smaller frustum limits depth submissions.
export function nearShadow(light){
 const shadow=light.shadow;
 const last=new T.Vector3(Infinity,Infinity,Infinity),sun=last.clone(),center=new T.Vector3();
 const inner=new T.Frustum(),clip=new T.Matrix4(),view=new T.Matrix4();
 const full=shadow.getFrustum.bind(shadow);
 let partial=false,stamp=-Infinity,prior;
 shadow.getFrustum=()=>{
   if(!partial||!shadow.map?.scissorTest)return full();
   // Called by Three after updateMatrices. Only restrict the depth pass
   // for this light. A texel that can be sampled keeps its caster.
   const c=shadow.camera;
   view.multiplyMatrices(clip,c.projectionMatrix).multiply(c.matrixWorldInverse);
   return inner.setFromProjectionMatrix(view);
 };
 return (p,time,area,lightMode)=>{
   const map=shadow.map;
   partial=false;
   if(!map)return;
   const focus=light.target.position;
   // A new map, a grid crossing, a transition or a different area always
   // gets a full clear. Never reuse a shadow from a different projection.
   if(!area||prior!==area||time-stamp>=(lightMode?.11:.067)||
      time<stamp||!last.equals(focus)||!sun.equals(light.position)){
     last.copy(focus);sun.copy(light.position);
     stamp=time;prior=area;
     map.scissorTest=false;
     return;
   }
   const {width:w,height:h}=map;
   center.set(p.x,p.y+1,p.z).applyMatrix4(shadow.matrix);
   if(center.x<0||center.x>1||center.y<0||center.y>1){
     map.scissorTest=false;return;
   }
   const size=lightMode?.127:.172;
   const x0=Math.max(0,Math.floor((center.x-size)*w));
   const y0=Math.max(0,Math.floor((center.y-size)*h));
   const x1=Math.min(w,Math.ceil((center.x+size)*w));
   const y1=Math.min(h,Math.ceil((center.y+size)*h));
   const dx=x1-x0,dy=y1-y0;
   map.scissor.set(x0,y0,dx,dy);
   map.scissorTest=true;
   clip.set(w/dx,0,0,(w-x0-x1)/dx,
            0,h/dy,0,(h-y0-y1)/dy,
            0,0,1,0,
            0,0,0,1);
   partial=true;
 };
}
