import * as T from 'three';
import {stations,lamps as route} from './fogHarbor.js';
import {ground} from './ground.js';

const {oldOven,earWell,fogArch,fishPost,moonPost}=stations;
const {sin,cos,PI}=Math;
const slate=0x394454,stone=0xbfb39a,cream=0xffe3ae,edge=0x887970,deep=0x103e49,
 teal=0x167376,jade=0x59c6ab,brass=0xc17b37,gold=0xffc451,coal=0x2a2330,
 rust=0xa63e2d,brick=0xcb6037,moss=0x618343,leaf=0x94b947;

// Bake the masonry into one vertex-colour batch per clearing. Only the
// bronze listening head and the luminous pieces need their own transforms.
function workshop(){
 const shapes={
   box:new T.BoxGeometry(),drum:new T.CylinderGeometry(.5,.5,1,12),
   roof:new T.CylinderGeometry(.23,.5,1,8),bell:new T.CylinderGeometry(.32,.5,1,12),
   ball:new T.SphereGeometry(.5,10,7),gem:new T.OctahedronGeometry(.5),
   ring:new T.TorusGeometry(.45,.045,5,24),
   arc:new T.TorusGeometry(.42,.086,6,20,PI)
 };
 const colors=[],xyz=[],normals=[],d=new T.Object3D(),n=new T.Matrix3(),vec=new T.Vector3(),c=new T.Color();
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 function put(kind,color,x,y,z,w,h,b,ax=0,ay=0,az=0){
   const geo=shapes[kind],{position,normal}=geo.attributes;
   d.position.set(x,y,z);d.rotation.set(ax,ay,az,'YXZ');d.scale.set(w,h,b);d.updateMatrix();
   n.getNormalMatrix(d.matrix);c.setHex(color);
   for(let i=0;i<(geo.index?.count??position.count);i++){
     const j=geo.index?geo.index.getX(i):i;
     vec.fromBufferAttribute(position,j).applyMatrix4(d.matrix);
     xyz.push(vec.x,vec.y,vec.z);
     vec.fromBufferAttribute(normal,j).applyNormalMatrix(n);
     normals.push(vec.x,vec.y,vec.z);colors.push(c.r,c.g,c.b);
   }
 }
 function finish(parent,name,at){
   const geo=new T.BufferGeometry();
   for(const [key,list] of [['position',xyz],['normal',normals],['color',colors]]){
     geo.setAttribute(key,new T.Float32BufferAttribute(list,3));list.length=0;
   }
   const mesh=new T.Mesh(geo,mat);mesh.name=name;mesh.receiveShadow=true;
   if(at)mesh.position.set(at.x,at.y,at.z);
   parent.add(mesh);return mesh;
 }
 return {put,finish,dispose(){for(const g of Object.values(shapes))g.dispose()}};
}

function kiln(root,{put,finish}){
 put('drum',edge,0,-.49,0,2.68,1.56,2.3);
 for(let i=0;i<12;i++){
   const a=i*PI/6;
   put('box',i%2?stone:edge,1.24*sin(a),-.34,1.068*cos(a),.57,1.24,.155,0,a);
 }
 put('drum',slate,0,.33,0,2.72,.14,2.34);
 put('ball',rust,0,.73,0,2.35,2.44,1.94);
 put('roof',brick,0,1.64,0,1.6,.63,1.34);
 put('box',rust,-.54,1.97,-.24,.46,1.27,.49);
 for(const y of [2.34,2.59])put('box',cream,-.54,y,-.24,.61,.1,.62);
 put('roof',slate,-.54,2.74,-.24,.81,.29,.81);
 put('box',coal,0,.73,.978,1.24,.65,.08);
 put('ball',coal,0,1.01,.98,1.24,1.1,.12);
 for(let i=0;i<11;i++){
   const a=(i+.5)*PI/11;
   put('box',i===5?cream:i%2?brick:0xe4824f,.747*cos(a),1+.668*sin(a),.947,.3,.187,.35,0,0,a);
 }
 for(const s of [-1,1]){
   for(let j=0;j<3;j++)put('box',j%2?brick:rust,.753*s,.5+j*.2,.95,.32,.191,.37);
   put('drum',brass,s*.957,.825,.59,.11,1,.11);
   put('gem',gold,s*.957,1.42,.59,.22,.32,.22);
 }
 put('box',edge,0,.421,1,2.34,.13,.79);
 put('box',brass,0,.502,1.17,1.22,.05,.48);
 put('arc',gold,0,.843,1.12,.89,.87,.42);
 put('box',gold,0,.84,1.12,.89,.063,.058);
 for(let i=0;i<3;i++)put('box',brass,(i-1)*.173,.984,1.13,.046,.16,.046,0,0,-.38);
 for(let j=0;j<9;j++)put('gem',j%2?moss:leaf,.25+j*.111,1.86-.064*j,.22,.29,.24,.42,0,0,j);
 finish(root,'MoonKiln',oldOven);
}

