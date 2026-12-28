import * as T from 'three';
import {SNOW} from './gale.js';

// The western roof holds the second sheet. The colour of each building
// remains a landmark from the far side of the falls and from above.
export const lodges=[[-15,-3.1],[15,-5.1],[-15.8,-15.8]];

function paint(dusk){
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 mat.onBeforeCompile=s=>{
   s.uniforms.evening=dusk;
   s.vertexShader='attribute float roofPanel;varying vec3 cabin;varying float address;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     cabin=position;
     address=roofPanel*(instanceMatrix[3].x>0.?1.:instanceMatrix[3].z<-10.?2.:0.);
   `);
   s.fragmentShader='varying vec3 cabin;varying float address;uniform float evening;\n'+s.fragmentShader
    .replace('#include <color_fragment>',`
     #include <color_fragment>
     vec3 paint=diffuseColor.rgb;
     float grain=sin(cabin.y*93.+3.8*sin(cabin.x*5.1+cabin.z*1.73))*(1.-smoothstep(.029,.079,fwidth(cabin.y)));
     float bands=sin(cabin.z*9.1+cabin.y*6.4+grain*.33)*sin(cabin.x*13.77-cabin.y*2.);
     float tint=smoothstep(.08,.21,paint.r)*(1.-smoothstep(.139,.277,paint.g))*
       (1.-smoothstep(.12,.24,paint.b));
     if(address>.5) {
       vec3 hue=address<1.5?vec3(.112,.46,.618):vec3(.973,.456,.111);
       diffuseColor.rgb=mix(paint,hue*(paint.r+.03)*.82+paint*.12,tint);
     }
     diffuseColor.rgb*=(1.+.031*bands+.026*grain);
     float windowPane=smoothstep(.87,.984,paint.r)*smoothstep(.16,.39,paint.g)*(1.-smoothstep(.15,.34,paint.b));
    `).replace('#include <opaque_fragment>',`
     outgoingLight+=windowPane*(.53+.66*evening)*vec3(1.,.425,.079)*(.6+paint.g*.77);
     outgoingLight+=.063*diffuseColor.rgb+.012*vec3(.62,.41,.8);
     #include <opaque_fragment>
    `);
 };
 return mat;
}

export function sortingHouses(parent,dusk,raw){
 let ready=false;
 return kit=>{
   if(!kit||ready)return;
   const group=new T.Group(),wood=paint(dusk),pose=new T.Object3D(),pi=Math.PI;
   group.name='세 채의 산장';
   const parts=new Map();
   function place(key,x,y,z,yaw=0){
     if(!parts.has(key))parts.set(key,[]);
     pose.position.set(x,SNOW+y,z);pose.rotation.y=yaw;pose.updateMatrix();
     parts.get(key).push(pose.matrix.clone());
   }
   for(const [x,z] of lodges){
     place('Frame',x,0,z);
     place('Door',x,0,z+2.471);
     place('Pane',x,0,z-2.47,pi);
     place('Chimney',x-1.82,4.45,z-.72);
     for(const s of [1,-1]){
       const turn=s>0?0:pi;
       place('Roof',x,0,z,turn);
       place('Wings',x,0,z+s*2.47,turn);
       place('Side',x+s*2.97,0,z,s*pi/2);
       for(const u of [-1.875,1.875])place('Pane',x+u,0,z+s*2.47,turn);
     }
   }
   for(const [key,placements] of parts){
     const name='Lodge'+key,g=kit[name],mesh=new T.InstancedMesh(g,wood,placements.length);
     g.setAttribute('roofPanel',new T.BufferAttribute(new Uint8Array(g.attributes.position.count).fill(+(key==='Roof')),1));
     mesh.name=name;mesh.castShadow=mesh.receiveShadow=true;
     placements.forEach((m,i)=>mesh.setMatrixAt(i,m));
     mesh.computeBoundingSphere();group.add(mesh);
   }
   parent.add(group);
   // The fallback may share shapes and materials with other glacier props.
   // Release the instance buffers only.
   raw.removeFromParent();
   for(const o of raw.children){
     if(o.isInstancedMesh)o.dispose();else o.geometry?.dispose();
   }
   ready=true;
 };
}
