// 기록 만들기, 파일로 바꾸기, 되읽기, 같은 영상 찾기. 영상과 사진은 넣지 않는다. DOM과 저장소를 쓰지 않는다.
const r=n=>n==null?null:Math.round(n*1e3)/1e3;
const KINDS=['hips','shallow','lean','slow'],RULE_KEYS=['fall','depth','slack','hipBar','lean','slow'];
const num=(n,lo,hi)=>typeof n==='number'&&n>=lo&&n<=hi;
export const VERSION=2; // 내보낸 파일의 형식. 1에는 date, effort, own, barPos, rules.early가 없다

// 입력 글을 숫자로 바꾼다. 비우면 null, 잘못 적었으면 undefined
const parse=(s,ok)=>{const t=s.trim().replace(',','.');if(!t)return null;const n=/^\d+(\.\d+)?$/.test(t)?+t:NaN;return ok(n)?n:undefined};
export const parseWeight=s=>{const n=parse(s,n=>n>0&&n<=500);return n&&Math.round(n*100)/100};
const isEffort=n=>num(n,1,10)&&Number.isInteger(n*2);
export const parseEffort=s=>parse(s,isEffort); // 힘든 정도: 1~10, 0.5 단위

// 날짜는 시각 없이 '2027-01-01'로 둔다
const z=n=>String(n).padStart(2,'0');
export const dayOf=d=>`${d.getFullYear()}-${z(d.getMonth()+1)}-${z(d.getDate())}`;
export const isDay=s=>typeof s==='string'&&/^20\d\d-\d\d-\d\d$/.test(s)&&dayOf(new Date(s+'T12:00'))===s;
// 촬영 날짜. 적지 않았으면 분석한 날짜
export const shotDay=q=>q.date??dayOf(new Date(q.at));

// tips: [{kind, answer}]. answer는 사용자가 누른 'yes'(맞음), 'no'(틀림) 또는 null. rules: 그때 쓴 기준값
// date: 촬영 날짜, effort: 힘든 정도, own: 본인 영상인지, barPos: 'high'(하이바), 'low'(로우바). 모르면 모두 null
export const makeRecord=({id,at,weight,hasBar,values,fixes,tips,rules,date,effort,own,barPos})=>({
  id,at:new Date(at).toISOString(),weight,hasBar,
  bottoms:values.map(m=>({t:r(m.t),level:m.level,drop:r(m.drop),lean:r(m.lean),rise:r(m.rise),hipBar:m.hipBar==null?null:r(Math.min(99,m.hipBar))})),
  fixes:[...fixes],tips:tips.map(({kind,answer})=>({kind,answer:answer??null})),rules:{...rules},
  date:date??null,effort:effort??null,own:own??null,barPos:barPos??null,
});
// 예전 기록에 없던 항목은 null로 둔다. 추측해서 채우지 않는다
export const fill=q=>({...q,rules:{...q.rules,early:q.rules?.early??null},date:q.date??null,effort:q.effort??null,own:q.own??null,barPos:q.barPos??null});
export const exportRecords=list=>JSON.stringify({format:'squat-records',version:VERSION,records:list.map(fill)});