function well(root,{put,finish}){
 put('drum',slate,0,-.13,0,2.5,.94,2.5);
 put('drum',teal,0,.47,0,2.29,.44,2.29);
 for(let i=0;i<14;i++){
   const a=i*PI/7,x=.966*sin(a),z=.966*cos(a);
   put('box',i%2?stone:cream,x,.78,z,.437,.28,.413,0,a);
   put('gem',gold,x*1.19,.487,z*1.19,.123,.235,.085,0,a);
 }
 put('drum',deep,0,.775,0,1.6,.05,1.6);
 put('ring',gold,0,.824,0,1.36,1.36,.85,PI/2);
 put('drum',brass,0,.99,0,.36,.446,.36);
 put('roof',teal,0,1.16,0,.83,.25,.83);
 finish(root,'ListeningWell',earWell);
 // Flared mouth and opposing tail fins make the rotation readable from shore.
 put('ball',teal,0,0,0,1.47,.88,.76);
 put('bell',brass,.61,0,0,.66,.41,.66,0,0,PI/2);
 put('drum',deep,.822,0,0,.49,.018,.49,0,0,PI/2);
 for(const s of [-1,1]){
   put('gem',jade,-.812,.19*s,0,.87,.46,.39,0,0,-s*.55);
   put('gem',brass,-.09,-.166,.373*s,.61,.28,.17,.5*s,.1,.34);
   put('ball',gold,.346,.13,.32*s,.16,.16,.08);
   put('ball',coal,.372,.13,.352*s,.079,.079,.029);
   for(let i=0;i<3;i++)put('gem',jade,-.41+i*.147,.012,.345*s,.14,.364,.062);
 }
 put('gem',gold,-.116,.419,0,.72,.39,.16,0,0,-.13);
 const head=finish(root,'ListeningFish',earWell);
 head.position.y+=1.63;return head;
}

