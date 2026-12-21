// Each enemy owns one native plan from wind-up to release. Reuse the
// output buffers, including the same stream as the navigator's effects.
export function patternBook(api){
 const memory=api.memory.buffer;
 const pose=new Float32Array(memory,api.pattern_pose(0,0,0,0),6);
 return {
   start(e,p){
     const flags=(e.phase===2?1:0)|(e.storm?2:0)|(e.radial?4:0);
     const ptr=api.pattern_plan(e.id,e.turn,e.hp,flags,e.x,e.z,p.x,p.z);
     const [kind,seconds,split,x,z,inner,radius]=new Float32Array(memory,ptr,7);
     e.pattern=kind;e.delay=e.timer=seconds;e.split=split;
     e.mark={x,z};e.radius=radius;e.inner=inner;
     e.second=false;e.impact=0;
   },
   contains(e,p){return !!api.pattern_hit(e.id,e.second,p.x,p.z)},
   sample(e){
     if(!e?.pattern||e.mode!=='wind'&&!e.impact)return null;
     api.pattern_pose(e.id,e.mode==='wind'?e.timer:0,e.impact,e.second);
     return pose;
   },
   append(count,e,ground,yaw,quiet,stream){
     if(!e?.pattern||e.mode!=='wind'&&!e.impact)return count;
     const n=api.pattern_frame(count,e.id,e.mode==='wind'?e.timer:0,e.impact,e.second,
       e.boss?1.5:0,yaw,quiet);
     if(!e.boss){
       for(let i=count*7;i<n*7;i+=7)stream[i+1]+=ground(stream[i],stream[i+2]);
     }
     return n;
   }
 };
}

const warnings=['','꽃씨 · 원 밖으로','물결 · 안쪽으로','서리길 · 옆으로','충격파 · 밖으로',
 '별똥별 · 회피!','별빛길 · 옆으로','나비춤 · 안쪽으로','빙화 · 안쪽으로'];
export function warning(e){
 return e.second?'나비춤 · 밖으로!':warnings[e.pattern];
}
