// Each person keeps one visual clue to their work. Lines arrive from the
// script. No free text goes into the SVG, nor into an HTML string.
const badges={
 rubbing:['#3e456b','M10 21l1-5c-6 0-8-3-7-7 1-5 7-6 9-2 2 4 0 6-2 9m0-6L8 9m7 8q5-1 5-6-1-4-4-2-2 2-1 8m0 2h4'],
 yeoul:['#176266','M9 5h6v14H9z M9 8h3m-3 4h4m-4 4h3 M5 9q-4 5 0 5t0-5 M19 14q-4 5 0 5t0-5'],
 captain:['#145461','M5 16h14l-2-3V9a5 5 0 0 0-10 0v4z M10 18a2 2 0 0 0 4 0 M12 2v2 M8 13h8'],
 baker:['#8b4125','M3 12a9 8 0 0 1 18 0q0 5-4 6H7q-4-1-4-6z M7 9q3 2 3 5 M11 7q3 2 3 5 M3 15h18'],
 fisher:['#0e6478','M3 12Q10 4 17 11l4-4v10l-4-4Q10 20 3 12z M7 12h.2 M10 9q3 3 0 6 M6 20q4-2 8 0'],
 porter:['#81402e','M3 6h18v12H3z M3 6l9 7 9-7 M4 17l5-5 M20 17l-5-5 M9 4h6'],
 keeper:['#515181','M12 3v18 M4 7l16 10 M20 7L4 17 M9 5l3 3 3-3 M9 19l3-3 3 3 M4 11l4-1-1-4 M20 11l-4-1 1-4 M4 13l4 1-1 4 M20 13l-4 1 1 4']
};
// A few quiet frames at punctuation, and a rest once the line has ended.
// Speech never reveals or advances text, so a reader can take their time.
export function phrasing(line){
 const beats=[];
 for(const letter of String(line??'')){
   if(/[.?!…,。]/u.test(letter)){beats.push(0,0,0);continue}
   if(/\s/u.test(letter)){beats.push(0);continue}
   if(/[가-힣0-9A-Za-z]/u.test(letter))beats.push(1+(beats.length*17+letter.charCodeAt(0))%3);
 }
 return beats;
}
const framing={
 yeoul:[-.37,2.85,1.475],captain:[-2.85,2.85,1.51],
 baker:[.18,2.83,1.514],fisher:[.24,2.84,1.46],
 porter:[.13,2.8,1.487],keeper:[.18,2.83,1.499]
};
export function conversations(chat,camera,reduced){
 const who=chat.querySelector('#who');
 const stamp=document.createElement('span');stamp.className='occupation';stamp.setAttribute('aria-hidden','true');
 who.before(stamp);stamp.hidden=true;
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 const path=document.createElementNS(svg.namespaceURI,'path');
 svg.setAttribute('viewBox','0 0 24 24');svg.append(path);stamp.append(svg);
 let current,measured=false,shifted=false,width,height,spaceX,spaceY,started=0,beats=[];
 // Avoid a synchronous layout read on every frame. If the keyboard, font
 // or next reply resizes the paper, keep the hands above its new edge.
 const dirty=()=>{measured=false};
 new ResizeObserver(dirty).observe(chat);
 function clear(){
   if(shifted){camera.clearViewOffset();shifted=false}
   current=null;stamp.hidden=true;delete chat.dataset.person;
 }
 function set(id,line,t){
   if(!Object.hasOwn(badges,id)){clear();return}
   current=id;started=t;beats=phrasing(line);dirty();
   stamp.hidden=false;chat.dataset.person=id;
   const [pigment,d]=badges[id];
   path.setAttribute('d',d);chat.style.setProperty('--person',pigment);
 }
 function mouth(t){
   if(!current||reduced.matches)return 0;
   return beats[Math.floor((t-started)*7.35)]??0;
 }
 function frame({id,x,y:surface,z}){
   if(!current||id!==current)return false;
   if(!measured||width!==innerWidth||height!==innerHeight){
     width=innerWidth;height=innerHeight;
     const box=chat.getBoundingClientRect();
     const side=box.left>width*.405;
     spaceX=side?box.left/width:1;spaceY=side?1:Math.max(.24,box.top/height);
     camera.setViewOffset(width,height,(1-spaceX)*width*.5,(1-spaceY)*height*.5,width,height);
     shifted=measured=true;
   }
   const ratio=camera.aspect;
   if(id==='rubbing'){
     const span=Math.max(1.255/spaceY,1.42/(ratio*spaceX));
     const d=.5*span*camera.projectionMatrix.elements[5];
     camera.position.set(x,surface+.072+d*.952,z+.057+d*.306);
     camera.lookAt(x,surface+.072,z+.057);
     return true;
   }
   const [azimuth,y,view]=framing[id];
   const span=Math.max(view/spaceY,1.378/(ratio*spaceX));
   const d=.5*span*camera.projectionMatrix.elements[5];
   const centre=id==='baker'&&ratio*spaceX>1?x-.184:x;
   camera.position.set(centre+Math.sin(azimuth)*d,y+.24,z+Math.cos(azimuth)*d);
   camera.lookAt(centre,y,z);
   return true;
 }
 return {set,clear,frame,mouth};
}
