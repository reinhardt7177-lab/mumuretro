import * as T from 'three';
import {V} from './paint.js';
import {joint} from './model.js';
import {expression} from './expression.js';

export function aviator(avatar){
 const gold=0xfab64a,cream=0xffe9b2,leather=0x824022,edge=0x49231b;
 const j=joint(avatar),{ball,box,beam,lathe,lock}=j;
 // The pilot shares the other two characters' face proportions and the
 // existing explorer's shoulder, wrist, scarf and glider animation rig.
 const face=new T.Group();face.position.y=-.092;face.scale.set(.919,1,.915);avatar.add(face);
 const draw=expression(face,false);
 ball(0x36211c,0,1.529,-.065,.647,.524,.552);
 for(let i=0;i<12;i++){
   const a=(i+.5)*Math.PI/12,x=.266*Math.cos(a),z=-.241*Math.sin(a);
   lock(i%3?0x3a201b:0x51271d,[[x,1.644,z],[x*1.12,1.534,z*1.19],[x*1.09-.032,1.344+.049*Math.sin(5*i),z*1.09]],.067);
 }
 ball(0xad5730,0,1.764,-.014,.706,.461,.694);
 lathe(leather,0,-.017,[[.341,1.665],[.363,1.716],[.357,1.769]],.982);
 lathe(edge,0,-.017,[[.364,1.711],[.368,1.781]],.978);
 lathe(0xe29952,0,-.017,[[.364,1.696],[.365,1.711]],.98);
 box(gold,0,1.75,-.382,.109,.081,.024);
 box(0x4c251c,0,1.75,-.399,.068,.041,.019);
 for(let i=0;i<22;i++){
   const a=i*Math.PI/11;
   ball(cream,.364*Math.sin(a),1.787,.351*Math.cos(a)-.017,.022,.014,.018);
 }
 for(const s of [-1,1]){
   lock(0x40241d,[[s*.039,1.785,.205],[s*.124,1.674,.274],[s*.241,1.567,.151]],.057);
   ball(leather,s*.29,1.562,.014,.126,.306,.208);
   ball(edge,s*.304,1.591,.025,.133,.208,.187);
   ball(gold,s*.34,1.592,.027,.091,.115,.117);
   ball(gold,s*.145,1.804,.284,.263,.245,.123,-.3,s*.31);
   ball(0x204653,s*.146,1.815,.31,.212,.197,.107,-.3,s*.31);
   ball(0xb1f0ef,s*.145-.034,1.86,.361,.072,.031,.022,-.3,s*.31,.57);
   const boot=avatar.userData[s>0?'legL':'legR'].userData.lower;
   for(const part of boot.children)if(part.geometry?.isBufferGeometry&&part.geometry.type==='BoxGeometry')part.visible=false;
   const ankle=joint(boot);
   ankle.ball(0x673b24,0,-.283,.045,.188,.172,.307);
   ankle.ball(0x37201a,0,-.347,.041,.193,.068,.311);
   for(let i=0;i<2;i++)ankle.beam(i?0xbf6d32:cream,V(0,-.178+i*.05,0),V(0,-.139+i*.05,0),.148);
   ankle.finish();
 }
 ball(0xf74315,0,1.29,-.009,.538,.158,.505);
 beam(leather,V(-.167,1.227,.161),V(.154,.895,.206),.071);
 for(let i=0;i<3;i++)ball(gold,.055,.98+.092*i,.243,.045,.045,.035);
 box(gold,-.051,1.098,.212,.085,.091,.036,0,0,.71);
 beam(0x834325,V(.215,1.24,-.131),V(-.219,.971,-.231),.064);
 box(0x71331d,-.045,.899,-.241,.474,.354,.21,0,0,-.066);
 box(0xad562c,-.045,.964,-.346,.492,.198,.044,0,0,-.066);
 for(const s of [-1,1]){
   box(edge,-.045+.159*s,.884,-.368,.049,.291,.027,0,0,-.066);
   box(gold,-.045+.159*s,.881,-.391,.069,.07,.028);
 }
 beam(cream,V(-.342,1.084,-.257),V(.206,1.068,-.257),.122);
 for(const s of [-1,1])beam(leather,V(-.064+s*.149,1.077,-.257),V(-.027+s*.149,1.077,-.257),.14);
 box(cream,-.033,.967,-.378,.157,.099,.024);
 for(const s of [-1,1])beam(0xb84c22,V(-.034,.95,-.397),V(-.034+.078*s,1.01,-.397),.01);
 j.finish();
 return t=>draw(t%4.24<.128,0,false,false);
}
