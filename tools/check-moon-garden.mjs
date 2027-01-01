// Verify the deployed Blender assets without Blender, a browser or a save file.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {SHADE_COURT} from '../src/data/shadeCourt.js';

const ids=['shadow','sift','water','strata'];
let total=0;
for(const id of ids){
  const pack=readFileSync('assets/v2/rooms/vista-'+id+'.bin');
  const raw=readFileSync('assets/models/shrine-vistas/vista-'+id+'.glb');
  assert.ok(pack.length<800*1024,id+' exceeds transfer limit');total+=pack.length;
  assert.ok(gunzipSync(pack).equals(raw),'Stale room pack '+id);
  assert.equal(raw.toString('ascii',0,4),'glTF');assert.equal(raw.readUInt32LE(8),raw.length);
  const end=20+raw.readUInt32LE(12),asset=JSON.parse(raw.subarray(20,end));
  const bin=raw.subarray(end+8);
  assert.equal(asset.buffers.length,1);assert.equal(asset.buffers[0].byteLength,bin.length);
  assert.ok(!asset.images&&!asset.buffers[0].uri);
  assert.deepEqual(asset.extensionsRequired,['KHR_mesh_quantization']);
  const parts=new Map(),stops=new Map();
  for(const node of asset.nodes){
    const name=node.name.slice(id.length+1);
    assert.ok(node.name.startsWith(id+'_')&&!parts.has(name));
    assert.ok(!node.translation&&!node.rotation&&!node.scale&&!node.matrix);
    const {primitives}=asset.meshes[node.mesh];assert.equal(primitives.length,1);
    const {attributes,indices}=primitives[0],count=asset.accessors[indices].count;
    assert.ok(count&&count%3===0);parts.set(name,count/3);
    const {POSITION,NORMAL,COLOR_0,TEXCOORD_0}=attributes;
    const p=asset.accessors[POSITION],uv=asset.accessors[TEXCOORD_0];
    assert.ok([NORMAL,COLOR_0,TEXCOORD_0].every(k=>asset.accessors[k].count===p.count));
    assert.ok(asset.accessors[NORMAL].normalized&&asset.accessors[COLOR_0].normalized);
    assert.equal(p.componentType,5126);assert.equal(uv.componentType,5126);
    const offset=asset.bufferViews[p.bufferView].byteOffset||0;
    for(let j=0;j<p.count*3;j++){
      const value=bin.readFloatLE(offset+4*j),i=j%3;
      assert.ok(p.min[i]<=value&&value<=p.max[i]&&Number.isFinite(value),node.name+' position bounds');
    }
    if(node.extras?.stations){
      const rows=JSON.parse(node.extras.stations);
      assert.ok(rows.length>0&&rows.every(v=>v.length===5&&v.every(Number.isFinite)&&v[4]>0));
      assert.equal(new Set(rows.map(v=>v.join(','))).size,rows.length,'Duplicated '+node.name);
      stops.set(name,rows);
    }
  }
  for(const name of ['Range','Vale','Court','Lookout','Cable','Beacon','Lustre'])assert.ok(parts.has(name),id+' '+name);
  if(id==='water'){
    assert.equal(stops.get('TideRail').length,16);
    assert.equal(stops.get('TideRosette').length,2);
    assert.equal(stops.get('Home').length,1);
  }else{
    for(const key of ['Rail','Reverse','Home'])assert.ok(parts.has(key));
    assert.equal(stops.get('Home').length,1);
  }
  for(const name of id==='shadow'?['Lustre','Beacon','Cable','Moonwell','Wisteria','Aqueduct']:['Lustre','Beacon','Cable']){
    assert.ok(3*parts.get(name+'_Far')<parts.get(name),'Distant geometry '+id+' '+name);
  }
  if(id==='sift'||id==='strata'){
    const name=id==='sift'?'GrainMill':'FossilGate';
    assert.deepEqual(stops.get(name),stops.get('HangingShelf'));
    assert.equal(stops.get('Orchard').length,10);
    for(const mesh of [name,'Orchard'])assert.ok(parts.get(mesh+'_Far')*2<parts.get(mesh));
    if(id==='sift'){
      const mills=stops.get(name),fans=stops.get('WindWheel');
      assert.equal(fans.length,mills.length);
      for(const [i,[x,y,z,a,s]] of mills.entries()){
        const [u,v,w]=fans[i];
        assert.ok(Math.hypot(u-x-2.041*s*Math.sin(a),v-y-2.906*s,w-z-2.041*s*Math.cos(a))<.001);
      }
    }
  }
  const piers=stops.get('Beacon'),cords=stops.get('Cable'),lanterns=stops.get('Lustre');
  assert.deepEqual([piers.length,cords.length,lanterns.length],[12,10,30]);
  const tolerance=.003;
  const dz=Math.abs(piers[1][2]-piers[0][2]);
  for(const [x,y,z,a] of cords){
    const along=dz*Math.cos(a);
    for(const t of [0,1]){
      assert.ok(piers.some(([px,py,pz])=>Math.hypot(px-x,py-y-1.4*t,pz-z-along*t)<tolerance),'Loose cable '+id);
    }
    for(const t of [.25,.5,.75]){
      const h=y+1.4*t-1.85*Math.sin(Math.PI*t)-.06;
      assert.ok(lanterns.some(([px,py,pz])=>Math.hypot(px-x,py-h,pz-z-along*t)<tolerance),'Detached lantern '+id);
    }
  }
  if(id==='shadow'){
    for(const key of ['Tablet','Feet','Carriage','OpticFoot','Speculum','Oculus','LightCase',
      'ProjectionFrame','Witness','NightWatch','CompassWheel','BeaconCap','SurveyStand','Trolley','Track'])assert.ok(parts.has(key),key);
    // No bevel or metal brace across the physical mirror or receiver.
    // Keep the chamber screen and the optical path of both lamps clear.
    for(const node of asset.nodes){
      const name=node.name.slice(id.length+1);
      if(!['Speculum','Oculus','ProjectionFrame','NightWatch','BeaconCap'].includes(name))continue;
      const a=asset.accessors[asset.meshes[node.mesh].primitives[0].attributes.POSITION];
      const start=asset.bufferViews[a.bufferView].byteOffset||0;
      for(let j=0;j<a.count;j++){
        const off=start+12*j;
        const x=Math.abs(bin.readFloatLE(off)),y=Math.abs(bin.readFloatLE(off+4)),z=bin.readFloatLE(off+8);
        if(name==='Speculum')assert.ok(x>=.8499||y>=.5399,name);
        if(name==='Oculus')assert.ok(Math.hypot(x,y)*Math.cos(Math.PI/24)>=.46,name);
        if(name==='ProjectionFrame')assert.ok(x>=1.9999||y>=1.9999,name);
        if(name==='NightWatch'){
          // Nothing protrudes through the four-metre paper. Overhangs on the
          // exterior have to clear both the end sill and the bridge lane.
          assert.ok(z<-.19&&z>-1.43,'Rear badge cuts through screen');
          if(z<-.84){
            assert.ok(bin.readFloatLE(off)<.75,'Rear badge overhangs open walkway');
            assert.ok(bin.readFloatLE(off+4)+2.8>=1.27,'Rear badge clips sill');
          }
        }
        if(name==='BeaconCap')assert.ok(z>0&&x<.35,name);
      }
    }
    assert.deepEqual(stops.get('Moonwell'),stops.get('Cascade'));
    assert.equal(stops.get('Wisteria').length,10);
    assert.equal(stops.get('Rill').length,16);
    const pearls=stops.get('Pearl');
    assert.equal(pearls.length,64);
    for(const [x,y,z] of stops.get('Rill')){
      const edge=[5,18,-11,-17,-31,-37,-49,-55].reduce((a,b)=>Math.min(a,Math.abs(z-b)),Infinity);
      assert.ok(edge>.91||z>17,'Watercourse too close to the extended paving');
      for(const i of [-3,-1,1,3])assert.ok(pearls.some(([u,v,w])=>
        Math.hypot(x+i*1.57-u,y+.388-v,z-w)<.001),'Disconnected pearl');
    }
    assert.deepEqual(stops.get('Understory'),stops.get('Wisteria'));
    assert.equal(stops.get('Aqueduct').length,32);
    assert.deepEqual(stops.get('Causeway').map(t=>t[2]),[-14,-34,-52]);
    assert.equal(stops.get('Astrolabe').length,2);
    for(const [x,y,z] of stops.get('Astrolabe'))assert.deepEqual([x,y,z],[0,SHADE_COURT.trackY,-3]);
    assert.equal(SHADE_COURT.orbitX,5.4);assert.equal(SHADE_COURT.orbitZ,6.2);
  }
}
console.log('PASS four galleries, 120 suspended lamps, matching cascades and optics, '+total+' bytes');
