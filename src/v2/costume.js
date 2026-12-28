import * as T from 'three';
import {V,palette} from './paint.js';
import {OUTFITS,RACK} from './wardrobe.js';

// 옷마다의 빛깔. robe: 남색 천이 바뀌는 색, scarf: 스카프, blade: 칼빛
export const LOOKS={
 navy:{robe:null,scarf:0xdb371c,blade:0xffffff,glow:0x0b2234},
 frost:{robe:0x5f9fd2,scarf:0xe9fbff,blade:0xb9f1ff,glow:0x1d6f9a},
 swallow:{robe:0x1d3f36,scarf:0xffa326,blade:0xffd08a,glow:0x6b3300},
 moth:{robe:0x4b2a86,scarf:0xffd766,blade:0xd9b4ff,glow:0x4a1f9c}
};
const mix=(a,b,t)=>a+(b-a)*t,step=T.MathUtils.smoothstep,TAU=Math.PI*2;
// 등에 걸리는 천. at(u,v)는 가만히 섰을 때의 자리(u -1~1 좌우, v 0~1 위에서 아래), hue(u,v)는 빛깔이다.
// 색만 바꿨을 때는 네 벌의 검은 윤곽이 82~92% 겹쳤다. 멀리서도 다른 사람으로 보이려면 천이 커야 한다.
const CLOTH={
 // 종아리까지 두르는 털 망토. 앞은 열려 있어 팔과 칼이 나온다.
 frost:{nu:26,nv:8,flap:0,
   at(u,v){const a=u*1.62,jag=Math.abs((u*9+20)%2-1)*.07*v,fold=.030*v*Math.cos(u*17);
     return [Math.sin(a)*(.20+.21*v**.8+fold),1.13-(.86-jag)*v,-.03-Math.cos(a)*(.14+.20*v**.6+fold)]},
   hue:(u,v)=>v>.86||Math.abs(u)>.93?0xf6fdff:v>.74?0xa9def5:v<.12?0xe4f7ff:0x5fa3db},
 // 무릎 아래까지 두 갈래로 갈라지는 제비 꽁지.
 swallow:{nu:17,nv:9,flap:0,split:true,
   at(u,v){const s=Math.sign(u)||1,w=Math.abs(u),c=.08+.42*v**1.2,half=.12*(1-.80*v**1.6);
     return [s*(c+(w*2-1)*half),1.10-(1.0-.10*Math.abs(w*2-1))*v,-.155-.10*v-.06*(1-Math.abs(w*2-1))]},
   hue:(u,v)=>v>.90?0xffa03a:Math.abs(Math.abs(u)*2-1)>.78?0x5f9be0:(v*7+Math.abs(Math.abs(u)*2-1)*.8)%1<.16?0x3f78c0:v>.55?0x2f66ad:0x24528f},
 // 어깨보다 넓게 펼친 나방 날개. 위 날개와 아래 날개 사이가 잘록하다.
 moth:{nu:25,nv:14,flap:1,split:true,
   at(u,v){const s=Math.sign(u)||1,w=Math.abs(u),top=v<.6,q=top?v/.6:(v-.6)/.4;
     const span=top?.20+.50*Math.sin(Math.PI*Math.min(1,q*.86+.10))**.75:.24+.17*Math.sin(Math.PI*q)**.8;
     return [s*(.03+w*span),1.10+w*(top?.30*(1-q)-.05*q:-.10)-v*.78,-.19-.24*w]},
   hue(u,v){const w=Math.abs(u),eye=Math.hypot((w-.62)*1.3,(v-.24)*2.1),low=Math.hypot((w-.55)*1.4,(v-.80)*2.6);
     return eye<.15||low<.13?0x4b2a86:eye<.29||low<.26?0xffe39a:w>.90?0xffe9b8:v<.6?0xb48cff:0x8a5fe0}}
};
function cloth(id,parent){
 const {nu,nv,at,hue,split,flap}=CLOTH[id],rest=[],uv=[],index=[],row=nu+1;
 for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
   const u=i/nu*2-1,v=j/nv;rest.push(...at(u,v));uv.push(i/nu,v);
   if(i<nu&&j<nv&&!(split&&i===(nu-1)/2)){const k=j*row+i;index.push(k,k+row,k+1,k+1,k+row,k+row+1)}
 }
 // 무늬는 꼭짓점 빛깔로 칠하면 번진다. 작은 그림 한 장에 또렷하게 찍는다.
 const N=128,ink=new Uint8Array(N*N*4);
 for(let y=0,n=0;y<N;y++)for(let x=0;x<N;x++,n+=4){const h=hue((x+.5)/N*2-1,(y+.5)/N);ink[n]=h>>16;ink[n+1]=h>>8&255;ink[n+2]=h&255;ink[n+3]=255}
 const map=new T.DataTexture(ink,N,N);map.colorSpace=T.SRGBColorSpace;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;map.needsUpdate=true;
 const geo=new T.BufferGeometry(),pos=new T.Float32BufferAttribute(rest,3).setUsage(T.DynamicDrawUsage);
 geo.setAttribute('position',pos);geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(index);geo.computeVertexNormals();
 const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({map,side:T.DoubleSide}));
 mesh.name='천 '+id;mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;parent.add(mesh);
 // lift 0이면 축 늘어지고 1이면 뒤로 눕는다. 끝으로 갈수록 바람을 늦게 탄다.
 return (t,lift,beat)=>{
   const p=pos.array;
   for(let j=0,n=0;j<=nv;j++){
     const v=j/nv;
     for(let i=0;i<=nu;i++,n+=3){
       const x=rest[n],y=rest[n+1],z=rest[n+2],u=i/nu*2-1;
       if(flap){
         const a=(.16+.30*beat)*Math.sin(t*(2.1+7*beat))+.30*lift,w=Math.abs(x);
         p[n]=x*Math.cos(a);p[n+1]=y+.05*lift*w;p[n+2]=z-w*Math.sin(a);
       }else{
         const a=1.12*lift*(.45+.55*v)+(.035+.09*lift)*v*Math.sin(t*(2.2+6*lift)-v*3.4+u*2.2),down=1.12-y;
         p[n]=x*(1+.10*lift*v);p[n+1]=1.12-down*Math.cos(a);p[n+2]=z-down*Math.sin(a);
       }
     }
   }
   pos.needsUpdate=true;geo.computeVertexNormals();
 };
}
// 옷에 다는 것들. 배우 좌표(앞 +Z, 키 1.5)로 그려서 몸에 붙일 것과 머리에 붙일 것을 나눈다.
const TRIM={
 navy(){},
 frost(body,head){
   // 부푼 털깃
   for(let i=0;i<16;i++){
     const a=i/16*TAU,back=Math.cos(a)<0;
     body.put('crown',i%2?0xffffff:0xdff4fb,Math.sin(a)*.205,1.13+(back?.03:-.025),-.03+Math.cos(a)*.145,.15,.14,.14,a,i,0);
   }
   // 모자를 통째로 덮는 털모자와 뒤로 휜 서리갈기 뿔
   head.put('round',0x3f86c4,0,1.478,-.035,.46,.29,.46);
   for(let i=0;i<15;i++){const a=(i/14-.5)*4.7+Math.PI;head.put('crown',i%2?0xffffff:0xdff4fb,Math.sin(a)*.20,1.415,-.03+Math.cos(a)*.20,.12,.11,.12,a,i,0)}
   for(const s of [-1,1]){
     head.put('crown',0xf6fdff,s*.205,1.32,-.01,.10,.20,.13);
     // 뿌리는 굵고 끝은 가늘게, 옆으로 나갔다가 위로 말려 올라간다.
     let x=.17,y=1.47,a=1.30;
     for(let i=0;i<8;i++){const r=.105-.0125*i,l=.052;x+=Math.sin(a)*l*.5;y+=Math.cos(a)*l*.5;
       head.put(i<7?'round':'cone',i<2?0xbfe6f5:0xeefbff,s*x,y,-.05-.004*i*i,r,l*2.3,r,-.05*i,0,-s*a);
       x+=Math.sin(a)*l*.5;y+=Math.cos(a)*l*.5;a-=.20}
   }
 },
 swallow(body,head){
   // 어깨 밖으로 뻗은 날개깃과 흰 가슴, 뒤로 길게 누운 모자깃
   for(const s of [-1,1]){
     for(let i=0;i<5;i++)body.put('round',[0x1b3f73,0x24528f,0x2f66ad,0x5f9be0,0xffa03a][i],s*(.27+i*.022),1.13-i*.050,-.045-.022*i,.42-.035*i,.080,.14,0,s*.30,s*(.50-i*.24));
     body.put('round',0xfff2d8,s*.05,1.095,.118,.08,.09,.03);
   }
   for(const [i,c] of [0x1b3f73,0x2f66ad,0xffa03a].entries())
     head.put('round',c,(.10+.03*i),1.62+.07*i-.02*i*i,-.20+.02*i,.10-.015*i,.030,.66-.10*i,.52+.24*i,-.16-.14*i,0);
   // 앞으로 뾰족하게 뺀 모자챙이 부리처럼 보인다.
   head.put('cone',0x1d3f36,0,1.43,.245,.24,.20,.05,1.75,0,0);
 },
 moth(body,head){
   for(let i=0;i<12;i++){const a=i/12*TAU;body.put('bud',i%2?0xffd766:0xfff0b0,Math.sin(a)*.18,1.125,-.03+Math.cos(a)*.13,.10,.09,.10,a,i,0)}
   body.put('bud',0xffd766,0,1.04,.135,.06,.06,.03);
   // 깃털처럼 갈라진 긴 더듬이
   for(const s of [-1,1])for(let i=0;i<6;i++){
     const a=.25+i*.17,x=s*(.07+.052*i),y=1.55+.066*i-.0065*i*i,z=.05+.012*i;
     head.put('pole',0xffd766,x,y,z,.017,.085,.017,.15,0,-s*a);
     if(i)for(const q of [-1,1])head.put('round',0xfff0b0,x+q*.036*Math.cos(a),y-q*s*.036*Math.sin(a)+.012,z,.085-.008*i,.016,.016,0,0,-s*a+q*.35);
   }
 }
};
function dress(id,bodyParent,headParent){
 const body=new T.Group(),head=new T.Group();
 for(const [g,to] of [[body,bodyParent],[head,headParent]]){g.name='옷 '+id;to.add(g)}
 const a=palette(body),b=palette(head);
 TRIM[id](a,b);
 // 장식이 없는 처음 옷은 그릴 것도 없다.
 if(id==='navy')return [body,head];
 a.finishLandmark();b.finishLandmark();
 return [body,head,cloth(id,body)];
}
// 남색 천만 골라 물들인다. 살빛·머리카락·가죽·놋쇠는 붉은 기가 더 많아 그대로 남는다.
const DYE=x=>`
{float navy=robe.a*smoothstep(.0,.022,${x}.b-${x}.r);
 ${x}.rgb=mix(${x}.rgb,robe.rgb*clamp(.42+pow(dot(${x}.rgb,vec3(.28,.42,.30))/.062,.5)*.5,.45,1.25),navy);}
`;
function dye(mat,mark,name,robe){
 const before=mat.onBeforeCompile,key=mat.customProgramCacheKey?.call(mat)??'';
 mat.onBeforeCompile=(s,r)=>{
   before?.call(mat,s,r);s.uniforms.robe=robe;
   s.fragmentShader='uniform vec4 robe;\n'+s.fragmentShader.replace(mark,m=>name==='base'?DYE('base')+m:m+DYE('diffuseColor'));
 };
 mat.customProgramCacheKey=()=>key+'-robe';mat.needsUpdate=true;
}
export function costume(avatar){
 const nav=avatar.userData.navigator,sets={},drape={};
 if(!nav)return {wear(){},tint(){},sway(){}};
 const robe={value:new T.Vector4(0,0,0,0)};
 avatar.updateMatrixWorld(true);
 for(const {id} of OUTFITS){
   const groups=dress(id,avatar,avatar);
   nav.bones.Spine02.attach(groups[0]);nav.bones.Head.attach(groups[1]);
   sets[id]=groups.slice(0,2);drape[id]=groups[2];
 }
 avatar.traverse(o=>{
   if(!o.isSkinnedMesh)return;
   // Indigo wool takes dye. Glass, eyes and the face atlas keep their hues.
   if(avatar.userData.face){
     if(['MarinerUniform','MarinerCap','MarinerPeak'].includes(o.name))
       dye(o.material,'#include <color_fragment>','diffuse',robe);
   }else if(o.material.map)dye(o.material,'diffuseColor*=base;','base',robe);
   else{o.material=o.material.clone();dye(o.material,'#include <color_fragment>','diffuse',robe)}
 });
 const here=new T.Vector3(),last=new T.Vector3(),scarf=avatar.getObjectByName('별돛 스카프');
 const kerchief=avatar.getObjectByName('MarinerScarf')?.material;
 let look=LOOKS.navy,blade=null,now='navy',lift=0,beat=0;
 return {
   // 천은 몸이 실제로 움직인 만큼 날린다. 달리면 눕고 떨어지면 떠오른다.
   sway(t,dt){
     avatar.getWorldPosition(here);
     const run=Math.hypot(here.x-last.x,here.z-last.z),fall=last.y-here.y;last.copy(here);
     if(!drape[now]||dt<=0)return;
     const jump=run>2,k=1-Math.exp(-dt*7),want=jump?0:Math.min(1,run/dt*.075+Math.max(0,fall/dt)*.07);
     lift+=(want-lift)*k;beat+=((jump?0:Math.min(1,Math.abs(fall)/dt*.16))-beat)*k;
     drape[now](t,lift,beat);
   },
   wear(id){
     look=LOOKS[id];now=id;
     for(const [key,groups] of Object.entries(sets))for(const g of groups)g.visible=key===id;
     if(look.robe===null)robe.value.set(0,0,0,0);
     else{const c=new T.Color(look.robe);robe.value.set(c.r,c.g,c.b,1)}
     // 망토가 등을 덮으므로 스카프 꼬리는 접어 넣는다.
     if(scarf){scarf.material.color.setHex(look.scarf);scarf.visible=id!=='frost'}
     if(kerchief){
       kerchief.color.setHex(look.scarf);
       kerchief.emissive.copy(kerchief.color).multiplyScalar(.14);
     }
     blade=null;
   },
   // 칼은 첫 싸움 때 만들어진다.
   tint(){
     if(blade)return;
     blade=avatar.getObjectByName('달빛검 · 별돛 결정');if(!blade)return;
     blade.material.color.setHex(look.blade);blade.material.emissive.setHex(look.glow);
   }
 };
}
// 나루 옷걸이. 못 얻은 옷은 빈 걸이로 남고, 입은 옷도 걸이에서 빠진다.
export function rack(scene,ground){
 const root=new T.Group();root.name='옷걸이';scene.add(root);
 const {put,beam,finishLandmark}=palette(root),wood=0x8a5a33,dark=0x5e3b22;
 const tall=RACK.map(r=>ground(r.x,r.z)),a=RACK[0],b=RACK[RACK.length-1];
 for(const [r,s] of [[a,-1],[b,1]]){
   const x=r.x+s*.85,y=ground(x,r.z);
   put('pole',wood,x,y+1.1,r.z,.16,2.5,.16);put('round',0xffc75a,x,y+2.4,r.z,.24,.24,.24);
 }
 const top=Math.max(...tall)+2.02;
 beam(dark,V(a.x-.95,ground(a.x-.85,a.z)+2.05,a.z),V(b.x+.95,ground(b.x+.85,b.z)+2.05,b.z),.09,.09,'pole');
 RACK.forEach((r,i)=>{
   put('box',wood,r.x,tall[i]+.05,r.z+.55,1.2,.10,.62);
   put('box',0xf3e2b8,r.x,tall[i]+.13,r.z+.55,.95,.05,.42);
 });
 finishLandmark();
 const coats=OUTFITS.map((o,i)=>{
   const g=new T.Group(),{put,finishLandmark}=palette(g),robe=LOOKS[o.id].robe??0x1f3a63;
   const r=RACK[i],bar=ground(a.x-.85,a.z)+2.05+(ground(b.x+.85,b.z)-ground(a.x-.85,a.z))*(i*1.7+.85)/(1.7*3+1.7);
   put('taper',robe,0,.86,0,.44,.62,.30);put('taper',robe,0,1.12,0,.40,.14,.26);
   for(const s of [-1,1])put('taper',robe,s*.25,.93,0,.14,.46,.14,0,0,s*.34);
   put('box',0x6b4326,0,.70,.0,.43,.05,.31);put('box',0xffc75a,0,.70,.16,.07,.07,.02);
   put('round',LOOKS[o.id].scarf,0,1.17,.02,.27,.10,.25);put('pole',dark,0,1.29,0,.03,.20,.03);
   finishLandmark();
   const [body]=dress(o.id,g,new T.Group());body.position.set(0,0,0);
   g.scale.setScalar(1.18);g.position.set(r.x,bar-1.39*1.18,r.z);root.add(g);return g;
 });
 root.traverse(o=>o.layers.enable(3));
 return (wardrobe,t)=>{
   const owned=wardrobe.owned;
   coats.forEach((g,i)=>{const o=OUTFITS[i];g.visible=owned.includes(o)&&wardrobe.worn!==o;g.rotation.z=.028*Math.sin(t*1.4+i)});
 };
}
