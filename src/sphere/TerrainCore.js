// 탈로스 지형 코어(C++)를 불러온다. 원본은 tools/v2-landscape/terrain.cpp다.
// 높이장과 지형 메시 계산은 이 코어 하나가 맡는다. JS 사본은 두지 않는다.
const response=await fetch(new URL('../../assets/v2/terrain.wasm',import.meta.url));
if(!response.ok)throw Error('Terrain core '+response.status);
const {acos,asin,atan,atan2,sin,cos,pow}=Math;
const {instance}=await WebAssembly.instantiate(await response.arrayBuffer(),{m:{acos,asin,atan,atan2,sin,cos,pow}});
export const core=instance.exports;
core.seed(1337);

const TABLES=['peaks','basins','ridges','kept','spared','sites','patches','trail','dais','relief','bench'];
// 설계표를 통째로 바꾼다. 한 줄은 terrain.cpp의 같은 이름 구조체와 칸 순서가 같다.
export function setTable(name,rows){
  const at=core.table(TABLES.indexOf(name),rows.length);
  if(!at)throw RangeError('Terrain table is full: '+name);
  new Float64Array(core.memory.buffer,at,rows.length*(rows[0]?.length||0)).set(rows.flat());
}
// 안에서 빌린 메모리는 끝날 때 한꺼번에 돌려준다.
export function borrow(job){
  const at=core.mark();
  try{return job()}finally{core.release(at)}
}
export function put(array){
  const at=core.alloc(array.byteLength);
  new Uint8Array(core.memory.buffer,at,array.byteLength).set(new Uint8Array(array.buffer,array.byteOffset,array.byteLength));
  return at;
}
export const zeros=bytes=>{const at=core.alloc(bytes);new Uint8Array(core.memory.buffer,at,bytes).fill(0);return at};
// 메모리가 늘어나면 이전 창은 끊긴다. alloc을 모두 마친 뒤에 연다.
export const view=(Type,at,length)=>new Type(core.memory.buffer,at,length);
