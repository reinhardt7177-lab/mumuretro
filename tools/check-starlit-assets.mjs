// node tools/check-starlit-assets.mjs [--pack]
// The packed and original paths must resolve to exactly the same positions,
// colours, normals and local pivots. Only node: builtins, no Blender in CI.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gzipSync,gunzipSync} from 'node:zlib';

const pieces={
 dispatch:'FoldedReply SnowStamp PostSeal WingLeft WingRight SolLeaf1 SolLeaf2 SolLeaf3 OldPost1 OldPost2 OldPost3',
 airworks:'Eyrie Echo_balance Echo_shadow Echo_sift Echo_water Echo_fire Echo_strata PaperSwallow PaperLight SilkCurrent',
 distance:'FarFern FarHazel FarCosmos FarPoppy FarReeds FarLedge',
 drifts:'SnowShelf RimeEave Inclusion BootTrail LumiraPrint FirstImprint TracingLeaf RubbedHeel NewHeel Graphite',
 letters:'TideCase TideLid RedLoops WeatheredJournal DawnCase DawnLid SilkFeather SignalRose',
 minnows:'GoldMinnow IceMargin SpringMargin PollenPetal',
 neighbours:'Crown_yeoul Crown_captain Crown_baker Crown_fisher Crown_porter Crown_keeper FoldingRule MailBell ChestnutPlate KingfisherReel ApprenticeParcel WindAlmanac WinterQuill BunStamp ReturnedFlower Across_yeoul Across_captain Across_baker Across_fisher Across_porter Across_keeper',
 observatories:'Face_balance Face_shadow Face_sift Face_water Face_fire Face_strata Hand_balance Hand_shadow Hand_sift Hand_water Hand_fire Hand_strata BellBracket StationInlay StarChime FrozenClasp OpenClasp Orison',
 orchard:'ArchivistOak FoldedRoute SwallowHouse Nestling TornMap MapStrips SongQuill IceFan RimeAnemone DewBank MossFringe NightCarpet MeteorFault VesperCore FarOak EavesTimber CampLog SignPot SignFrost SignWing',
 reader:'QuestionBook TravellersSatchel StarBarrette BlankQuill ReadersSleeves',
 stations:'ChestnutCart ForSol LetterRack StarOven WarmHearth LakeReceiver LakePennant DampEdge FirstSnowSeat HourCrown',
 tailoring:'Coat_yeoul Left_yeoul Right_yeoul Coat_captain Left_captain Right_captain Coat_baker Left_baker Right_baker Coat_fisher Left_fisher Right_fisher Coat_porter Left_porter Right_porter Coat_keeper Left_keeper Right_keeper StepLeft StepRight',
 waterworks:'TroughLeaf LatchTongue LatchPost FrostGantry RimeFringe LiftEnamel PacketBell BellTongue Yoke',
 tackle:'Logline PostWatch TomorrowHand LetterCabinet VialMount SeaBottle SixEngravings WingStopper ChilledStopper PoppyBoat SecondPost FarCabinet FarNavigator'
};
const source='assets/models/starlit-post/',packs='assets/v2/post/';
const make=process.argv.includes('--pack');
if(make)fs.mkdirSync(packs,{recursive:true});
let total=0,raw=0,triangles=0,parts=0,tailoring=0,works=0,dispatch=0;
const counts=new Map();
for(const [name,expected] of Object.entries(pieces)){
 const bytes=fs.readFileSync(source+name+'.glb');
 const word=i=>bytes.readUInt32LE(i);
 assert.equal(bytes.toString('ascii',0,4),'glTF');
 assert.equal(word(4),2);
 assert.equal(word(8),bytes.length);
 assert.equal(word(16),0x4e4f534a);
 const doc=JSON.parse(bytes.toString('utf8',20,20+word(12))),start=28+word(12);
 assert.equal(word(start-4),0x004e4942);
 assert.equal(word(start-8),bytes.length-start);
 assert.deepEqual(doc.buffers,[{byteLength:bytes.length-start}]);
 assert.deepEqual(doc.extensionsRequired,['KHR_mesh_quantization']);
 assert.deepEqual(doc.nodes.map(n=>n.name).sort(),expected.split(' ').sort());
 assert.equal(doc.meshes.length,doc.nodes.length);
 assert.deepEqual(doc.scenes[doc.scene].nodes,doc.nodes.map((_,i)=>i));
 for(const node of doc.nodes){
   assert.deepEqual(node.scale,[1/4096,1/4096,1/4096]);
   const mesh=doc.meshes[node.mesh];
   assert.equal(mesh.name,node.name);
   assert.equal(mesh.primitives.length,1,node.name+' draw calls');
   const {indices,attributes}=mesh.primitives[0];
   function check(id,component,stride,unit=false){
     const a=doc.accessors[id],v=doc.bufferViews[a.bufferView];
     assert.equal(a.componentType,component);
     assert.equal(a.type,stride===2?'SCALAR':'VEC3');
     assert.equal(Boolean(a.normalized),unit);
     assert.ok(a.count>0&&Number.isInteger(a.count));
     assert.equal(v.buffer,0);
     assert.equal(v.byteOffset%4,0);
     assert.equal(v.byteStride??2,stride);
     assert.equal(v.byteLength,a.count*stride);
     assert.ok(v.byteOffset>=0&&start+v.byteOffset+v.byteLength<=bytes.length);
     return {offset:start+v.byteOffset,count:a.count,min:a.min,max:a.max};
   }
   const pos=check(attributes.POSITION,5122,8),nor=check(attributes.NORMAL,5120,4,true);
   const colour=check(attributes.COLOR_0,5121,4,true),idx=check(indices,5123,2);
   assert.equal(nor.count,pos.count);assert.equal(colour.count,pos.count);
   assert.ok(pos.count<65536);assert.equal(idx.count%3,0);
   let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
   for(let k=0;k<pos.count;k++){
     let m=0;
     for(let a=0;a<3;a++){
       const x=bytes.readInt16LE(pos.offset+8*k+2*a);
       lo[a]=Math.min(lo[a],x);hi[a]=Math.max(hi[a],x);
       m+=bytes.readInt8(nor.offset+4*k+a)**2;
     }
     assert.ok(m>15500&&m<16700,node.name+' invalid unit normal '+k+' '+m);
   }
   assert.deepEqual(lo,pos.min);assert.deepEqual(hi,pos.max);
   for(let k=0;k<idx.count;k+=3){
     const p=[];
     for(let i=0;i<3;i++){
       const j=bytes.readUInt16LE(idx.offset+2*(k+i));
       assert.ok(j<pos.count);
       p.push([0,2,4].map(a=>bytes.readInt16LE(pos.offset+8*j+a)));
     }
     const u=p[1].map((x,i)=>x-p[0][i]),v=p[2].map((x,i)=>x-p[0][i]);
     assert.ok(u[0]*v[1]!==u[1]*v[0]||u[1]*v[2]!==u[2]*v[1]||u[2]*v[0]!==u[0]*v[2],node.name+' flat triangle '+k/3);
   }
   counts.set(node.name,idx.count/3);
   triangles+=idx.count/3;parts++;
 }
 const file=packs+name+'.bin';
 if(make)fs.writeFileSync(file,gzipSync(bytes,{level:9}));
 const packed=fs.readFileSync(file);
 assert.ok(gunzipSync(packed).equals(bytes),'repack '+name);
 assert.ok(packed.length<bytes.length*.53,name+' pack size');
 if(name==='tailoring')tailoring=packed.length;
 if(name==='waterworks')works=packed.length;
 if(name==='dispatch')dispatch=packed.length;
 raw+=bytes.length;total+=packed.length;
 console.log(name,doc.meshes.length,bytes.length,'=>',packed.length);
}
assert.ok(works>0&&works<=100*1024,'waterworks by the village');
assert.ok(dispatch>0&&dispatch<=112*1024,'paper, the snow stamp and keeper portraits');
assert.ok(total-tailoring-works-dispatch<=1900*1024,'check on-demand asset budgets');
assert.ok(tailoring>0&&tailoring<=276*1024,'six tailored costumes');
for(const name of ['yeoul','captain','baker','fisher','porter','keeper']){
 const outfit=['Coat_','Left_','Right_'].reduce((s,prefix)=>s+counts.get(prefix+name),0);
 assert.ok(outfit<6200,name+' uniform '+outfit);
}
assert.ok(counts.get('FarCabinet')<1400);
assert.ok(counts.get('FarNavigator')<1400);
assert.ok(counts.get('FarOak')<counts.get('ArchivistOak')*.13);
assert.ok(counts.get('FarLedge')<=250&&counts.get('FarFern')<=50);
assert.ok(counts.get('PaperLight')<170);
assert.deepEqual(fs.readdirSync(packs).filter(s=>s.endsWith('.bin')).sort(),Object.keys(pieces).map(k=>k+'.bin').sort());
console.log('PASS',parts,'meshes',triangles,'triangles',raw,'bytes =>',total,'bytes');
