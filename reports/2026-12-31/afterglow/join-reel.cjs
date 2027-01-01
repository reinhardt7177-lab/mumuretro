// Accept one or more fresh local runs of reel.cjs. Only reads its own
// recorded shots. Never overwrite an earlier video or pick up stale clips.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {execFileSync:run}=require('node:child_process');
const {ids}=require('../../../tools/journey-fixture.cjs');
const titles=['균형의 사당','그림자의 사당','체의 사당','세 모습의 사당','흔들리는 사당','시간의 사당'];
const out=fs.mkdtempSync(path.resolve('tmp','awakening-film-'));console.log(out);
const videos={},fps=25,list=[],info=[';FFMETADATA1','title=무무 행성 · 여섯 사당에서 돌아오는 길'];
for(const folder of process.argv.slice(2)){
 const dir=path.resolve(folder);
 assert.ok(path.dirname(dir)===path.resolve('tmp')&&/^awakening-reel-[a-zA-Z0-9_-]+$/.test(path.basename(dir))&&fs.lstatSync(dir).isDirectory());
 const record=JSON.parse(fs.readFileSync(path.join(dir,'reel.json'),'utf8'));
 assert.equal(record.fps,fps);assert.deepEqual(record.errors,[]);
 for(const item of record.shots){
   const id=item.id;
   assert.ok(ids.includes(id)&&!videos[id]&&item.bytes);
   const clip=path.join(dir,id+'.mp4');
   assert.ok(fs.lstatSync(clip).isFile()&&fs.statSync(clip).size===item.bytes);
   videos[id]={name:path.relative(out,clip).split(path.sep).join('/'),item};
 }
}
const shots=[];let frames=0;
for(const [i,id] of ids.entries()){
 const {name,item}=videos[id];
 list.push("file '"+name+"'");
 const start=frames;frames+=item.frames;
 shots.push({id,start:start/fps,duration:item.frames/fps,lines:item.lines});
 info.push('[CHAPTER]','TIMEBASE=1/1000','START='+start*40,'END='+frames*40,'title='+titles[i]);
}
fs.writeFileSync(path.join(out,'clips.txt'),list.join('\n')+'\n');
fs.writeFileSync(path.join(out,'chapters.txt'),info.join('\n')+'\n');
const opts={cwd:out,encoding:'utf8',windowsHide:true};
const filename='return.mp4';
run('ffmpeg',['-v','error','-n','-nostdin','-threads','2','-f','concat','-safe','0','-i','clips.txt','-f','ffmetadata','-i','chapters.txt',
 '-map','0:v:0','-map_metadata','1','-map_chapters','1','-an','-c:v','libx264','-threads','3','-pix_fmt','yuv420p',
 '-preset','medium','-crf','20','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-movflags','+faststart',filename],opts);
const probe=JSON.parse(run('ffprobe',['-v','error','-show_chapters','-show_streams','-of','json',filename],opts));
const v=probe.streams.find(s=>s.codec_type==='video');
assert.ok(v&&v.codec_name==='h264'&&v.width===1280&&v.height===720);
assert.ok(probe.streams.every(s=>s.codec_type!=='audio'));assert.equal(Number(v.nb_frames),frames);
assert.equal(Number(v.duration),frames/fps);
assert.equal(probe.chapters.length,6);
probe.chapters.forEach((c,i)=>{assert.equal(Number(c.start_time),shots[i].start);assert.equal(c.tags.title,titles[i])});
// Decode the finished file and check that screenshots weren't repeated.
const hashes=run('ffmpeg',['-v','error','-threads','2','-i',filename,'-map','0:v:0','-threads','1','-f','framehash','-'],opts)
 .split(/\r?\n/).filter(s=>s.startsWith('0,')).map(s=>s.split(',').at(-1));
assert.equal(hashes.length,frames);
const repeats=hashes.filter((s,i)=>hashes[i-1]===s).length;
assert.equal(repeats,0);
for(const shot of shots){
 run('ffmpeg',['-v','error','-n','-threads','2','-ss',String(shot.start+2.14),'-i',filename,'-frames:v','1','-q:v','2',shot.id+'.jpg'],opts);
}
const report={shots,frames,duration:frames/fps,fps,sound:false,repeatedFrames:repeats,bytes:fs.statSync(path.join(out,filename)).size};
fs.writeFileSync(path.join(out,'movie.json'),JSON.stringify(report,null,2)+'\n');
console.log('PASS',shots.length,'chapters,',hashes.length,'decoded frames,',report.duration,'seconds,',report.bytes,'bytes');