function pillar(at,fish,put){
 const x=at.x-fogArch.x,y=at.y-fogArch.y,s=fish?1:-1;
 const block=(c,h,w,d,b)=>put('box',c,x,y+h,0,w,d,b);
 block(edge,-.26,1.62,1.2,1.59);block(stone,.4,1.68,.22,1.66);
 block(slate,.59,1.35,.21,1.33);block(gold,.695,1.29,.061,1.28);
 for(let j=0;j<5;j++)block(j%2?stone:0xd3c3a4,.98+j*.55,1.2,.54,1.18);
 block(deep,2.026,.96,2.52,1.23);
 for(const k of [-1,1])put('box',brass,x+k*.477,y+2,.623,.044,2.42,.052);
 block(teal,3.5,1.46,.29,1.4);block(brass,3.702,1.55,.121,1.5);
 block(stone,3.895,1.65,.297,1.61);
 put('ring',gold,x,y+2.66,.646,.967,.967,.41);
 if(fish){
   put('gem',jade,x+.091,y+2.66,.688,.53,.3,.12);
   put('gem',gold,x-.19,y+2.66,.696,.219,.38,.09);
   put('ball',coal,x+.193,y+2.7,.738,.066,.068,.045);
 }else{
   put('arc',gold,x,y+2.54,.7,.641,.618,.452);
   put('box',cream,x,y+2.54,.7,.62,.05,.06);
 }
 put('box',brass,x,y+2.144,.82,.08,.09,.43);
 put('drum',gold,x,y+1.963,1.02,.056,.33,.056);
 put('bell',brass,x,y+1.628,1.02,.58,.519,.58);
 put('drum',gold,x,y+1.382,1.02,.63,.069,.63);
 put('ball',gold,x,y+1.29,1.02,.17,.17,.17);
 put('drum',rust,x,y+1.062,1.02,.06,.42,.06);
 put('gem',rust,x,y+.815,1.02,.149,.33,.16);
 for(let i=0;i<(fish?4:2);i++){
   const a=.118+i*.239;
   put('box',i%2?stone:cream,x+s*2.74*(1-cos(a)),y+4+2.28*sin(a),0,.944,.51,1.08,0,0,-s*a);
   put('box',teal,x+s*(2.74-2.55*cos(a)),y+4+2.19*sin(a),.559,.12,.49,.058,0,0,-s*a);
 }
 for(let j=0;j<8;j++){
   put('ball',j%2?moss:leaf,x-.66*s,y+4-j*.139,.66,.37,.28,.32);
   put('gem',leaf,x-.66*s+.186*sin(j*2),y+3.95-j*.139,.76,.19,.49,.16,0,0,sin(j*2));
 }
}

function stones(root,{put,finish}){
 pillar(fishPost,true,put);pillar(moonPost,false,put);
 // Set each worn paving stone on the slope instead of cutting through it.
 for(let j=-3;j<=3;j++){
   const x=j*.577,y=ground(fogArch.x+x,fogArch.z)-fogArch.y;
   put('box',deep,x,y-.135,0,.566,.438,1.43);
   for(const dz of [-.65,.65])put('box',brass,x,y+.094,dz,.566,.03,.054);
   put('gem',gold,x,y+.105,0,.379,.071,.74);
   if(j%2===0)put('arc',jade,x,y+.122,.31,.32,.23,.21,PI/2);
 }
 finish(root,'FogGate',fogArch);
 // A fork from the pine chime and two broken paths to the water.
 const joins=[[-14,54,-21,58],[-22,58,-28,56],[-28,54,-25,46],[-22,57,-24,46]];
 for(const [x,z,X,Z] of joins){
   const n=Math.ceil(Math.hypot(X-x,Z-z)/1.34);
   for(let i=0;i<n;i++){
     const f=i/n,u=x+(X-x)*f+.15*sin(i*3),v=z+(Z-z)*f;
     const y=ground(u,v);
     put('ball',i%2?stone:edge,u,y-.06,v,.85,.29,.69,0,i);
     put('ball',moss,u+.326,y-.04,v,.43,.215,.46);
     if(i%3===1){
       const a=u-.41,b=v+.423,h=ground(a,b);
       put('box',slate,a,h+.123,b,.29,.624,.288,0,.4);
       put('drum',brass,a,h+.375,b,.41,.072,.41);
       put('drum',gold,a,h+.477,b,.265,.16,.265);
       put('roof',teal,a,h+.658,b,.57,.234,.57);
       put('gem',jade,a,h+.799,b,.11,.19,.11);
     }
   }
 }
 for(let i=0;i<12;i++){
   const x=-25+(i%2?1:-1)*(3.81+.576*sin(i)),z=42+i*.383;
   put('box',i%3?stone:edge,x,ground(x,z)+.07,z,.72,.55,.69,.19,i,.287);
 }
 finish(root,'OldPostRoad');
}

