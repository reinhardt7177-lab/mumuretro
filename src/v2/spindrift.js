import * as T from 'three';

// The native sheets already follow ballistic paths. Their vertical UV is
// elapsed travel time, so a streak moving linearly in that UV accelerates
// in the world. Lift only the lip where it cut the upper ledge.
export function torrent(water){
 const material=water.material;
 material.vertexShader=`
   uniform float seconds;
   varying vec2 v;
   varying vec3 spot;
   void main(){
     v=uv;
     float t=1.-v.y;
     float lip=1.-smoothstep(.035,.46,t);
     float beat=seconds-2.94*t;
     float froth=sin(position.x*3.1+beat*3.2)*sin(beat*2.3+position.x*1.2);
     spot=position;
     spot.y+=lip*(.82+.13*froth);
     spot.z+=lip*(.93+.38*froth);
     float breeze=t*t*(.41*sin(beat*2.26+position.x*.8)+.23*sin(beat*3.29));
     spot.x+=breeze+(v.x-.5)*t*t*1.39;
     spot.z+=t*(.32*sin(beat*1.96+position.x)+.27*froth);
     gl_Position=projectionMatrix*modelViewMatrix*vec4(spot,1.);
   }`;
 material.fragmentShader=`
   uniform float seconds,nightfall;
   uniform sampler2D pigment;
   varying vec2 v;
   varying vec3 spot;
   void main(){
     float t=1.-v.y;
     float swift=t-seconds*.329;
     float edge=abs(v.x-.5)*2.;
     float breaks=smoothstep(.38,.95,t);
     float bank=smoothstep(.67,1.,edge);
     float u=spot.x*.085;
     vec4 eddy=texture2D(pigment,vec2(u*.56,swift*.92));
     float swirl=eddy.b*.046+eddy.a*.012;
     vec4 jet=texture2D(pigment,vec2(u+swirl,swift*1.14));
     vec4 lace=texture2D(pigment,vec2(spot.x*.31+swirl*1.6,swift*3.7+t*.1));
     vec4 streak=texture2D(pigment,vec2(u*.48+swirl*.15,t*.16));
     float torn=.86+.2*eddy.a+.17*jet.b-.105*breaks;
     if(edge>torn||(jet.a+.56*lace.a+.3*eddy.b<(.52*breaks+.46*bank)*bank))discard;
     float glass=smoothstep(.22,.73,streak.b*.43+jet.a*.28+eddy.a*.29);
     float silt=.12*lace.a+.26*eddy.b+jet.a*.42+.26*streak.a+.076*bank;
     float spray=smoothstep(.55,.8,silt+.12*breaks);
     vec3 foam=vec3(.92,1.,1.);
     vec3 glacial=mix(vec3(.014,.184,.302),vec3(.079,.648,.726),glass);
     float sill=1.-smoothstep(.085,.3,t+.086*(jet.b-.5));
     float impact=smoothstep(.64,1.01,t+.166*eddy.b);
     float froth=max(.87*sill,.82*impact);
     float taper=1.-smoothstep(.59,1.,edge);
     vec3 river=mix(glacial,vec3(.51,.896,.876),.28*bank+.18*jet.b);
     river=mix(river,foam,clamp(max(froth,spray)+.17*lace.g+.15*bank,0.,1.));
     float direct=.79+.23*smoothstep(.1,.31,t)-.12*taper*(1.-glass);
     river=river*direct+vec3(.18,.14,.076)*smoothstep(.73,.93,lace.a)*jet.a;
     float air=.11*smoothstep(27.,122.,distance(cameraPosition,spot));
     river=mix(river,vec3(.46,.78,.99),air);
     gl_FragColor=vec4(mix(river,river*vec3(.25,.27,.54)+vec3(.011,.024,.063),nightfall),1.);
     #include <colorspace_fragment>
   }`;
}

