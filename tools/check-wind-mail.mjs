import assert from 'node:assert/strict';
import {windMail,crossing,lookout} from '../src/v2/windMail.js';
import {bellTrail,sites} from '../src/v2/bellTrail.js';
import {vistas} from '../src/v2/postcards.js';

for(const at of [crossing,lookout]){
 for(const s of [...vistas,...sites]){
   assert(Math.hypot(at.x-s.x,at.z-s.z)>2.6+(sites.includes(s)?2.45:2.06),s.id+' overlaps '+at.id);
 }
}

for(const route of ['bridge','cliff']){
 for(const early of [true,false]){
  const bells=bellTrail(early?['grove']:[]);
  const mail=windMail(null,bells);
  const talk=(key,read=false)=>mail.choose('porter',key,read);
  assert.deepEqual(mail.notes(false),[]);
  assert.equal(mail.near({...crossing,x:25}).at,crossing);
  assert.equal(mail.near({...crossing,y:0}),undefined);
  assert.equal(mail.near(lookout),undefined);
  if(early)assert.match(talk('windMail').text,/난간|돌다리/);
  mail.inspect(crossing);
  mail.choose('kite','knot');
  mail.choose('kite','long');
  assert(!mail.state.free);
  mail.choose('kite','short');
  if(!early){
   assert.match(talk('windMail').text,/바람종/);
   assert.equal(talk(route),undefined);
   bells.ring(sites[2],true);
  }
  assert.equal(talk('windMail').choices.length,3);
  talk(route);
  assert.equal(talk(route==='bridge'?'cliff':'bridge'),undefined);
  const again=windMail(JSON.parse(JSON.stringify(mail.state)),bells);
  const at=route==='bridge'?crossing:lookout;
  assert.equal(again.near(at).at,at);
  if(at===lookout)again.inspect(crossing);
  assert(!again.state.read);
  assert(!again.notes(true).join('').includes('스물일곱'));
  assert.match(again.inspect(at).text,route==='bridge'?/뛰어왔어/:/날았어/);
  assert(!again.notes(false).join('').includes('스물일곱'));
  assert.equal(again.choose('porter','star',false),undefined);
  assert.match(again.choose('porter','windMail',true).text,/마지막 별/);
  assert.equal(again.choose('kite','star',true),undefined);
  again.choose('porter','ink',true);
  const ink=windMail(again.state,bells,true);
  assert.match(ink.near(at).label,/별 그리기/);
  assert.equal(ink.choose('porter','star',true),undefined);
  assert.equal(ink.choose('kite','star',false),undefined);
  ink.choose('kite','star',true);
  assert.equal(ink.choose('kite','star',true),undefined);
  assert(!windMail(ink.state,bells,false).state.stars);
  const end=windMail(ink.state,bells,true);
  assert(end.state.stars);
  assert.match(end.notes(true).join(''),/스물일곱/);
 }
}
assert.deepEqual(windMail({route:'unknown',stars:true,read:true},bellTrail(['cape'])).notes(true),[]);
assert.equal(windMail({route:'bridge'},bellTrail([])).state.route,null);
console.log('PASS wind mail, both routes and discovery orders, retries, persistence, epilogue');
