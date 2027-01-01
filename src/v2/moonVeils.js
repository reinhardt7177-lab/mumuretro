// One translucent inlay for each of the three doors. Keep the warning eye
// above the first seal clear. Door visibility, camera fading and collision
// all remain with the original door. No extra mesh, texture or shadow pass.
const seals=`
 uniform float trial;
 varying float broadFace;
 float stroke(float gap,float width,float px){
   return 1.-smoothstep(max(0.,width-px*.44),width+px*.63,gap);
 }
 float bar(vec2 p,vec2 a,vec2 b){
   vec2 axis=b-a;
   return length(p-a-axis*clamp(dot(p-a,axis)/dot(axis,axis),0.,1.));
 }
 float rectangle(vec2 p,vec2 radii){
   vec2 d=abs(p)-radii;
   return max(d.x,d.y);
 }
 float sparkle(vec2 p){
   vec2 v=abs(p);
   return max(.31*v.x+v.y,v.x+.31*v.y)+.91*min(v.x,v.y);
 }
 vec4 coatOfArms(vec2 p,float px){
   float r=length(p);
   vec2 a=abs(p);
   vec3 enamel=vec3(.012,.029,.099)+.049*(.6+p.y);
   vec3 ivory=vec3(.81,1.,.98);
   vec3 alloy=mix(vec3(.84,.39,.089),vec3(1.18,.899,.48),.53+.45*sin(7.*p.y-3.*p.x));
   vec3 aqua=vec3(.21,.91,1.);
   vec3 metal=enamel;
   float lit=0.,gold=0.,ice=0.;
   if(trial<1.5){
     // An ivory column, the crescent light and the shadow to its left.
     vec2 c=p+vec2(.091,.035);
     float cap=rectangle(vec2(c.x,abs(c.y)-.263),vec2(.19,.04));
     float flutes=rectangle(vec2(abs(c.x)-.103,c.y),vec2(.025,.21));
     float stripe=rectangle(c,vec2(.024,.21));
     float penumbra=bar(p,vec2(.035,-.336),vec2(-.344,-.376));
     vec2 moon=p-vec2(.248,.209);
     float arc=max(length(moon)-.175,.157-length(moon-vec2(.082,.061)));
     lit=stroke(min(cap,min(stripe,flutes)),0.,px);
     ice=stroke(arc,0.,px);
     gold=stroke(min(penumbra,bar(p,vec2(.086,-.358),vec2(-.237,-.45))),.018,px);
     gold=max(gold,stroke(sparkle(p-vec2(.304,.239)),.063,px));
   }else if(trial<2.5){
     // Two silver facets and one continuous gold beam.
     vec2 A=vec2(-.231,.219),B=vec2(.234,-.207);
     float path=min(bar(p,vec2(-.47,-.172),A),min(bar(p,A,B),bar(p,B,vec2(.431,.146))));
     float mirrors=min(bar(p,vec2(-.367,.306),vec2(-.06,.321)),bar(p,vec2(.05,-.312),vec2(.351,-.315)));
     float dots=min(length(p-A),length(p-B));
     lit=stroke(mirrors,.039,px);
     gold=stroke(path,.026,px);
     ice=max(stroke(dots,.062,px),stroke(sparkle(p-vec2(.425,.163)),.108,px));
     gold=max(gold,stroke(length(p-vec2(-.47,-.172)),.05,px));
   }else{
     // Two hanging lenses. Their spacing echoes the paired light source.
     vec2 lens=vec2(a.x-.246,p.y+.068);
     float hood=bar(p,vec2(-.339,.244),vec2(.339,.244));
     float neck=bar(vec2(a.x,p.y),vec2(.246,.234),vec2(.246,.108));
     float glass=length(lens);
     gold=stroke(min(min(hood,neck),abs(glass-.186)),.025,px);
     lit=stroke(abs(glass-.103),.022,px);
     ice=max(stroke(sparkle(lens),.08,px),stroke(sparkle(lens+vec2(0.,.292)),.071,px));
     gold=max(gold,stroke(sparkle(p-vec2(0.,.278)),.13,px));
   }
   float rim=min(abs(r-.59),abs(r-.716));
   float hour=abs(min(min(a.x,a.y),abs(a.x-a.y)*.707));
   float stud=stroke(abs(r-.656)+hour,.052,px);
   metal=mix(metal,alloy,max(gold,stroke(rim,.018,px)));
   metal=mix(metal,ivory,lit);
   metal=mix(metal,aqua,max(ice,stud));
   return vec4(metal,1.-smoothstep(.742-px,.742+px,r));
 }
 vec4 moonVeil(vec2 p){
   vec2 a=abs(p),edge=size*.5-a;
   float px=clamp(max(fwidth(p.x),fwidth(p.y)),.003,.1);
   float border=min(min(edge.x,edge.y),(edge.x+edge.y-.407)*.707);
   // The original thick slab has four narrow edges. Keep their finish solid.
   if(broadFace<.5)return vec4(.078,.296,.409,.88);
   float flute=sin(9.4*p.x+.6*cos(p.y*1.52-phase*.56)+.37*sin(4.08*p.x+phase*.62));
   float wisp=.5+.5*cos(26.*p.x+.92*flute+p.y*.93+phase*.66);
   float ripple=.5+.5*flute;
   float glow=ripple*ripple*(.18+.82*wisp*wisp);
   float lip=1.-smoothstep(.01,.38,border);
   float bore=abs(length(p)-.817);
   vec3 blue=mix(vec3(.024,.057,.193),vec3(.118,.319,.49),.46+.45*cos(p.x*2.03-p.y*.94));
   vec3 light=vec3(.41,.91,1.);
   vec3 gold=vec3(.982,.679,.286);
   blue+=light*(.129*glow+.36*lip*lip+.13*(1.-smoothstep(.013,.18,bore)));
   float rim=stroke(abs(border-.074),.018,px);
   float inlay=stroke(abs(border-.143),.008,px);
   vec2 stud=abs(edge-vec2(.267));
   float facets=stroke(stud.x+stud.y,.093,px);
   float band=abs(a.y-.21*max(0.,a.x-.79));
   float wings=stroke(band,.014,px)*smoothstep(.69,.83,a.x)*smoothstep(.12,.27,edge.x);
   float point=stroke(sparkle(vec2(a.x-.868,p.y)),.143,px);
   float ring=stroke(bore,.012,px);
   float marks=stroke(sparkle(vec2(a.x-(trial<1.5?0.:trial<2.5?.126:.238),p.y+.995)),.079,px);
   if(trial>2.5)marks=max(marks,stroke(sparkle(p+vec2(0.,.995)),.079,px));
   float brass=max(max(wings,point),max(facets,inlay));
   float silver=max(max(rim,ring),marks);
   vec3 colour=mix(mix(blue,gold,brass),light,silver);
   vec4 seal=coatOfArms(p,px);
   float strength=max(max(brass,silver),seal.a);
   return vec4(mix(colour,seal.rgb,seal.a),mix(.62+.126*ripple+.094*lip,1.17,strength));
 }`;

export function markMoonDoor(mesh,number,size,flow){
  const m=mesh.material;
  mesh.userData.moonSeal=number;
  m.customProgramCacheKey=()=>'chamber-moon-veil';
  m.onBeforeCompile=shader=>{
    shader.uniforms.trial={value:number};
    shader.uniforms.size={value:size};
    shader.uniforms.phase=flow;
    shader.vertexShader='varying vec2 vVeil;varying float broadFace;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\n vVeil=uv; broadFace=abs(normal.z);');
    shader.fragmentShader='varying vec2 vVeil;uniform vec2 size;uniform float phase;\n'+seals+'\n'+
      shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec4 pane=moonVeil((vVeil-.5)*size);
        outgoingLight=pane.rgb;
        diffuseColor.a*=pane.a;
        #include <opaque_fragment>
      `);
  };
  m.needsUpdate=true;
}
