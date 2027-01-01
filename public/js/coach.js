// AI 코칭에 쓸 자료 만들기. 글만 만들고 어디로도 보내지 않는다. DOM과 저장소를 쓰지 않는다.
// 영상, 관절 좌표, 기기 정보, 기록 번호는 넣지 않는다. 본인 영상으로 표시한 기록만 넣는다.
import{shotDay,dayOf,newestFirst,sameVideo}from'./records.js';
import{BAR,ANSWER}from'./text.js';
import{PROMPT}from'./coach-prompt.js';

const PAST=5; // 함께 넣을 지난 기록의 수
export const WHY={bar:'바벨을 고르지 않음',body:'몸을 놓침',track:'바벨을 놓침',stand:'일어서는 구간을 다 재지 못함',blank:'적지 않음',none:'앉은 순간을 찾지 못함'};
const fix=(n,d)=>n==null?null:+n.toFixed(d);
const COLS={깊이:m=>fix(m.drop,1),기울기:m=>fix(m.lean,1),일어나는_시간:m=>fix(m.rise,2),골반_대_바벨:m=>m.hipBar>=10?'10배 이상':fix(m.hipBar,2)};

// 회차의 값이 왜 없는지. 모두 없으면 그 순간에 몸을 놓친 것이다
function why(m,key,hasBar){
  if(!hasBar&&(key==='기울기'||key==='골반_대_바벨'))return WHY.bar;
  if(m.rise==null&&m.drop==null&&m.lean==null)return WHY.body;
  return{깊이:WHY.body,기울기:WHY.track,일어나는_시간:WHY.stand,골반_대_바벨:m.lean==null?WHY.track:WHY.stand}[key];
}
// 적지 않은 항목을 [{항목, 이유}]로
const blanks=o=>{const a=Object.keys(o).filter(k=>o[k]==null);return a.length?[{항목:a,이유:WHY.blank}]:[]};

function one(q){
  const top={촬영_날짜:q.date,중량_kg:q.weight,바_위치:BAR[q.barPos]??null,힘든_정도:q.effort},gaps=new Map();
  const sets=q.bottoms.map((m,i)=>{
    const row={회:i+1};
    for(const[k,f]of Object.entries(COLS)){row[k]=f(m);if(row[k]==null){const w=k+'|'+why(m,k,q.hasBar);gaps.set(w,[...gaps.get(w)??[],i+1])}}
    return row;
  });
  const none=[...blanks(top),...[...gaps].map(([w,n])=>{const[k,이유]=w.split('|');return{항목:[k],회:n.length===sets.length?'전체':n,이유}})];
  if(!sets.length)none.push({항목:['회차별'],이유:WHY.none});
  return{
    ...top,...q.date==null?{분석한_날짜:dayOf(new Date(q.at))}:{},회차별:sets,
    // 고칠 점이 없으면 앱이 대신 보여준 글을 넣는다. 판단하지 못한 이유가 여기에 있을 수 있다
    고칠_점:q.tips.map((a,i)=>({내용:q.fixes[i],내_답:ANSWER[a.answer]??null})),...q.tips.length?{}:{고칠_점_없음:q.fixes.join(' ')},
    ...none.length?{없는_값:none}:{},
  };
}
// 자료를 만들 수 없으면 그 까닭, 만들 수 있으면 빈 글
export const notOwn=q=>q.own===true?'':q.own===false?'본인 영상이 아니어서 AI 코칭용 글을 만들지 않습니다.':'본인 영상인지 적혀 있지 않아 AI 코칭용 글을 만들지 않습니다. 본인 영상이 맞으면 "기록 고치기"에서 표시해주세요.';

// q: 이번 기록, list: 저장된 기록, settings: 설정. 본인 영상이 아니면 null
// 지난 기록은 본인 기록 중 이번보다 나중에 찍지 않은 것을 최근 것부터 고른다. 같은 영상은 한 번만 넣는다
export function coachData(q,list,settings){
  if(q.own!==true)return null;
  const past=[];
  for(const o of newestFirst(list)){
    if(past.length===PAST)break;
    if(o.own===true&&o.id!==q.id&&shotDay(o)<=shotDay(q)&&![q,...past].some(p=>sameVideo(p,o)))past.push(o);
  }
  const s={목표_중량_kg:settings.weight,목표_날짜:settings.date,일주일_스쿼트_횟수:settings.week,바_위치:BAR[settings.barPos]??null},none=blanks(s);
  return{설정:{...s,...none.length?{없는_값:none}:{}},이번_기록:one(q),지난_기록:past.map(one),...past.length?{}:{지난_기록_없음:'비교할 본인 기록이 아직 없음'}};
}
// 지시문과 자료를 이은 글. 본인 영상이 아니면 null
export function coachText(q,list,settings){const d=coachData(q,list,settings);return d&&PROMPT+JSON.stringify(d)}
export const PROMPT_LENGTH=PROMPT.length;
