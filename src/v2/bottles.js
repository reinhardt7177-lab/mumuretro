// One fixed place for each learning orb. The cabinet remains on board
// after the animation, including when we return from the coral-sailed ship.
import * as T from 'three';
import {gates} from '../core/Journey.js';
import {inMetres,lensDistance} from './coastDetail.js';
import {prop} from './postalArt.js';
import {canReceive,relayStrength} from './returnLetter.js';

const V=(...a)=>new T.Vector3(...a),two=Math.PI*2;
const locations=gates.map((g,i)=>V((i%3-1)*.849,i<3?.9:0,.382));
function address(){
 const canvas=Object.assign(document.createElement('canvas'),{width:920,height:510});
 const c=canvas.getContext('2d');
 c.textAlign='center';c.textBaseline='middle';
 c.font='bold 41px "Malgun Gothic", sans-serif';c.fillStyle='#93532c';c.fillText('받는 이',460,92);
 c.strokeStyle='#ab7541';c.lineWidth=3;c.beginPath();c.moveTo(170,146);c.lineTo(750,146);c.stroke();
 c.fillStyle='#133d45';c.font='bold 78px Batang, "Malgun Gothic", serif';
 c.fillText('먼저 걷는 이에게',460,251,820);
 // Twenty-seven little steps across the beach. No extra typeface needed.
 c.fillStyle='#947036';
 for(let i=0;i<27;i++){
   const x=70+i*26.1,y=414+21*Math.sin(i*.31)+(i%2?12:-12);
   c.beginPath();c.ellipse(x,y,7,4,.22*Math.cos(i*.31),0,two);c.fill();
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=2;
 const words=new T.Mesh(new T.PlaneGeometry(.974,.54),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
 words.name='먼저 걷는 이에게';words.position.set(0,.294,.038);words.renderOrder=4;
 return words;
}
export function bottles(hull,kit,onTap){
 const rack=new T.Group();rack.name='물음 여섯';rack.position.set(5.123,1.338,-.194);rack.rotation.y=-Math.PI/2;
 hull.add(rack);
 const far=prop(kit,'FarCabinet','sky'),detail=new T.Group();
 rack.add(detail);if(far){rack.add(far);far.visible=false}
 const fitted=kit?.has('LetterCabinet');
 if(fitted){
   detail.add(prop(kit,'LetterCabinet','sky'),prop(kit,'SixEngravings','sky'));
 }else{
   const back=new T.Mesh(new T.BoxGeometry(2.761,1.905,.39),new T.MeshLambertMaterial({color:0x204950}));
   back.position.set(0,.769,-.119);rack.add(back);
   const ledge=new T.Mesh(new T.BoxGeometry(2.82,.089,.81),new T.MeshLambertMaterial({color:0xae6737}));
   ledge.position.set(0,-.048,.195);const above=ledge.clone();above.position.y+=.9;rack.add(ledge,above);
 }
 const dummy=new T.Object3D();
 function all(id,mat,fallback){
   const geo=inMetres(kit?.get(id))??fallback;
   if(!geo)return null;
   const m=new T.InstancedMesh(geo,mat??new T.MeshLambertMaterial({vertexColors:true,emissive:0x211b1c}),6);
   m.name=id;
   for(let i=0;i<6;i++){dummy.position.copy(locations[i]);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix)}
   m.computeBoundingSphere();detail.add(m);return m;
 }
 const glass=all('SeaBottle',new T.MeshLambertMaterial({color:0x9eeafa,emissive:0x2a555e,transparent:true,opacity:.21,depthWrite:false}),
   fitted?null:new T.CylinderGeometry(.174,.221,.522,12).translate(0,.301,0));
 glass.renderOrder=2;
 all('VialMount');
 const gold=all('WingStopper'),frost=all('ChilledStopper');
 const sphere=new T.SphereGeometry(.138,18,12);
 const orbs=gates.map(({id,color},i)=>{
   const m=new T.Mesh(sphere,new T.MeshLambertMaterial({color,emissive:color,emissiveIntensity:.51}));
   m.name='구슬 · '+id;m.position.copy(locations[i]);m.position.y+=.323;
   rack.add(m);return m;
 });
 const ring=new T.Mesh(new T.TorusGeometry(.256,.012,5,38),new T.MeshBasicMaterial({color:0xffed8e}));
 rack.add(ring);
 const boat=prop(kit,'PoppyBoat','sky')??new T.Mesh(new T.ConeGeometry(.3,.31,4),new T.MeshLambertMaterial({color:0xff8042}));
 const card=prop(kit,'SecondPost','sky')??new T.Mesh(new T.BoxGeometry(1,.6,.047).translate(0,.3,0),new T.MeshBasicMaterial({color:0xffebbb}));
 // Warm light from the glowing cabinet is local to the paper. Adding a
 // point light here would rebuild the materials for the entire vessel.
 if(fitted){
   const lit=boat.material.clone();
   lit.onBeforeCompile=shader=>{
     shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
       '#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*.525;');
   };
   boat.material=card.material=lit;
 }
 const stand=boat.scale.x;
 const letter=new T.Group();letter.name='산호색 종이배';letter.add(boat);rack.add(letter);
 const paper=new T.Group();paper.add(card);rack.add(paper);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let since=0,slip=null,ink,returning=false;
 // The empty shelf seen from the stern is one mesh. As soon as the
 // traveller has earned an orb, its exact colour and seal must be visible.
 function focus(camera){
   if(!far)return;
   const d=camera.position.distanceTo(rack.position)*lensDistance(camera);
   far.visible=!returning&&d>(far.visible?9.22:10.32);
   detail.visible=!far.visible;
 }
 function enter(s){
   returning=!!s;
   if(far)far.visible=false;
   detail.visible=true;
   if(gold)gold.count=frost.count=0;
   orbs.forEach((m,i)=>{
     const id=gates[i].id;m.visible=!!s?.cleared.includes(id);
     if(!m.visible||!gold)return;
     const cap=s.purified?.has(id)?gold:frost;
     dummy.position.copy(locations[i]);dummy.updateMatrix();
     cap.setMatrixAt(cap.count++,dummy.matrix);
   });
   if(gold)for(const m of [gold,frost]){
     m.instanceMatrix.needsUpdate=true;m.visible=m.count>0;
   }
   letter.visible=canReceive(s);home();
 }
 let flutter=false,struck=-1;
 // One small pulse in each glass follows the order of the cabinet, even
 // for travellers who collected the six orbs in a different order.
 function sixWinds(t,quiet){
   if((quiet||t>=1.435)&&!flutter)return;
   flutter=!quiet&&t<1.435;
   const all=gold?.count===6;
   for(let i=0;i<orbs.length;i++){
     const m=orbs[i],a=relayStrength(t,i,quiet);
     m.scale.setScalar(1+.19*a);
     m.position.y=locations[i].y+.323+.05*a;
     m.material.emissiveIntensity=.51+1.42*a;
     if(all){
       dummy.position.copy(locations[i]);dummy.position.y+=.059*a;
       dummy.rotation.y=.32*(i%2?1:-1)*a;dummy.updateMatrix();
       gold.setMatrixAt(i,dummy.matrix);
     }
   }
   dummy.rotation.y=0;
   if(all)gold.instanceMatrix.needsUpdate=true;
 }
 function home(){
   sixWinds(0,true);
   slip=null;paper.visible=ring.visible=false;
   letter.position.set(0,-.284,.732);letter.rotation.set(.077,.211,-.081);
   boat.scale.setScalar(stand*.579);
 }
 const v=V(),aim=V(),eye=V();
 let top=1,free=1,view='';
 function read(item,t,c){
   const changed=slip!==item;
   if(changed&&slip?.intro)sixWinds(0,true);
   if(changed){
     slip=item;since=t;struck=-1;
     const i=gates.findIndex(g=>g.id===item.gate);
     ring.visible=i>=0;
     if(i>=0){ring.position.copy(orbs[i].position);ring.position.z=.419}
     paper.visible=!!item.final;
     if(paper.visible&&!ink){ink=address();paper.add(ink)}
   }
   const size=innerWidth+'x'+innerHeight;
   if(changed||size!==view){
     view=size;
     const box=document.getElementById('chat').getBoundingClientRect();
     free=box.left>innerWidth*.48?box.left/innerWidth:1;
     top=free<1?1:T.MathUtils.clamp(box.top/innerHeight,.14,.94);
   }
   const w=c.aspect,quiet=reduced.matches,k=quiet?1:T.MathUtils.smoothstep(t-since,0,.615);
   // Keep the current subject inside the part of the canvas above the text.
   const short=top<.634,first=top>.38?.067:.024;
   const focused=ring.visible&&(short||w<.88);
   const focus=focused?ring.position:null;
   let width=focused?1.37:3.047,height=focused?1.078:2.176;
   if(item.letter){
     const final=item.final;
     const elapsed=t-since;
     if(item.intro){
       sixWinds(elapsed,quiet);
       const i=Math.min(5,Math.floor((elapsed-.172)/.179));
       // An interrupted frame must not play missed taps on top of one another.
       if(i>struck){struck=i;if(i>=0)onTap?.(i)}
     }
     const raise=item.intro&&!quiet?T.MathUtils.smoothstep(elapsed,.61,1.62):1;
     letter.position.set(final?-.61*k:0,-.284+.768*raise,.732+.44*raise);
     letter.rotation.set(.071,.174+(quiet?0:.094*Math.sin(t*1.63)),quiet?0:.057*Math.cos(t*1.92));
     boat.scale.setScalar(stand*(.579+raise*(final?.39:.669)));
     paper.position.set(.324,.481,1.166);
     paper.rotation.set(-.08,-.027,.046);
     paper.scale.setScalar(.689+.371*k);
     const wide=item.intro&&!quiet?1-T.MathUtils.smoothstep(elapsed,.864,1.823):0;
     width=final?2.413:1.78+1.32*wide;height=1.061+1.48*wide;
     aim.set(0,.845-.143*wide,1.162-.367*wide);
   }else if(focused)aim.set(focus.x,focus.y+.047,.498);
   else aim.set(0,.929,.428);
   if(ring.visible)ring.scale.setScalar(quiet?1:1+.039*Math.sin(t*4.29));
   const available=Math.max(.17,top-first);
   const frame=Math.max(height/available,width/(w*free));
   const d=frame*.5*c.projectionMatrix.elements[5];
   v.copy(aim);v.y-=frame*(.5-(first+top)*.5);v.x+=frame*w*(1-free)*.5;
   eye.copy(v);eye.z+=d;eye.y+=Math.min(d*.065,.204);
   rack.updateWorldMatrix(true,false);
   c.position.copy(eye.applyMatrix4(rack.matrixWorld));c.up.set(0,1,0);c.lookAt(v.applyMatrix4(rack.matrixWorld));
 }
 enter(null);
 return {root:rack,enter,home,read,focus};
}
