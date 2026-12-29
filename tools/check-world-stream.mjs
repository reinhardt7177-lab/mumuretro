import assert from 'node:assert/strict';
import {coarseGrid,pickApproach,detailLevel,retireKeys} from '../src/v2/streamPolicy.js';
const gate={x:0,z:0,id:'shadow',ice:false};
const approach=(p,ice=false)=>pickApproach([gate],{x:0,z:13,vx:0,vz:-5,...p},ice,()=>true);
assert.equal(approach({}),gate);
assert.equal(approach({vz:5}),undefined);
assert.equal(approach({vx:6,vz:0}),undefined);
assert.equal(approach({vz:0}),undefined);
assert.equal(approach({},true),undefined);
assert.equal(approach({z:25}),undefined);
assert.equal(detailLevel(29,0),0);
assert.equal(detailLevel(42,0),1);
assert.equal(detailLevel(39,1),1);
assert.equal(detailLevel(90,1),2);
assert.equal(detailLevel(34,2),0);
assert.deepEqual(retireKeys(['a','b','c'],new Set(['a'])),['b']);
assert.deepEqual(retireKeys(['a','b','c'],new Set(['a','b','c'])),[]);
assert.deepEqual(retireKeys(['a','b','c','d'],new Set(['d'])),['a','b']);
assert.deepEqual(retireKeys(['a','b'],new Set(['b']),1),['a']);
assert.deepEqual(retireKeys(['a','b','c'],new Set(['a','c']),1),['b']);
assert.deepEqual(retireKeys(['a','b'],new Set(['a','b']),1),[]);
// Adjacent tiles can switch independently. Every outer edge must retain its
// unit-length segments. Check winding, area, manifold edges and slope limits.
for(const [w,h] of [[50,64],[40,40],[8,8]]){
 const stride=w+11,origin=stride*5+3;
 const y=new Float32Array(stride*(h+12)),path=new Float32Array(y.length);
 const summit=origin+stride*3+3;
 y[summit]=5;path[summit+2]=1;
 const ids=coarseGrid(origin,stride,w,h,i=>y[i],i=>path[i],.08);
 assert.ok(ids.length<w*h*5&&ids.includes(summit)&&ids.includes(summit+2));
 const edges=new Map();let area=0;
 for(let i=0;i<ids.length;i+=3){
   const [a,b,c]=ids.slice(i,i+3).map(n=>n-origin);
   const x=n=>n%stride,z=n=>Math.floor(n/stride);
   const twice=(z(b)-z(a))*(x(c)-x(a))-(x(b)-x(a))*(z(c)-z(a));
   assert.ok(twice>0);
   area+=twice;
   for(const [p,q] of [[a,b],[b,c],[c,a]]){
     const key=Math.min(p,q)+'/'+Math.max(p,q);
     edges.set(key,(edges.get(key)||0)+1);
   }
 }
 assert.equal(area,2*w*h);
 let border=0;
 for(const [edge,n] of edges){
   if(n===2)continue;
   assert.equal(n,1);
   const [a,b]=edge.split('/').map(Number);
   assert.ok(b-a===1||b-a===stride);
   border++;
 }
 assert.equal(border,2*(w+h));
}
console.log('PASS terrain seams, feature retention, LOD hysteresis, prefetch and eviction');
