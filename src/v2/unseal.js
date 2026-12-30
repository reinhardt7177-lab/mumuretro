import {KEEPERS} from '../shrine/dialogue.js';

// The keeper guides the experiment. At the prize, the same guardian is
// caught repeating one moment. Only an actual post-prize victory leaves a stamp.
export const warped={
 balance:{voice:'팔이 가벼워.',before:'저울이 한쪽으로 기울 때마다 추가 같은 자리에서 멎는다. 여신이 받쳐 든 팔을 내리지 못한다.',
   after:'팔을 내려도 되겠구나. 이렇게 가벼운 건 오랜만이야.',trace:'저울추가 멎었다. 나루 위에서 돌 부딪는 소리가 났다.'},
 shadow:{voice:'오랜만이야, 내 그림자.',before:'하나뿐인 달이 자꾸 가려진다. 여신은 자기 그림자와 작별하던 밤을 되풀이한다.',
   after:'내 발밑까지 달빛이 왔어. 오랜만이야, 내 그림자.',trace:'호수에 또렷한 그림자 하나가 내려앉았다.'},
 sift:{voice:'빗소리가 그쳤어.',before:'체에 걸린 검은 알갱이가 다시 쏟아진다. 맑은 결정과 뒤섞여 같은 비가 내린다.',
   after:'마지막 한 알이 빠졌어. 가만, 저건 빗소리가 아니잖아?',trace:'모래가 가라앉은 들길에 작은 종이 드러났다.'},
 water:{voice:'호수까지 닿았어.',before:'여신이 보낸 물이 한 발짝도 나아가지 못하고 파도가 되어 되돌아온다.',
   after:'내가 보낸 물 한 방울이 저 멀리 호수에 닿았어.',trace:'호수 수면 위로 하얀 김이 피어올랐다.'},
 fire:{voice:'발자국이 둘이네.',before:'발등에 튄 불씨가 땅에 닿기 직전의 순간으로 돌아간다. 여신이 발을 뗄 때마다 뒤쫓는다.',
   after:'드디어 불씨가 꺼졌구나. 이제 네 발자국이 내 옆에 남겠어.',trace:'붉은 장막 뒤에서 식은 돌이 달빛을 받았다.'},
 strata:{voice:'내 목소리가 닿았구나.',before:'시간의 여신은 멎은 배를 발견하고 난간으로 손을 뻗던 순간에 갇혔다. 내 발자국을 거꾸로 짚어 온다.',
   after:'그날 보낸 내 목소리가 닿았구나. 이제 나도 다음 순간으로 갈 수 있어.',trace:'별고리가 잠깐 거꾸로 돌았다. 그날의 눈은 어디에 쌓였을까?'}
};
// Combat starts the swing first. A clasp breaks when the returning light lands.
export function brokenClasps(s){
 return Math.max(0,s.hits-(s.phase==='strike'&&!s.landed?1:0));
}
const known=id=>typeof id==='string'&&Object.hasOwn(warped,id);
export function releaseStamps(saved,cleared){
 return new Set(Array.isArray(saved)?saved.filter(id=>known(id)&&cleared.includes(id)):[]);
}
export function unseal(stamps,id,cleared){
 if(!cleared||!known(id)||stamps.has(id))return false;
 stamps.add(id);return true;
}
export function liberated(stamps){return stamps.size-Number(stamps.has('strata'))}
const names={balance:'균형',shadow:'그림자',sift:'분리',water:'물',fire:'불꽃',strata:'시간'};
export function guardian(id){
 return known(id)?names[id]+'의 여신이 사당에서 입는 몸은 ‘'+KEEPERS[id].who+'’다.':'';
}
export const victoryWords=id=>names[id]+'의 여신　'+warped[id].after;
export function goddessPages(stamps){
 return [...stamps].filter(known).map(id=>names[id]+'의 여신 · '+KEEPERS[id].who+'\n'+warped[id].before+'\n“'+warped[id].after+'”');
}
