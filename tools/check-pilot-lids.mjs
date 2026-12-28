// Hardware-independent corneal coverage in the actual web mesh. Compare
// frontmost surfaces including the cheek, moving lids and fringe at eye level.
import assert from 'node:assert/strict';
import {readGlb,channel} from './pack-navigator.mjs';
const sweep=process.argv.includes('--sweep');
const asset=readGlb(process.argv.slice(2).find(x=>x.endsWith('.glb'))??'assets/characters/sky-navigator/navigator-v04.glb');
const mesh=name=>{
 const g=asset.json,part=g.meshes[g.nodes.find(n=>n.name===name).mesh],p=part.primitives[0];
 const base=channel(asset,p.attributes.POSITION),index=channel(asset,p.indices);
 const morphs=Object.fromEntries((p.targets??[]).map((t,i)=>[part.extras.targetNames[i],channel(asset,t.POSITION)]));
 return {base,index,morphs};
};
const [eyes,lids,face,hair]=['MarinerEyes','MarinerLids','MarinerFace','MarinerHair'].map(mesh);
const width=1080,height=sweep?768:196,scale=3000;
const buf=new Float32Array(width*height),cornea=buf.slice();
function surface(out,part,pose,yaw,pitch){
 const c=Math.cos(yaw),s=Math.sin(yaw);
 const u=Math.cos(pitch),v=Math.sin(pitch);
 const {base,index,morphs}=part,pt=base.slice();
 for(const [name,delta] of Object.entries(morphs)){
   const blend=pose[name]||0;
   if(!blend)continue;
   for(let k=0;k<pt.length;k++)pt[k]+=blend*delta[k];
 }
 for(let k=0;k<pt.length;k+=3){
   const x=pt[k],z=pt[k+2];
   pt[k]=(c*x+s*z)*scale+width/2;
   const y=pt[k+1]-1.352,zp=c*z-s*x;
   pt[k+1]=(y*u-zp*v)*scale+height/2;
   pt[k+2]=zp*u+y*v;
 }
 for(let k=0;k<index.length;k+=3){
   const a=3*index[k],b=3*index[k+1],d=3*index[k+2];
   const ay=pt[a+1],by=pt[b+1],dy=pt[d+1];
   const low=Math.max(Math.ceil(Math.min(ay,by,dy)),0),high=Math.min(Math.max(ay,by,dy),height-1);
   if(low>high)continue;
   const ax=pt[a],bx=pt[b],dx=pt[d];
   const left=Math.max(Math.ceil(Math.min(ax,bx,dx)),0),right=Math.min(Math.max(ax,bx,dx),width-1);
   const area=(bx-ax)*(dy-ay)-(dx-ax)*(by-ay);
   if(Math.abs(area)<.000001)continue;
   const az=pt[a+2],bz=pt[b+2]-az,dz=pt[d+2]-az;
   for(let y=low;y<=high;y++)for(let x=left;x<=right;x++){
     const m=((x-ax)*(dy-ay)-(y-ay)*(dx-ax))/area;
     const n=((bx-ax)*(y-ay)-(by-ay)*(x-ax))/area;
     if(m<-.000001||n<-.000001||m+n>1.000001)continue;
     const i=y*width+x;
     out[i]=Math.max(out[i],az+bz*m+dz*n);
   }
 }
}
// Hold a single depth pass of the skin, hair and corneas while sweeping
// the moving lids. Discard it whenever the camera, expression or gaze changes.
const stationary=buf.slice();
let cached;
function visible(angle,blink,engage=0,glance=0,pitch=0){
 const yaw=angle*Math.PI/180,pose={Blink:blink,Engage:engage,Glance:glance};
 const frame=[angle,pitch,engage,glance].join('/');
 if(frame!==cached){
   stationary.fill(-1);cornea.fill(-1);
   surface(cornea,eyes,pose,yaw,pitch);
   for(const part of [face,hair])surface(stationary,part,pose,yaw,pitch);
   cached=frame;
 }
 buf.set(stationary);
 surface(buf,lids,pose,yaw,pitch);
 let sum=0;
 for(let i=0;i<cornea.length;i++)if(cornea[i]>buf[i])sum++;
 if(sum&&blink===1&&process.argv.includes('--audit')){
   const trace=[];
   for(let i=0;i<cornea.length&&trace.length<4;i++)if(cornea[i]>buf[i]){
     const x=(i%width-width*.5)/scale,y=(Math.floor(i/width)-height*.5)/scale;
     const z=cornea[i]*Math.cos(pitch)-y*Math.sin(pitch);
     const pt=[x*Math.cos(yaw)-z*Math.sin(yaw),1.352+y*Math.cos(pitch)+cornea[i]*Math.sin(pitch),x*Math.sin(yaw)+z*Math.cos(yaw)];
     trace.push(pt.map(q=>+(1000*q).toFixed(2)));
   }
   console.log('Leak mm',angle,Math.round(pitch*180/Math.PI),engage,sum,trace);
 }
 return sum;
}
const errors=[];
for(const angle of [0,-45,45,-75,75,-90,90]){
 const rest=visible(angle,0),squint=visible(angle,.15,1),half=visible(angle,.5),
   closed=visible(angle,1),pain=visible(angle,1,1),glance=visible(angle,0,0,1);
 const percent=v=>+(100*v/rest).toFixed(2);
 const line={angle,rest,squint:percent(squint),half:percent(half),
    closed:percent(closed),pain:percent(pain),glance:percent(glance)};
 console.log(angle+'°',rest+' px',Object.entries(line).slice(2).map(([k,v])=>k+' '+v+'%').join(', '));
 if(rest<1200||squint<half||half<.25*rest||half>.74*rest||
   Math.max(closed,pain)>.004*rest||Math.abs(glance-rest)>.055*rest)errors.push(line);
}
assert.deepEqual(errors,[],'eye visibility at rest, glance and closure');
console.log('PASS · corneas and lids across seven viewing angles');
if(sweep){
 let worst=0,unexpected=0,n=0;
 for(const pitch of [-26,-15,0,15,26])for(const angle of [-90,-75,-45,-20,0,20,45,75,90]){
   const tilt=pitch*Math.PI/180;
   let last=visible(angle,0,0,0,tilt);
   const all=last;
   assert.ok(all>750,'missing eye at '+angle+' / '+pitch);
   for(let i=1;i<=8;i++){
     const px=visible(angle,i/8,0,0,tilt);
     unexpected=Math.max(unexpected,(px-last)/all);
     last=px;
   }
   const pain=visible(angle,1,1,0,tilt);
   const leak=Math.max(last,pain)/all;
   if(leak>.004)errors.push({angle,pitch,all,last,pain,leak});
   worst=Math.max(worst,leak);
   n++;
 }
 console.log('Lid sweep · '+n+' cameras, worst leak '+(100*worst).toFixed(3)+'%, reverse motion '+(100*unexpected).toFixed(3)+'%');
 assert.deepEqual(errors,[],'eye exposure from above or below');
 assert.ok(unexpected<.01,'iris should not reappear before reopening the eyelid');
}
