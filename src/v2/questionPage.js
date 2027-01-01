// Both the frost-side ending and the second ship show the same physical
// first leaf. Ink is painted locally once, even while the reading hand sways.
const places={hill:'첫눈 언덕',wind:'쌍봉 우편소',winter:'나비의 꽃밭',wheel:'물돌마을',lake:'비취 호수의 작은 섬',ridge:'바람고개',
  balance:'저울대 위',shadow:'그림자 돌',sift:'모래 종',water:'비취 호수',fire:'붉은 들길'};
export const postingSite=site=>Object.hasOwn(places,site)?places[site]:'무무 행성';
const avoid=/^[.!?,。？！…’”\])]/u;
export function linesOnPage(text,width){
 const clean=text.replace(/\s+/gu,' ').trim();
 const words=clean.split(' ');
 // Keep Korean words together even when that costs a few points of type.
 // A long unspaced question can still break at syllable boundaries.
 let best;
 if(words.length>1)for(let size=68;size>=44;size-=2){
   const lines=[];
   let ok=true;
   for(const word of words){
     if(width(word,size)>396){ok=false;break}
     if(lines.length&&width(lines.at(-1)+' '+word,size)<=396)lines[lines.length-1]+=' '+word;
     else lines.push(word);
   }
   if(!ok||lines.length>6||lines.length*size*1.41>456||lines.some(s=>avoid.test(s)))continue;
   if(!best||size-10*lines.length>best.size-10*best.lines.length)best={lines,size};
 }
 if(best)return best;
 const glyphs=Array.from(clean);
 for(let size=68;size>=30;size-=2){
   const lines=[];
   for(let i=0;i<glyphs.length;){
     let end=i,space=i;
     while(end<glyphs.length&&width(glyphs.slice(i,end+1).join(''),size)<=396){
       if(glyphs[end]===' ')space=end;
       end++;
     }
     if(end===i)break;
     if(end<glyphs.length&&glyphs[end]!==' '&&space>i+(end-i)*.49)end=space;
     while(end>i+1&&avoid.test(glyphs[end]??''))end--;
     lines.push(glyphs.slice(i,end).join('').trimEnd());
     i=end;
     while(glyphs[i]===' ')i++;
   }
   if(lines.length&&lines.length<=6&&lines.length*size*1.41<=456)return {lines,size};
 }
 return {lines:[text],size:30};
}

// Preserve the whole postcard, including a wide or very tall shot.
export function printSize(w,h){
 if(!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0)return;
 const k=Math.min(430/w,355/h);
 return {w:w*k,h:h*k};
}
function pocket(ctx,photo){
 const {image,name}=photo;
 const rect=printSize(image?.naturalWidth,image?.naturalHeight);
 if(!rect)return;
 const {w,h}=rect;
 ctx.save();ctx.translate(276,265);ctx.rotate(-.061);
 ctx.shadowColor='#74411a55';ctx.shadowBlur=13;ctx.shadowOffsetY=10;
 ctx.fillStyle='#fffdf1';ctx.fillRect(-w/2-12,-h/2-12,w+24,h+24);
 ctx.shadowColor='transparent';
 ctx.strokeStyle='#ba7f40';ctx.lineWidth=2;ctx.strokeRect(-w/2-12,-h/2-12,w+24,h+24);
 ctx.drawImage(image,-w/2,-h/2,w,h);
 ctx.fillStyle='#b48147';
 for(const s of [-1,1]){
   const x=(w/2+18)*s,y=(h/2+18)*s;
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-44*s,y);ctx.lineTo(x,y-44*s);ctx.closePath();ctx.fill();
 }
 ctx.restore();
 ctx.font='bold 31px "Malgun Gothic", sans-serif';ctx.fillStyle='#396464';
 ctx.fillText(name,280,492,328);
}

// The left page bears the route, the right one carries the question.
// No part of the player's writing is ever interpolated into markup.
export function ink(ctx,entry){
 const line=entry?.text||'다음엔 누가 이 수첩을 펼쳐 볼까?';
 const heading=postingSite(entry?.at);
 const type=(n,font='Malgun Gothic')=>'bold '+n+'px "'+font+'","Malgun Gothic",sans-serif';
 const measure=(s,n)=>{ctx.font=type(n);return ctx.measureText(s).width};
 const {lines,size}=linesOnPage(line,measure);
 ctx.textAlign='center';ctx.textBaseline='middle';
 for(let j=0;j<2;j++){
   const x=j*560;
   const wash=ctx.createLinearGradient(x,0,x+560,0);
   wash.addColorStop(0,j?'#d9b985':'#ffebc2');wash.addColorStop(.12,'#fff2cc');
   wash.addColorStop(.87,'#fff4d6');wash.addColorStop(1,j?'#ffebc2':'#d5b585');
   ctx.fillStyle=wash;ctx.fillRect(x,0,560,768);
   ctx.lineWidth=3;ctx.strokeStyle='#c18c47';ctx.strokeRect(x+22,23,516,722);
   ctx.lineWidth=1.5;ctx.strokeStyle='#d9ac65';ctx.strokeRect(x+31,32,498,704);
   ctx.fillStyle='#9a653a';
   for(const dx of [29,531])for(const dy of [30,738]){
     ctx.beginPath();ctx.moveTo(x+dx,dy-14);ctx.lineTo(x+dx+11,dy);ctx.lineTo(x+dx,dy+14);ctx.lineTo(x+dx-11,dy);ctx.fill();
   }
 }
 if(entry?.print)pocket(ctx,entry.print);
 ctx.font=type(40,'Batang');ctx.fillStyle='#825233';ctx.fillText('다음 여행자에게',280,574,454);
 ctx.font=type(35);ctx.fillStyle='#235559';ctx.fillText(heading,280,654,416);
 ctx.fillStyle='#a54427';ctx.font=type(36,'Batang');ctx.fillText('첫 번째 물음',840,108);
 ctx.lineWidth=2.5;ctx.strokeStyle='#bd8748';ctx.beginPath();ctx.moveTo(700,155);ctx.lineTo(980,155);ctx.stroke();
 ctx.fillStyle='#173e43';ctx.font=type(size);
 lines.forEach((part,i)=>ctx.fillText(part,832,408+(i-(lines.length-1)/2)*size*1.41,396));
 ctx.fillStyle='#9e432a';ctx.font=type(36);ctx.fillText('·   1   ·',840,682);
 return line;
}
