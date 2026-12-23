import * as T from 'three';

// Bind the WebAssembly geometry and GLSL programs to the Three.js scene.
export function highlands(parent,art){
 const {shaders,pigment,wind,nightfall}=art;
 const add=(name,geo,mat)=>{
   const mesh=new T.Mesh(geo,mat);mesh.name=name;parent.add(mesh);
 };
 const material=(key,layer=0)=>new T.ShaderMaterial({
   uniforms:{pigment:{value:pigment},seconds:wind,nightfall,stratum:{value:layer}},
   side:T.DoubleSide,vertexShader:shaders[key+'.vert'],fragmentShader:shaders.weather+shaders[key+'.frag']
 });
 ['쌍봉 설릉','폭포의 절벽','여울 계곡'].forEach((name,layer)=>{
   const nx=layer?276:320,ny=layer?34:60,g=new T.BufferGeometry();
   g.setAttribute('position',new T.BufferAttribute(art.ridge(layer,nx,ny),3));
   g.setIndex(art.grid(nx,ny));g.computeVertexNormals();
   add(name,g,material('range',layer));
 });
 const firs=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
 add('고원 전나무 숲',art.geometry(0),firs);
 parent.children.at(-1).onBeforeRender=()=>firs.color.setRGB(1-.7*nightfall.value,1-.72*nightfall.value,1-.45*nightfall.value);
 add('쌍봉 빙하 다리',art.geometry(1).setIndex(art.grid(14,62)),material('ice'));
}

export function planes(parent,art,id,name,mat,tilt=0){
 const data=art.batch(id),m=new T.InstancedMesh(new T.PlaneGeometry(),mat,data.count);
 const matrix=new T.Matrix4(),scale=new T.Vector3();
 for(let i=0;i<data.count;i++){
   const [x,y,z,w,h,opacity]=data.array.subarray(i*6,i*6+6);
   m.setMatrixAt(i,matrix.makeRotationZ(tilt).scale(scale.set(w,h,1)).setPosition(x,y,z));
   m.setColorAt(i,new T.Color(opacity,1,1));
 }
 m.name=name;parent.add(m);return m;
}
