// Binding and paper live on the wrist rig. The lettering is aligned to the
// same pair of .102-radian folds used by art/starlit-post/reader.py.
import * as T from 'three';
import {ink} from './questionPage.js';
import {prop} from './postalArt.js';

const V=(...args)=>new T.Vector3(...args);
export function freshBook(art){
 const g=new T.Group(),cover=prop(art,'QuestionBook','sky');
 g.name='다음 여행자의 새 수첩';
 if(cover)g.add(cover);
 else{
   // Even without a downloaded model, the child can still read the player's page.
   const leaf=new T.BoxGeometry(.318,.046,.427),paint=new T.MeshLambertMaterial({color:0x336963});
   for(const s of [-1,1]){
     const page=new T.Mesh(leaf,paint);page.rotation.z=s*.102;
     page.position.set(.158*s,.008,0);g.add(page);
   }
 }
 return g;
}

export function readerBook(hand,art,post){
 const book=freshBook(art);
 book.position.set(.205,-.108,.445);book.rotation.x=-.56;hand.add(book);
 // The reader looks towards +Z. Their right page is on our left from
 // the deck, so both UV islands run from +X to -X.
 const coords=[],tex=[],faces=[];
 for(const [k,s] of [1,-1].entries()){
   const at=k*4;
   for(const [i,j] of [[0,0],[1,0],[1,1],[0,1]]){
     const p=V(.158*s+.148*(1-2*i),.0265,.198*(2*j-1));
     p.applyAxisAngle(V(0,0,1),s*.102);coords.push(p.x,p.y,p.z);
     tex.push((k+i)*.5,j);
   }
   faces.push(at,at+1,at+2,at,at+2,at+3);
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(coords,3));
 geometry.setAttribute('uv',new T.Float32BufferAttribute(tex,2));geometry.setIndex(faces);
 const canvas=Object.assign(document.createElement('canvas'),{width:1120,height:768});
 const ctx=canvas.getContext('2d'),texture=new T.CanvasTexture(canvas);
 texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=2;
 const pages=new T.Mesh(geometry,new T.MeshBasicMaterial({map:texture,toneMapped:false}));
 pages.name='내가 남긴 첫 물음';book.add(pages);
 const rose=prop(post,'SignalRose','sky');
 if(rose){
   rose.scale.multiplyScalar(.565);
   rose.rotation.set(-Math.PI/2,0,.102,'ZXY');
   rose.position.set(.148,.057,.049);book.add(rose);
 }
 const size=rose?.scale.x;
 let written,origin,photo;
 function write(entry){
   if(entry?.text===written&&entry?.print===photo&&entry?.at===origin&&written)return;
   written=ink(ctx,entry);photo=entry?.print;origin=entry?.at;
   if(rose){
     rose.scale.setScalar(size*(photo ? .27 : 1));
     if(photo)rose.position.set(.059,.038,-.052);
     else rose.position.set(.148,.057,.049);
   }else if(!photo){
     ctx.font='bold 152px Georgia,serif';ctx.fillStyle='#18726c';ctx.fillText('✦',280,302);
   }
   texture.needsUpdate=true;
   pages.userData.at=origin;pages.userData.postcard=photo?.id;
 }
 write();
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 const aim=V(),up=V(),normal=V(),axis=V(),eye=V();
 function view(camera,elapsed){
   // First see both leaves. In portrait move closer to the handwriting
   // after the print has registered. Keep the lower margin for captions.
   book.updateWorldMatrix(true,false);
   const a=camera.aspect,t=reduced.matches?0:T.MathUtils.smoothstep(elapsed,0,2.8);
   const tight=T.MathUtils.smoothstep(1.08-a,0,.56)*T.MathUtils.smoothstep(elapsed,.56,1.93);
   const narrow=reduced.matches?0:tight;
   aim.set(-.004-.151*narrow,.027,-.039).applyMatrix4(book.matrixWorld);
   up.set(0,0,1).transformDirection(book.matrixWorld);
   axis.set(-1,0,0).transformDirection(book.matrixWorld);
   normal.crossVectors(axis,up).normalize();
   const height=Math.max(.598,(.609-.243*narrow)/a);
   const d=height*.5*camera.projectionMatrix.elements[5]*(1.06-.055*t);
   eye.copy(aim).addScaledVector(normal,d).addScaledVector(axis,.034-.023*t).addScaledVector(up,-.046);
   camera.position.copy(eye);camera.up.copy(up);camera.lookAt(aim);
 }
 return {book,write,view};
}
