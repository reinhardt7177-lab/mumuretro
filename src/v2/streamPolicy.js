// Distances use the nearest patch edge, not its centre. The near grid is
// also the one used for collisions, grass roots and the lake depth texture.
export function detailLevel(distance,prior){
 if(distance<(prior===0?40:35))return 0;
 return distance<(prior===2?68:76)?1:2;
}

// Only merge nearly planar 2x2 cells. Split edges adjacent to a full block
// or another tile retain the exact source vertices at every detail level.
export function coarseGrid(origin,stride,w,h,height,road,tolerance){
 const out=[],cols=w/2,eligible=new Uint8Array(cols*h/2);
 const near=(a,b,c)=>Math.abs(height(b)-(height(a)+height(c))*.5)<=tolerance
   &&Math.abs(road(b)-(road(a)+road(c))*.5)<.15;
 for(let z=0;z<h;z+=2)for(let x=0;x<w;x+=2){
   const i=origin+z*stride+x,a=i+2*stride,b=i+stride,c=b+1;
   eligible[(z*cols+x)/2]=near(i,i+1,i+2)&&near(a,a+1,a+2)&&near(i,b,a)&&near(i+2,b+2,a+2)
     &&near(i,c,a+2)&&near(a,c,i+2);
 }
 for(let z=0;z<h;z+=2)for(let x=0;x<w;x+=2){
   const k=(z*cols+x)/2,i=origin+z*stride+x,b=i+stride,c=b+1,a=b+stride;
   if(!eligible[k]){
     for(const j of [i,i+1,b,b+1])out.push(j,j+stride,j+1,j+stride,j+stride+1,j+1);
     continue;
   }
   const left=x===0||!eligible[k-1],right=x+2===w||!eligible[k+1];
   const top=z===0||!eligible[k-cols],bottom=z+2===h||!eligible[k+cols];
   if(!(left||right||top||bottom)){out.push(i,a,i+2,a,a+2,i+2);continue}
   if(left)out.push(i,b,c,b,a,c);else out.push(i,a,c);
   if(bottom)out.push(a,a+1,c,a+1,a+2,c);else out.push(a,a+2,c);
   if(right)out.push(a+2,b+2,c,b+2,i+2,c);else out.push(a+2,i+2,c);
   if(top)out.push(i+2,i+1,c,i+1,i,c);else out.push(i+2,i,c);
 }
 return out;
}

// One forward corridor. Do not speculate from the dock or across islands.
export function pickApproach(gates,p,ice,allowed){
 const speed=Math.hypot(p.vx,p.vz);
 if(speed<1.3)return;
 let nearest=0,goal;
 for(const g of gates){
   if(!!g.ice!==ice||!allowed(g.id))continue;
   const dx=g.x-p.x,dz=g.z-p.z;
   const forward=(dx*p.vx+dz*p.vz)/speed;
   if(forward<=0||forward>Math.min(19,6+speed*1.8)||Math.abs(dx*p.vz-dz*p.vx)>3.4*speed)continue;
   if(!goal||forward<nearest){nearest=forward;goal=g}
 }
 return goal;
}
export function retireKeys(order,pinned,limit=2){
 return order.filter(k=>!pinned.has(k)).slice(0,Math.max(0,order.length-limit));
}
