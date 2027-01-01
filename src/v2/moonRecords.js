import * as T from 'three';

// Paint the real puzzle text, including each later hint, onto a lapis tablet.
// Both sides share a texture. Turning back from the puzzle never mirrors the letters.
function engrave(cv,title,body,dim,fit){
  const c=cv.getContext('2d'),w=cv.width,h=cv.height;
  const sky=c.createLinearGradient(0,0,w*.21,h);
  sky.addColorStop(0,dim?'#18253c':'#233a5a');
  sky.addColorStop(.57,'#10182f');sky.addColorStop(1,'#172045');
  c.fillStyle=sky;c.fillRect(0,0,w,h);
  const metal=c.createLinearGradient(0,0,w,0);
  for(const [t,color] of [[0,'#b28248'],[.25,'#ffe4a2'],[.5,'#bd8f57'],[.75,'#ffe4a2'],[1,'#ad804a']])metal.addColorStop(t,color);
  c.lineJoin='round';c.strokeStyle=metal;
  for(const d of [9,21]){
    c.lineWidth=d===9?10:3;
    c.beginPath();
    for(const [x,y] of [[d,d+37],[d+37,d],[w-d-37,d],[w-d,d+37],[w-d,h-d-37],[w-d-37,h-d],[d+37,h-d],[d,h-d-37]])c.lineTo(x,y);
    c.closePath();c.stroke();
  }
  function compass(x,y,r){
    c.fillStyle=dim?'#9ba8d0':'#a8f7ff';c.beginPath();
    for(let i=0;i<8;i++){
      const k=i%2?.34:1;
      c.lineTo(x+Math.cos(i*Math.PI/4)*k*r,y+Math.sin(i*Math.PI/4)*k*r*1.35);
    }
    c.closePath();c.fill();
  }
  for(const s of [-1,1]){
    const x=w/2+s*(w/2-47);
    compass(x,47,13);compass(x,h-47,13);
    c.fillStyle=metal;c.fillRect(x-1,77,2,h-154);
  }
  c.textAlign='center';c.textBaseline='middle';
  c.font='700 59px "Malgun Gothic","Apple SD Gothic Neo",system-ui,sans-serif';
  c.fillStyle=dim?'#c9d8f0':'#ffe29b';c.fillText(title,w/2,80);
  const span=c.measureText(title).width/2+42;
  for(const s of [-1,1]){
    compass(w/2+s*span,78,12);
    c.fillStyle=metal;c.fillRect(w/2+s*(span+30),77,s*(w/2-span-135),3);
  }
  const text=dim?'방을 살피다 보면 열려요':body.replace('들킨다. 기둥','들킨다.\n기둥');
  const {font,lines}=fit(c,text,w-132,h-145,700,28,76);
  c.fillStyle=dim?'#bacce2':'#fff8e5';
  const step=font*1.2;
  lines.forEach((v,i)=>c.fillText(v,w/2,(h+97)/2+(i-(lines.length-1)/2)*step));
  const maxLineWidth=Math.max(0,...lines.map(s=>c.measureText(s).width));
  return {title,body,dim,font,lines,maxLineWidth,width:w,height:h,fits:maxLineWidth<=w-132&&lines.length*step<=h-145};
}

// The same angle and projected corners control every vertex on either face.
// A narrow crop or an oblique view behind the gatepost reveals the enamel
// moon. The compass remains readable while the inscription is out of view.
function enamel(material){
  material.customProgramCacheKey=()=>'moon-inscription';
  material.onBeforeCompile=shader=>{
    shader.vertexShader='varying float folded;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      mat4 clip=projectionMatrix*modelViewMatrix;
      float edgeOfText=0.;
      for(int i=0;i<4;i++){
        vec4 p=clip*vec4(i<2?-1.56:1.56,(i==0||i==2)?-.56:.56,0.,1.);
        edgeOfText=max(edgeOfText,max(abs(p.x),abs(p.y))/max(.01,p.w));
      }
      float faceOn=abs(dot(normalize(modelViewMatrix[2].xyz),normalize(modelViewMatrix[3].xyz)));
      float cropped=smoothstep(1.,1.065,edgeOfText);
      float distant=smoothstep(15.,21.,-modelViewMatrix[3].z);
      folded=max(max(cropped,distant),1.-smoothstep(.812,.878,faceOn));
    `);
    shader.fragmentShader='varying float folded;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      if(folded>.001){
        vec2 p=(vMapUv-.5)*vec2(2.5,1.);
        vec2 q=abs(p);
        float px=clamp(fwidth(p.x)+fwidth(p.y),.002,.036);
        float frame=min(1.179-q.x,.422-q.y);
        float ring=abs(length(p)-.324);
        float moon=max(length(p)-.247,.221-length(p-vec2(.107,.074)));
        float wing=abs(q.y-.069-.067*cos(q.x*6.44));
        float star=abs(q.x-.785)*1.61+q.y;
        float rays=(1.-smoothstep(.006,.006+px,wing))*smoothstep(.31,.36,q.x)*(1.-smoothstep(.94,1.09,q.x));
        float gem=1.-smoothstep(.064,.064+px,star);
        float line=1.-smoothstep(.005,.005+px,min(min(ring,abs(frame)),abs(star-.151)));
        vec3 sky=mix(vec3(.006,.01,.034),vec3(.026,.073,.137),.52+.47*cos(p.x*5.+p.y));
        vec3 brass=mix(vec3(.37,.17,.054),vec3(.93,.71,.278),.54+.46*sin((p.x+p.y)*6.3));
        // Let the lettering clear first. At a fixed middle distance the
        // decoration and the instruction must never be superimposed.
        vec3 paper=mix(diffuseColor.rgb,sky,smoothstep(0.,.41,folded));
        vec3 seal=mix(sky,brass,clamp(line*.85+rays*.9+(1.-smoothstep(0.,px,moon)),0.,1.));
        diffuseColor.rgb=mix(paper,mix(seal,vec3(.29,.94,1.),gem),smoothstep(.41,.91,folded));
      }
    `);
  };
}

