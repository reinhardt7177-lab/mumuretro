import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Share the distant cliffs' grain tile. Project along the stone itself,
// including the side faces. The brush marks stay fixed while walking past.
export function ageStone(mesh,pigment){
 if(!pigment)return;
 const m=mesh.material;
 m.customProgramCacheKey=()=>'quarry';
 m.onBeforeCompile=s=>{
   s.uniforms.striation={value:pigment};
   s.vertexShader='varying vec3 vCut;\n'+s.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\n vCut=position;');
   s.fragmentShader='varying vec3 vCut; uniform sampler2D striation;\n'+s.fragmentShader
     .replace('#include <color_fragment>',`#include <color_fragment>
       vec2 face=vCut.xy+vCut.z*vec2(.62,-.77);
       vec3 cut=texture2D(striation,face*.318).rgb;
       vec3 glaze=diffuseColor.rgb;
       float hue=max(max(glaze.r,glaze.g),glaze.b)-min(min(glaze.r,glaze.g),glaze.b);
       float chalk=1.-smoothstep(.32,.55,hue);
       float grain=(cut.b-.5)*.45+(cut.r-.5)*.29-.09*cut.g-.19*pow(cut.g,5.);
       float patina=(1.-smoothstep(.14,.83,vCut.y))*(.06+.31*cut.r);
       float edge=smoothstep(1.13,1.49,length(vCut.xz))*(1.-smoothstep(.13,.25,vCut.y));
       diffuseColor.rgb=glaze*(1.+grain*(.22+.77*chalk)-patina-edge*.1);
     `);
 };
}

export function halo(){
 const pieces=[new T.TorusGeometry(.637,.024,6,48).toNonIndexed()];
 for(let i=0;i<4;i++){
   const angle=i*Math.PI*.5;
   pieces.push(new T.TorusGeometry(.714,.009,4,12,1.067).toNonIndexed().rotateZ(angle+.25));
   const tip=new T.OctahedronGeometry(.085).scale(.71,1.52,.69).translate(0,.675,0).rotateZ(angle);
   pieces.push(tip);
 }
 return mergeGeometries(pieces);
}

// A table cut and two staggered belts of triangular facets catch the sun.
// Shared geometry keeps the number of draws independent of the cuts.
export function cabochon(){
 const points=[],colours=[],steps=7;
 const rows=[[-.344,.008,.5],[-.04,.286,0],[.053,.301,0],[.255,.159,.5],[.34,.042,.5]];
 function vertex(j,i){
   const [y,r,shift]=rows[j],a=(i+shift)*Math.PI*2/steps;
   points.push(Math.sin(a)*r,y,Math.cos(a)*r);
 }
 function tri(k,...indexes){
   for(const [j,i] of indexes){
     vertex(j,i);
     const l=k*(.73+.59*(j/4));
     colours.push(l,l,l);
   }
 }
 for(let j=0;j<rows.length-1;j++)for(let i=0;i<steps;i++){
   const a=[j,i],b=[j,i+1],c=[j+1,i+1],d=[j+1,i];
   const shine=(i+j*3)%4;
   tri(j===1?1.68:.56+.23*shine,a,b,d);
   tri(j===1?1.43:1.17-.14*shine,b,c,d);
 }
 for(let i=1;i<steps-1;i++)tri(1.32,[4,0],[4,i],[4,i+1]);
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(points,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colours,3));
 g.computeVertexNormals();return g;
}

// One sheet of light inside the opening. The caustic flecks and the pale
// arch rim use its coordinates, so no sprites are drawn across the masonry.
export function lightCurtain(ink,floor,spring,r){
 const shape=new T.Shape();
 shape.moveTo(-r,floor);shape.lineTo(-r,spring);
 shape.absarc(0,spring,r,Math.PI,0,true);shape.lineTo(r,floor);
 const age={value:0},open={value:1},tone=new T.Color(ink);
 const mat=new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.DoubleSide});
 mat.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{age,openGate:open,tone:{value:tone},arch:{value:new T.Vector2(r,spring)}});
   s.vertexShader='varying vec2 vPlace;\n'+s.vertexShader
     .replace('#include <begin_vertex>','#include <begin_vertex>\n vPlace=position.xy;');
   s.fragmentShader=`varying vec2 vPlace;
     uniform float age,openGate; uniform vec3 tone; uniform vec2 arch;\n`+s.fragmentShader
     .replace('#include <color_fragment>',`#include <color_fragment>
       float h=vPlace.y;
       float lip=arch.x-length(vec2(vPlace.x,max(h-arch.y,0.)));
       float wash=1.-smoothstep(0.,1.8,h);
       float phase=age*.56;
       float beam=sin(13.*vPlace.x+sin(h*2.+phase)*.67+phase);
       float cloud=sin(vPlace.x*6.5+phase*.47+h*.73);
       vec2 p=vec2(vPlace.x,h-age*.25)*vec2(3.3,2.1);
       vec2 cell=floor(p);
       float n=fract(sin(dot(cell,vec2(37.,53.)))*371.);
       vec2 a=abs(fract(p)-.5+vec2(.29*sin(phase+n*22.),.27*cos(n*41.)));
       float spark=(1.-smoothstep(.016,.074,1.6*a.x+a.y))*smoothstep(.25,.87,n);
       float rim=1.-smoothstep(.01,.086,lip);
       float gleam=.46*wash+.37*rim+.85*spark;
       float opacity=(.112+.28*wash+.12*beam*beam+.07*cloud+gleam)*openGate;
       diffuseColor=vec4(mix(tone,vec3(1.,.93,.74),clamp(.19+gleam+cloud*.11,0.,1.)),clamp(opacity,.04,.91));
     `);
 };
 const mesh=new T.Mesh(new T.ShapeGeometry(shape,16),mat);
 mesh.name='빛의 막';mesh.renderOrder=2;
 return {mesh,update(t,selected,cleared,locked){
   age.value=t;open.value=locked?.23:cleared?.58:selected?1.31:.82;
   tone.setHex(cleared?0x66debe:locked?0x7a898f:ink);
 }};
}
