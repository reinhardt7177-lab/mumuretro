// C++ 지형 코어가 이전 JS 높이장과 같은 별을 만드는지 비교한다.
// node tools/check-terrain-core.cjs          기록해 둔 값과 비교
// node tools/check-terrain-core.cjs --record 새 기준을 기록(지형을 일부러 바꿨을 때만)
// JOURNEY_SOURCE=다른 src 폴더              그 폴더의 코드로 실행
const {spawn}=require('node:child_process'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),golden=path.join(__dirname,'v2-landscape/terrain-golden.json'),port=5561;
const server=spawn(process.execPath,[path.join(__dirname,'serve-local.cjs'),String(port)],{cwd:root,stdio:'ignore'});
async function run(){
  await new Promise(done=>setTimeout(done,800));
  const browser=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist','--mute-audio']});
  try{
    const page=await browser.newPage(),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/counter.js',r=>r.fulfill({contentType:'application/javascript',body:''}));
    if(process.env.JOURNEY_SOURCE)await page.route('**/src/**',r=>r.fulfill({contentType:'application/javascript',body:fs.readFileSync(path.join(process.env.JOURNEY_SOURCE,new URL(r.request().url()).pathname.slice(4)))}));
    await page.goto(`http://127.0.0.1:${port}/classic.html`);
    await Promise.race([page.waitForFunction(()=>window.game,null,{timeout:45000}),
      new Promise((_,fail)=>page.on('console',m=>{if(m.text().startsWith('[mumu boot]'))fail(Error(m.text()))}))]);
    const actual=await page.evaluate(async()=>{
      const {Vector3}=await import('three'),{planet,carpet,scatter,shrines,forage,planetPathAt,worldTrails,meadowField}=game,out={};
      const put=async(name,array)=>{const h=await crypto.subtle.digest('SHA-256',array);out[name]=[...new Uint8Array(h)].slice(0,12).map(v=>v.toString(16).padStart(2,'0')).join('')};
      for(const [name,mesh] of [['soil',planet.mesh],['grass',carpet.mesh]]){
        const g=mesh.geometry;for(const [key,a] of Object.entries({...g.attributes,index:g.index}))if(a)await put(name+'.'+key,a.array);
      }
      const n=20000,field={height:[],slope:[],cover:[],path:[],lift:[]},d=new Vector3();
      for(let i=0;i<n;i++){
        const y=1-(i+.5)/n*2,r=Math.sqrt(1-y*y),a=i*2.399963229728653;d.set(r*Math.cos(a),y,r*Math.sin(a));
        field.height.push(planet.heightAt(d));field.slope.push(planet.slopeDegAt(d));field.cover.push(scatter.grassAt(d));field.path.push(planetPathAt(d));field.lift.push(carpet.liftAt(d));
      }
      for(const [key,list] of Object.entries(field))await put('field.'+key,new Float64Array(list.map(v=>Math.round(v*1e9)+0))); // 1나노미터
      await put('scatter.bodies',new Float64Array(scatter.colliders.flatMap(c=>[...c.dir.toArray(),c.r,c.height])));
      const matrices=scatter.meshes.map(m=>m.instanceMatrix.array),all=new Float32Array(matrices.reduce((s,a)=>s+a.length,0));let at=0;for(const a of matrices){all.set(a,at);at+=a.length}
      await put('scatter.matrices',all);
      await put('sites',new Float64Array(shrines.shrines.flatMap(s=>(s.dir||s.spot?.dir||s.pos).toArray())));
      await put('trails',new Float64Array(worldTrails.routes.flatMap(r=>r.dirs.flatMap(v=>v.toArray()))));
      out.meadowAtlas=String(meadowField.loaded)+' '+meadowField.signature;
      out.triangles=planet.mesh.geometry.index.count/3;
      return out;
    });
    if(errors.length)throw Error(errors.join('\n'));
    if(process.argv.includes('--record')){fs.writeFileSync(golden,JSON.stringify(actual,null,1)+'\n');console.log('RECORDED',Object.keys(actual).length);return}
    const expected=JSON.parse(fs.readFileSync(golden));let bad=0;
    for(const key of new Set([...Object.keys(expected),...Object.keys(actual)]))if(expected[key]!==actual[key]){bad++;console.log('DIFF',key,expected[key],actual[key])}
    if(bad)process.exitCode=1;else console.log('PASS',Object.keys(expected).length,'지형 메시·산포·길은 비트까지, 높이장은 1nm까지 이전과 같다');
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.kill());
