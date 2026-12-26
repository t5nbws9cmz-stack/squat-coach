// 기록 만들기, 파일로 바꾸기, 되읽기. 영상과 사진은 넣지 않는다. DOM과 저장소를 쓰지 않는다.
const r=n=>n==null?null:Math.round(n*1e3)/1e3;
const KINDS=['hips','shallow','lean','slow'],RULE_KEYS=['fall','depth','slack','hipBar','lean','slow'];
const num=(n,lo,hi)=>typeof n==='number'&&n>=lo&&n<=hi;

// 입력 글을 kg로 바꾼다. 비우면 null, 잘못 적었으면 undefined
export function parseWeight(s){
  const t=s.trim().replace(',','.');if(!t)return null;
  const n=/^\d+(\.\d+)?$/.test(t)?+t:NaN;return n>0&&n<=500?Math.round(n*100)/100:undefined;
}
// tips: [{kind, answer}]. answer는 사용자가 누른 'yes'(맞음), 'no'(틀림) 또는 null. rules: 그때 쓴 기준값
export const makeRecord=({id,at,weight,hasBar,values,fixes,tips,rules})=>({
  id,at:at.toISOString(),weight,hasBar,
  bottoms:values.map(m=>({t:r(m.t),level:m.level,drop:r(m.drop),lean:r(m.lean),rise:r(m.rise),hipBar:m.hipBar==null?null:r(Math.min(99,m.hipBar))})),
  fixes:[...fixes],tips:tips.map(({kind,answer})=>({kind,answer:answer??null})),rules:{...rules},
});
export const exportRecords=list=>JSON.stringify({format:'squat-records',version:1,records:list});

// 파일은 다른 곳에서 왔을 수 있으므로 아는 항목만, 형식이 맞을 때만 받아들인다
function clean(q){
  const opt=(n,lo,hi)=>n===null||num(n,lo,hi);
  if(!q||typeof q.id!=='string'||!q.id||q.id.length>64||typeof q.at!=='string'||isNaN(Date.parse(q.at)))return null;
  if(!(q.weight===null||num(q.weight,0,500))||typeof q.hasBar!=='boolean'||!Array.isArray(q.bottoms)||!Array.isArray(q.fixes))return null;
  if(!q.bottoms.every(b=>b&&num(b.t,0,1e5)&&[null,-1,0,1].includes(b.level)&&opt(b.drop,-1e3,1e3)&&(b.level===null)===(b.drop===null)&&opt(b.lean,0,180)&&opt(b.rise,0,1e3)&&opt(b.hipBar,-1e3,1e3)))return null;
  if(!q.fixes.every(f=>typeof f==='string'&&f.length<2000))return null;
  // 고칠 점이 있으면 문장과 하나씩 짝이 맞아야 한다
  if(!Array.isArray(q.tips)||!q.tips.every(a=>a&&KINDS.includes(a.kind)&&[null,'yes','no'].includes(a.answer))||q.tips.length&&q.tips.length!==q.fixes.length)return null;
  if(!q.rules||!RULE_KEYS.every(k=>num(q.rules[k],-1e3,1e3)))return null;
  return{id:q.id,at:new Date(q.at).toISOString(),weight:q.weight,hasBar:q.hasBar,bottoms:q.bottoms.map(({t,level,drop,lean,rise,hipBar})=>({t,level,drop,lean,rise,hipBar})),fixes:[...q.fixes],
    tips:q.tips.map(({kind,answer})=>({kind,answer})),rules:Object.fromEntries(RULE_KEYS.map(k=>[k,q.rules[k]]))};
}
export function importRecords(text){
  let o;try{o=JSON.parse(text)}catch{o=null}
  if(o?.format!=='squat-records'||!Array.isArray(o.records))throw new Error('이 앱에서 내보낸 기록 파일이 아닙니다.');
  if(o.version!==1)throw new Error('이 앱이 읽을 수 없는 버전의 기록 파일입니다.');
  const list=o.records.map(clean);
  if(list.includes(null))throw new Error('기록 파일의 내용이 잘못되어 불러오지 않았습니다.');
  return list;
}
// 이미 있는 기록은 그대로 두고 없는 것만 고른다
export function onlyNew(have,list){const ids=new Set(have.map(q=>q.id));return list.filter(q=>!ids.has(q.id)&&ids.add(q.id))}
export const newestFirst=list=>[...list].sort((a,b)=>Date.parse(b.at)-Date.parse(a.at));
