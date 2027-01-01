import {installCraft} from './planetCraft.js';
import {crags} from './crags.js';
import {highlands} from './highlands.js';
import {cataract} from './cataract.js';
import * as T from 'three';
import {V,noise,palette,pennant} from './paint.js';
import {grass,bridge,paved} from './ground.js';

export function landmarks(scene,blocks,art,kit){
 const {put,beam,finish}=palette(scene),rnd=noise(536),flags=[];
 const stone=0xe5cca2,cream=0xffe9bd,oak=0x925127,bark=0x63351c;
 const joinery=[],simple=new T.Group(),rails=palette(simple);scene.add(simple);
 function post(x,y,z,h,w=.16){
   if(h<=1){
     joinery.push(['RailPost',x,y-.062,z,0,w/.16,h+.055,w/.16]);
     rails.put('pole',oak,x,y+h/2-.06,z,w,h+.16,w);
   }else{
     put('pole',oak,x,y+h/2-.06,z,w,h+.16,w);
     for(const l of [.8,.89])put('pole',l===.89?bark:cream,x,y+h*l,z,w+.045,.053,w+.045);
   }
   return V(x,y+h,z);
 }
 function flag(x,y,z,h,w){
   post(x,y,z,h);
   joinery.push(['Finial',x,y+h,z]);
   flags.push(pennant(scene,x,y+h-.18,z,w));
   if(h>=3)blocks.push({x,z,w:.18,d:.18,h:y+h});
 }
 flag(-3.72,grass(-3.72,49),49,2.04,1.12);
 flag(5.67,grass(5.67,47.7),47.7,1.84,1.16);
 for(let i=0;i<6;i++){
   const z=84-i*5.1, x=-2.27+Math.sin((z-49)*.17)*1.15;
   if(paved(x,z))continue;
   flag(x,grass(x,z),z,1.65,.85);
 }
 // A low rail follows both shoulders except between the take-off pennants.
 for(const s of [-1,1]){
   let prev;
   for(let i=0;i<=6;i++){
    const x=s*(3.65+i*1.32),z=47.9+Math.sin(i*.9)*.54;
    const y=grass(x,z);
    const a=post(x,y,z,.93);
    if(prev)beam(0xc29155,prev,a,.06,.06,'pole');
    prev=a;
    blocks.push({x,z,w:1.2,d:.23,h:y+1});
   }
 }
 // Bridge top follows the collision spline. Each arch is an actual opening.
 for(let i=0;i<62;i++){
   const z=10.25+i*.5,y=bridge(z);
   put('box',i%2?0xd9bb91:stone,25,y-.14,z,4.73,.28,.5,-.127*Math.cos((z-10)/31*Math.PI));
 }
 for(let i=0;i<=4;i++){
   const z=10+i*7.75;
   put('box',0xb59a78,25,-.59,z,4.4,2*bridge(z)+.66,1.1);
   if(i===4)break;
   for(let j=0;j<19;j++){
    const u=(j+.5)/19*Math.PI;
    const t=z+3.875-3.45*Math.cos(u),y=bridge(t);
    put('box',j%2?0xb59c7e:0xc9b295,25,y-3.26+3.02*Math.sin(u),t,4.56,1.08,.61,u-Math.PI*.5);
   }
 }
 for(const x of [22.85,27.15]){
   let last;
   for(let i=0;i<=16;i++){
     const z=10+i*31/16,y=bridge(z),pt=post(x,y,z,.91,.19);
     if(last)beam(bark,last,pt,.1);
     last=pt;
     blocks.push({x,z,w:.15,d:1.94,h:y+.92});
   }
 }
 for(let i=0;i<2;i++)flag(27.15,bridge(13+i*25),13+i*25,2.86,1.62);
 // The quay planks end at x=20. Starting earlier produced two coplanar
 // board surfaces beside the blue doorway.
 for(let i=0;i<14;i++)put('box',i%2?0xb47646:0xbc8759,20.215+i*.43,1.39,3,.418,.22,4);
 for(const x of [20,22,24,25.7])for(const z of [1.15,4.85])post(x,1.5,z,.74);
 rails.finish(false);
 installCraft(scene,'coast',joinery,[simple],71);
 // Split limestone falls and the glacial arch.
 if(art)highlands(scene,art,kit);
 else crags(scene,put);
 // Arcaded stone channel from the northern plateau to the wooden mill trough.
 const points=[V(-39,18,-53),V(-46,17.7,-30),V(-43,17.1,-16),V(-36,16.4,-10),V(-31,15.9,-11),V(-25,15.4,-18),V(-21,14.7,-24),V(-15,14.4,-25),V(6,12.9,-20)];
 for(let i=1;i<points.length;i++){
   const p=points[i-1],q=points[i],n=Math.ceil(p.distanceTo(q)/6);
   beam(0xd1b28c,p,q,1.86,1.86);
   const axis=q.clone().sub(p).normalize(),side=V(-axis.z,0,axis.x);
   for(const s of [-1,1]){
    const edge=side.clone().multiplyScalar(.86);edge.y=1;
    beam(cream,p.clone().add(edge),q.clone().add(edge),.36,.36);
   }
   for(let j=0;j<=n;j++){
    const a=p.clone().lerp(q,j/n);
    if(j===n&&i<points.length-1)continue;
    put('box',stone,a.x,a.y*.5-1,a.z,1.65,a.y+1,1.65);
    put('box',cream,a.x,a.y-3.65,a.z,2.05,.4,2.05);
    put('box',0xa58b70,a.x,.74,a.z,2.4,1.76,2.4);
    put('box',stone,a.x,1.7,a.z,2.63,.33,2.63);
    for(let k=0;k<4;k++)put('box',0xb29f82,a.x,3+k*2.06,a.z,1.7,.095,1.7);
    for(let k=0;k<8;k++){
      const dx=rnd()*1.78-.89,l=.3+rnd()**2*3.8;
      put('bud',k%2?0x5a8832:0x94ac33,a.x+dx,a.y+.88-l*.43,a.z+.94,.38,l,.43);
    }
    if(j===n)continue;
    const b=p.clone().lerp(q,(j+1)/n);
    let prev;
    for(let m=0;m<=10;m++){
      const u=Math.PI*m/10;
      const pt=a.clone().lerp(b,.5-.5*Math.cos(u));pt.y+=Math.sin(u)*2.64-3.48;
      if(prev)beam(m%2?stone:0xd9be98,prev,pt,1.14,1.33);
      prev=pt;
    }
   }
 }
 art?.scatter(8,put);
 finish(false);
 const water=art?cataract(scene,art):simpleFalls(scene,rnd);
 function simpleFalls(scene,rnd){
 // Ribbons change brightness and speed independently as spray falls.
 const falls=new T.Group();scene.add(falls);
 const spray=palette(falls),jets=[];
 for(const x of [-13,1]){
   for(let j=0;j<32;j++){
    const ox=x+(rnd()-.5)*9,z=-36+rnd()*2.8;
    spray.put('box',[0xf6ffff,0x95e9f6,0xb9f4ff,0x67c9ea][j%4],ox,13.8,z,.6+rnd()*.8,29+rnd(),.6,-.07);
    for(let v=0;v<3;v++)jets.push([ox,z+rnd()*.8+1,rnd()*25,rnd()*9+11]);
    spray.put('crown',0xd9ffff,ox,1+rnd()*2.2,z+2,4,5,5);
   }
 }
 spray.finish(false);
 const streaks=new T.InstancedMesh(new T.BoxGeometry(.14,3,.1),new T.MeshBasicMaterial({color:0xeaffff}),jets.length);
 streaks.frustumCulled=false;scene.add(streaks);
 const matrix=new T.Matrix4();
 return t=>{
   jets.forEach(([x,z,k,s],i)=>{
    const y=27-(k+t*s)%26;
    streaks.setMatrixAt(i,matrix.makeTranslation(x,y,z+(17-y)*.07));
   });
   streaks.instanceMatrix.needsUpdate=true;
 };
 }
 // Small white swifts circling over the water, hinged wings.
 const birds=[],feather=new T.MeshBasicMaterial({color:0xfff8df,side:T.DoubleSide});
 for(let i=0;i<9;i++){
   const bird=new T.Group();
   for(const sign of [-1,1]){
    const g=new T.BufferGeometry().setFromPoints([V(0,0,.22),V(.69*sign,.03,-.22),V(.15*sign,.05,-.08),V(0,0,-.32)]);
    g.setIndex([0,1,2,0,2,3]);
    bird.add(new T.Mesh(g,feather));
   }
   scene.add(bird);birds.push(bird);
 }
 return t=>{
   for(const fn of flags)fn(t);
   water?.(t);
   birds.forEach((b,i)=>{
     const a=t*.21+i*.61,r=12+i*1.4;
     b.position.set(Math.sin(a)*r,10+i*.74+Math.sin(a*4),16+Math.cos(a)*r*.6);
     b.rotation.y=a+Math.PI*.5;
     b.children[0].rotation.z=-(b.children[1].rotation.z=.16+.49*Math.sin(7*t+i));
   });
 };
}
