// A pack is a transport optimization only. If the response is missing,
// truncated or from an incompatible cache, the ordinary GLB is still usable.
import {voyageModels,voyagePack} from './voyagePacks.js';
const root=new URL('../../',import.meta.url);
const packs=new Map(voyageModels.map(path=>[new URL(path,root).href,new URL(voyagePack(path),root)]));

export async function readModel(loader,file,bundle,signal){
 const url=new URL(file,root),base=new URL('.',url).href;
 if(bundle&&typeof DecompressionStream==='function'){
   try{
     const packed=await fetch(bundle,{signal});
     if(packed.ok&&packed.body){
       const stream=packed.body.pipeThrough(new DecompressionStream('gzip'));
       const buffer=await new Response(stream).arrayBuffer();
       return await loader.parseAsync(buffer,base);
     }
   }catch(error){if(signal?.aborted)throw error}
 }
 const raw=await fetch(url,{signal});
 if(!raw.ok)throw Error(url.pathname+' '+raw.status);
 return loader.parseAsync(await raw.arrayBuffer(),base);
}

export function voyageModel(loader,file,signal){
 const url=new URL(file,root);
 return readModel(loader,url,packs.get(url.href),signal);
}
