import * as T from 'three';

// 우주 범선이 물에 내려앉는 순간. 계산은 모두 셰이더가 하고 여기서는 시간과 자리만 넘긴다.
// since: 닿은 뒤 흐른 시간(닿기 전은 음수), off: 멎을 자리까지 남은 거리, lift: 물 위 높이.
export const LASTS=[-2,5.6];
const common=touch=>`uniform float uS,uOff,uLift,uTime;
 float left(float s){float k=max(0.,1.-(${touch.toFixed(2)}+max(s,0.))/9.8);return 78.*k*k;}
 float speed(float s){return max(0.,1.-(${touch.toFixed(2)}+max(s,0.))/9.8)/.449;}
 float beam(float z){float k=clamp((z+15.)/30.,0.,1.);return 6.75*(1.-pow(k,9.));}
 float hash(vec2 p){return fract(sin(dot(p,vec2(27.17,61.73)))*4375.85);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 `;
const seeded=i=>{const v=Math.sin(i*91.7+3.1)*4375.5;return v-Math.floor(v)};
const shot=new T.Vector2();
export function splashdown(touch){
 const root=new T.Group(),u={uS:{value:-9},uOff:{value:0},uLift:{value:0},uTime:{value:0},uScale:{value:600}},lib=common(touch);
 root.name='착륙 물보라';root.matrixAutoUpdate=false;root.visible=false;
 const add=(kind,geometry,vertexShader,fragmentShader,order,extra={})=>{
   const m=new kind(geometry,new T.ShaderMaterial({uniforms:u,vertexShader:lib+vertexShader,fragmentShader:lib+fragmentShader,transparent:true,depthWrite:false,...extra}));
   m.frustumCulled=false;m.renderOrder=order;root.add(m);return m;
 };
 const points=(n,at)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:n},(_,i)=>at(i)).flat(),3));g.setAttribute('seed',new T.Float32BufferAttribute(Array.from({length:n},(_,i)=>[seeded(i+900),seeded(i+1900),seeded(i+2900)]).flat(),3));return g};
 // 물낯의 거품. 내려올 때 이는 잔물결, 닿을 때 번지는 고리, 뒤로 벌어지는 뱃길.
 add(T.Mesh,new T.PlaneGeometry(96,112).rotateX(-Math.PI/2).translate(0,.14,-22),
  'varying vec2 vP;void main(){vP=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  `varying vec2 vP;void main(){
    float x=abs(vP.x),z=vP.y,here=-uOff,a=0.;
    float n=noise(vP*1.15+vec2(0.,uTime*.25)),fine=noise(vP*3.7-uTime*.3),lace=smoothstep(.34,.72,n*.62+fine*.5);
    if(uS<0.){
      float q=length(vec2(x,(z-here)/2.3)),near=1.-smoothstep(2.,17.,uLift);
      a=near*exp(-q*.10)*smoothstep(3.,7.,q)*(smoothstep(.35,1.,sin(q*1.9-uTime*11.))*.75+.25)*(.35+.65*n);
    }else{
      // 이물이 이 자리를 지난 때. 처음 닿은 배 밑은 0이다.
      float away=max(0.,14.-z),pass=max(0.,9.8*(1.-sqrt(clamp(away/78.,0.,1.)))-${touch.toFixed(2)}),age=uS-pass;
      if(age>0.&&z<14.-uOff+.5){
        float edge=beam(min(z+uOff,14.))*step(-15.5,z+uOff),astern=1.-smoothstep(-19.,-14.,z+uOff);
        float crest=max(edge,3.2*astern)+.4+3.1*age,wide=.5+.75*age,wing=exp(-pow((x-crest)/wide,2.))*exp(-age*.55);
        float inner=(1.-smoothstep(crest-1.,crest,x))*exp(-age*.75)*(.55+.45*astern);
        a=wing*(.55+.75*lace)+inner*lace*1.15+exp(-pow((x-edge-.25)/.42,2.))*(1.-astern)*(.35+.65*speed(uS))*(.45+.6*fine);
      }
      for(int i=0;i<3;i++){
        float s=uS-float(i)*.42;if(s<=0.)continue;
        float q=length(vec2(x,(z+left(0.))*.62)),r=8.+9.5*s-.9*s*s,w=.35+.55*s;
        a+=exp(-pow((q-r+1.3*(n-.5))/w,2.))*exp(-s*.95)*(.85-.2*float(i))*(.35+.8*lace);
      }
      a*=1.-smoothstep(3.6,5.4,uS);
    }
    a*=1.-smoothstep(36.,47.,x);a=clamp(a,0.,.92);if(a<.01)discard;
    gl_FragColor=vec4(mix(vec3(.62,.90,.92),vec3(1.),smoothstep(.15,.6,a)),a);}`,2,{polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
 // 뱃전 양쪽에서 솟아 바깥으로 말리는 물의 장막. 미끄러지는 동안에는 이물 물결로 남는다.
 const wall=new T.PlaneGeometry(2,1,95,12);{
   const p=wall.attributes.position,uv=wall.attributes.uv,i=wall.index.array,keep=[];
   for(let k=0;k<p.count;k++){const col=k%96,side=col<48?-1:1;p.setXYZ(k,side,(col%48)/47,uv.getY(k))}
   for(let k=0;k<i.length;k+=3)if(p.getX(i[k])===p.getX(i[k+1])&&p.getX(i[k])===p.getX(i[k+2]))keep.push(i[k],i[k+1],i[k+2]);
   wall.setIndex(keep);
 }
 add(T.Mesh,wall,`varying vec3 vK;varying float vH;void main(){
    float side=position.x,k=position.y,v=position.z,z=mix(-14.5,14.2,k),s=max(uS,0.);
    float jag=.55+.6*noise(vec2(k*17.+side*5.,s*.8))+.35*noise(vec2(k*43.,3.+side));
    float burst=smoothstep(0.,.32,s)*(1.-smoothstep(.45,1.75,s))*7.4*(.55+.45*sin(k*3.14159));
    float bow=speed(s)*smoothstep(.62,.97,k)*smoothstep(0.,.25,s)*2.9;
    vH=(burst+bow)*jag;float fall=1.+1.5*s,out0=beam(z)-.12;
    vec3 p=vec3(side*(out0+(.35+1.15*fall*min(1.,vH*.3))*v+vH*.34*v*v),.02+vH*(v*1.35-.42*v*v*min(1.6,fall*.6)),z-uOff-vH*.16*v);
    vK=vec3(k,v,side);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
  `varying vec3 vK;varying float vH;void main(){if(uS<0.||vH<.08)discard;
    float k=vK.x*62.+vK.z*9.,v=vK.y,run=uS*2.6,streak=noise(vec2(k,v*2.4-run)),bead=noise(vec2(k*2.7,v*8.-run*3.));
    float body=streak*.62+bead*.5,a=smoothstep(.12+.66*v+.12*uS,.50+.50*v+.12*uS,body+.40*(1.-v));
    a*=.94-.25*v;a*=smoothstep(0.,.05,vK.x)*smoothstep(1.,.97,vK.x);if(a<.02)discard;
    vec3 c=mix(vec3(.42,.82,.86),vec3(1.),smoothstep(.25,.8,body+.35*v));gl_FragColor=vec4(c,a);}`,4,{side:T.DoubleSide});
 // 흩어지는 물방울. 셋에 하나는 미끄러지는 이물에서 계속 튄다. 끝의 몇은 돛에서 떨어지는 별가루다.
 const N=1900,GOLD=120;
 const drops=add(T.Points,points(N,i=>[i%2?1:-1,seeded(i),i<N-GOLD?(i%3===0?1:0):2]),
  `attribute vec3 seed;uniform float uScale;varying vec4 vC;varying float vG;void main(){
    float side=position.x,k=position.y,kind=position.z,r=seed.x,q=seed.y,w=seed.z,born,z,life,sz,s=uS;vec3 p;vG=step(1.5,kind);
    if(kind>1.5){born=r*2.4-.3;float a=s-born;life=3.;p=vec3(side*(1.+7.*q)+sin(a*2.+w*9.)*.5,13.*w+2.-a*(1.6+2.4*q),mix(-9.,8.,k)-left(max(born,0.)));sz=.16+.16*r;
      vC=vec4(1.,.83+.12*q,.42,smoothstep(0.,.3,a)*(1.-smoothstep(1.8,3.,a))*(.55+.45*sin(uTime*13.+w*40.)));if(p.y<.1)vC.a=0.;}
    else{
      float bow=step(.5,kind);born=bow>.5?r*3.1:r*.30;float a=max(0.,s-born),fast=bow>.5?speed(born):1.;life=bow>.5?1.3:2.3;
      z=bow>.5?mix(8.5,14.,k):mix(-14.,13.,k);
      float up=bow>.5?(2.6+4.6*q)*fast:(4.2+9.2*q*q+2.*w)*(.62+.38*sin(k*3.1416)),out0=bow>.5?(1.6+3.6*w)*fast:1.4+5.6*w,drag=(1.-exp(-.8*a))/.8;
      p=vec3(side*(beam(z)+.15+out0*drag),.1+up*drag-4.7*a*a,z-left(born)-(bow>.5?1.5:1.)*w*drag+(w-.5)*3.*drag);
      sz=(.09+.22*w*w*w)*(1.+.5*a);float deep=step(.02,p.y);
      vC=vec4(mix(vec3(.66,.92,.95),vec3(1.),q),step(born,s)*step(0.,s)*deep*(1.-smoothstep(life*.55,life,a))*.95*(bow>.5?smoothstep(.05,.3,fast):1.));
    }
    vec4 e=modelViewMatrix*vec4(p,1.);gl_Position=vC.a<.01?vec4(2.,2.,2.,1.):projectionMatrix*e;gl_PointSize=clamp(uScale*sz/max(.5,-e.z),1.5,60.);}`,
  `varying vec4 vC;varying float vG;void main(){vec2 q=gl_PointCoord*2.-1.;float d=length(q);
    if(vG>.5){float s=max(0.,1.-(abs(q.x*q.y)*22.+max(abs(q.x),abs(q.y))));gl_FragColor=vec4(vC.rgb,vC.a*min(1.,s*1.6+max(0.,1.-d)*.5));return;}
    q.x*=1.7;d=length(q);float a=smoothstep(1.,.5,d);gl_FragColor=vec4(mix(vC.rgb,vC.rgb*vec3(.66,.86,.92),smoothstep(-.2,.9,q.y)),vC.a*a);}`,5);
 drops.onBeforeRender=(r,_,cam)=>u.uScale.value=r.getDrawingBufferSize(shot).y*cam.projectionMatrix.elements[5]*.5;
 // 물안개. 닿기 전에는 배 밑바람에 밀려 옆으로, 닿으면 위로 피어오른다.
 add(T.Points,points(54,i=>[i%2?1:-1,seeded(i+40),i<18?0:1]),
  `attribute vec3 seed;uniform float uScale;varying float vA;void main(){
    float side=position.x,k=position.y,late=position.z,born=late>.5?seed.x*.7:-1.7+seed.x*1.6,a=uS-born,life=late>.5?3.2:1.7,t=clamp(a/life,0.,1.);
    float z=mix(-15.,13.,k)-(uS<0.?uOff:left(max(born,0.)));
    vec3 p=vec3(side*(beam(mix(-15.,13.,k))+.6+(late>.5?5.5:9.)*seed.y*(1.-exp(-1.6*max(a,0.)))),.5+(late>.5?1.+3.6*seed.z*t:.7*t),z);
    vA=step(0.,a)*smoothstep(0.,.18,t)*pow(1.-t,1.4)*(late>.5?.40:.30*(1.-smoothstep(4.,14.,uLift)));
    vec4 e=modelViewMatrix*vec4(p,1.);gl_Position=vA<.01?vec4(2.,2.,2.,1.):projectionMatrix*e;gl_PointSize=clamp(uScale*(3.2+4.6*t+2.*seed.z)/max(1.,-e.z),2.,340.);}`,
  `varying float vA;void main(){vec2 q=gl_PointCoord*2.-1.;float d=dot(q,q),n=noise(gl_PointCoord*5.+vA*3.);float a=vA*max(0.,1.-d)*(.65+.6*n);if(a<.006)discard;gl_FragColor=vec4(.93,.98,1.,a);}`,3);
 // 햇빛 든 물안개에 걸리는 무지개
 add(T.Mesh,new T.RingGeometry(14.5,18.5,56,1,0,Math.PI).rotateY(Math.PI/2),
  'varying float vR;varying float vY;void main(){vR=(length(position.yz)-14.5)/4.;vY=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position+vec3(0.,-1.5,-uOff-1.),1.);}',
  `varying float vR;varying float vY;void main(){float a=smoothstep(.35,1.3,uS)*(1.-smoothstep(2.6,4.8,uS))*.36*smoothstep(0.,.25,vR)*smoothstep(1.,.75,vR)*smoothstep(1.,6.,vY);if(a<.004)discard;
    vec3 c=clamp(abs(fract(vec3(.78*(1.-clamp((vR-.16)/.62,0.,1.)))+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.);gl_FragColor=vec4(mix(c,vec3(1.),.28),a);}`,1,{side:T.DoubleSide});
 const want=new T.Matrix4(),turn=new T.Matrix4();
 let warm=false;drops.onAfterRender=()=>{warm=true};
 return {root,update(clock,b,since,off,lift,ship){
   // 처음 한 번은 안 보이는 채로 그려 둔다. 닿기 직전에 처음 그리면 그 순간 화면이 멎는다.
   const near=since>LASTS[0]&&since<LASTS[1];
   root.visible=near||!warm;if(!near){u.uS.value=-9;u.uLift.value=99;return}
   u.uS.value=since;u.uOff.value=off;u.uLift.value=lift;u.uTime.value=clock;
   // 배는 흔들려도 물낯은 반듯하다. 배에 매달린 채로 배의 기울기를 되돌린다.
   ship.updateMatrix();want.makeTranslation(b.x,0,b.z).multiply(turn.makeRotationY(b.turn));root.matrix.copy(ship.matrix).invert().multiply(want);root.matrixWorldNeedsUpdate=true;
 }};
}
