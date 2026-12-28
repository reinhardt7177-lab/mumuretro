// A virtual Standard Gamepad at the browser API boundary. The fixture knows
// nothing about the simulation or its controls. Values advance on real RAFs.
async function virtualPad(page){
 await page.addInitScript(()=>{
   const state=window.padFixture={events:[],effects:[],connected:true};
   const device={
     mapping:'standard',index:0,axes:[0,0,0,0],connected:true,
     buttons:Array.from({length:17},()=>({pressed:false,value:0})),
     vibrationActuator:{effects:['dual-rumble'],playEffect(type,values){
       state.effects.push({type,...values});return Promise.resolve('complete');
     }}
   };
   Object.defineProperty(navigator,'getGamepads',{value:()=>[state.connected?device:null],configurable:true});
   state.send=(index,value)=>{
     state.events.push([performance.now(),index,value]);
     if(index==='connected'){
       state.connected=value;device.connected=value;
       dispatchEvent(new Event(value?'gamepadconnected':'gamepaddisconnected'));
     }else if(index==='move')device.axes=value;
     else{device.buttons[index].pressed=value>.5;device.buttons[index].value=value}
     return new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))));
   };
 });
 const ids={e:3,k:1,j:2,q:4,i:5,aim:6,g:7,m:8,n:9,f:11,u:12,h:13,l:14,next:15,space:0};
 const send=(i,v)=>page.evaluate(([index,value])=>padFixture.send(index,value),[i,v]);
 const axes=(x,y,rx=0,ry=0)=>send('move',[x,y,rx,ry]);
 const down=k=>k==='w'?axes(0,-1):send(ids[k]??k,1);
 const up=k=>k==='w'?axes(0,0):send(ids[k]??k,0);
 const tap=async k=>{await down(k);await up(k)};
 return {down,up,tap,axes,connect:on=>send('connected',on),
   read:()=>page.evaluate(()=>({events:padFixture.events,effects:padFixture.effects}))};
}
module.exports={virtualPad};
