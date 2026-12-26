// 측정값으로 고칠 점 고르기. DOM과 video를 쓰지 않는다. 기준값은 모두 임시값이다.
export const RULES={
  depth:-1,  // 사용자가 충분하다고 고른 깊이. 골반과 무릎의 높이 차이(몸 길이 대비 %, 무릎보다 낮으면 +)
  slack:3,   // 측정 오차로 보고 봐주는 폭(%)
  hipBar:1.5,// 일어날 때 골반이 바벨 끝보다 이만큼 배로 더 올라가면
  lean:10,   // 처음보다 이만큼(도) 더 숙이면
  slow:1.5,  // 처음보다 이만큼 배로 느려지면
};
// ms: 앉은 순간마다 {t, drop, lean, rise, hipBar}. 믿을 수 없는 값은 null
// 돌려주는 값: [{kind, base, items: [{t, value}]}] 최대 두 개. 여러 번 나타난 것부터, 같으면 아래 순서대로
export function advise(ms,R=RULES){
  const first=ms[0],over=(kind,key,bad,base=null)=>({kind,base,items:ms.filter(m=>m[key]!=null&&bad(m[key])).map(m=>({t:m.t,value:m[key]}))});
  const all=[
    over('hips','hipBar',v=>v>=R.hipBar),
    over('shallow','drop',v=>v<R.depth-R.slack,R.depth),
  ];
  // 처음 앉은 순간을 재지 못했으면 비교하지 않는다
  if(first?.lean!=null)all.push(over('lean','lean',v=>v-first.lean>=R.lean,first.lean));
  if(first?.rise!=null)all.push(over('slow','rise',v=>v>=first.rise*R.slow,first.rise));
  return all.filter(a=>a.items.length).sort((a,b)=>b.items.length-a.items.length).slice(0,2);
}
