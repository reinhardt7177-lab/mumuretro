import {installCraft} from './planetCraft.js';
import * as T from 'three';
import {palette,noise,V,pennant} from './paint.js';
import {current,splash} from './current.js';
import {BERTHS} from './moor.js';
import {receiveGlow} from './weaponLight.js';
import {lodges,sortingHouses} from './lodge.js';

const {sin,cos,PI}=Math;
const wood=0x61362e,oak=0xac633b,brass=0xf2ab39,cream=0xffedce,snow=0xe9f7ff,red=0xb63420;

// Fold neighbouring contours into a single faceted surface. The broken snow line
// follows the rock ridges, so the same silhouette works from both sides at sea.
function skyline(parent,far,rng){
 const points=[],colors=[];
 function tri(a,b,c,tint){
   const shade=new T.Color(tint).multiplyScalar(.83+rng()*.24);
   for(const p of [a,b,c]){
     points.push(p.x,p.y,p.z);colors.push(shade.r,shade.g,shade.b);
   }
 }
 function join(low,high,tint){
   for(let i=1;i<high.length;i++){
     tri(low[i-1],low[i],high[i],tint);
     tri(high[i],high[i-1],low[i-1],tint);
   }
 }
 function summit(x,z,height,width,lean){
   const ridges=Array.from({length:36},(_,i)=>({
     a:i*PI/18,r:.83+rng()*.38,edge:rng()*.24-.09
   }));
   let last;
   for(const [u,color] of [[0,0],[.32,0x454f76],[.53,0x647097],[.72,0xbed6fa],[.88,0xe9edff],[1,0xfff1e3]]){
     const line=ridges.map(({a,r,edge})=>{
       const y=u+edge*(u===.53?1:u===.32||u===.72?.37:0);
       const w=width*r*(1-y)**1.08*(.88+rng()*.22);
       return V(x+lean*y+w*cos(a),-2+y*height,z+w*.72*sin(a));
     });
     line.push(line[0]);
     if(last)join(last,line,color);
     last=line;
   }
 }
 for(const s of [-1,1]){
   summit(s*69,-87,31,44,-s*7);
   summit(s*40,-81,40,34,-s*5);
   summit(s*28,-71,s===1?45:49,32,-s*5);
   summit(s*36,-62,31,22,-s*4);
   summit(s*74,-20,23,39,-s*4);
   summit(s*79,51,27,43,-s*5);
 }
 // Blue fissures at the underside of the bridge give way to sunlit snow on top.
 let prev;
 for(let i=0;i<=40;i++){
   const a=i*PI/40,x=cos(a),y=sin(a),z=-60+sin(5*a)*1.2+rng();
   const ring=[[13,0],[13.4,6],[16,7],[20,6.6],[21,5.5],[21,-5],[13,-5],[13,0]]
     .map(([r,d])=>{
       const f=r+rng()*(r>17?2.25:1.26);
       return V(f*x,16+f*y*.82,z+d);
     });
   ring[7]=ring[0];
   if(prev)for(let j=1;j<ring.length;j++){
     const tint=[0,0x185d99,0x288ec1,0x70dffa,0xd6fcff,snow,0x2daaca,0x185d99][j];
     tri(prev[j-1],ring[j-1],ring[j],tint);tri(prev[j-1],ring[j],prev[j],tint);
   }
   if(i>3&&i<37&&rng()<.58)far.put('cone',0x8be8fa,14*x,15.5+10.9*y,z+5.9,.67,1+rng()*2,.85,PI);
   if(i%2===0)far.put('rock',i%4?0x5ebeee:0x96effa,18*x,16+14.9*y,z+6.3,4.3,3.4,2.1,.2,i,a);
   prev=ring;
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
 parent.add(new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})));
}

