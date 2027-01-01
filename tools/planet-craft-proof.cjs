// Make printable contact sheets of the unedited game screenshots in each run.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
  const p=await b.newPage({viewport:{width:1360,height:864}});
  for(const arg of process.argv.slice(2)){
   const dir=path.resolve(arg),{shots}=JSON.parse(fs.readFileSync(path.join(dir,'shots.json')));
   const results=shots.map(q=>q.id);
   for(let k=0;k<results.length;k+=16){
    const group=results.slice(k,k+16);
    await p.setContent('<style>body{margin:0;background:#10272c;color:#fff;font:14px system-ui;display:grid;align-content:start;grid-template-columns:repeat(4,1fr)}img{display:block;width:340px;height:191px;object-fit:contain}div{height:216px}</style>'+group.map(name=>'<div><img src="data:image/jpeg;base64,'+fs.readFileSync(path.join(dir,name+'.jpg')).toString('base64')+'">'+name+'</div>').join(''));
    await p.screenshot({path:path.join(dir,'sheet-'+k/16+'.jpg'),quality:92});
   }
  }
 }finally{await require('./end-play.cjs')(b)}
})().catch(e=>{console.error(e);process.exitCode=1})
