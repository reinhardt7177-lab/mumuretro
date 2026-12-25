import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
// 별바다의 고리와, 고리를 잇는 별가루 길. 규칙은 engine.js에 있고 여기서는 그리기만 한다.
const R=6.65,TAU=Math.PI*2;
// 별조각과 가는 테. 조각마다 제 가운데(core)와 흩어질 쪽(fly)을 지녀 셰이더가 따로 돌리고 날린다.
function shards(){
 const parts=[],ink=new T.Color();
 const add=(g,color,core,fly)=>{
   g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');g.computeVertexNormals();const n=g.attributes.position.count,fill=v=>new T.Float32BufferAttribute(Array.from({length:n},()=>v).flat(),3);
   g.setAttribute('color',fill(ink.set(color).toArray()));g.setAttribute('core',fill(core));g.setAttribute('fly',fill(fly));parts.push(g);
 };
 // 가는 테 둘. 안쪽이 밝고 바깥이 붉은 금빛이다.
 for(const [r,w,c] of [[R-.42,.075,0xfff1c4],[R+.42,.055,0xff9f45]])for(let i=0;i<32;i++){
   const a=i/32*TAU,g=new T.TorusGeometry(r,w,5,3,TAU/32*1.02).rotateZ(a),m=a+TAU/64;add(g,c,[Math.cos(m)*r,Math.sin(m)*r,0],[Math.cos(m)*3,Math.sin(m)*3,Math.sin(i*2.4)*1.2]);
 }
 for(let i=0;i<24;i++){
   const a=i/24*TAU,big=i%6===0,x=Math.cos(a)*R,y=Math.sin(a)*R,s=big?1:i%2?.3:.42,fly=[Math.cos(a)*(5+i%3*1.6),Math.sin(a)*(5+i%4),Math.sin(i*1.7)*4];
   // 큰 것은 네 갈래 별, 나머지는 길쭉한 조각.
   for(const turn of big?[0,Math.PI/2]:[0])add(new T.OctahedronGeometry(s).scale(big?.24:.5,1,big?.24:.5).rotateZ(a-Math.PI/2+turn).translate(x,y,0),big?0xfff0b8:i%2?0xffb347:0xffd66b,[x,y,0],fly);
 }
 return mergeGeometries(parts);
}
const tail='\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
export function hoops(){
 const solid=shards(),pane=new T.PlaneGeometry(26,26);
 return ()=>{
   const uniforms={clock:{value:0},burst:{value:0},alpha:{value:1},glow:{value:1},tone:{value:new T.Color(0xffffff)}},root=new T.Group();
   root.add(new T.Mesh(solid,new T.ShaderMaterial({uniforms,transparent:true,vertexShader:`
     attribute vec3 color,core,fly;uniform float clock,burst;varying vec3 ink;
     void main(){float go=1.-(1.-burst)*(1.-burst),a=clock*1.6+core.x*2.+core.y+go*9.;
      vec3 q=position-core,n=normal;float gem=abs(length(core.xy)-${R.toFixed(2)})<.2?1.:0.;
      // 조각은 제 가운데를 지나는 고리 쪽 축으로 돈다.
      vec3 ax=normalize(vec3(core.xy,0.));float c=cos(a*gem),s=sin(a*gem);q=q*c+cross(ax,q)*s+ax*dot(ax,q)*(1.-c);n=n*c+cross(ax,n)*s+ax*dot(ax,n)*(1.-c);
      vec3 p=core+q*(1.-burst*burst)+fly*go;n=normalize(normalMatrix*n);
      ink=color*(.62+.5*max(0.,dot(n,vec3(-.35,.72,.6)))+.5*pow(max(0.,dot(n,vec3(.2,.35,.91))),12.));gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
     fragmentShader:`uniform vec3 tone;uniform float alpha,glow;varying vec3 ink;void main(){gl_FragColor=vec4(ink*tone*(.7+.45*glow),alpha);${tail}}`})),
    new T.Mesh(pane,new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
     vertexShader:'varying vec2 at;void main(){at=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
     // 고리 둘레의 빛무리, 안쪽에 얇게 흐르는 빛, 지나는 순간 퍼져 나가는 물결.
     fragmentShader:`uniform vec3 tone;uniform float clock,burst,alpha,glow;varying vec2 at;
      void main(){float r=length(at),a=atan(at.y,at.x),d=r-${R.toFixed(2)};
       float rim=exp(-d*d*3.4)*.42+exp(-d*d*.4)*.16,flick=.8+.2*sin(a*5.-clock*2.2)*sin(a*3.+clock*1.4);
       float veil=smoothstep(1.5,${R.toFixed(2)},r)*step(r,${R.toFixed(2)})*(.05+.06*sin(r*2.4-clock*3.+sin(a*3.)*1.3));
       float still=(rim*flick+max(0.,veil))*(.35+.75*glow)*pow(1.-burst,3.);
       float w=r-${R.toFixed(2)}-burst*5.4,wave=burst>0.?(exp(-w*w*7.)*.5+exp(-w*w*.6)*.16)*(1.-burst):0.;
       float k=(still+wave)*alpha*smoothstep(13.,10.5,r);gl_FragColor=vec4(mix(vec3(1.,.55,.14),vec3(1.,.8,.42),clamp(still+wave,0.,1.))*tone*k,1.);${tail}}`})));
   root.children[1].renderOrder=2;root.userData=uniforms;return root;
 };
}
// 고리에서 고리로 흐르는 별가루. 점들은 제자리에 있고 묶음만 다가온다.
export function trail(){
 const uniforms={clock:{value:0},near:{value:0},scale:{value:600}},points=new T.Points(new T.BufferGeometry(),new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:`
   attribute float seed;uniform float clock,near,scale;varying float k;
   void main(){vec4 m=modelMatrix*vec4(position,1.);float run=fract(seed*.0833-clock*.9);
    k=smoothstep(-112.,-70.,m.z)*smoothstep(13.,5.,m.z)*(.42+.58*pow(run,4.));vec4 v=viewMatrix*m;gl_Position=projectionMatrix*v;gl_PointSize=min(40.,scale*(1.1+.9*k)/-v.z);}`,
   fragmentShader:`varying float k;void main(){vec2 p=abs(gl_PointCoord*2.-1.);float star=max(0.,1.-(p.x+p.y+7.*p.x*p.y));float c=star*star+.35*pow(max(0.,1.-length(p)),3.);gl_FragColor=vec4(mix(vec3(1.,.62,.24),vec3(1.,.95,.78),c)*c*k,1.);${tail}}`}));
 points.frustumCulled=false;points.name='별가루 길';
 points.userData={uniforms,lay(stops,speed){
   const curve=new T.CatmullRomCurve3(stops.map(([t,x,y])=>new T.Vector3(x,y,-t*speed))),n=stops.length*46,p=new T.Vector3(),at=[];
   // 두 가닥이 배보다 조금 넓게 감아 돈다. 가운데로만 두면 배에 가려 안 보인다.
   for(let i=0;i<n;i++){const u=i/(n-1),a=u*stops.length*2.6+i%2*Math.PI;curve.getPoint(u,p);at.push(p.x+Math.cos(a)*6,p.y+Math.sin(a)*4.8,p.z)}
   points.geometry.dispose();points.geometry=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(at,3)).setAttribute('seed',new T.Float32BufferAttribute(Array.from({length:n},(_,i)=>i),1));
 }};
 return points;
}
