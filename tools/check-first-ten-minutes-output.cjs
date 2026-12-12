// Run the verifier's real FS routing against disposable sentinel files only.
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),cp=require('node:child_process'),assert=require('node:assert/strict');
const repo=path.resolve(__dirname,'..'),legacy=process.argv.includes('--legacy');
const destination=path.resolve(process.env.M1_OUT||'reports/2026-11-01/evidence/first-ten-minutes/output-guard-'+(legacy?'red':'green'));
assert(!fs.existsSync(destination),'Preserve existing evidence');fs.mkdirSync(destination,{recursive:true});
const raw={read:fs.readFileSync.bind(fs),write:fs.writeFileSync.bind(fs),mkdir:fs.mkdirSync.bind(fs)};
const sandbox=path.join(repo,'tmp','first-ten-minutes-output-'+(legacy?'red':'green')+'-'+Date.now()),source=path.join(sandbox,'source'),output=path.join(sandbox,'output'),folder='reports/2000-01-01/evidence/guard';
for(const base of[source,output])raw.mkdir(path.join(base,folder),{recursive:true});
for(const name of['promise.png','callback.png','copy.png'])raw.write(path.join(source,folder,name),'original');raw.write(path.join(sandbox,'copy-source'),'replacement');
process.env.M1_SOURCE_ROOT=source;process.env.M1_OUTPUT_ROOT=output;process.env.M1_CHILD='1';process.env.M1_PRELOAD_ONLY='1';
const file=path.join(repo,'tools/run-first-ten-minutes-existing.cjs');
const text=legacy?cp.execFileSync('git',['show','63a5dfa:tools/run-first-ten-minutes-existing.cjs'],{cwd:repo,encoding:'utf8'}):raw.read(file,'utf8');
const at=text.indexOf('const pw=require(');assert(at>0,'Verifier setup boundary changed');
const m=new Module(file,module);m.filename=file;m.paths=Module._nodeModulePaths(path.dirname(file));m._compile(text.slice(0,at),file);
(async()=>{const checks={};
 await fs.promises.writeFile(path.join(source,folder,'promise.png'),'replacement');
 await new Promise((resolve,reject)=>fs.writeFile(path.join(source,folder,'callback.png'),'replacement',e=>e?reject(e):resolve()));
 await fs.promises.copyFile(path.join(sandbox,'copy-source'),path.join(source,folder,'copy.png'));
 for(const name of['promise.png','callback.png','copy.png']){checks[name+' original untouched']=raw.read(path.join(source,folder,name),'utf8')==='original';try{checks[name+' new destination']=raw.read(path.join(output,folder,name),'utf8')==='replacement';}catch{checks[name+' new destination']=false;}}
 const report={legacy,pass:Object.values(checks).every(Boolean),checks,scope:'real adapter functions, synthetic sentinel paths only, no historical images'};raw.write(destination+'/report.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));if(!report.pass)process.exitCode=1;
})().catch(e=>{raw.write(destination+'/error.json',JSON.stringify({error:e.stack}));console.error(e.message);process.exitCode=1;});
