// The timing offset belongs to the character. Using the signed remainder
// of a world coordinate closed the eyes for seconds on the west bank.
export const features={
 yeoul:  {iris:'#907227',glint:'#ffde76',brow:'#4a2721',skin:'#ffce92',height:43,width:35,period:3.23,phase:.39},
 captain:{iris:'#1f666b',glint:'#80dfc8',brow:'#85584a',skin:'#f5b57e',height:32,width:36,period:4.01,phase:1.23},
 baker:  {iris:'#aa4d21',glint:'#ffbd5a',brow:'#7e351e',skin:'#ffbf88',height:39,width:36,period:3.66,phase:3.07},
 fisher: {iris:'#6c4732',glint:'#edb758',brow:'#5e4037',skin:'#e59e70',height:28,width:34,period:3.9,phase:1.63},
 porter: {iris:'#246854',glint:'#87e8a1',brow:'#3e2526',skin:'#ffc187',height:46,width:38,period:2.75,phase:1.89},
 keeper: {iris:'#375083',glint:'#92d8f7',brow:'#552932',skin:'#ffd7b5',height:40,width:35,period:3.75,phase:.95},
 next:   {iris:'#785086',glint:'#ffb7ae',brow:'#562926',skin:'#ffd19a',height:46,width:37,period:3.3,phase:2.11}
};
export function blinkAt(id,t){
 const {period,phase}=features[id],time=t+phase;
 return time-period*Math.floor(time/period)<.113;
}
function ease(u){
 u=Math.min(1,Math.max(0,u));return u*u*(3-2*u);
}
export function hail(id,t){
 if(id!=='baker'&&id!=='fisher')return 0;
 const start=id==='fisher'?.17:0;
 return ease((t-start)/.36)*ease((1.98+start-t)/.77);
}
