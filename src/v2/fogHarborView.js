import * as T from 'three';
import {stations} from './fogHarbor.js';
import {harborLights} from './fogLanterns.js';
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
 const ab=new T.Vector3(),ac=new T.Vector3();
 function face(a,b,d,color){
   vec.fromArray(a);
   ab.fromArray(b).sub(vec);ac.fromArray(d).sub(vec);ab.cross(ac).normalize();
   c.setHex(color);xyz.push(...a,...b,...d);
   for(let i=0;i<3;i++){normals.push(ab.x,ab.y,ab.z);colors.push(c.r,c.g,c.b)}
 }
 return {put,face,finish,dispose(){for(const g of Object.values(shapes))g.dispose()}};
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
 for(const k of [-1,1]){
   put('box',brass,x+k*.477,y+2,.623,.044,2.42,.052);
   put('box',teal,x+k*.56,y+2,.597,.087,2.46,.035);
   for(let i=0;i<6;i++){
     const h=y+.964+.414*i;
     put('gem',gold,x+k*.553,h,.625,.076,.142,.036);
     put('gem',brass,x+k*.48,h,.652,.062,.06,.041);
   }
   for(const h of [.821,3.183]){
     put('box',brass,x+k*.36,y+h,.643,.232,.049,.046);
     put('gem',gold,x+k*.423,y+h,.671,.131,.149,.042);
   }
 }
 block(teal,.25,1.641,.079,1.608);block(brass,.291,1.662,.027,1.632);
 for(let j=-3;j<=3;j++)put('gem',jade,x+.203*j,y+.114,.809,.125,.191,.068);
 block(teal,3.5,1.46,.29,1.4);block(brass,3.702,1.55,.121,1.5);
 block(stone,3.895,1.65,.297,1.61);
 put('ring',gold,x,y+2.66,.646,.967,.967,.41);
 put('ring',brass,x,y+2.66,.648,.793,.793,.24);
 for(let i=0;i<12;i++){
   const a=i*PI/6;
   put('gem',i%3?brass:cream,x+.435*cos(a),y+2.66+.435*sin(a),.679,.095,.061,.053,0,0,a);
 }
 if(fish){
   put('gem',jade,x+.091,y+2.66,.688,.53,.3,.12);
   put('gem',gold,x-.19,y+2.66,.696,.219,.38,.09);
 put('gem',teal,x+.04,y+2.8,.695,.19,.121,.048,0,0,-.53);
 put('gem',gold,x+.07,y+2.621,.754,.141,.083,.049,0,0,.28);
   put('ball',coal,x+.193,y+2.7,.738,.066,.068,.045);
 }else{
   put('arc',gold,x,y+2.54,.7,.641,.618,.452);
   put('box',cream,x,y+2.54,.7,.62,.05,.06);
 put('gem',jade,x,y+2.657,.722,.088,.139,.064);
 }
 put('box',brass,x,y+2.144,.82,.08,.09,.43);
 put('drum',gold,x,y+1.963,1.02,.056,.33,.056);
 put('bell',brass,x,y+1.628,1.02,.58,.519,.58);
 for(const [h,width,height,c] of [[1.35,.66,.045,brass],[1.39,.65,.046,gold],
   [1.446,.586,.063,teal],[1.49,.573,.032,gold],[1.777,.46,.029,gold],
   [1.844,.436,.061,deep],[1.885,.436,.037,gold],[1.934,.246,.076,brass]]){
   put('drum',c,x,y+h,1.02,width,height,width);
 }
 for(let j=0;j<10;j++){
   const a=j*PI/5;
   put('gem',gold,x+.249*sin(a),y+1.633,1.02+.249*cos(a),.118,.208,.063,-.18,a);
   put('gem',teal,x+.273*sin(a),y+1.633,1.02+.273*cos(a),.066,.114,.036,-.18,a);
 }
 put('ball',gold,x,y+1.29,1.02,.17,.17,.17);
 put('drum',rust,x,y+1.116,1.02,.042,.321,.042);
 for(const k of [-1,1]){
   put('ring',rust,x+k*.073,y+.996,1.02,.157,.123,.335,0,0,k*.41);
   put('box',rust,x+k*.056,y+.874,1.02,.054,.213,.047,0,0,k*.329);
 }
 put('gem',gold,x,y+.979,1.057,.09,.132,.083);
 put('bell',rust,x,y+.743,1.02,.127,.209,.127);
 put('drum',gold,x,y+.82,1.02,.115,.044,.115);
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