function snowfield(parent,rng,art){
 const geo=new T.PlaneGeometry(44,29,132,87);
 geo.rotateX(-PI/2);geo.translate(0,1.5,-9.5);
 const p=geo.attributes.position,colors=[];
 const path=new T.Color(0x9ebad6),ice=new T.Color(0xb3dceb);
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i),v=sin(x*1.3+z*.7)*cos(z*2.3+x*.5);
   const r=Math.hypot(x*.88,z+7);
   const c=new T.Color(0xe3f1ff)
      .lerp(ice,.46+.25*sin(x*.57+z*.64)+.16*v)
      .lerp(path,.66*T.MathUtils.smoothstep(2.3-Math.abs(x-3-sin(z*.42)*.76)+.54*v,0,1.6))
      .lerp(ice,.55*T.MathUtils.smoothstep(9-r+.84*v,0,2))
      .multiplyScalar(.92+.09*rng());
   colors.push(c.r,c.g,c.b);
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 const field=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true}));
 art?.surface(field.material,'snow');receiveGlow(field.material);
 field.receiveShadow=true;parent.add(field);
}

// The accessible spot and the hinge stay in the same place with or without the kit.
function letterbox(parent,x,z){
 const root=new T.Group(),{put,beam,finishLandmark}=palette(root);
 root.name='쌍봉 우체통';parent.add(root);
 put('box',wood,x,1.96,z,.47,.92,.49);
 put('box',red,x,2.93,z,1.53,1.55,.82);
 for(const y of [1.65,2.22,3.62])put('box',brass,x,y,z,1.72,.15,.98);
 put('box',0x341d2d,x,3.34,z+.419,1.18,.14,.05);
 put('box',brass,x,3.46,z+.44,1.31,.073,.18);
 put('box',cream,x,2.795,z+.42,.98,.56,.04);
 for(const s of [-1,1]){
   beam(oak,V(x+s*.48,3.055,z+.456),V(x,2.73,z+.456),.033);
   put('pole',brass,x+s*.772,2.93,z,.15,1.4,.15);
   put('box',brass,x+s*.505,3.966,z,1.25,.19,1.33,0,0,-s*.52);
   put('box',snow,x+s*.505,4.08,z,1.26,.08,1.35,0,0,-s*.52);
   beam(brass,V(x+s*.55,3.71,z+.49),V(x,4.14,z+.49),.082);
 }
 put('pole',red,x,2.74,z+.479,.174,.052,.174,PI/2);
 put('bud',brass,x,2.74,z+.515,.096,.11,.052);
 put('rock',brass,x,4.43,z,.25,.38,.25);
 const basic=finishLandmark();
 let hatch,bell;
 function dress(kit){
   if(!kit||hatch)return;
   const metal=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x140909});
   function part(key,u,v,w){
     const item=new T.Mesh(kit['Thaw'+key],metal);
     item.name='Thaw'+key;
     item.castShadow=item.receiveShadow=true;
     item.position.set(x+u,1.5+v,z+w);
     root.add(item);
     return item;
   }
   part('Post',0,0,0);
   hatch=part('Hatch',-.578,1.238,.488);
   bell=part('Bell',0,2.522,.564);
   root.remove(basic);basic.geometry.dispose();
 }
 function draw(t,film,waiting,still){
   if(!hatch)return;
   const pop=film?.id==='burst'?Math.max(0,film.t-2.29):null;
   const seal=film?.id==='lee'?film.t:null;
   let open=waiting?1:0;
   if(pop!=null)open=still?+(pop>.18):1-Math.exp(-7*pop)*Math.cos(10*pop);
   if(seal!=null)open=still?0:Math.exp(-4.8*seal);
   const ring=pop??seal;
   hatch.rotation.y=-1.93*open;
   bell.rotation.z=still?0:ring!=null?Math.sin(16*ring)*Math.exp(-2.9*ring)*.83:Math.sin(t*2.6)*(waiting?.17:.044);
 }
 return {dress,draw};
}

