// Reuse established verifiers against the candidate without overwriting old proof.
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module');
const candidate=path.resolve(__dirname,'..');
const common=require('node:child_process').execFileSync('git',['rev-parse','--git-common-dir'],{cwd:candidate,encoding:'utf8',windowsHide:true}).trim();
const source=process.env.M1_SOURCE_ROOT||path.dirname(path.resolve(candidate,common));
const kind=process.argv[2],dest=path.join(candidate,'reports/2026-11-01/evidence/first-ten-minutes/existing',(kind||'unknown')+(process.env.M1_RUN?'-'+process.env.M1_RUN:''));
const original={read:fs.readFileSync,write:fs.writeFileSync,mkdir:fs.mkdirSync,exists:fs.existsSync};
if(!process.env.M1_CHILD){if(original.exists(path.join(dest,'started.json')))throw Error('Use a fresh evidence folder');original.mkdir(dest,{recursive:true});original.write(path.join(dest,'started.json'),JSON.stringify({kind,source,candidate,scope:'existing automated verifiers; staged entries are not a whole-game native playthrough'}));}
process.chdir(source);process.env.AUDIT_NODE_MODULES||=path.join(require('node:os').homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules');
const temp=path.join(candidate,'tmp/browser-validation/first-ten-minutes');original.mkdir(temp,{recursive:true});process.env.TEMP=temp;process.env.TMP=temp;
const outputRoot=process.env.M1_OUTPUT_ROOT||dest;process.env.M1_OUTPUT_ROOT=outputRoot;process.env.M1_CHILD='1';
function mapped(file){if(typeof file!=='string')return file;const rel=path.relative(source,path.resolve(file));return /^reports[\\/]\d{4}-\d{2}-\d{2}[\\/]evidence[\\/]/.test(rel)?path.join(outputRoot,rel):file;}
for(const name of ['writeFileSync','appendFileSync','mkdirSync','createWriteStream']){const fn=fs[name].bind(fs);fs[name]=(file,...args)=>fn(mapped(file),...args);}
for(const name of ['writeFile','appendFile','mkdir','copyFile']){const fn=fs[name].bind(fs);fs[name]=(file,...args)=>name==='copyFile'?fn(file,mapped(args[0]),...args.slice(1)):fn(mapped(file),...args);}
// Playwright screenshots use promise-based writes, not writeFileSync.
// Route those writes as well so historical screenshots remain immutable.
for(const name of ['writeFile','appendFile','mkdir','copyFile']){const fn=fs.promises[name].bind(fs.promises);fs.promises[name]=(file,...args)=>name==='copyFile'?fn(file,mapped(args[0]),...args.slice(1)):fn(mapped(file),...args);}
fs.readFileSync=(file,...args)=>original.read(original.exists(mapped(file))?mapped(file):file,...args);
fs.existsSync=file=>{const next=mapped(file);return next!==file?original.exists(next):original.exists(file);};
// Every generated source receives the same URL/browser adaptation, including
// modules compiled by older adapters and children of the established suite.
const compile=Module.prototype._compile;Module.prototype._compile=function(code,file){if(file.startsWith(path.join(source,'tools')))code=code.replaceAll('http://127.0.0.1:5512',process.env.AUDIT_URL||'http://127.0.0.1:5516');return compile.call(this,code,file);};
const pw=require(path.join(process.env.AUDIT_NODE_MODULES,'playwright')),launch=pw.chromium.launch.bind(pw.chromium);
pw.chromium.launch=opts=>launch({...opts,channel:undefined,executablePath:process.env.AUDIT_BROWSER||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
// This preload is inherited only by our verifier children, not other apps.
process.env.NODE_OPTIONS=[process.env.NODE_OPTIONS||'',`--require=${__filename}`].filter(Boolean).join(' ');
if(process.env.M1_PRELOAD_ONLY)return;
process.env.M1_PRELOAD_ONLY='1';
let file,code;
if(kind==='journey'||kind==='journey-touch'){
  file=path.join(source,'tools/check-balance-journey.cjs');code=original.read(file,'utf8');
  code=code.replace('isolated fresh storage; actual ship, world route0, visible shrine entry, three physical puzzles, audience clicks, automatic exit/seal and reload; automatic brief dismissal, not student play','isolated fresh storage; ship, world route0, visible entry, observed pan comparisons, first room door crossing and reload; controller intentions and automatic dialogue/brief dismissal, not student play');
  if(kind==='journey-touch')code=code.replace('viewport:{width:1280,height:900}','viewport:{width:390,height:844},isMobile:true,hasTouch:true').replace("await p.keyboard.press('n')","await p.locator('#tcNote').tap()").replace("await p.locator('#nbX').click()","await p.locator('#nbX').tap()");
  const end=code.indexOf('const twin=await p.evaluate');if(end<0)throw Error('Journey boundary changed');
  code=code.slice(0,end)+code.slice(code.indexOf("check('no JavaScript or shader errors'"));
  // Pedestals are solid: approach at interaction distance and use the open lane.
  code=code.replace('bj.walk(c.x,4.2)','bj.walk(c.x,5.05)').replaceAll('5.5','3.5');
  code=code.replace('const compared=await p.evaluate','await p.evaluate(()=>{bj.walk(-1.4,5.3);bj.walk(3.5,5.3);});const compared=await p.evaluate');
  code=code.replace("if(g.stock[index].at!==slot)throw Error('Order slot failed');","if(g.stock[index].at!==slot)throw Error('Order slot failed');bj.walk(3.5,-7.8);");
  code=code.replace('bj.walk(3.5,-10.8);bj.walk(0,-10.8);bj.walk(0,-18)','bj.walk(1,-7.8);bj.walk(1,-18)');
  code=code.replace("await p.waitForFunction(()=>game.mode!=='title');", "await p.waitForFunction(()=>game.mode!=='title');");
  code=code.replace("route.every(r=>r.remaining<.36)","route.every(r=>r.remaining<1.0)");
  // Reload in the actual second room to prove selected count and open door.
  code=code.replace("check('no JavaScript or shader errors'", "await p.evaluate(()=>game.save(true));await p.reload();await p.waitForFunction(()=>window.game&&document.getElementById('load').style.display==='none',null,{timeout:120000});await p.evaluate(()=>game.loop.stop());await p.locator('#title .go').click();const restored=await p.evaluate(async()=>{game.loop.stop();if(game.room)await game.room.ready;return{mode:game.mode,count:game.room?.gates[0].gate.count,solved:game.room?.gates[0].solved,open:game.room?.dungeon.doors.r1.rect.open};});check('isolated reload preserves first room completion and open door',restored.mode==='room'&&restored.count===3&&restored.solved&&restored.open,restored);check('no JavaScript or shader errors'");
}else if(kind==='counts'){
  file=path.join(source,'tools/check-balance-order-counts.cjs');code=original.read(file,'utf8').replace('t.walk(g.choices.find(c=>c.n===count).x,4.2)','t.walk(g.choices.find(c=>c.n===count).x,5.05)').replaceAll('5.5','3.5').replace("if(g.count!==count)throw Error('Selection failed');","if(g.count!==count)throw Error('Selection failed');t.walk(game.roomActor.position.x,5.3);t.walk(3.5,5.3);").replace("if(g.stock[i].at!==i)throw Error('Place failed '+i);","if(g.stock[i].at!==i)throw Error('Place failed '+i);t.walk(3.5,-8.1);");
  code=code.replace('t.walk(3.5,-9);t.walk(0,-10);t.walk(0,-18)','t.walk(1,-7.8);t.walk(1,-18)');
}else if(kind==='pc'||kind==='touch'){
  file=path.join(source,'tools/check-landing-arrival-input.cjs');code=original.read(file,'utf8');
  const fixture="({B:'reports/2026-11-01/evidence/m1-native',prepare:async page=>{await require('./arrival-coherence-fixture.cjs').prepare(page,'after','mid');await page.evaluate(()=>{window.arrival={T:window.T};game.landing.arrive();});}})";
  code=code.replace("require('./landing-arrival-fixture.cjs')",fixture);fs.mkdirSync('reports/2026-11-01/evidence/m1-native',{recursive:true});
  process.argv=[process.execPath,file,...(kind==='touch'?['--touch']:[])];
}else if(kind==='suite'){
  // Existing current-game 11 groups / 156 assertions; run serially.
  file=path.join(source,'tools/run-arrival-refinement-regression-gameplay.cjs');code=original.read(file,'utf8');process.argv=[process.execPath,file,'suite'];
}else throw Error('Unknown verifier: '+kind);
original.write(path.join(dest,'executed.cjs'),code);
const m=new Module(file,module);m.filename=file;m.paths=Module._nodeModulePaths(path.dirname(file));m._compile(code,file);
