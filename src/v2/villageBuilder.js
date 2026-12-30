import * as T from 'three';

// Weld only identical corners of a single source shape. A seam, a corner
// normal or a paint change between two parts must never be smoothed away.
function template(base){
 const p=base.attributes.position,n=base.attributes.normal,unique=new Map();
 const order=new Uint32Array(p.count),position=[],normal=[];
 for(let i=0;i<p.count;i++){
   const values=[p.getX(i),p.getY(i),p.getZ(i),n.getX(i),n.getY(i),n.getZ(i)];
   const key=values.join('/');
   if(!unique.has(key)){
     unique.set(key,unique.size);
     position.push(...values.slice(0,3));normal.push(...values.slice(3));
   }
   order[i]=unique.get(key);
 }
 const vertices=new T.Float32BufferAttribute(position,3);
 const normals=new T.Float32BufferAttribute(normal,3);
 const work=new T.BufferGeometry();
 work.setAttribute('position',vertices.clone());
 work.setAttribute('normal',normals.clone());
 return {vertices,normals,order,work};
}

// One scratch shape to transform, one set of buffers per assembled block.
// No cloned BufferGeometry or copied UV layer for each nail and roof tile.
const PAGE=4096;
export function villageBuilder(){
 const keep=new WeakMap();
 let graded=false,cursor=0,pages=[],amount=0,band=[[],[],[]];
 function begin(base,lod=0,glaze=false){
   if(!keep.has(base))keep.set(base,template(base));
   const {vertices,normals,order,work}=keep.get(base);
   const n=vertices.count;
   if(!pages.length||cursor+n>pages.at(-1).size){
     const size=Math.max(n,PAGE),column=()=>new Float32Array(size*3);
     pages.push({size,n:0,position:column(),normal:column(),color:column(),plank:column()});
     cursor=0;
   }
   for(let i=0;i<order.length;i++){
     // +Y is corners 12..17 before the original roof tile is pitched.
     const tier=!graded?0:glaze&&(i<12||i>=18)?1:lod;
     band[tier].push(amount+order[i]);
   }
   work.attributes.position.array.set(vertices.array);
   work.attributes.normal.array.set(normals.array);
   const page=pages.at(-1),offset=cursor*3;
   cursor+=n;page.n=cursor;amount+=n;
   return {p:vertices,g:work,page,offset};
 }
 function finish(levels){
   const g=new T.BufferGeometry();
   for(const key of ['position','normal','color','plank']){
     const array=new Float32Array(3*amount);
     let offset=0;
     for(const page of pages){
       array.set(page[key].subarray(0,page.n*3),offset);
       offset+=page.n*3;
     }
     g.setAttribute(key,new T.BufferAttribute(array,3));
   }
   const first=band[0].length,middle=first+band[1].length,total=middle+band[2].length;
   const indices=amount>=65535?new Uint32Array(total):new Uint16Array(total);
   indices.set(band[0]);indices.set(band[1],first);indices.set(band[2],middle);
   g.setIndex(new T.BufferAttribute(indices,1));
   if(levels)levels.push(total,middle,first);
   graded=false;pages=[];cursor=amount=0;band=[[],[],[]];
   return g;
 }
 return {begin,finish,levels(){graded=true}};
}