// Neither surface receives scene shadows. The four live silhouettes are the
// only dark shapes on the exposed floor. Marks stop at the two waiting areas.
function shadeStone(mat,rest){
  mat.customProgramCacheKey=()=>rest?'moon-wait':'moon-ivory';
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 pTile;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      vec4 point=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        point=instanceMatrix*point;
      #endif
      pTile=(modelMatrix*point).xz;
    `);
    shader.fragmentShader='varying vec2 pTile;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float x=abs(pTile.x);
      float ripple=sin(pTile.x*3.31+1.83*sin(pTile.y*2.18)+pTile.y*3.69);
      float grain=.5+.5*sin(11.3*pTile.y+4.93*ripple);
      diffuseColor.rgb*=1.+.043*ripple+.016*grain;
      ${rest?`
        float y=abs(abs(pTile.y+3.)-6.9);
        float px=clamp(fwidth(pTile.y),.011,.073);
        float trim=abs(y-.965);
        vec2 t=vec2(abs(fract(x*.5)-.5)*2.,y);
        float joint=min(t.x,abs(y-.55));
        float band=1.-smoothstep(.011,.011+px,trim);
        float star=1.-smoothstep(.084,.084+px,abs(fract(x*.5)-.5)*1.5+trim);
        diffuseColor.rgb*=.82+.18*smoothstep(0.,.036+px,joint);
        diffuseColor.rgb+=vec3(.003,.005,.008)*grain;
        diffuseColor.rgb+=vec3(.083,.092,.127)*smoothstep(.64,1.09,y);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.31,.228,.114),max(band*.69,star));
      `:`
        diffuseColor.rgb*=vec3(.914,.963,1.104);
        diffuseColor.rgb+=vec3(.017,.018,.021)*smoothstep(.4,.91,ripple);
      `}
    `);
  };
}

