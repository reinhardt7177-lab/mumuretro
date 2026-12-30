// A fictional expedition for the isolated shelf and repeat boarding tests.
const ids=['balance','shadow','sift','water','fire','strata'];
function seed(n,purified,answered){
 const cleared=ids.slice(0,n);
 return {version:1,inside:false,door:null,coast:{landed:true,berth:'dock',aboard:true,kit:true,arrived:true,signal:true,
  met:true,sent:true,open:true,fixed:true,glacier:false,stirred:cleared,erased:cleared.slice(0,5),purified,
  sheets:[true,true,true],stamped:true,replied:true,cleared:[false,false,true],crowned:true,
  hill:answered?{seen:['white','blue'],string:2}:undefined,
  last:answered?{tied:true,sent:true,pages:[{at:'wheel',text:'물레는 어째서 다시 돌까?'},{at:'hill',text:'누구의 발자국일까?'},{at:'ridge',text:'바람은 어디서 올까?'}]}:null},
  expedition:{version:1,savedAt:Date.now(),progress:{mode:'planet',inShrine:false,position:[0,60,0],heading:[0,0,-1],cleared,
  lab:{version:1,dials:[0,0,0]},forage:{version:1},map:{version:1},notebook:{version:1},kitchen:{version:1}}}};
}
module.exports={seed,ids};
