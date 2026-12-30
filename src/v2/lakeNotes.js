// The three receivers have a winter side and a spring side. This is a
// record of things the child actually saw. Thawing does not fill it in.
export const reeds=[{x:-12.1,z:14.2},{x:-24.4,z:23.8},{x:17.74,z:21.94}];
export function restorePool(raw,found,spring){
 if(!Number.isInteger(raw)||raw<0||raw>63)return 0;
 let mask=0;
 for(let i=0;i<reeds.length;i++)if(found[i])mask|=1<<i;
 return raw&(mask|(spring?mask<<3:0));
}
export function watchPool(mask,found,i,spring){
 return Number.isInteger(i)&&i>=0&&i<3&&found[i]?mask|(1<<(i+(spring?3:0))):mask;
}
const winter=[
 ['톡, 톡. 우체통을 닫았는데도 소리가 난다. 얼음 밑에 누가 있나 봐.',
  '작은 송사리다! 얼음은 여기까지인데, 바로 아래에서는 꼬리가 물살을 가른다.'],
 ['얼음장에 한 줄기 빛이 걸렸다. 빛 속에서 가느다란 그림자가 자꾸 갈라진다.',
  '송사리 한 마리인 줄 알았어. 돌아서자 뒤에 숨었던 친구들까지 반짝인다.'],
 ['가라앉은 우체통 옆에서 거품이 올라왔다. 얼음에 닿은 거품은 어디로 갈까?',
  '거품은 유리구슬처럼 얼음 밑에 걸렸다. 송사리 한 마리가 동그란 그늘 속으로 들어간다.']
];
const springTime=[
 ['얼음이 물러난 자리에 노란 꽃잎 한 장이 내려앉았다. 앞사람은 여기서 무얼 봤을까?',
  '노란 꽃잎 아래로 송사리가 모인다. 루미라, 네가 잠들던 자리에 이렇게 많은 봄이 왔어.'],
 ['이쪽 물은 잔잔해 보인다. 꽃잎을 띄우면 가만히 있을까?',
  '꽃잎은 물살을 따라 돌고, 송사리는 꼬리를 저으며 물살을 거슬러 온다.'],
 ['바닥에 닿던 우체통이 지금은 하늘을 본다. 꽃잎도 한 통 부쳐 볼까?',
  '꽃잎과 송사리 그림자가 잠깐 포개졌다. 작은 우편배가 지나간 것 같다.']
];
export function observation(i,spring,watched){
 const lines=(spring?springTime:winter)[i];
 return {text:lines[+watched],choices:watched?[['우체통으로 돌아가기','close']]:
   [[spring?'꽃잎 한 장 띄우기':'소매로 성에 닦기','watch'],['그냥 두기','close']]};
}
export function driftWord(pool){
 if(!pool)return '';
 if((pool&7)&&(pool>>3))return '겨울에는 성에를 닦고, 봄에는 꽃잎을 띄웠다. 송사리들은 두 계절 모두 물속에서 꼬리를 흔들었다.';
 return pool&7?'성에를 닦자 얼음 밑에서 작은 송사리가 꼬리를 저었다.':'꽃잎을 띄워 보았다. 봄이 온 호수에서도 송사리들이 헤엄친다.';
}
