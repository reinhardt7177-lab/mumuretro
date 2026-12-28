// node tools/play-isolated.cjs tools/check-counter-play.cjs --touch
// Give one test its own disposable TEMP. The child closes contexts and Chrome in
// finally so Playwright owns its anonymous profile through normal shutdown.
// Captures stay in the test output folder and never participate in cleanup.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {spawn}=require('node:child_process');
const [, ,entry,...args]=process.argv;
if(!entry)throw Error('Choose a browser test');
const parent=fs.realpathSync(os.tmpdir());
const own=fs.mkdtempSync(path.join(parent,'mumumetro-play-'));
const file=path.resolve(__dirname,'../tmp/browser-temp.log');
fs.mkdirSync(path.dirname(file),{recursive:true});
const log=(action,folder)=>fs.appendFileSync(file,new Date().toISOString()+' '+action+' '+folder+'\n');
const created=new Set();
function observe(name){
 if(!name||path.basename(name)!==name)return;
 const folder=path.resolve(own,name);
 if(path.dirname(folder)!==own||created.has(folder))return;
 const stat=fs.lstatSync(folder,{throwIfNoEntry:false});
 if(!stat?.isDirectory()||stat.isSymbolicLink())return;
 created.add(folder);log('child',folder);
}
const watcher=fs.watch(own,(_,name)=>observe(name));
function cleanEmpty(dir){
 if(dir!==own&&!created.has(dir))return;
 const stat=fs.lstatSync(dir,{throwIfNoEntry:false});
 if(!stat||stat.isSymbolicLink()||!stat.isDirectory()||fs.realpathSync(dir)!==dir)return;
 if(fs.readdirSync(dir).length)return;
 try{fs.rmdirSync(dir);log('removed empty',dir)}catch(e){log('retained '+e.code,dir)}
}
async function run(){
 try{
   log('new',own);console.log('TEST TEMP',own);
   const code=await new Promise((resolve,reject)=>{
     const child=spawn(process.execPath,[path.resolve(entry),...args],{
       stdio:'inherit',env:{...process.env,TEMP:own,TMP:own,TMPDIR:own}
     });
     child.once('error',reject);
     child.once('close',code=>resolve(code??1));
   });
   process.exitCode=code;
 }finally{
   watcher.close();
   if(path.dirname(own)!==parent||!path.basename(own).startsWith('mumumetro-play-')||
      fs.lstatSync(own).isSymbolicLink()||fs.realpathSync(own)!==own)throw Error('Unexpected test TEMP path');
   for(const name of fs.readdirSync(own))observe(name);
   for(const dir of created)cleanEmpty(dir);
   cleanEmpty(own);
   if(fs.existsSync(own))console.warn('Preserved nonempty or busy test path',own);
 }
}
run().catch(e=>{console.error(e);process.exitCode=1});