export function moonRecords(room){
  if(!room.shadowBoards)return;
  const records=[],frame=new T.MeshLambertMaterial({color:0x322961});
  const page=new T.PlaneGeometry(3.64,1.46),slab=new T.BoxGeometry(3.735,1.55,.21);
  const inWorkshop=room.dungeon.rectOf('r3').z1;
  for(const [name,pair] of Object.entries(room.shadowBoards)){
    const seg=room.dungeon.rectOf(name);
    for(const side of [-1,1]){
      const board=side<0?pair.goal:pair.hint;
      const label='달의 기록 · '+name+(side<0?' · 목표':' · 힌트');
      const workshop=name==='r3',shrine=name==='shrine';
      board.useFinish(engrave,1000,400);
      // The existing workshop stand has its own colliders and moving objectives.
      // Its exterior copy shares the live text and is visible only on approach.
      const group=workshop?new T.Group():board.group;
      const face=workshop?new T.Mesh(page,board.face.material.clone()):board.face;
      enamel(face.material);
      const back=workshop?new T.Mesh(slab,frame):board.back;
      const post=workshop?null:board.post;
      group.name=label;
      if(workshop){
        board.group.name=label+' · 작업대';
        group.add(face,back);room.scene.add(group);
        records.push({group:board.group,face:board.face,inner:true});
      }else{
        face.geometry.dispose();face.geometry=page;
        back.geometry.dispose();back.geometry=slab;back.material=frame;
        if(post)post.position.y=-1.72;
      }
      board.tablet={group,face,back,post};
      const x=name==='r1'?5.43:shrine?4.41:4.93;
      group.position.set(side*x,shrine?1.73:1.986,seg.z1+(shrine?.52:.82));
      group.rotation.y=-side*.22;
      if(shrine)group.scale.setScalar(.884);
      face.position.z=.107;back.position.z=0;
      const reverse=new T.Mesh(face.geometry,face.material);
      reverse.position.copy(face.position);reverse.position.z*=-1;reverse.rotation.y=Math.PI;
      group.add(reverse);
      records.push({group,face,outer:workshop});
    }
  }
  const eye=new T.Vector3(),at=new T.Vector3();
  const exits=room.gates.map(g=>room.dungeon.rectOf(g.room).z0);
  // Basic materials on the silhouette screen have no lighting shader.
  // Mask only these flat inserts, never the light source or any collision data.
  // The glowing dials are one instanced draw shared by all three doors.
  // Fade only the same pair of dials as the pillars supporting them.
  const signal=room.interiorArt?.light?.material;
  if(signal?.isMeshBasicMaterial){
    signal.onBeforeCompile=shader=>{
      shader.uniforms.leftCourt=room.mood.edge;
      shader.vertexShader='uniform vec2 leftCourt;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        if(leftCourt.y>.45&&instanceMatrix[3].z>leftCourt.x-.80)gl_Position=vec4(0.,0.,2.,1.);
      `);
    };
    signal.customProgramCacheKey=()=>'shadow-witness-on-post';
  }
  const inserts=exits.map(()=>[]);
  // The two thresholds initially share a material with the moving shadows.
  // Clone it only on the stationary batch. The silhouette stays flat and dark.
  const silhouette=room.gates[0].gate.pillars[0]?.shadow.material;
  room.scene.updateMatrixWorld(true);
  room.scene.traverse(o=>{
    if(o.isInstancedMesh&&o.material===silhouette){
      o.material=silhouette.clone();o.material.name='Shade waiting stone';
      shadeStone(o.material,true);
    }
    if(o.material?.name==='Shade unlit paving')shadeStone(o.material,false);
    if(!o.isMesh||o.isInstancedMesh||!o.material?.isMeshBasicMaterial||o.userData.veil||!o.layers.isEnabled(0))return;
    const {z,y}=o.getWorldPosition(eye);
    const i=exits.findIndex(end=>Math.abs(z-end)<.76);
    if(i>=0&&y>.11)inserts[i].push(o);
  });
  let screened=-1;
  const quiet=matchMedia('(prefers-reduced-motion: reduce)');
  return (subject,camera,dt)=>{
    const glow=room.mood.passage?.value;
    if(glow)for(let i=0;i<3;i++){
      const level=quiet.matches?1:Math.min(1,glow.getComponent(i)+dt*.91);
      glow.setComponent(i,room.gates[i].solved?level:0);
    }
    const edge=room.mood.edge.value;
    edge.set(0,0);
    if(camera.position.z>subject.z+1)for(const end of exits){
      if(subject.z>=end||camera.position.z<end-.86)continue;
      edge.set(end,T.MathUtils.smoothstep(end-subject.z,0,.58));break;
    }
    // The reverse relief is wholly behind the opaque paper and pier.
    const watch=room.silhouetteCourt.nightWatch;
    if(watch)watch.visible=camera.position.z<room.gates[2].gate.wallZ-.19;
    const mask=edge.y>.45?exits.indexOf(edge.x):-1;
    if(mask!==screened){
      if(screened>=0)for(const item of inserts[screened])item.layers.enable(0);
      if(mask>=0)for(const item of inserts[mask])item.layers.disable(0);
      screened=mask;
    }
    for(const {group,face,outer,inner} of records){
      if(inner&&camera.position.z>inWorkshop||outer&&camera.position.z<=inWorkshop||
        Math.abs(subject.z-group.position.z)>28){
        group.visible=false;continue;
      }
      // A player can freely orbit behind either side of a tablet.
      eye.copy(camera.position).sub(group.position);
      if(eye.lengthSq()>115){group.visible=true;continue}
      group.worldToLocal(eye.copy(camera.position));
      at.copy(subject);at.y+=1;group.worldToLocal(at);
      const t=eye.z/(eye.z-at.z);
      const blocked=t>0&&t<.98&&Math.abs(eye.x+(at.x-eye.x)*t)<(inner?1.54:2.23)
        &&Math.abs(eye.y+(at.y-eye.y)*t-face.position.y)<1.45;
      group.visible=!blocked&&(Math.abs(eye.z)>.44||Math.abs(eye.x)>2.15);
    }
  };
}
