import {footpaths} from './footpath.js';

// A worker never sees the save or the renderer, only island geometry.
// Keep a cost field per shore, and discard it if an obstacle is added.
const grids=[];
self.onmessage=({data:{ice,blocks,id,from,to}})=>{
 if(blocks)grids[+ice]=footpaths(blocks,ice);
 self.postMessage({id,path:grids[+ice](from,to)});
};
