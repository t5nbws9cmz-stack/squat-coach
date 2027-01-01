// 지난 기록과 비교하기. 세트의 가운데 값끼리 견준다. DOM과 저장소를 쓰지 않는다.
import{shotDay,newestFirst,sameVideo}from'./records.js';
import{shotText}from'./text.js';

// 이만큼까지의 차이는 비슷한 것으로 본다. 같은 영상을 두 번 분석했을 때 나온 오차를 바탕으로 사용자가 정했다
export const NEAR={drop:1.5,lean:5,rise:.1};
export function median(list){
  const a=list.filter(v=>v!=null).sort((x,y)=>x-y),n=a.length;
  return n?n%2?a[n>>1]:(a[n/2-1]+a[n/2])/2:null;
}
const mid=(q,k)=>median(q.bottoms.map(m=>m[k]));
// 두 기록의 차이(q - old). 잴 수 없었으면 빠진다. 기울기는 바 위치를 둘 다 알고 같을 때만 비교한다
export function differ(old,q){
  const out={};
  for(const k of['drop','lean','rise']){
    if(k==='lean'&&(!q.barPos||q.barPos!==old.barPos))continue;
    const a=mid(old,k),b=mid(q,k);if(a!=null&&b!=null)out[k]=Math.abs(b-a)<=NEAR[k]+1e-6?0:b-a;
  }
  return out;
}
// 비교할 기록 하나: 본인 기록 중 중량이 가장 비슷하고, 그중 가장 최근 것. 더 나중에 찍은 것과 같은 영상은 뺀다. 없으면 null
export function findPast(list,q){
  if(q.own!==true||q.weight==null)return null;
  const ok=newestFirst(list).filter(o=>o.id!==q.id&&o.own===true&&o.weight!=null&&shotDay(o)<=shotDay(q)&&!sameVideo(o,q)&&Object.keys(differ(o,q)).length);
  const far=o=>Math.abs(o.weight-q.weight);
  return ok.reduce((a,o)=>a&&far(a)<=far(o)?a:o,null);
}
const WORD={
  drop:['깊이',d=>`${Math.abs(d).toFixed(1)}%p 더 ${d>0?'깊음':'얕음'}`],
  lean:['기울기',d=>`${Math.abs(d).toFixed(1)}도 ${d>0?'더':'덜'} 숙임`],
  rise:['일어나는 시간',d=>`${Math.abs(d).toFixed(2)}초 더 ${d>0?'걸림':'빠름'}`],
};
export const pastText=(old,q)=>`지난 기록(${shotText(old)}, ${old.weight}kg)과 비교: `+Object.entries(differ(old,q)).map(([k,d])=>`${WORD[k][0]} ${d?WORD[k][1](d):'비슷함'}`).join(', ');
