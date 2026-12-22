// The soil and meadow are non-indexed until painting and UV seams are final.
// Match only identical Float32 XYZ triples, including signed zero. Per-face
// attributes are deliberately not welded. Discard the lookup after each pass.
export function firstCorners(position){
  const {array,count}=position;
  if(position.isInterleavedBufferAttribute||position.itemSize!==3||!(array instanceof Float32Array))return null;
  const bits=new Uint32Array(array.buffer,array.byteOffset,array.length);
  const size=2**Math.ceil(Math.log2(Math.max(2,count*2)));
  const table=new Uint32Array(size),first=new Uint32Array(count);
  for(let i=0;i<count;i++){
    const k=i*3,x=bits[k],y=bits[k+1],z=bits[k+2];
    let h=Math.imul(x,73856093)^Math.imul(y,19349663)^Math.imul(z,83492791);
    h=(h^(h>>>16))&(size-1);
    while(table[h]){
      const j=(table[h]-1)*3;
      if(bits[j]===x&&bits[j+1]===y&&bits[j+2]===z)break;
      h=(h+1)&(size-1);
    }
    if(!table[h])table[h]=i+1;
    first[i]=table[h]-1;
  }
  return first;
}
