// 측정값으로 고칠 점 고르기. DOM과 video를 쓰지 않는다. 기준값은 모두 임시값이다.
export const RULES={
  fall:.6,   // 내려간 거리가 그 영상에서 가장 깊은 것의 이 비율보다 작으면 스쿼트로 보지 않는다
  depth:.8,  // 사용자가 본인 영상에서 충분하다고 고른 깊이. 골반과 무릎의 높이 차이(몸 길이 대비 %, 무릎보다 낮으면 +)
  slack:3,   // 측정 오차로 보고 봐주는 폭(%)
  hipBar:1.5,// 일어날 때 골반이 바벨 끝보다 이만큼 배로 더 올라가면
  lean:10,   // 처음보다 이만큼(도) 더 숙이면
  slow:1.5,  // 세트 앞쪽의 가장 빠른 값보다 이만큼 배로 느려지면
  early:3,   // 일어나는 시간은 앞쪽 이만큼의 회 중 가장 빠른 값과 비교한다. 그보다 적게 앉았으면 처음과 비교한다
};
// 일어나는 시간의 기준. 앞쪽 회 중 못 잰 것은 건너뛴다. 잴 수 없었으면 null
export function riseBase(ms,R=RULES){
  const a=(ms.length<R.early?ms.slice(0,1):ms.slice(0,R.early)).map(m=>m.rise).filter(v=>v!=null);
  return a.length?Math.min(...a):null;
}
// 항목마다 얼마나 벗어났는지(기준에 딱 걸리면 1)와 잘 유지됐는지를 재는 법
// set: 그 세트 안의 값과 비교한다. 그래서 두 번은 앉아야 한다. fast: 기준이 앞쪽의 가장 빠른 값인지
const KINDS=[
  {kind:'hips',key:'hipBar',off:(v,f,R)=>(v-1)/(R.hipBar-1),keep:(v,f,R)=>v/R.hipBar},
  {kind:'shallow',key:'drop',base:(ms,R)=>R.depth,off:(v,f,R)=>(R.depth-v)/R.slack,strict:true,keep:(v,f,R)=>Math.max(0,(R.depth-v)/R.slack)},
  {kind:'lean',key:'lean',set:true,base:ms=>ms[0]?.lean??null,off:(v,f,R)=>(v-f)/R.lean,keep:(v,f,R)=>Math.abs(v-f)/R.lean},
  {kind:'slow',key:'rise',set:true,base:riseBase,fast:(ms,R)=>ms.length>=R.early,off:(v,f,R)=>(v/f-1)/(R.slow-1),keep:(v,f,R)=>Math.abs(v/f-1)/(R.slow-1)},
];
// 잴 수 있었던 값만 모은다. 비교할 기준을 못 쟀으면 null
function pick(k,ms,R){
  const base=k.base?.(ms,R)??null;
  if(k.set&&base==null)return null;
  return{base,fast:!!k.fast?.(ms,R),items:ms.map((m,i)=>({n:i+1,t:m.t,value:m[k.key]})).filter(q=>q.value!=null)};
}
const E=1e-9;
// ms: 앉은 순간마다 {t, drop, lean, rise, hipBar}. 믿을 수 없는 값은 null
// 돌려주는 값: [{kind, base, fast, items: [{n, t, value}]}] 최대 두 개. n은 몇 번째 앉은 순간인지
// 여러 번 나타난 것부터, 같으면 기준을 크게 벗어난 것부터
export function advise(ms,R=RULES){
  return KINDS.map(k=>{
    const p=pick(k,ms,R);if(!p)return null;
    const far=q=>k.off(q.value,p.base,R),items=p.items.filter(q=>k.strict?far(q)>1+E:far(q)>=1-E);
    return items.length?{kind:k.kind,base:p.base,fast:p.fast,items,far:Math.max(...items.map(far))}:null;
  }).filter(Boolean).sort((a,b)=>b.items.length-a.items.length||(a.far===b.far?0:b.far-a.far)).slice(0,2).map(({far,...a})=>a);
}
// 고칠 점이 없을 때, 기준에서 가장 여유 있게 유지된 항목 하나: {kind, base, fast, worst: {n, t, value}} 또는 null
export function steady(ms,R=RULES){
  return KINDS.map(k=>{
    const p=pick(k,ms,R);if(!p||p.items.length<(k.set?2:1))return null;
    const far=q=>k.keep(q.value,p.base,R),worst=p.items.reduce((a,q)=>far(q)>far(a)?q:a);
    return far(worst)<1?{kind:k.kind,base:p.base,fast:p.fast,worst,far:far(worst)}:null;
  }).filter(Boolean).sort((a,b)=>a.far-b.far).map(({far,...a})=>a)[0]??null;
}