export function fogHarborView(parent,state){
 const root=new T.Group(),shop=workshop();
 root.name='FogHarbor';parent.add(root);
 kiln(root,shop);
 const fish=well(root,shop);
 stones(root,shop);
 const {put}=shop;
 put('bell',deep,0,.092,0,.79,.17,.79,PI);
 put('drum',brass,0,.189,0,.735,.068,.735);
 for(let i=0;i<6;i++){
   const a=PI*i/3;
   put('box',rust,.221*cos(a),.463,.221*sin(a),.038,.551,.038);
 }
 put('roof',teal,0,.794,0,.69,.22,.69);
 put('gem',gold,0,.973,0,.132,.227,.132);
 const lamp=shop.finish(parent,'LakeLamp');
 const lamps=new T.InstancedMesh(lamp.geometry,lamp.material,route.length);
 parent.remove(lamp);parent.add(lamps);lamps.name='HomecomingLights';
 lamps.frustumCulled=false;
 shop.dispose();
 let turn=state.well?PI/2:PI,previous=0;
 const jewel=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial(),96);
 jewel.name='FogSignals';jewel.frustumCulled=false;parent.add(jewel);
 const matrix=new T.Object3D(),color=new T.Color();
 let count=0;
 function spark(x,y,z,w,h,c){
   matrix.position.set(x,y,z);matrix.scale.set(w,h,w);matrix.updateMatrix();
   jewel.setMatrixAt(count,matrix.matrix);jewel.setColorAt(count++,color.setHex(c));
 }
 const fire=0xffdb65,pearl=0xfff5bf,blue=0x72ffe7;
 return (clock,p,still,low,show)=>{
   const t=still?0:clock;
   root.visible=show&&Math.hypot(p.x+25,p.z-51)<(low?43:59);
   jewel.visible=show&&(root.visible||state.lit);
   lamps.visible=show&&state.lit;
   if(!jewel.visible)return;
   count=0;
   if(root.visible){
     const target=state.well?PI/2:PI;
     turn=still?target:turn+(target-turn)*(1-Math.exp(-6*Math.max(0,clock-previous)));
     previous=clock;
     fish.rotation.y=turn;
     for(const site of [oldOven,earWell]){
       const found=site===oldOven?state.oven:state.well;
       const y=site.y+(site===oldOven?2.53:2.46);
       spark(site.x,y+.13*sin(2*t),site.z,.116,.251,found?blue:fire);
       for(let i=0;i<(low?4:9);i++){
         const a=i*2.39+t*.92;
         spark(site.x+1.62*cos(a),site.y+1.5+.77*sin(2*a+i),site.z+1.62*sin(a),.033,.05,found?blue:pearl);
       }
     }
     for(let j=0;j<3;j++){
       const site=j===2?moonPost:fishPost;
       spark(site.x+(j===2?0:j?.18:-.18),site.y+3.5,site.z+.76,.129,.139,j<state.beats?blue:0x916435);
     }
     if(state.lit){
       spark(-25,5.58+.17*sin(t*2),44,.435,.96,fire);
       const n=low?16:32;
       for(let i=0;i<n;i++){
         const f=(i/n+t*.215)%1,a=2*PI*f+i*2.23;
         spark(-25+1.61*cos(a),1.24+f*12,44+1.05*sin(a),.035,.134,i%3?blue:pearl);
       }
     }
   }
   if(state.lit){
     // The lights run across the lake to the fisher's end of the quay.
     for(let i=0;i<route.length;i++){
       const {x,z}=route[i],y=.057+.048*sin(t*2+i);
       matrix.position.set(x,y,z);matrix.rotation.set(.06*sin(t+i),i,.04*cos(t+i));matrix.scale.setScalar(1);
       matrix.updateMatrix();lamps.setMatrixAt(i,matrix.matrix);
       matrix.rotation.set(0,0,0);
       spark(x,y+.462,z,.288,.433,fire);
       spark(x,y+.456,z,.31,.199,pearl);
       if(state.home)spark(x+.54,y+.514+.111*cos(t+i),z,.157,.288,blue);
     }
     lamps.instanceMatrix.needsUpdate=true;
   }
   jewel.count=count;
   jewel.instanceMatrix.needsUpdate=true;
   if(count)jewel.instanceColor.needsUpdate=true;
 };
}
