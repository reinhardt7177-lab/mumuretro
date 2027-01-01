// 사당 여섯을 입장부터 구슬·퇴장까지 실제 입력으로 푼다. 예: node tools/check-shrine-solves.cjs water
// 여정은 기존 check-*-journey/adventure가 갖고 있다. 여기서는 그 뒤 바뀐 장치 배치에 맞춰 걷는 길만 고치고,
// 1.0 주소와 임시 폴더로 돌려 옛 증거를 덮어쓰지 않는다. Chrome과 Playwright, 실행 중인 로컬 서버(PORT)가 필요하다.
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),assert=require('node:assert/strict');
const files={balance:'balance-journey',shadow:'shadow-journey',sift:'separation-journey',water:'water-adventure',fire:'fire-adventure',strata:'strata-journey'};
function prepare(id){
assert(Object.hasOwn(files,id),'사당: '+Object.keys(files).join(' '));
const name='check-'+files[id]+'.cjs',file=path.join(__dirname,name),out=path.resolve(__dirname,'../tmp/shrine-solves',id);
if(require.main===module)fs.mkdirSync(out,{recursive:true});
const url=`http://127.0.0.1:${process.env.PORT||5512}/classic.html`;
let source=fs.readFileSync(file,'utf8');
const swap=(from,to)=>{assert(source.includes(from),'검사가 바뀌었다: '+from);source=source.replaceAll(from,to)};
source=source.replace(/const OUT=[^;]*;/,()=>'const OUT='+JSON.stringify(out)+';').replace(/http:\/\/127\.0\.0\.1:5512\/?/g,url);
swap("channel:'msedge'","channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist','--mute-audio']");
if(id==='balance')swap("bj.act();if(game.mode==='room')await game.room.ready;",
 // 이제 신전은 자료를 다 읽은 뒤에 열린다.
 "bj.act();for(let i=0;i<900&&!(game.mode==='room'&&document.getElementById('load').style.display==='none');i++)await new Promise(r=>setTimeout(r,100));game.loop.stop();await game.room?.ready;");
if(id==='balance')swap('bj.walk(c.x,4.2);bj.act();return g.count;','bj.walk(c.x,5.2);bj.act();bj.walk(2.6,5.2);bj.walk(2.6,3.5);return g.count;');
if(id==='shadow')for(const part of ['twin','panel'])source=require(`./adapt-${part}-check.cjs`)(name,source,[]);
if(id==='shadow')swap('g.court.obstacles.some(o=>Math.hypot(x-o.x,z-o.z)<o.r+.08)',
 "g.court.obstacles.some(o=>o.shape==='box'?Math.hypot(x-Math.max(o.x0,Math.min(o.x1,x)),z-Math.max(o.z0,Math.min(o.z1,z)))<(o.padding??.28)+.08:Math.hypot(x-o.x,z-o.z)<o.r+.08)");
if(id==='water'){
 for(const part of ['courts','render','devices'])source=require(`./adapt-water-${part}-check.cjs`)(name,source,[]);
 // 들어서자마자는 안내 두루마리가 떠 있어 E가 먹지 않는다. 읽고 넘길 틈을 준다.
 swap('.braceletPos.z+.8);waterTest.action();','.braceletPos.z+.8);waterTest.tick(90);waterTest.action();');
}
if(id==='strata'){
 swap('await game.room.final.heritagePromise;','await game.room.final.heritagePromise;await game.room.ready;');
 swap('st.walk(l.x,l.z+.7);','st.walk(l.x,l.z+1.2);');swap('st.walk(a.x,a.z+1.1);','st.walk(a.x,a.z+1.55);');
 swap('st.walk(0,approach);st.walk(0,game.room.shrineSeg.z1-1);','st.walk(1.1,approach);st.walk(1.1,approach-3);st.walk(0,approach-3);st.walk(0,game.room.shrineSeg.z1-1);');
 swap('st.walk(0,17);','st.walk(0,-52.5);st.walk(1.1,-52.5);st.walk(1.1,-49.2);st.walk(0,-49.2);st.walk(0,17);');
}
// 장치에 몸이 막히면 사람처럼 한다. 손 닿을 만큼 가까우면 거기서 멈추고, 아니면 옆으로 비켜 돌아간다.
if(id!=='sift'&&id!=='fire'){
 const at=source.match(/walk\(x,z(,jump=false)?\)\{/);assert(at,'걷는 도우미를 못 찾았다');
 source=source.replace(/n(\+\+)?<1[68]00/g,'n$1<700').replace(/n>=1[68]00/g,'n>=700');
 source=source.replace(at[0],`walk(x,z,jump=false){
  for(let side=0;;side++){
   try{return this.straight(x,z,jump)}catch(error){
    if(game.mode!=='room')throw error;
    const a=game.roomActor,dx=x-a.position.x,dz=z-a.position.z,d=Math.hypot(dx,dz);
    if(d<1.05){this.tick(1);return}
    if(side>=8)throw error;
    const k=side%2?-1:1,go=Math.atan2(-k*dz,k*dx);
    a.camYaw=go;this.tick(14+10*side,{y:1,run:true});a.camYaw=Math.atan2(-dx,-dz);this.tick(26,{y:1,run:true});
   }
  }
 },straight(x,z,jump=false){`);
}
return {source,file};
}
module.exports.relay=id=>require('./adapt-shrine-host.cjs').relay(id,prepare(id).source);
if(require.main===module){
const id=process.argv[2];
let {source,file}=prepare(id);
// 뒤에 v2를 붙이면 같은 풀이를 2.0 첫 화면의 새 사당에서 돌린다.
if(process.argv[3]==='v2'){
 const five=['balance','shadow','sift','water','fire'],last=id==='strata';
 source=require('./adapt-shrine-host.cjs')(id,source,{version:1,coast:{kit:true,arrived:true,met:true,fixed:true,open:true,sent:true,...(last?{glacier:true,stirred:five}:{})},inside:false,door:null,waypoint:null,
  expedition:last?{version:1,savedAt:1,progress:{mode:'planet',inShrine:false,position:[0,60,0],heading:[0,0,-1],cleared:five,lab:{version:1,dials:[0,0,0]},forage:{version:1},map:{version:1},notebook:{version:1},kitchen:{version:1}}}:null});
}
const m=new Module(file,module);m.filename=file;m.paths=Module._nodeModulePaths(__dirname);m._compile(source,file);
}
