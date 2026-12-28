import * as T from 'three';

// Depth-test an expanded, invisible box against the opaque scene. Only
// static, non-shadow-casting art may opt in. Leave gameplay, the in-game
// camera's rays, the shadow pass and screenshots from other cameras alone.
export function courtVisibility(room,renderer){
 const gl=renderer.getContext(),scene=room.scene;
 if(!renderer.capabilities.isWebGL2||!gl.createQuery)return null;
 const target=gl.ANY_SAMPLES_PASSED_CONSERVATIVE;
 const geometry=new T.BoxGeometry(),ink=new T.MeshBasicMaterial({
   transparent:true,colorWrite:false,depthWrite:false,depthTest:true
 });
 const slots=[],view=new T.Frustum(),matrix=new T.Matrix4();
 const doors=Object.values(room.dungeon?.doors??{});
 let frame=0,mask=0;
 const stats={tests:0,skipped:0,last:[]};
 function watch(mesh){
   if(!mesh?.isMesh||mesh.castShadow||mesh.isInstancedMesh)return;
   const box=new T.Box3().setFromObject(mesh,true).expandByScalar(.24);
   if(box.isEmpty())return;
   const probe=new T.Mesh(geometry,ink);
   probe.name='Curtain check';probe.renderOrder=-100;probe.visible=false;
   box.getCenter(probe.position);box.getSize(probe.scale);scene.add(probe);
   const slot={mesh,box,probe,eye:new T.Vector3(),turn:new T.Quaternion(),lens:new T.Matrix4()};
   slot.phase=slots.length%3;
   slots.push(slot);
   probe.onBeforeRender=()=>{
     slot.query??=gl.createQuery();
     if(!slot.query)return;
     gl.beginQuery(target,slot.query);slot.pending=true;stats.tests++;
   };
   probe.onAfterRender=()=>{if(slot.pending)gl.endQuery(target)};
 }
 const court=room.shrineJewels?.root;
 for(const name of ['Keeper','Orrery','Pavement'])watch(court?.getObjectByName(name));
 for(const mesh of room.vista?.children??[])if(mesh.name.endsWith('_Court'))watch(mesh);
 return {
   stats,
   draw(camera){
     frame++;stats.last.length=0;
     camera.updateMatrixWorld();
     view.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
     mask=doors.reduce((m,d,i)=>m|(d.opened?1<<i:0),0);
     for(const s of slots){
       if(s.pending&&gl.getQueryParameter(s.query,gl.QUERY_RESULT_AVAILABLE)){
         s.hidden=!gl.getQueryParameter(s.query,gl.QUERY_RESULT);
         s.pending=false;
       }
       const eligible=s.box.distanceToPoint(camera.position)>17&&view.intersectsBox(s.box);
       // Never block on the GPU or trust an old negative result after
       // movement, teleportation, opening a door or rotating the lens.
       if(!eligible||mask!==s.mask||frame-s.at>9||!camera.projectionMatrix.equals(s.lens)||
           camera.position.distanceToSquared(s.eye)>.0025||Math.abs(camera.quaternion.dot(s.turn))<.9999999){
         s.hidden=false;
       }
       if(s.hidden){
         s.mesh.layers.disable(0);stats.last.push(s.mesh.name);stats.skipped++;
       }
       // A stationary view can reuse its answer. Spread depth probes
       // across frames instead of drawing every hidden box every frame.
       const due=!s.at||frame-s.at>=(s.hidden?5:8);
       if(eligible&&!s.pending&&due&&frame%3===s.phase){
         s.eye.copy(camera.position);s.turn.copy(camera.quaternion);s.lens.copy(camera.projectionMatrix);
         s.mask=mask;s.at=frame;s.probe.visible=true;
       }
     }
     try{renderer.render(scene,camera)}
     finally{
       for(const s of slots){
         s.probe.visible=false;
         if(s.hidden)s.mesh.layers.enable(0);
       }
     }
   },
   dispose(){for(const s of slots)if(s.query)gl.deleteQuery(s.query)}
 };
}