// A few filaments peel off the lips at different horizontal speeds.
// Curves start on the existing mesh, not on a second rectangular waterfall.
export function filaments(parent,water,art){
 const g=new T.BufferGeometry(),pos=[],uv=[],params=[],indices=[];
 const {position:p,uv:grid}=water.geometry.attributes;
 const jets=[.047,.133,.32,.448,.65,.79,.89,.96];
 let seed=231772;
 const random=()=>(seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
 // Read the across-stream profile where the native sheet starts. This
 // stays valid if another version of the source increases its resolution.
 const lips=[];
 for(let i=0;i<p.count;i++){
   if(grid.getY(i)!==1)continue;
   let row=lips.at(-1);
   if(!row||grid.getX(i)<grid.getX(row.at(-1)))lips.push(row=[]);
   if(!row.length||grid.getX(i)>grid.getX(row.at(-1)))row.push(i);
 }
 for(const row of lips){
   const thin=Math.abs(p.getX(row.at(-1))-p.getX(row[0]))<3;
   for(const u of thin?[.13,.74]:jets){
     const k=row[Math.round(u*(row.length-1))],x=p.getX(k),y=p.getY(k)+.74,z=p.getZ(k)+.83;
     const wind=(random()-.5)*3.8+(u-.5)*2.5;
     const advance=18.9+random()*8.9,spread=.07+.31*random(),phase=random();
     for(let i=0;i<=27;i++){
       const t=i/27,base=pos.length/3;
       for(const side of [-1,1]){
         pos.push(x+wind*t*t+side*spread*(.68+t),y-t*t*(y+.6),z+t*advance);
         uv.push(side,t);params.push(phase,x);
       }
       if(i<27)indices.push(base,base+2,base+1,base+1,base+2,base+3);
     }
   }
 }
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setAttribute('lip',new T.Float32BufferAttribute(params,2));g.setIndex(indices);
 const streams=new T.Mesh(g,new T.ShaderMaterial({
   side:T.DoubleSide,transparent:true,forceSinglePass:true,depthWrite:false,
   uniforms:{pigment:{value:art.pigment},seconds:art.wind,nightfall:art.nightfall},
   vertexShader:`
     uniform float seconds;attribute vec2 lip;varying vec4 trail;
     void main(){
       vec3 point=position;
       float beat=seconds-uv.y*3.;
       float churn=sin(3.*beat+lip.x*12.)+.54*sin(2.21*beat+lip.y);
       float foam=smoothstep(.11,.85,uv.y);
       point.x+=churn*foam*.33;
       point.y+=churn*.11;
       point.z+=churn*foam*.49;
       trail=vec4(uv,lip);
       gl_Position=projectionMatrix*modelViewMatrix*vec4(point,1.);
     }`,
   fragmentShader:`
     uniform float seconds,nightfall;uniform sampler2D pigment;varying vec4 trail;
     void main(){
       vec4 noise=texture2D(pigment,vec2(.078*trail.x+trail.w,.95*trail.y-seconds*.32+trail.z));
       float w=1.-smoothstep(.31,1.,abs(trail.x)+.29*noise.a);
       float jet=smoothstep(.25,.77,.76*noise.a+.24*noise.b);
       float dull=1.-smoothstep(.72,1.,trail.y);
       vec3 tint=mix(vec3(.65,.926,1.),vec3(1.,.994,.873),noise.r);
       gl_FragColor=vec4(tint*mix(vec3(1.),vec3(.32,.42,.64),nightfall),w*jet*dull*.81);
       #include <colorspace_fragment>
     }`
 }));
 streams.name='절벽 끝에 흩어지는 물가닥';
 parent.add(streams);
}

// The bow is local to the spray, behind the aqueduct. Depth testing lets
// trees, the moving wheel and the arch break it up as the observer moves.
export function bow(parent,art){
 const mesh=new T.Mesh(new T.PlaneGeometry(61,26),new T.ShaderMaterial({
   depthWrite:false,transparent:true,
   uniforms:{seconds:art.wind,nightfall:art.nightfall,pigment:{value:art.pigment}},
   vertexShader:`
    varying vec2 xy;
    void main(){
      xy=position.xy+vec2(0.,12.);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
   fragmentShader:`
    varying vec2 xy;
    uniform float seconds,nightfall;uniform sampler2D pigment;
    void main(){
      vec2 field=xy-vec2((cameraPosition.x+6.)*.13,cameraPosition.y*.071-2.);
      float radius=length(field);
      float air=texture2D(pigment,xy*.023+vec2(.007,-.013)*seconds).r;
      float fringe=(radius-21.3)*.36;
      float edge=1.-smoothstep(.04,.97,abs(fringe));
      float facing=dot(normalize(cameraPosition-vec3(-6.,10.,-30.)),normalize(vec3(.55,.072,1.)));
      float power=smoothstep(.31,.99,facing)*smoothstep(-30.,-8.,cameraPosition.z);
      float limit=smoothstep(1.3,9.,xy.y)*(1.-smoothstep(18.,24.,xy.y));
      vec3 blue=vec3(.23,.44,1.);
      vec3 band=mix(blue,vec3(.21,1.,.58),smoothstep(-.56,-.02,fringe));
      band=mix(band,vec3(1.,.84,.16),smoothstep(-.15,.18,fringe));
      band=mix(band,vec3(1.,.17,.08),smoothstep(.18,.51,fringe));
      float cloud=smoothstep(.16,.63,air);
      float alpha=edge*power*limit*(.17+.24*cloud)*(1.-nightfall);
      gl_FragColor=vec4(mix(band,vec3(1.),.12),alpha);
      #include <colorspace_fragment>
    }`
 }));
 mesh.name='물안개에 걸린 무지개';mesh.position.set(-6,12,-27.5);mesh.renderOrder=2;
 parent.add(mesh);
}
