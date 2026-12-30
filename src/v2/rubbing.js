// Two boots, two dates. The pencil reveals triangles in bands from the toe
// to the heel. Its progress is transient. Only the second print is saved.
import * as T from 'three';
import {prop,postLight} from './postalArt.js';
import {waxLeaf} from './layers.js';

const request='옆에 네 발도 한번 꾹 찍어 줄래? 그럼 서로 다른 날에 와도 나란히 걸을 수 있잖아.';
const fold=['그대로 접어 두기','close'];
export const imprintNote='“어느 것이 먼저 쌓였는가?”\n여섯째 종이를 문질렀더니 앞사람의 장화 자국이 나타났다. 뒤꿈치 한쪽이 닳았다.\n‘'+request+'’\n옆에 찍은 내 뒤꿈치에는 작은 별이 있다.';
export function leafText(state){
 if(state==='stamp')return {text:'꾹. 내 뒤꿈치에는 별 하나.\n눈 위에선 한참 떨어져 있던 두 발이 종이 위에서 나란히 섰다.',choices:[['종이를 접어 두기','close']]};
 if(state==='again')return {text:imprintNote,choices:[['종이를 접어 두기','close']]};
 if(state==='rub')return {text:'뒤꿈치 한쪽이 닳은 장화 자국. 그 가장자리에 작은 글씨가 나타났다.\n“'+request+'”',choices:[['옆에 내 발도 찍기','stampFoot'],fold]};
 return {text:'“어느 것이 먼저 쌓였는가?”\n여섯째 물음 아래도 지운 자국이 있다. 종이 밑에 무언가 오돌토돌하다.',choices:[['연필을 눕혀 문지르기','rub'],fold]};
}
function byDepth(geometry){
 // Keep the library geometry and its index unmodified. Share the attributes.
 const result=new T.BufferGeometry(),pos=geometry.attributes.position;
 for(const [key,attribute] of Object.entries(geometry.attributes))result.setAttribute(key,attribute);
 const faces=[];
 for(let i=0;i<geometry.index.count;i+=3){
   const a=geometry.index.getX(i),b=geometry.index.getX(i+1),c=geometry.index.getX(i+2);
   faces.push({a,b,c,z:pos.getZ(a)+pos.getZ(b)+pos.getZ(c)});
 }
 faces.sort((a,b)=>a.z-b.z);
 result.setIndex(faces.flatMap(({a,b,c})=>[a,b,c]));
 result.computeBoundingSphere();
 const depth=faces.map(q=>q.z/(4096*3));
 let last=0;
 return {geometry:result,reveal(progress){
   const stop=-.305+progress*.64;
   while(last&&depth[last-1]>stop)last--;
   while(last<depth.length&&depth[last]<=stop)last++;
   result.setDrawRange(0,last*3);
 }};
}
// A missing art library never blocks an observation.
function reserve(w,h,color){
 const mesh=new T.Mesh(new T.BoxGeometry(w,.015,h),new T.MeshLambertMaterial({color}));
 return mesh;
}
export function rubbing(root,hill){
 const pad=new T.Group();pad.name='돌 왼쪽 여섯째 종이';pad.position.copy(waxLeaf);
 root.add(pad);pad.visible=false;
 let paper,old,mine,lead,slice,star,kit,loaded;
 const place=()=>{
   if(!star){star=postLight();pad.add(star)}
   const page=prop(kit,'TracingLeaf','sky'),first=prop(kit,'RubbedHeel'),now=prop(kit,'NewHeel'),tip=prop(kit,'Graphite','sky');
   if(!page||!first||!now||!tip){
     if(paper)return;
     paper=reserve(1.07,.8,0xffe0ac);paper.position.y=.06;
     old=reserve(.158,.324,0x654e59);old.position.set(-.23,.074,0);mine=reserve(.14,.29,0x277578);mine.position.set(.23,.074,.025);
     lead=reserve(.39,.052,0xe15332);
   }else{
     for(const obj of [paper,old,mine,lead])if(obj){
       obj.removeFromParent();obj.geometry.dispose();obj.material.dispose();
     }
     paper=page;old=first;mine=now;lead=tip;
     slice=byDepth(first.geometry);old.geometry=slice.geometry;
   }
   pad.add(paper,old,mine,lead);
   loaded=true;
 };
 return {
   dress(parts){if(kit||!parts)return;kit=parts;if(loaded)place()},
   update(t,display,speaker,camera,quiet){
     pad.visible=display&&hill.paperReady;
     if(!pad.visible)return;
     if(!loaded)place();
     const viewing=speaker?.id==='rubbing',active=viewing&&speaker.step==='rub',over=hill.imprint;
     const u=active&&!quiet?T.MathUtils.clamp((t-speaker.start)/1.62,0,1):1;
     old.visible=over||active;
     if(old.visible)slice?.reveal(u);
     mine.visible=over;
     star.visible=!viewing&&!over;
     if(star.visible){
       star.position.set(-.36,.264,.47);star.quaternion.copy(camera.quaternion);
       star.scale.setScalar(quiet?.594:.694+.154*Math.sin(3.4*t));
     }
     lead.visible=!over;
     if(lead.visible){
       const skip=quiet||!active||u>=1;
       const angle=u*10*Math.PI;
       lead.rotation.y=skip?-.09:Math.sin(angle)*.21;
       if(skip)lead.position.set(-.264,.088,-.377);
       else lead.position.set(-.252-.149*Math.cos(angle),.08,-.306+u*.64);
     }
   }
 };
}
