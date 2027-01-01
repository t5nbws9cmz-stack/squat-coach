// 측정값을 화면 글로 바꾼다. DOM과 video를 쓰지 않는다.
import{shotDay}from'./records.js';
export const NA='판단 불가';
const LEVEL={0:'무릎과 비슷',1:'무릎보다 낮음','-1':'무릎보다 높음'};
export const pct=d=>{const n=Math.round(d);return(n>0?'아래 ':n<0?'위 ':'')+Math.abs(n)+'%'};
// [장면, 골반 위치, 기울기, 일어나는 시간]
export const measureRow=(m,hasBar)=>[m.t.toFixed(1)+'초',m.level==null?NA:`${LEVEL[m.level]} (${pct(m.drop)})`,m.lean!=null?Math.round(m.lean)+'°':!hasBar?'재지 않음':NA,m.rise==null?NA:m.rise.toFixed(1)+'초'];
// 측정값 한 줄
export const measureText=(m,hasBar)=>{const[t,d,l,r]=measureRow(m,hasBar);return`${t}: 골반 ${d}, 기울기 ${l}, 일어나는 시간 ${r}`};
const z=n=>String(n).padStart(2,'0');
export const stamp=d=>`${d.getFullYear()}${z(d.getMonth()+1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}`;
export const dayText=d=>`${d.getFullYear()}년 ${d.getMonth()+1}월 ${d.getDate()}일 ${z(d.getHours())}:${z(d.getMinutes())}`;
// 촬영 날짜. 적지 않은 기록은 분석한 날짜를 쓰고 그렇다고 밝힌다
export const shotText=q=>{const[y,m,d]=shotDay(q).split('-');return`${+y}년 ${+m}월 ${+d}일`+(q.date==null?' (분석한 날)':'')};
export const OWN={yes:'본인 영상',no:'본인 영상 아님'},BAR={high:'하이바',low:'로우바'},EMPTY='적지 않음';

// 고칠 점 문장: 근거(몇 번째, 몇 초, 측정값)와 다음 세트에서 떠올릴 말 한마디
const where=a=>a.items.map(q=>`${q.n}번째(${q.t.toFixed(1)}초)`).join(', '),list=(a,f)=>a.items.map(q=>f(q.value)).join(', ');
const TIP={
  hips:a=>`${where(a)}에 일어날 때 엉덩이가 먼저 들렸습니다. 초반에 골반이 바벨의 ${list(a,v=>v<10?v.toFixed(1)+'배':'10배 이상')} 올라갔습니다. 일어설 때 등으로 바벨을 먼저 밀어 올려보세요.`,
  shallow:a=>`${where(a)}에 기준보다 얕게 앉았습니다. 골반 위치가 무릎 기준 ${list(a,pct)}였고, 충분한 깊이는 ${pct(a.base)}입니다. 엉덩이를 조금만 더 낮춰보세요.`,
  lean:a=>`${where(a)}에 상체가 처음보다 ${list(a,v=>Math.round(v-a.base)+'도')} 더 숙여졌습니다. 일어설 때 가슴과 엉덩이를 같이 올려보세요.`,
  slow:a=>`${where(a)}에 일어나는 데 ${list(a,v=>v.toFixed(1)+'초')} 걸려 ${a.fast?'앞쪽 세 번 중 가장 빠른 때':'처음'}(${a.base.toFixed(1)}초)보다 느려졌습니다. 올라올 때 발로 바닥을 힘껏 밀어보세요.`,
};
export const tipText=a=>TIP[a.kind](a);
const KEPT={
  hips:a=>`골반과 바벨이 함께 올라왔습니다. 골반이 가장 많이 앞선 때도 바벨이 올라간 거리의 ${a.worst.value.toFixed(1)}배였습니다.`,
  shallow:a=>`깊이가 잘 유지됐습니다. 가장 얕은 때의 골반 위치가 무릎 기준 ${pct(a.worst.value)}였고, 충분한 깊이는 ${pct(a.base)}입니다.`,
  lean:a=>`상체 기울기가 잘 유지됐습니다. 처음 ${Math.round(a.base)}도에서 가장 많이 달라진 때가 ${Math.round(a.worst.value)}도였습니다.`,
  slow:a=>`일어나는 속도가 잘 유지됐습니다. ${a.fast?'앞쪽 세 번 중 가장 빠른 때가':'처음이'} ${a.base.toFixed(1)}초, 그와 가장 많이 다른 때가 ${a.worst.value.toFixed(1)}초였습니다.`,
};
export const keptText=a=>KEPT[a.kind](a);
export const ANSWER={yes:'맞음',no:'틀림'};
// 기록의 i번째 고칠 점. 답을 눌렀으면 함께 적는다
export const fixText=(q,i)=>q.fixes[i]+(q.tips[i]?.answer?` (내 답: ${ANSWER[q.tips[i].answer]})`:'');
// 운동일지 시트에 붙여넣을 한 줄. 탭으로 나누어 칸마다 들어간다: 날짜, 종목, 중량, 고칠 점, 측정값
export function sheetRow(q){
  const none=!q.tips.length&&!q.fixes.some(t=>t.startsWith(NA));
  const cell=t=>{const s=String(t).replace(/\s+/g,' ').trim();return/^[=+\-@"]/.test(s)?"'"+s:s}; // 시트가 수식으로 읽지 않게 한다
  return[shotDay(q),'스쿼트',q.weight??'',none?'없음':q.fixes.map((_,i)=>fixText(q,i)).join(' / '),q.bottoms.map(m=>measureText(m,q.hasBar)).join(' / ')].map(cell).join('\t');
}