export function buildGlacier(parent,art){
 const woods=art?.grove(parent);
 const rng=noise(2625),far=palette(parent),{put,beam,finish}=palette(parent);
 const blocks=[],tick=[],dusk={value:0};
 function block(x,z,w,d,h){blocks.push({x,z,w,d,h})}
 function fir(batch,x,y,z,h){
   if(woods){woods.add(2,x,y-.085,z,h*1.13,batch!==far);return}
   batch.put('taper',wood,x,y+.27*h,z,h*.099,h*.54,h*.099);
   for(let j=0;j<3;j++){
     const w=(.49-.094*j)*h,b=y+(.355+.206*j)*h;
     batch.put('cone',j?0x236371:0x194254,x,b,z,w,.41*h,w,0,j);
     batch.put('cone',j?snow:0xbddeed,x,b+.062*h,z,w*.94,.382*h,w*.94,.058,j);
   }
 }
 skyline(parent,far,rng);
 far.put('box',0x354872,0,6,-54,44,20,18);
 for(let i=-11;i<=11;i++){
   const h=16.2+rng()*.67,x=i*2;
   far.put('peak',i%3?0x657596:0x485981,x,h*.5,-45.6,5,h,5,.04,i);
   far.put('rock',snow,x,h-.32,-45.6,4.2,1.02,4.1);
   if(Math.abs(x)>9)fir(far,x,h,-46-rng()*2,1.8+rng()*3);
 }
 for(const s of [-1,1]){
   const x=5.1*s;
   const fall=current(parent,x,16.98,-45.1,s>0?6.3:7.4,18,17,8.6,dusk);
   const mist=splash(parent,x,.13,-36.6,6.6,3.4,110);
   tick.push(t=>{fall(t);mist(t,true)});
   for(let i=0;i<24;i++){
     far.put('rock',0xc7f8ff,x+(rng()-.5)*6,.21,-36+rng()*2,1.9,rng()*2,2.2);
   }
   // Tiered, wooded bluffs frame the shipping lane.
   for(let i=0;i<48;i++){
     const x=s*(i<10?12+i*1.8:29+rng()*17),z=i<10?-43+i:-36+(i-10)*3.1;
     const h=3+(.5+.5*sin(i*.4))*5+rng()*5+(i<10?4:0);
     far.put('peak',i%2?0x566788:0x697e98,x,h*.46-1,z,12,h+3,13,.07,i);
     far.put('rock',0x687b98,x,h*.56,z,7.75,h*.99,8,.03,i);
     far.put('rock',0xe4f5ff,x,h*.96+.28,z,7.2,2,7.8,.02,i);
     for(let k=0;k<3;k++)fir(far,x+rng()*3-1,h*.96+.16,z+rng()*3-1,2+rng()*4);
     far.put('rock',i%2?0x5b718d:0x8192ac,x-s*2,.86,z,8,h*.84,9,.1,i);
   }
   for(let i=0;i<47;i++){
     const x=s*(8+rng()*24),z=8+rng()*68,w=.6+rng()**2*6;
     // 우주 범선이 내려앉는 물길에는 얼음을 띄우지 않는다. 난수 차례는 그대로다.
     if(Math.abs(x-BERTHS.ice.x)<7.5+w*.6&&Math.abs(z-BERTHS.ice.z)<15.5+w*.6)continue;
     far.put('rock',0x56b9da,x,-.03,z,w,w*.55,w*.91,0,i);
     far.put('rock',snow,x,.12*w,z,w*.93,w*.4,w*.85,0,i);
   }
 }
 far.finish(false,true);
 if(art){
   for(const mesh of parent.children){
     if(mesh.isInstancedMesh&&mesh.material.isMeshLambertMaterial){
       mesh.material=art.surface(mesh.material.clone(),'rock');
     }
   }
 }
 snowfield(parent,rng,art);
 put('box',0x4189ac,0,.23,-9.5,44,2.35,29);
 put('box',0xc0eafa,0,1.36,-9.5,44,.26,29);
 for(const s of [-1,1]){
   for(let i=0;i<29;i++){
     const z=i-23.5;
     put('rock',0x75cae8,s*22,.32,z,1+rng()*2,2.1,2.4,.1,i);
     put('rock',snow,s*22,1.21,z,1+rng(),.68,2.4);
   }
   for(let i=0;i<44;i++){
     const x=i-21.5;
     if(s===1&&x>-5&&x<6)continue;
     const z=s===1?5:-24;
     put('rock',i%3?0x53b9d9:0x86dae9,x,.23,z,2,2.3,1+rng()*1.8,0,i);
     put('rock',snow,x,1.22,z,2,.62,1+rng());
   }
   for(const [px,z,h] of [[20,1,7],[18.9,-2,4.3],[10.9,-.8,5.2],[20,-7,5],[19,-10,8],
       [12,-13,5],[21,-15,7],[17,-20,6],[19.5,-20,8],[12,-22,7],[10,-21,4],[7,-23,4.5]]){
     const x=px*s;
     fir({put},x,1.5,z,h);
     put('rock',0xbecee7,x,1.55,z,h*.41,.69,h*.39);
     blocks.push({x,z,w:h*.3,d:h*.3,h:1.5+h,canopy:!!woods});
   }
   for(let i=0;i<21;i++){
     const x=s*(10+rng()*11),z=-23+rng()*7;
     for(let j=0;j<4;j++){
       const u=x+rng()*.4,v=z+rng()*.48;
       put('cone',0x1f6a71,u,1.61,v,.16,.45,.16,0,0,rng()-.5);
       put('bud',j%3?red:brass,u,1.83,v,.14,.15,.14);
     }
   }
 }
 // The ice shelf ends at the west edge of the pier. Preserve the random
 // sequence for the buildings and collision points.
 for(let i=0;i<6;i++){
   const x=-.5-i*.89;
   put('rock',i%2?0x61bce6:0x91d5ed,x,.49,5.04,1.3,1.96,1.64,.08,i);
   put('rock',snow,x,1.24,5.04,1.4,.59,1.74,.13,i);
   put('cone',0xade5ee,x,1.07,5.81,.18,.44+.16*cos(i*3.62),.18,PI);
 }
 // Half-timbered post cottages. Snow collects at the eaves and along the ridge.
 const raw=new T.Group(),houses=palette(raw);
 parent.add(raw);
 function lodge(x,z){
   const {put}=houses;
   const front=z+2.5;
   for(const s of [-1,1]){
     for(let j=0;j<4;j++){
       const dx=.59+j*.57;
       put('box',wood,x+s*dx,6.24-dx*.373,front+.1,.078,2.48-.751*dx,.11);
     }
     put('box',brass,x+s*.37,6.25,front+.18,.37,.37,.082,0,0,.785);
     put('box',0x217484,x+s*.37,6.25,front+.237,.21,.21,.055,0,0,.785);
     put('box',wood,x+s*.98,3.85,front+.26,.068,.083,.56);
     put('pole',0xffd169,x+s*.98,3.54,front+.46,.234,.44,.234);
     for(const off of [-.22,.22])put('pole',wood,x+s*.98,3.54+off,front+.46,.268,.075,.268);
   }
   // 지붕은 용마루까지 여섯 단. 바람은 집 전체를 한 벽으로 본다(gale.js).
   blocks.push({x,z,w:6.2,d:5.2,h:5.2,top:7.9});
   for(const [w,h] of [[5,5.75],[3.8,6.2],[2.6,6.65],[1.4,7.1],[.6,7.5]])blocks.push({x,z,w,d:5.2,h,roof:true});
   put('box',cream,x,3.28,z,6,3.56,5);
   for(const y of [1.74,4.73,5.06])put('box',wood,x,y,z,6.19,.19,5.18);
   for(const u of [-2.98,-.81,.81,2.98])put('box',wood,x+u,3.25,z,.19,3.5,5.16);
   put('box',oak,x,2.65,front,1.48,2.3,.12);
   put('round',brass,x+.5,2.6,front+.11,.15,.15,.15);
   for(let j=0;j<13;j++)put('box',cream,x,5.13+.17*j,z,6-.45*j,.18,5);
   put('box',wood,x,6.18,front,.16,2.2,.16);
   for(const s of [-1,1]){
     const u=x+s*1.89;
     const side=x+s*3.045;
     put('box',wood,side,3.42,z,.18,1.63,2.12);
     put('box',0xffb437,side+s*.105,3.42,z,.063,1.37,1.86);
     for(const dz of [-.46,.46])put('box',wood,side+s*.15,3.42,z+dz,.07,1.46,.09);
     put('box',wood,side+s*.15,3.42,z,.07,.08,1.92);
     put('box',wood,u,3.43,front,1.5,1.7,.22);
     put('box',0xffb437,u,3.43,front+.12,1.26,1.45,.05);
     put('box',wood,u,3.43,front+.17,.08,1.5,.07);
     put('box',wood,u,3.43,front+.17,1.35,.087,.07);
     put('box',snow,u,2.61,front+.19,1.7,.14,.41);
     for(let j=0;j<9;j++){
       const dx=.2+.405*j,y=7.48-.75*dx;
       put('box',j%3===0?0x992934:red,x+s*dx,y,z,.55,.25,6,0,0,-.644*s);
       if(j<2||j===8)put('box',snow,x+s*dx,y+.18,z,.56,.13,6.04,0,0,-.644*s);
     }
     for(let i=0;i<13;i++){
       put('cone',0x9adcfa,x+s*3.6,4.64,z-2.83+i*.46,.15,.24+rng()*.68,.14,PI);
     }
   }
   put('box',wood,x-1.82,6.93,z-.72,.7,2,.71);
   put('box',red,x-1.82,7.94,z-.72,.87,.18,.9);
   put('box',snow,x-1.82,8.07,z-.72,.9,.12,.94);
 }
 for(const [x,z] of lodges)lodge(x,z);
 houses.finish(true,true);
 const furnish=sortingHouses(parent,dusk,raw);
 // Pontoon. The west side is open at the boarding point.
 const fittings=[];
 for(let i=0;i<22;i++){
   const z=5.25+.5*i;
   put('box',i%3?0xb77146:0xc78754,3,1.39,z,6,.22,.485);
   for(const x of [.55,5.45])put('pole',wood,x,1.502,z,.057,.012,.057);
   for(const s of [-1,1]){
     if(s<0&&z>6.5&&z<15)continue;
     const w=.37+.12*cos(i*1.3+s)+.09*sin(i*3.81);
     put('rock',snow,3+s*2.87,1.49,z,w*1.74,.18,.91,.02,i*.067);
   }
 }
 for(let i=0;i<3;i++){
   const mooring=u=>V(5.81,2.002-.31*sin(u*PI),5.45+3.35*(i+u));
   for(let j=0;j<10;j++){
     const a=mooring(j/10),b=mooring((j+1)/10);
     beam(0x946743,a,b,.07,.07,'pole');
     a.y+=.04;b.y+=.04;beam(cream,a,b,.034,.036,'pole');
   }
 }
 for(const x of [.19,5.81]){
   put('box',wood,x,1.06,10.5,.34,.47,11);
   for(const z of [5.45,8.8,12.15,15.5]){
     const high=x>3||z<6||z>15;
     put('taper',wood,x,high?.85:.36,z,.46,high?2.55:1.75,.46);
     if(!high)continue;
     if(x<3||z<15)block(x,z,.45,.45,2.17);
     put('rock',snow,x,2.12,z,.49,.15,.5);
     fittings.push(['Hawser',x,1.753,z,x>3?-1.57:1.57,.88]);
   }
 }
 function mast(x,z,h){
   put('taper',wood,x,1.5+h/2,z,.2,h,.2);
   fittings.push(['Finial',x,1.5+h,z,0,1.24]);
   tick.push(pennant(parent,x,1.33+h,z,2.15));
   const width=z>5?.45:.24;
   block(x,z,width,width,1.5+h);
 }
 mast(5.81,15.5,4.15);
 for(const s of [-1,1]){
   const z=3.17;
   mast(s*9.8,z,4.13);mast(s*18.8,z,4.7);
   const rope=u=>V(s*(9.8+9*u),4.55+.57*u-1.29*sin(PI*u),z);
   for(let j=0;j<15;j++){
     const a=rope(j/15),b=rope((j+1)/15);
     beam(oak,a,b,.038);
     const f=a.lerp(b,.5);
     put('blade',j%4?brass:red,f.x,f.y-.32,z,.62,.67,.16,PI,0,s*Math.atan2(.57-4.06*cos(PI*(j+.5)/15),9));
   }
 }
 installCraft(parent,'coast',fittings,[],57);
 const box=letterbox(parent,3,-20.4);
 block(3,-20.4,2,.99,4.52);
 finish();woods?.finish();

 const flakes=new T.BufferGeometry(),seed=new Float32Array(950*3);
 for(let i=0;i<seed.length;i+=3){
   seed[i]=rng()*60-30;seed[i+1]=rng()*18;seed[i+2]=rng()*104-28;
 }
 // Move the fine snow on the GPU. A flake fades before reaching the lens,
 // so it cannot cover a reticle, a guard cue or an airborne gem.
 const beat=new Float32Array(seed.length/3);
 for(let i=0;i<beat.length;i++)beat[i]=i*3;
 flakes.setAttribute('phase',new T.BufferAttribute(beat,1));
 flakes.setAttribute('position',new T.BufferAttribute(seed,3));
 const drift={value:new T.Vector2()},quiet=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')??{matches:false};
 const veil=new T.PointsMaterial({color:0xf6fcff,size:.081,transparent:true,opacity:.85,depthWrite:false});
 veil.onBeforeCompile=s=>{
   s.uniforms.drift=drift;
   s.vertexShader='uniform vec2 drift;attribute float phase;varying vec2 snowDust;\n'+s.vertexShader
    .replace('#include <begin_vertex>',`
      vec3 transformed=position;
      transformed.x+=1.44*sin(.83*drift.x+phase);
      transformed.y=18.-mod(position.y+drift.x*(.67+.17*mod(phase,5.)),18.);
      transformed.z=-28.+mod(position.z+28.+drift.y,104.)+cos(.54*drift.x+phase);
    `).replace('#include <fog_vertex>',`
      snowDust.x=smoothstep(1.36,4.6,-mvPosition.z)*(.65+.35*cos(phase+drift.x*2.16));
      snowDust.y=phase+.81*drift.x;
      gl_PointSize=clamp(gl_PointSize*(1.+.38*sin(phase*.78)),1.29,10.);
      #include <fog_vertex>
    `);
   s.fragmentShader='varying vec2 snowDust;\n'+s.fragmentShader.replace('#include <map_particle_fragment>',`
     #include <map_particle_fragment>
     vec2 p=gl_PointCoord*2.-1.;
     float six=.08*cos(6.*atan(p.y,p.x+.00001)+snowDust.y);
     float soft=1.-smoothstep(.28,.91+six,length(p));
     diffuseColor.a*=snowDust.x*soft;
   `);
 };
 const cloud=new T.Points(flakes,veil);
 cloud.frustumCulled=false;cloud.name='가루눈';parent.add(cloud);
 return {blocks,box,furnish,update(t,dt=0,wind=0,dim=0){
   dusk.value=dim;
   const slow=quiet.matches?.26:1;
   drift.value.x+=dt*slow;drift.value.y+=dt*wind*17*slow;
   veil.opacity=quiet.matches?.44:.86;
   for(const step of tick)step(t);
 }};
}