// Broken flagstones follow the path contour, even above the steep pine bank.
// Keep the bevels, small plants and cobbles in the same draw as the road.
function roadMasonry({face,put}){
 function rock(x,z,w,d,h,seed,cap){
   const ring=[],crown=[x,ground(x,z)+h,z];
   const n=8;
   for(let i=0;i<n;i++){
     const a=seed-i*2*PI/n,r=.91+.105*sin(23*i+seed);
     const dx=w*r*cos(a),dz=d*r*sin(a);
     const y=ground(x+dx,z+dz);
     const level=y+h*(.82+.14*sin(i*11+seed));
     // Sink the outer edge into the slope. The upper bevel rounds into the bank.
     const rim=ground(x+dx*.72,z+dz*.72);
     ring.push([[x+dx*1.09,y-.125,z+dz*1.09],[x+dx,level-h*.54,z+dz],
        [x+dx*.72,rim+level-y,z+dz*.72]]);
   }
   for(let i=0;i<n;i++){
     const a=ring[i],b=ring[(i+1)%n];
     const tint=(i+Math.floor(seed))%7===0?0x818550:cap;
     for(let k=0;k<2;k++){
       const col=k?tint:0x7f7467;
       face(a[k],b[k],a[k+1],col);face(a[k+1],b[k],b[k+1],col);
     }
     face(a[2],b[2],crown,cap);
   }
 }
 function herbs(x,z,seed){
   const y=ground(x,z);
   for(let j=0;j<10;j++){
     const a=seed+2.4*j,dx=cos(a),dz=sin(a),h=.12+.048*sin(4*j+seed);
     const base=[x,y-.03,z],tip=[x+.18*dx,y+h,z+.18*dz];
     const mid=[x+.065*dx,y+h*.83,z+.065*dz];
     for(const s of [-1,1]){
       const side=[mid[0]+.036*s*dz,y+h*.61,mid[2]-.036*s*dx];
       face(base,side,mid,0x406344);face(mid,side,tip,s===1?0x92b848:0x6b9a4d);
     }
   }
   for(let i=0;i<3;i++){
     const u=x+.074*cos(i*2),v=z+.074*sin(i*2),top=y+.171+.049*sin(i*4+seed);
     const petal=(seed+i)%3<1?0x94d5ff:0xffefbc;
     put('box',0x58753d,u,(top+y)/2,v,.009,top-y,.009);
     for(let j=0;j<5;j++){
       const a=j*PI*.4;
       put('gem',petal,u+.03*sin(a),top,v+.03*cos(a),.044,.023,.071,-.32,a);
     }
     put('gem',gold,u,top+.009,v,.04,.034,.04);
   }
 }
 return {rock,herbs};
}

function stones(root,shop){
 const {put,finish}=shop,{rock,herbs}=roadMasonry(shop);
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
 const posts=[];
 const joins=[[-14,54,-21,58],[-22,58,-28,56],[-28,54,-25,46],[-22,57,-24,46]];
 for(const [x,z,X,Z] of joins){
   const n=Math.ceil(Math.hypot(X-x,Z-z)/1.34);
   for(let i=0;i<n;i++){
     const f=i/n,u=x+(X-x)*f+.15*sin(i*3),v=z+(Z-z)*f;
     rock(u,v,.45,.355,.105+.02*sin(i),i,i%2?0xbab197:0x978b80);
     rock(u+.338,v-.184,.171,.147,.074,i+1,0x878471);
     if(i%3===1){
       const a=u-.41,b=v+.423,h=ground(a,b);
       posts.push({x:a,y:h+.04,z:b,scale:.96+.05*sin(posts.length*2),yaw:.25*sin(posts.length*3)});
       herbs(a-.27,b+.066,i);herbs(a+.244,b-.121,i+1);
       rock(a-.14,b+.234,.132,.102,.084,i+3,0x989372);
     }
   }
 }
 for(let i=0;i<12;i++){
   const x=-25+(i%2?1:-1)*(3.81+.576*sin(i)),z=42+i*.383;
   rock(x,z,.577,.501,.367+.127*sin(i*11),i,i%3?0xaca287:0x888273);
   rock(x+.28,z+.24,.283,.236,.201,i+2,0x798053);
   if(i%3===0)herbs(x-.26,z+.418,i);
 }
 finish(root,'OldPostRoad');
 return posts;
}

export function fogHarborView(parent,state){
 const root=new T.Group(),shop=workshop();
 root.name='FogHarbor';parent.add(root);
 kiln(root,shop);
 const fish=well(root,shop);
 const posts=stones(root,shop);
 const drawLights=harborLights(root,parent,posts,state);
 shop.dispose();
 let turn=state.well?PI/2:PI,previous=0;
 const jewel=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial(),112);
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
   count=0;
   drawLights(t,p,low,show,spark);
   if(!jewel.visible)return;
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
       const y=5.58+.17*sin(t*2);
       spark(-25,y,44,.164,.481,fire);
       spark(-25,y,44,.363,.103,pearl);
       for(let j=0;j<8;j++){
         const a=j*PI/4+t*.39;
         spark(-25+.524*cos(a),y+.526*sin(a),44,.039,.073,j%2?fire:blue);
       }
       const n=low?16:32;
       for(let i=0;i<n;i++){
         const f=(i/n+t*.215)%1,a=2*PI*f+i*2.23;
         spark(-25+1.61*cos(a),1.24+f*12,44+1.05*sin(a),.035,.134,i%3?blue:pearl);
       }
     }
   }
   jewel.count=count;
   jewel.instanceMatrix.needsUpdate=true;
   if(count)jewel.instanceColor.needsUpdate=true;
 };
}
