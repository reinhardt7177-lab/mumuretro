import assert from 'node:assert/strict';
import { firstCorners } from '../src/sphere/TerrainCorners.js';

function match(array){
  return firstCorners({array,itemSize:3,count:array.length/3});
}
const raw=new Float32Array([
  1,2,3, 1,2,3, 1,2,3.000001, 1,2,3,
  0,1,0, -0,1,0, 0,1,0, -0,1,0,
]);
assert.deepEqual([...match(raw)],[0,0,2,0,4,5,4,5]);
assert.deepEqual([...match(raw.subarray(3,12))],[0,1,0]);
assert.equal(match(new Float64Array(6)),null);
assert.equal(firstCorners({array:raw,itemSize:3,isInterleavedBufferAttribute:true}),null);
assert.equal(match(new Float32Array()).length,0);
const grid=new Float32Array(3*18000);
const reference=new Map();
for(let i=0;i<grid.length;i+=3){
  grid[i]=i%97;
  grid[i+1]=i%41;
  grid[i+2]=(i%97)-(i%41);
}
const result=match(grid);
for(let i=0;i<result.length;i++){
  const key=grid.subarray(i*3,i*3+3).join(',');
  if(!reference.has(key))reference.set(key,i);
  assert.equal(result[i],reference.get(key));
}
console.log('PASS exact terrain corners, shared positions, subarrays, seams and distinct coordinates');
