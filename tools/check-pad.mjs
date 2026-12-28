// Standard layout only, independent of browser privacy gates and hardware.
import assert from 'node:assert/strict';
import {gamepadState,padText} from '../src/v2/pad.js';

const activity=[],rumble=[];
const p=gamepadState(on=>activity.push(on));
const first={mapping:'standard',index:0,axes:[0,0,0,0],connected:true,
 buttons:Array.from({length:17},()=>({pressed:false,value:0})),
 vibrationActuator:{playEffect(type,params){rumble.push([type,params]);return Promise.resolve()}}};
const sample=()=>p.poll([null,first]);
assert(!p.active);
p.poll([{...first,mapping:'',axes:[.95,0]}]);
assert(!p.active);
first.axes=[.127,-.082,.14,-.08];
sample();
assert(!p.active);assert.equal(p.move.x,0);assert.equal(p.look.y,0);
first.axes=[1,-1,0,-.55];sample();
assert(p.active);
assert(Math.abs(Math.hypot(p.move.x,p.move.y)-1)<1e-6);
assert(Math.abs(p.move.x+p.move.y)<1e-6);
assert(p.look.y<0&&p.look.y>-.55);
first.axes=[0,0,0,0];
const squeeze=v=>{first.buttons[7]={pressed:v>.5,value:v};sample()};
squeeze(.16);assert(!p.press(7));
squeeze(.74);assert(p.press(7));assert(p.held(7));assert(!p.release(7));
squeeze(.48);assert(!p.press(7)&&p.held(7));
squeeze(.55);assert(!p.press(7)&&p.held(7));
squeeze(.15);assert(p.release(7)&&!p.held(7));
sample();assert(!p.release(7));
first.buttons[5].pressed=true;sample();assert(p.press(5));
p.block();sample();assert(!p.held(5));assert(!p.press(5));
first.buttons[5].pressed=false;sample();assert(!p.release(5),'닫힌 수첩 뒤에 마법 발사');
first.buttons[5].pressed=true;sample();assert(p.press(5));
p.rumble('spell',.8);p.rumble('sword',.8);p.rumble('gun',.8);
assert.equal(rumble.length,3);assert.equal(new Set(rumble.map(r=>r[1].duration)).size,3);
for(const [kind,d]of rumble){
 assert.equal(kind,'dual-rumble');
 assert(d.duration>=20&&d.duration<180);
 for(const k of ['weakMagnitude','strongMagnitude'])assert(d[k]>=0&&d[k]<=1);
}
p.poll([null]);assert(!p.active&&!p.held(5)&&!p.release(5));
p.rumble('gun',1);assert.equal(rumble.length,3);
assert.deepEqual(activity,[true,false]);
first.buttons[5].pressed=false;sample();
first.axes[2]=-.88;sample();assert(p.active);
p.leave();sample();assert(!p.active);assert.equal(p.look.x,0);
first.axes[2]=0;sample();
// A click can close the portrait and another click close the notebook
// between two RAFs. It must not swallow the next fresh press on a quiet pad.
p.leave();
p.block();
first.buttons[3].pressed=true;sample();assert(p.press(3),'전환 뒤 첫 상호작용');
p.block();p.block();sample();assert(!p.press(3),'이어진 메뉴에서 누르던 버튼이 재입력됨');
first.buttons[3].pressed=false;sample();assert(!p.release(3));
p.leave(true);
first.buttons[3].pressed=true;sample();assert(!p.press(3),'포커스를 잃은 동안의 버튼');
first.buttons[3].pressed=false;sample();
squeeze(.87);assert(p.press(7));
first.vibrationActuator={playEffect(){throw new Error('Unavailable')}};
assert.doesNotThrow(()=>p.rumble('sword',1));
first.vibrationActuator={playEffect(){return Promise.reject(Error('Permission denied'))}};
p.rumble('sword',1);
await new Promise(resolve=>setImmediate(resolve));
assert.equal(padText('공격 직전 K → J'),'공격 직전 B → X');
assert.equal(padText('G 요격 · I 길게 받아내기 · J 되치기'),'RT 요격 · RB 길게 받아내기 · X 되치기');
assert.equal(padText('W + K · 등 뒤로!'),'전진 + B · 등 뒤로!');
assert.equal(padText('WASD · J로 베기 · HTML'),'왼 스틱 · X로 베기 · HTML');
console.log('PASS 게임패드 · 스틱, 방아쇠, 중단과 기기 전환, 진동 요청·거절, 전투 문구');
