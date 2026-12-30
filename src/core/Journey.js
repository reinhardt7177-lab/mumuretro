import {parseSave, SAVE_KEY} from './SaveGame.js';

// A single commit point for the coast, spherical terrain and puzzle rooms.
// The two source saves are read-only imports. Practice battles never call save.
export const WORLD_KEY='mumuplanet.journey.v2';
export const TRAIL_KEY='mumuplanet.v2.trail.preview.1';
export const gates=[
  ['balance','균형의 사당','나루 위 풀밭',-4,80,0xe9a02d,'⚖'],
  ['shadow','그림자의 사당','바람고개 동쪽',6,54,0x905acc,'◐'],
  ['sift','체의 사당','돌다리 남쪽',23,46,0x67a355,'⠿'],
  ['water','세 모습의 사당','물돌마을 동쪽',15,3,0x219ecd,'❄'],
  ['fire','흔들리는 사당','붉은 들길',10,63,0xe95632,'▲'],
  ['strata','시간의 사당','쌍봉 빙하 서쪽',-9,-10,0xba7351,'◷']
].map(([id,name,place,x,z,color,glyph],i)=>({id,name,place,x,z,color,glyph,ice:i===5}));
export const dock={id:'field',name:'별들판',place:'별돛나루',x:2.7,z:94,ice:false};
export const ridge={id:'ridge',name:'제비깃 길',place:'바람고개 서쪽',x:-4.1,z:51,ice:false,color:0xf7a733};
export const routes=[dock,ridge,...gates];
// A walking destination, never a door into a different scene.
export const arena={id:'tern',name:'돛새 대련장',place:'별돛나루 서쪽',x:-21,z:102.5,ice:false};
export const destinations=[...routes,arena];
export function canVisit(id,cleared){
  if(id==='field'||id==='lab'||id==='ridge'||id==='tern')return true;
  if(!gates.some(g=>g.id===id))return false;
  if(id==='strata')return gates.slice(0,5).every(g=>cleared.includes(g.id));
  return !(['balance','fire'].includes(id)&&cleared.includes(id));
}
function read(getStore,key){
  try{return getStore().getItem(key)}catch{return null}
}
function parse(raw){
  try{
    const value=JSON.parse(raw);
    return value&&typeof value==='object'&&!Array.isArray(value)?value:null;
  }catch{return null}
}
export function journey({local=()=>localStorage,tab=()=>sessionStorage,practice=false}={}){
  const raw=read(local,WORLD_KEY);
  const saved=parse(raw);
  const valid=saved?.version===1 && saved.coast && typeof saved.coast==='object' && !Array.isArray(saved.coast) &&
    (!saved.inside||saved.door==='lab'||routes.some(g=>g.id===saved.door)) &&
    (!saved.expedition||!!parseSave(JSON.stringify(saved.expedition)));
  const state=valid?saved:{
    version:1,coast:parse(read(tab,TRAIL_KEY))||{},
    expedition:parseSave(read(local,SAVE_KEY)),inside:false,door:null,waypoint:null
  };
  const original=!valid&&raw!==null;
  let archived=false, expected=raw,ok=true;
  function flush(){
    if(practice)return false;
    try{
      const store=local();
      // Do not overwrite changes from another open tab or an unreadable record.
      if(store.getItem(WORLD_KEY)!==expected)return ok=false;
      if(original&&!archived){
        store.setItem(WORLD_KEY+'.previous',raw);
        archived=true;
      }
      const next=JSON.stringify(state);
      store.setItem(WORLD_KEY,next);
      expected=next;
      return ok=true;
    }catch{return ok=false}
  }
  const book={
    get coast(){return state.coast},
    get progress(){return state.expedition?.progress},
    get cleared(){return this.progress?.cleared||[]},
    get glider(){return !!(state.coast.kit||this.progress?.expedition?.trail?.glider)},
    get ok(){return ok},
    // A photo can finish encoding after another tab has taken over.
    // IndexedDB writes need the same ownership check as the main save.
    get current(){
      if(practice||!ok)return false;
      try{return local().getItem(WORLD_KEY)===expected}catch{return false}
    },
    get inside(){return !practice&&!!state.inside},
    get door(){return state.door},
    get guiding(){return state.waypoint==='story'},
    get waypoint(){return destinations.find(g=>g.id===state.waypoint)},
    track(id){state.waypoint=id;flush()},
    saveCoast(data){state.coast=data;return flush()},
    enter(door){state.inside=true;state.door=door;if(state.waypoint===door)state.waypoint=null;return flush()},
    returnHome(){state.inside=false;state.door=null;state.coast.kit=this.glider;return flush()},
    // SaveGame-compatible interface used by the original puzzle engine.
    read(){return state.expedition},
    get status(){return !ok?'unavailable':state.expedition?'ready':'empty'},
    write(progress){
      const next={version:1,savedAt:Date.now(),progress};
      if(!parseSave(JSON.stringify(next)))return ok=false;
      state.expedition=next;
      return flush();
    },
    archive(){
      if(practice)return false;
      try{
        if(expected)local().setItem(WORLD_KEY+'.previous',expected);
        return true;
      }catch{return false}
    }
  };
  return book;
}

// Set only by the coast before the expedition engine is first imported.
// Standalone classic.html keeps its own title, save store and classroom mode.
export const expedition={active:false,book:null};