// 파일은 다른 곳에서 왔을 수 있으므로 아는 항목만, 형식이 맞을 때만 받아들인다
function clean(q,version){
  const opt=(n,lo,hi)=>n===null||num(n,lo,hi);
  if(!q||typeof q.id!=='string'||!q.id||q.id.length>64||typeof q.at!=='string'||isNaN(Date.parse(q.at)))return null;
  if(!(q.weight===null||num(q.weight,0,500))||typeof q.hasBar!=='boolean'||!Array.isArray(q.bottoms)||!Array.isArray(q.fixes))return null;
  if(!q.bottoms.every(b=>b&&num(b.t,0,1e5)&&[null,-1,0,1].includes(b.level)&&opt(b.drop,-1e3,1e3)&&(b.level===null)===(b.drop===null)&&opt(b.lean,0,180)&&opt(b.rise,0,1e3)&&opt(b.hipBar,-1e3,1e3)))return null;
  if(!q.fixes.every(f=>typeof f==='string'&&f.length<2000))return null;
  // 고칠 점이 있으면 문장과 하나씩 짝이 맞아야 한다
  if(!Array.isArray(q.tips)||!q.tips.every(a=>a&&KINDS.includes(a.kind)&&[null,'yes','no'].includes(a.answer))||q.tips.length&&q.tips.length!==q.fixes.length)return null;
  if(!q.rules||!RULE_KEYS.every(k=>num(q.rules[k],-1e3,1e3)))return null;
  const n=version<2?{rules:{early:null},date:null,effort:null,own:null,barPos:null}:q;
  if(!opt(n.rules.early,1,100)||!(n.date===null||isDay(n.date))||!(n.effort===null||isEffort(n.effort))||![null,true,false].includes(n.own)||![null,'high','low'].includes(n.barPos))return null;
  return{id:q.id,at:q.at,weight:q.weight,hasBar:q.hasBar,bottoms:q.bottoms.map(({t,level,drop,lean,rise,hipBar})=>({t,level,drop,lean,rise,hipBar})),fixes:[...q.fixes],
    tips:q.tips.map(({kind,answer})=>({kind,answer})),rules:{...Object.fromEntries(RULE_KEYS.map(k=>[k,q.rules[k]])),early:n.rules.early},date:n.date,effort:n.effort,own:n.own,barPos:n.barPos};
}
export function importRecords(text){
  let o;try{o=JSON.parse(text)}catch{o=null}
  if(o?.format!=='squat-records'||!Array.isArray(o.records))throw new Error('이 앱에서 내보낸 기록 파일이 아닙니다.');
  if(![1,VERSION].includes(o.version))throw new Error('이 앱이 읽을 수 없는 버전의 기록 파일입니다.');
  const list=o.records.map(q=>clean(q,o.version));
  if(list.includes(null))throw new Error('기록 파일의 내용이 잘못되어 불러오지 않았습니다.');
  return list;
}
// 이미 있는 기록은 그대로 두고 없는 것만 고른다
export function onlyNew(have,list){const ids=new Set(have.map(q=>q.id));return list.filter(q=>!ids.has(q.id)&&ids.add(q.id))}
// 촬영 날짜가 최근인 것부터, 같은 날이면 나중에 분석한 것부터
export const newestFirst=list=>[...list].sort((a,b)=>shotDay(b).localeCompare(shotDay(a))||Date.parse(b.at)-Date.parse(a.at));

// 같은 영상인지: 중량과 앉은 순간의 수가 같고, 모든 앉은 순간의 시각이 0.2초 안에서 같다
export const sameVideo=(a,b)=>a.weight===b.weight&&a.bottoms.length>0&&a.bottoms.length===b.bottoms.length&&a.bottoms.every((m,i)=>Math.abs(m.t-b.bottoms[i].t)<=.2+1e-6);
export const findSame=(list,q)=>newestFirst(list).find(o=>o.id!==q.id&&sameVideo(o,q))??null;
// 다시 분석한 결과 q로 기존 기록 old를 바꾼다. 측정값은 새것을 쓰고, 이번에 새로 적지 않은 것은 기존 것을 남긴다
// wrote: 준비 화면에서 직접 고친 항목 {date, own}
export function takeOver(old,q,wrote={}){
  const own=wrote.own?q.own:old.own??q.own;
  return{...q,id:old.id,at:old.at,date:wrote.date?q.date:old.date,own,effort:q.effort??old.effort,barPos:own===false?old.barPos:old.barPos??q.barPos,
  tips:q.tips.map(a=>({...a,answer:a.answer??old.tips.find(o=>o.kind===a.kind)?.answer??null}))};
}
