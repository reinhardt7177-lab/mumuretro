// A down, move and up can all be delivered between two rendered images.
// No Playwright, screen, live account or animation clock in this test.
import assert from 'node:assert/strict';
import {controller} from '../src/v2/input.js';
import {advance,encounter} from '../src/v2/purify.js';
const nodes=new Map();
function find(id){
 if(!nodes.has(id))nodes.set(id,{querySelector(){return{}},setPointerCapture(){},firstElementChild:{style:{}},
   getBoundingClientRect(){return {width:110,height:110,left:0,top:0}}});
 return nodes.get(id);
}
const listeners={};
globalThis.document={querySelector:s=>find(s.slice(1)),getElementById:find,addEventListener(){},body:{classList:{toggle(){}}}};
globalThis.window={addEventListener(event,callback){(listeners[event]??=[]).push(callback)}};
if(!globalThis.navigator)globalThis.navigator={};
const controls=controller({look(){},cancelArt(){}});
const stick=find('stick');
let pointer=0;
function move(x,y=0,id=pointer){stick.onpointermove({pointerId:id,clientX:55+42*x,clientY:55+42*y})}
function start(x=0){
 stick.onpointerdown({pointerId:++pointer,clientX:55+42*x,clientY:55});
}
function end(id=pointer){stick.onlostpointercapture({pointerId:id})}
const next=(battle=true)=>controls.read(0,1/60,battle).x;
const s=encounter('balance');
start();move(-1);end();
advance(s,1/60,{x:-next(),y:0});
assert(s.x<0&&s.z===4.15,'두 프레임 사이에 떼어도 왼쪽으로 움직인다');
assert.equal(next(),0);
start(1);end();assert.equal(next(),1);assert.equal(next(),0);
start();move(1);assert.equal(next(),1);move(1);end();
assert.equal(next(),0,'이미 읽은 방향을 한 번 더 쓰지 않는다');
start();move(-1);move(1);end();assert.equal(next(),1);
start();move(.31);move(1);end();assert.equal(next(),1,'one quick push with several samples');
start();move(.31);assert(next()>.32);move(1);end();assert.equal(next(),0,'direction already read');
start();move(-.12);end();assert.equal(next(),0);
start();move(.13,-1);end();assert.equal(next(),0);
start();move(1);end();assert.equal(next(false),0);assert.equal(next(),0);
start();move(-1);end();controls.clear();assert.equal(next(),0);
start();move(1);stick.onpointercancel({pointerId:pointer});end();assert.equal(next(),0);
start(-1);end(pointer-1);assert.equal(next(),-1);
assert.equal(next(),-1);end();assert.equal(next(),0);
start(-1);end();listeners.blur.forEach(cb=>cb());assert.equal(next(),0);
console.log('PASS touch · short flick · one movement sample · continuous input · stale capture · cancel · blur · deck unchanged');
