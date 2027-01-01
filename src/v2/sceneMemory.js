// A bookmark is a pending story beat, never a snapshot of the render tree.
// Movement and combat resume at safe landings. Remember only revelations
// and one-time demonstrations, so a reload cannot start a surprise battle.
import {canVisit,gates} from '../core/Journey.js';
const allowed=new Set(['dawn','meet','flow','sail','burst','lee','wake','stir','hours','orbits','heave','seat','bind','send']);
const shore=new Set(gates.slice(0,5).map(g=>g.id));
export function bookmark(cut){
 if(!cut||cut.replay||!allowed.has(cut.id))return null;
 const {id}=cut;
 if(id==='dawn')return {id,rescued:cut.rescued===true};
 if(id==='stir')return {id,site:cut.site,next:cut.next?.slice(0,4)??[]};
 if(id==='heave'&&cut.remembered===true)return {id,remembered:true};
 return {id};
}
export function recoverScene(raw,s){
 if(!raw||typeof raw!=='object'||!allowed.has(raw.id)||s.away||s.aboard||s.inside||s.visiting||!s.landed)return null;
 const {id}=raw,{ice,up,mill,won,stamped,crowned,hill,cleared,last}=s;
 const coast=!ice&&!up,walkway=up&&!ice,highland=ice&&!up&&mill.sent;
 const door=()=>!cleared.includes('strata')&&canVisit('strata',cleared);
 switch(id){
   case 'dawn':return coast&&!mill.met?{id,rescued:raw.rescued===true}:null;
   case 'meet':return coast&&mill.met&&!mill.sent?{id}:null;
   case 'flow':return walkway&&mill.open&&mill.fixed&&!mill.sent?{id,leaked:mill.leaked===true}:null;
   case 'sail':return coast&&mill.open&&mill.fixed&&!mill.sent?{id}:null;
   case 'burst':return highland&&won&&!stamped?{id}:null;
   case 'lee':return highland&&won&&stamped?{id}:null;
   case 'wake':return highland&&crowned&&stamped?{id}:null;
   case 'stir':{
     const site=raw.site,known=k=>shore.has(k)&&cleared.includes(k);
     if(!coast||!known(site))return null;
     const queue=Array.isArray(raw.next)?raw.next.slice(0,4):[];
     const next=[...new Set(queue.filter(k=>k!==site&&known(k)))];
     return {id,site,next,freed:s.purified.has(site),last:door()};
   }
   case 'hours':return coast&&door()?{id}:null;
   case 'orbits':return highland&&!crowned&&cleared.includes('strata')?{id}:null;
   case 'heave':return highland&&crowned&&cleared.includes('strata')&&hill.opened&&!hill.done?bookmark(raw):null;
   case 'seat':return highland&&crowned&&cleared.includes('strata')&&hill.done&&!last.sent?{id}:null;
   case 'bind':return coast&&hill.done&&last.waiting?{id}:null;
   case 'send':return coast&&last.sent?{id}:null;
 }
 return null;
}
