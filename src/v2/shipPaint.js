import * as T from 'three';
import {voyageModel} from './packedModel.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

// 우주 범선을 그리는 재질. 선체는 통째로 한 덩어리, 한 재질이다.
// 나무·쇠붙이·옻칠·등불은 꼭짓점에 적힌 종류(_kind)로 갈리고, 그늘은 색의 네 번째 칸에 미리 구워 두었다.
let packed;
export const shipModel=()=>packed??=voyageModel(new GLTFLoader(),'assets/models/starsail-v04.glb')
 .catch(error=>{packed=null;throw error});
export const clock={value:0};
const UNIT=1024; // 모델의 자리는 1/1024m 단위 정수다.
const skies={
 space:{low:0x3a2a63,mid:0x8a78d8,high:0x16245e,rim:0x7f8cff,warm:0xffd9a0,haze:1},
 sea:{low:0x2f8f9c,mid:0xfff2d6,high:0x4f9be8,rim:0xbfe6ff,warm:0xfff3d0,haze:.35}
};
const uniforms=(at,sun)=>{const s=skies[at],c=h=>({value:new T.Color(h)});return {uLow:c(s.low),uMid:c(s.mid),uHigh:c(s.high),uRim:c(s.rim),uWarm:c(s.warm),uSun:{value:sun.clone().normalize()},uTime:clock,uHaze:{value:s.haze},uPower:{value:0}}};
const head=`uniform vec3 uLow,uMid,uHigh,uRim,uWarm,uSun;uniform float uTime,uHaze,uPower;
 vec3 heaven(vec3 r,vec3 up){float h=dot(r,up);return mix(mix(uLow,uMid,smoothstep(-.35,.06,h)),uHigh,smoothstep(.04,.62,h));}
`;
export function shipPaint(at,sun,extra){
 const m=new T.MeshLambertMaterial({vertexColors:true}),u=m.userData.u=uniforms(at,sun);
 m.onBeforeCompile=s=>{
   Object.assign(s.uniforms,u);
   s.vertexShader='attribute float _kind;varying float vKind;varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\nvKind=_kind*7.96875;vP=position/${UNIT}.;`);
   s.fragmentShader='varying float vKind;varying vec3 vP;\n'+head+`
   float grit(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 h=fract(sin(vec4(dot(i,vec2(27.1,61.7)),dot(i+vec2(1,0),vec2(27.1,61.7)),dot(i+vec2(0,1),vec2(27.1,61.7)),dot(i+1.,vec2(27.1,61.7))))*437.58);return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}
   `+s.fragmentShader.replace('#include <color_fragment>',`vec3 ink=vColor.rgb*vColor.rgb*(.3+.7*vColor.rgb);float kind=floor(vKind+.5),far=clamp(1.-fwidth(vP.x+vP.y+vP.z)*3.,0.,1.);
    if(kind<2.5&&kind>.5){
      if(kind>1.5){ // 갑판. 널은 뱃길이로 놓이고 이음매마다 살짝 어둡다.
        float x=vP.x/.34,id=floor(x),e=abs(fract(x)-.5),z=vP.z/3.4+fract(sin(id*17.3)*41.7),joint=abs(fract(z)-.5);
        float tone=fract(sin(id*41.3+floor(z)*9.7)*53.1),w=fwidth(x);
        ink*=.84+.30*tone;ink*=1.-far*.28*(grit(vec2(vP.x*22.,vP.z*1.3+id*7.))-.35);
        ink*=1.-.62*smoothstep(.5-.045-w,.5-.012,e)*clamp(1.4-w*3.,0.,1.);ink*=1.-.5*smoothstep(.492,.498,joint)*far;
      }else ink*=1.-far*.34*(grit(vec2((vP.y+vP.x*.6)*15.,vP.z*1.1+vP.y*.3))-.4);
    }
    diffuseColor.rgb=ink;`)
   .replace('#include <envmap_fragment>',`{
    vec3 V0=normalize(vViewPosition),up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz),sun=normalize((viewMatrix*vec4(uSun,0.)).xyz),R=reflect(-V0,normal);
    float ndv=clamp(dot(normal,V0),0.,1.),edge=pow(1.-ndv,3.),ao=vColor.a,spark=max(dot(R,sun),0.);
    if(kind>2.5&&kind<3.5){ // 황동과 쇠. 하늘을 비춘다.
      outgoingLight=outgoingLight*.55+ink*heaven(R,up)*1.35+mix(ink,vec3(1.),.35)*uWarm*(pow(spark,26.)*1.5+pow(spark,5.)*.28);
    }else if(kind>3.5&&kind<4.5){outgoingLight+=heaven(R,up)*(.07+.55*edge)+uWarm*pow(spark,46.)*.75;
    }else if(kind<2.5&&kind>.5)outgoingLight+=uWarm*pow(spark,14.)*.10*(kind>1.5?1.3:1.);
    outgoingLight*=mix(vec3(.30,.24,.40),vec3(1.),smoothstep(.05,.95,ao));
    outgoingLight+=uRim*edge*.34*uHaze*(.35+.65*ao);
    if(kind>4.5&&kind<5.5){outgoingLight=mix(ink*1.7,vec3(1.,.93,.72),pow(ndv,2.)*.75)*(.93+.07*sin(uTime*5.+vP.z*3.+vP.x));}
    else if(kind>5.5){float beat=.72+.28*sin(uTime*2.2-vP.z*.55);outgoingLight=mix(ink*(.75+.5*max(dot(normal,sun),0.)),vec3(.86,1.,1.),edge*.6+.25*uPower)*(beat+uPower*.8);}
   }`);
   extra?.(s);
 };
 m.customProgramCacheKey=()=>'ship-'+!!extra;return m;
}
// 돛 한 장에 든 그림: 위 절반은 큰 돛, 왼쪽 아래는 나비 날개, 오른쪽 아래는 윗돛과 깃발.
let printed;
function canvas(){
 if(printed)return printed;
 const c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d'),wash=(x,y,w,h,...stops)=>{const l=g.createLinearGradient(0,y,0,y+h);stops.forEach(([p,k])=>l.addColorStop(p,k));g.fillStyle=l;g.fillRect(x,y,w,h)};
 const star=(x,y,r,n,k=.4)=>{g.beginPath();for(let i=0;i<n*2;i++){const a=i*Math.PI/n,q=i%2?r*k:r;g.lineTo(x+Math.sin(a)*q,y-Math.cos(a)*q)}g.closePath()};
 // 큰 돛
 wash(0,0,1024,512,[0,'#efe0b8'],[.45,'#fff6dc'],[1,'#f6d79a']);
 g.strokeStyle='#c99f5e55';g.lineWidth=3;for(let i=1;i<8;i++){g.beginPath();g.moveTo(i*128,0);g.lineTo(i*128,512);g.stroke()}
 g.fillStyle='#1c7c88';g.fillRect(0,440,1024,72);g.fillStyle='#eeb03c';g.fillRect(0,430,1024,12);
 for(let i=0;i<16;i++){g.beginPath();g.arc(32+i*64,440,25,0,Math.PI);g.fillStyle='#eeb03c';g.fill();g.beginPath();g.arc(32+i*64,440,13,0,Math.PI);g.fillStyle='#fff0cc';g.fill()}
 g.fillStyle='#1c7c88';g.fillRect(0,0,26,512);g.fillRect(998,0,26,512);
 // 날개 달린 별. 소포의 도장과 같은 뜻으로, 어디서 보아도 우리 배다.
 for(const s of [-1,1])for(let i=0;i<5;i++){
   const a=(.18+i*.27),r=205-i*27;g.save();g.translate(512+s*30,232);g.scale(s,1);g.rotate(-.55+a);
   g.beginPath();g.moveTo(8,-10);g.quadraticCurveTo(r*.5,-34+i*3,r,0);g.quadraticCurveTo(r*.5,20,8,10);g.closePath();g.fillStyle=i%2?'#2f9f9b':'#176a7c';g.fill();g.restore();
 }
 star(512,215,96,8,.52);g.fillStyle='#fff3cf';g.fill();star(512,215,84,4,.36);g.fillStyle='#e9a02f';g.fill();g.save();g.translate(512,215);g.rotate(Math.PI/4);star(0,0,54,4,.36);g.fillStyle='#f7c95f';g.fill();g.restore();
 g.beginPath();g.arc(512,215,17,0,7);g.fillStyle='#fffbe6';g.fill();
 // 나비 날개. 아래(1024)가 뿌리, 위(512)가 끝.
 wash(0,512,512,512,[0,'#f4b13f'],[.09,'#ffe9ae'],[.16,'#8fe3d0'],[.45,'#2ba7b4'],[.8,'#1d5f9a'],[1,'#29306f']);
 for(let p=0;p<4;p++){
   const x=64+p*128;g.strokeStyle='#d9fff255';g.lineWidth=3;for(let k=-2;k<3;k++){g.beginPath();g.moveTo(x+k*5,1024);g.quadraticCurveTo(x+k*12,760,x+k*25,560);g.stroke()}
   for(const [y,r,k] of [[640,34,'#ffd06a'],[640,24,'#173f6b'],[640,12,'#eafff8'],[735,15,'#ffd06a99'],[800,9,'#eafff888']]){g.beginPath();g.ellipse(x,y,r*.8,r,0,0,7);g.fillStyle=k;g.fill()}
   for(let k=0;k<5;k++){g.beginPath();g.arc(x-48+k*24,578,5,0,7);g.fillStyle='#fffbe0';g.fill()}
 }
 // 윗돛과 깃발
 wash(512,780,512,244,[0,'#1a6c80'],[1,'#33a39c']);star(768,905,58,4,.38);g.fillStyle='#f7c95f';g.fill();for(const s of [-1,1]){star(768+s*150,915,24,4,.38);g.fillStyle='#fff0cc';g.fill()}
 g.fillStyle='#eeb03c';g.fillRect(512,986,512,16);
 {const l=g.createLinearGradient(560,0,990,0);l.addColorStop(0,'#d84a2c');l.addColorStop(1,'#f7b548');g.fillStyle=l;g.fillRect(512,540,512,235)}
 printed=new T.CanvasTexture(c);printed.colorSpace=T.SRGBColorSpace;printed.anisotropy=8;return printed;
}
export function shipCloth(at,sun,extra){
 const m=new T.MeshLambertMaterial({map:canvas(),side:T.DoubleSide}),u=m.userData.u=uniforms(at,sun);m.name='돛';
 m.onBeforeCompile=s=>{
   Object.assign(s.uniforms,u);
   s.vertexShader='attribute float _flutter;uniform float uTime,uPower;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    {vec3 q=position/${UNIT}.;float w=_flutter*1.7;transformed+=normal*${UNIT}.*w*(.075+.05*uPower)*(sin(uTime*(2.1+uPower*4.)+q.x*.9+q.z*1.3)+.5*sin(uTime*3.7+q.y*1.7+q.z*2.1));}`);
   s.fragmentShader=head+s.fragmentShader.replace('#include <envmap_fragment>',`{
    vec3 V0=normalize(vViewPosition),sun=normalize((viewMatrix*vec4(uSun,0.)).xyz);float edge=pow(1.-clamp(dot(normal,V0),0.,1.),2.5);
    // 빛은 천을 뚫고 비친다.
    outgoingLight+=diffuseColor.rgb*uWarm*max(-dot(normal,sun),0.)*.8+uRim*edge*.22*uHaze;
    float cool=smoothstep(.0,.25,diffuseColor.g-diffuseColor.r),gilt=smoothstep(.45,.75,diffuseColor.r-diffuseColor.b);outgoingLight+=diffuseColor.rgb*(.10+.12*uHaze+uPower*(.85*cool+.7*gilt));
   }`);
   extra?.(s);
 };
 m.customProgramCacheKey=()=>'cloth-'+!!extra;return m;
}
// 등불이 번지는 빛. 등 하나하나가 아니라 점들로 한 번에 그린다.
export function shipGlow(asset,strength){
 const at=asset.scene.getObjectByName('Ship').userData.glow,g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(at.flatMap(p=>p.slice(0,3)),3));g.setAttribute('size',new T.Float32BufferAttribute(at.map(p=>p[3]),1));g.setAttribute('cold',new T.Float32BufferAttribute(at.map(p=>p[4]),1));
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{uTime:clock,uScale:{value:600},uStrength:{value:strength},uPower:{value:0}},
  vertexShader:`attribute float size,cold;uniform float uTime,uScale,uPower;varying float vCold,vBeat;void main(){vCold=cold;vBeat=.86+.14*sin(uTime*(3.+cold)+position.z*2.+position.x);
   vec4 v=modelViewMatrix*vec4(position,1.);v.z+=size*.8;gl_Position=projectionMatrix*v;float k=length(modelViewMatrix[0].xyz);gl_PointSize=min(190.,uScale*k*size*(6.+cold*(1.+uPower*2.))/max(.4,-v.z));vBeat*=smoothstep(1.2,4.,-v.z);}`,
  fragmentShader:`uniform float uStrength;varying float vCold,vBeat;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-d),2.6);gl_FragColor=vec4(mix(vec3(1.,.66,.26),vec3(.36,.86,1.),vCold)*a*vBeat*uStrength,1.);}`});
 const p=new T.Points(g,m);p.frustumCulled=false;p.name='등불 번짐';
 p.onBeforeRender=(r,_,cam)=>{m.uniforms.uScale.value=r.getDrawingBufferSize(size2).y*cam.projectionMatrix.elements[5]*.5};return p;
}
const size2=new T.Vector2();
// 같은 모델로 배 한 척을 꾸민다. spread: 옆돛을 편 정도(0 접음, 1 활짝), power: 엔진의 힘.
export function rig(asset,at,sun,extra){
 const root=new T.Group(),paint=shipPaint(at,sun,extra),cloth=shipCloth(at,sun,extra),nodes={};
 for(const n of asset.scene.children){
   const o=n.clone();o.traverse(q=>{if(q.isMesh){q.material=/cloth/.test(n.name)?cloth:paint;q.castShadow=q.receiveShadow=true}});nodes[n.name.replace(/_/g,' ')]=o;root.add(o);
 }
 const glow=shipGlow(asset,at==='space'?.62:.2);root.add(glow);
 const wings=[1,-1].map(s=>{const k=s>0?'WingR':'WingL',pivot=new T.Group(),a=nodes[k],b=nodes[k+' cloth'];pivot.position.copy(a.position);a.position.set(0,0,0);b.position.set(0,0,0);pivot.add(a,b);root.add(pivot);return {pivot,s}});
 return {root,nodes,paint,cloth,glow,
  sway(spread,power=0,lean=0){
    const t=clock.value;for(const {pivot,s} of wings)pivot.rotation.set(-.62*power,s*(.5-.5*spread)*.5,s*(.26*power+(1-spread)*1.02+spread*(.05*Math.sin(t*1.15)+.10*power*Math.sin(t*2.6))+lean*s*.16));
    for(const m of [paint,cloth])m.userData.u.uPower.value=power;glow.material.uniforms.uPower.value=power;
  }};
}
// 분사구의 불꽃 둘과 뒤로 흩어지는 별가루.
export function exhaust(parent){
 const core=new T.CylinderGeometry(1,.02,1,20,14,true).translate(0,-.5,0).rotateX(Math.PI/2),power={value:0};
 const flame=new T.InstancedMesh(core,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{uTime:clock,uPower:power},
  vertexShader:`uniform float uTime,uPower;varying float along,round0;varying vec3 vN,vV;void main(){along=-position.z;round0=atan(position.y,position.x);vec3 p=position;float w=sin(along*9.-uTime*26.+instanceMatrix[3].x*3.)*.07*along+sin(along*21.-uTime*41.)*.03;
   p.xy*=(1.+w)*(.55+.62*sin(min(1.,along*2.2)*1.9))*(1.-along*.35);vec4 v=modelViewMatrix*instanceMatrix*vec4(p,1.);vN=normalize(normalMatrix*vec3(position.xy,.25));vV=normalize(-v.xyz);gl_Position=projectionMatrix*v;}`,
  fragmentShader:`uniform float uTime,uPower;varying float along,round0;varying vec3 vN,vV;void main(){float n=sin(round0*5.+along*13.-uTime*19.)*.5+.5,n2=sin(round0*3.-along*24.+uTime*27.)*.5+.5,f=pow(abs(dot(vN,vV)),1.4);
   vec3 c=mix(vec3(.80,.97,1.),vec3(.24,.62,1.),smoothstep(.0,.28,along));c=mix(c,vec3(1.,.62,.22),smoothstep(.22,.62,along));c=mix(c,vec3(.95,.25,.45),smoothstep(.6,1.,along));
   float a=pow(1.-along,1.3)*(.45+.55*mix(n,n2,along))*(.25+.95*f)*uPower;gl_FragColor=vec4(c*a*1.5,1.);}`}),4);
 const m=new T.Matrix4();[-2.3,2.3].forEach((x,i)=>{flame.setMatrixAt(i*2,m.makeScale(.92,.92,7.2).setPosition(x,-1.1,-15.3));flame.setMatrixAt(i*2+1,m.makeScale(.5,.5,4.4).setPosition(x,-1.1,-15.2))});
 flame.frustumCulled=false;flame.renderOrder=3;
 const N=170,g=new T.BufferGeometry(),r=i=>{const v=Math.sin(i*91.7)*4375.5;return v-Math.floor(v)};
 g.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:N},(_,i)=>[r(i)*2-1,r(i+500)*2-1,r(i+900)]).flat(),3));
 const dust=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{uTime:clock,uPower:power,uScale:{value:600}},
  vertexShader:`uniform float uTime,uPower,uScale;varying float a;varying float warm;void main(){float t=fract(position.z+uTime*(.35+.25*abs(position.x)));warm=fract(position.z*7.3);float wing=step(.55,fract(position.z*13.7));
   vec3 p=mix(vec3(sign(position.x)*2.3+position.x*(.4+2.2*t),-1.1+position.y*(.4+2.*t),-15.5-t*22.),vec3(sign(position.x)*(7.+6.*abs(position.y)),1.2+position.x*.5+1.4*abs(position.y),-3.-6.*abs(position.y)-t*20.),wing);
   a=(1.-t)*smoothstep(0.,.08,t)*uPower;vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=min(26.,uScale*length(modelViewMatrix[0].xyz)*(.10+.14*warm)/max(.5,-v.z));}`,
  fragmentShader:`varying float a,warm;void main(){vec2 q=abs(gl_PointCoord-.5)*2.;float d=max(0.,1.-length(q)),s=max(0.,1.-(q.x*q.y*26.+max(q.x,q.y)));gl_FragColor=vec4(mix(vec3(.55,.9,1.),vec3(1.,.82,.45),warm)*(d*d*.6+s)*a*1.3,1.);}`}));
 dust.frustumCulled=false;dust.onBeforeRender=(q,_,cam)=>{dust.material.uniforms.uScale.value=q.getDrawingBufferSize(size2).y*cam.projectionMatrix.elements[5]*.5};
 parent.add(flame,dust);
 flame.name=dust.name='불꽃';
 return v=>{power.value=v;flame.visible=dust.visible=v>.02};
}
