import * as T from 'three';
import {detail,layer,nightTint} from './artDirection.js';

// Colour ranges refer to the copper, cedar and glaze swatches on the workbench.
// Keep the directional shadow and fog chunks of the original Lambert shader.
export function finishMetal(shader){
 shader.uniforms.artLevel=detail;
 shader.vertexShader='varying vec3 localGrain;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalGrain=position;');
 shader.fragmentShader='varying vec3 localGrain;uniform float artLevel;\n'+shader.fragmentShader
 .replace('#include <color_fragment>',`
   #include <color_fragment>
   vec3 swatch=diffuseColor.rgb;
   float brass=smoothstep(.48,.74,swatch.r)*smoothstep(.24,.45,swatch.g)*(1.-smoothstep(.38,.72,swatch.b));
   float glaze=smoothstep(.02,.12,swatch.g-swatch.r)*(1.-smoothstep(.44,.78,swatch.b));
   if(artLevel>=2. && swatch.r>1.42*swatch.g && swatch.r<.63){
     vec3 v=localGrain;
     float fibre=dot(v,vec3(66.,6.,91.))+1.6*sin(12.*v.y+v.z*3.)+1.2*sin(v.x*16.);
     float cut=1.-smoothstep(.35,2.4,fwidth(fibre));
     diffuseColor.rgb*=1.+cut*(.075*sin(fibre)-.095*pow(.5+.5*cos(1.75*fibre),4.));
   }
 `).replace('#include <opaque_fragment>',`
   if(artLevel>=5.){
     vec3 eye=normalize(vViewPosition);
     vec3 reflected=reflect(-eye,normal);
     float rim=pow(clamp(1.-dot(normal,eye),0.,1.),3.);
     float shine=smoothstep(.01,.25,reflected.y)*(1.-smoothstep(.25,.47,reflected.y));
     float key=pow(max(0.,dot(reflected,normalize(vec3(-.42,.66,.6)))),18.);
     outgoingLight+=brass*vec3(1.,.78,.39)*(.25*shine+.46*key+.28*rim);
     outgoingLight+=glaze*vec3(.48,.84,1.)*(.09*shine+.34*key+.11*rim);
   }
   #include <opaque_fragment>
 `);
}
const ink=new T.Color(0x135456),sun=new T.Color(0xffd381);
function compass(){
 const points=[],colors=[];
 function point(a,r,h,c){
   points.push(Math.sin(a)*r,h,Math.cos(a)*r);colors.push(c.r,c.g,c.b);
 }
 for(let i=0;i<8;i++){
   const a=i*Math.PI/4;
   for(const s of [-1,1]){
     point(a,.078,.005,ink);point(a+.37*s,.138,.005,ink);point(a,i%2?.26:.39,.005,ink);
     point(a,.083,.03,sun);point(a+.27*s,.13,.009,s<0?sun:ink);point(a,i%2?.224:.35,.01,sun);
   }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(points,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();
 return g;
}
const rose=compass(),enamel=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
const patch=new T.PlaneGeometry(2,2).rotateX(-Math.PI/2);
const contact=new T.ShaderMaterial({
 transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
 vertexShader:`varying vec2 d;void main(){
   d=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
 }`,
 fragmentShader:`varying vec2 d;void main(){
   float v=1.-smoothstep(.41,1.,length(d));
   gl_FragColor=vec4(.07,.039,.078,.41*v*v);
   #include <colorspace_fragment>
 }`
});
const aura=new T.ShaderMaterial({
 uniforms:{duskStrength:nightTint},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`varying vec2 radius;varying float weight;varying vec3 tint;void main(){
   radius=uv*2.-1.;tint=instanceColor;
   vec4 pos=modelViewMatrix*instanceMatrix[3];
   weight=smoothstep(.8,2.,-pos.z)*(1.-smoothstep(14.,39.,-pos.z));
   pos.xy+=radius*length(instanceMatrix[0].xyz);pos.z+=.15;
   gl_Position=projectionMatrix*pos;
 }`,
 fragmentShader:`uniform float duskStrength;varying vec2 radius;varying vec3 tint;varying float weight;void main(){
   float d=dot(radius,radius);
   gl_FragColor=vec4(tint,weight*(.39+.42*duskStrength)*exp(-5.7*d)*max(0.,1.-d));
   #include <colorspace_fragment>
 }`
});
const lamp={PierLight:[.35,.9],Sconce:[0,.72],MoonVotive:[.225,.68]};
const foot={Cask:.87,FlowerUrn:.56,Consignment:.94,BaitTray:.5,IgnitionSocket:.67};
export function inlay(mesh,id,poses){
 function fit(g,m,level,y,r){
   const copy=new T.InstancedMesh(g,m,poses.length);
   const mount=new T.Matrix4().makeScale(r,r,r).setPosition(0,y,0);
   const matrix=new T.Matrix4();
   poses.forEach((pose,i)=>{
     copy.setMatrixAt(i,matrix.multiplyMatrices(pose,mount));
     if(m===aura)copy.setColorAt(i,new T.Color(id==='MoonVotive'?0x68ddff:0xffae46));
   });
   copy.name='공예 '+level+' · '+id;copy.computeBoundingSphere();
   mesh.add(layer(copy,level));
 }
 if(id==='Cask')fit(rose,enamel,1,1.195,1);
 if(foot[id])fit(patch,contact,6,.012,foot[id]);
 if(lamp[id])fit(patch,aura,7,...lamp[id]);
}
