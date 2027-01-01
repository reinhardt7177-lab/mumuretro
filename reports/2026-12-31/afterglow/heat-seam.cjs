// In Chrome's WebGL driver, compare the lava shader on either side of
// an integer noise boundary. One colour step is just 1/255 of the range.
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright');
const shader=fs.readFileSync(path.resolve('src/v2/stirred.js'),'utf8');
const noise=shader.split('const NOISE=' + String.fromCharCode(96))[1].split(String.fromCharCode(96))[0];
const fragment=shader.split('function lava(')[1].split('fragmentShader:'+String.fromCharCode(96))[1].split('#include <colorspace_fragment>')[0]
 .replace('$'+'{NOISE}',noise).replace('varying','in').replace('gl_FragColor','colour')+'}';
const out=fs.mkdtempSync(path.resolve('tmp','awakening-surface-'));console.log(out);
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist']});
 const errors=[];
 try{
   const p=await browser.newPage({viewport:{width:640,height:480}});
   p.on('pageerror',e=>errors.push(e.message));
   const {result,curtain}=await p.evaluate(([source,fragment])=>{
     const screen=document.createElement('canvas'),w=screen.width=1024,h=screen.height=128;
     const gl=screen.getContext('webgl2',{antialias:false});if(!gl)throw Error('WebGL2 required');
     gl.disable(gl.DITHER);
     let program=gl.createProgram();
     function compile(kind,text){
       const s=gl.createShader(kind);
       gl.shaderSource(s,'#version 300 es\nprecision highp float;\n'+text);gl.compileShader(s);
       if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
       gl.attachShader(program,s);
     }
     compile(gl.VERTEX_SHADER,'void main(){vec2 p=vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position=vec4(p*2.-1.,0.,1.);}');
     compile(gl.FRAGMENT_SHADER,source+'\nuniform float offset;\nout vec4 colour;\n'+
       'void main(){float x=floor(gl_FragCoord.x*.5)-256.+offset;float y=gl_FragCoord.y-63.5;'+
       'float a=mod(floor(gl_FragCoord.x),2.)==0.?-.002:.002;'+
       'vec2 u=vec2(x+a,y+.35);vec2 v=vec2(x+.37,y+a);'+
       'colour=vec4(noise(u),noise(v),noise(u.yx),1.);}');
     gl.linkProgram(program);
     if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
     gl.useProgram(program);
     const arr=new Uint8Array(w*h*4);
     const groups=[];
     for(const offset of [0,512,2048,8192]){
       gl.uniform1f(gl.getUniformLocation(program,'offset'),offset);
       gl.drawArrays(gl.TRIANGLES,0,3);
       gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,arr);
       let bad=0,max=0,lo=255,hi=0;
       for(let i=0;i<arr.length;i+=8)for(let j=0;j<3;j++){
         const d=Math.abs(arr[i+j]-arr[i+4+j]);max=Math.max(max,d);
         lo=Math.min(lo,arr[i+j]);hi=Math.max(hi,arr[i+j]);
         if(d>2)bad++;
       }
       if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL readback failure');
       groups.push({offset,samples:w*h/2*3,lo,hi,bad,max});
     }
     // Use the real molten surface, including the moving sine warp and
     // colour ramps. Sample the 3.1 m vertical fall at 2048 heights.
     const width=screen.width=2048,height=screen.height=384;
     gl.viewport(0,0,width,height);gl.disable(gl.DITHER);
     program=gl.createProgram();
     compile(gl.VERTEX_SHADER,'out vec2 p,vTile;void main(){vec2 t=vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);vTile=t.yx;p=(vTile-.5)*vec2(1.86,3.1);gl_Position=vec4(t*2.-1.,0.,1.);}');
     compile(gl.FRAGMENT_SHADER,'out vec4 colour;\n'+fragment);
     gl.linkProgram(program);
     if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
     gl.useProgram(program);gl.uniform2f(gl.getUniformLocation(program,'flow'),0,-1.25);
     const bytes=new Uint8Array(width*height*4),curtain=[];
     for(const t of [.04,2.28,6.94,11.74,27.86,72.97,183.18,577.31,1264.21,3599.67]){
       gl.uniform1f(gl.getUniformLocation(program,'time'),t);
       gl.drawArrays(gl.TRIANGLES,0,3);
       gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
       const delta=new Float32Array(width);
       for(let y=0;y<height;y++)for(let x=1;x<width;x++){
         const k=4*(y*width+x)+1;
         delta[x]+=Math.abs(bytes[k]-bytes[k-4])/height;
       }
       let peak=0,at=0;
       for(let x=1;x<width;x++)if(delta[x]>peak){peak=delta[x];at=x}
       delta.sort();
       curtain.push({t,at,peak:+peak.toFixed(2),middle:+delta[width/2].toFixed(2),p99:+delta[Math.floor(width*.99)].toFixed(2)});
       if(gl.getError()!==gl.NO_ERROR)throw Error('Framebuffer test failed');
     }
     return {result:groups,curtain};
   },[noise,fragment]);
   fs.writeFileSync(path.join(out,'seams.json'),JSON.stringify({errors,result,curtain},null,2)+'\n');
   console.log(result,curtain);
   assert.deepEqual(errors,[]);
   assert.ok(curtain.every(r=>r.middle>.1&&r.peak<Math.max(7,r.p99*3)),'a horizontal break runs through the complete lava material');
   assert.ok(result.every(row=>row.lo<24&&row.hi>230),'noise has visible contrast');
   assert.ok(result.every(row=>!row.bad),'a visible seam remains across the molten curtain');
   console.log('PASS · lava field across x, y and transposed coordinates');
 }finally{await require('../../../tools/end-play.cjs')(browser)}
})().catch(e=>{console.error(e);process.exitCode=1});
