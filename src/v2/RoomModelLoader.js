// index.html scopes this adapter to shrine and shared heritage imports.
// The original loader remains in use on the coast and in classic.html.
import { GLTFLoader as BaseLoader } from 'three/addons/loaders/GLTFLoader.js';
import { roomPacks, packName } from './roomPacks.js';

const packs=new Map(roomPacks.map(id=>[
  new URL('../../assets/models/'+id+'.glb',import.meta.url).href,
  new URL('../../assets/v2/rooms/'+packName(id),import.meta.url).href
]));
const pending=new Map();
async function unpack(url,signal){
  const response=await fetch(url,{signal});
  if(!response.ok||!response.body)throw Error('Model pack unavailable');
  const stream=response.body.pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).arrayBuffer();
}

// The walker is still moving. Fetch bytes only, without parsing scenes or
// compiling shaders on the walking frame. At most one doorway owns a ticket.
let ticket;
export function cancelApproach(){
  if(!ticket)return;
  clearTimeout(ticket.timer);
  ticket.abort.abort();
  ticket=null;
}
export function stageDoor(id){
  if(ticket?.id===id)return;
  cancelApproach();
  const abort=new AbortController(),files=new Map();
  ticket={id,abort,files,timer:setTimeout(cancelApproach,16000)};
  const names=['keeper-figures/'+id,'keeper-court/'+id,'shrine-vistas/vista-'+id];
  for(const name of names){
    const source=new URL('../../assets/models/'+name+'.glb',import.meta.url).href;
    const packed=typeof DecompressionStream==='function'&&packs.get(source);
    const job=packed?unpack(packed,abort.signal):fetch(source,{signal:abort.signal,priority:'low'}).then(r=>r.ok?r.arrayBuffer():null);
    files.set(source,job.catch(()=>null));
  }
}

export class GLTFLoader extends BaseLoader {
  async loadAsync(url,onProgress){
    const source=new URL(url,document.baseURI),pack=packs.get(source.href);
    const job=ticket?.files.get(source.href);
    if(job&&!onProgress&&!this.path){
      ticket.files.delete(source.href);
      const staged=await job;
      if(staged){
        try{return await this.parseAsync(staged,new URL('.',source).href)}
        catch{/* Retry through the original pack and GLB fallback below. */}
      }
    }
    if(!pack||onProgress||this.path||typeof DecompressionStream!=='function')return super.loadAsync(url,onProgress);
    // Two exhibits can request the same hall in one frame. Share just the
    // transfer. Both parsers still get independent scenes and materials.
    try{
      if(!pending.has(pack))pending.set(pack,unpack(pack).finally(()=>pending.delete(pack)));
      const buffer=await pending.get(pack);
      return await this.parseAsync(buffer,new URL('.',source).href);
    }catch(error){
      console.warn('[사당] 원본 모형으로 다시 불러옵니다',url,error.message);
      return super.loadAsync(url,onProgress);
    }
  }
}
