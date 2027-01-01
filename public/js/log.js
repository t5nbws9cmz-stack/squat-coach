// 기록 저장, 지난 기록, 설정 화면
import{allRecords,putRecords,removeRecord}from'./store.js';
import{parseWeight,parseEffort,isDay,dayOf,fill,makeRecord,exportRecords,importRecords,onlyNew,newestFirst,findSame,sameVideo,takeOver}from'./records.js';
import{measureRow,dayText,shotText,stamp,fixText,sheetRow,ANSWER,OWN,BAR,EMPTY}from'./text.js';
import{findPast,pastText}from'./compare.js';
import{coachText,notOwn,PROMPT_LENGTH}from'./coach.js';
import{loadSettings,saveSettings,parseWeek}from'./settings.js';
import{askUser}from'./dialog.js';
import{RULES}from'./advice.js';

const $=i=>document.getElementById(i),el=(t,p={},...c)=>{const e=Object.assign(document.createElement(t),p);e.append(...c);return e};
export const BAD_KG='중량은 0보다 크고 500 이하인 숫자로 적어주세요.';
export const BAD_HARD='힘든 정도는 1에서 10 사이로, 0.5 단위로 적어주세요.',BAD_DAY='촬영 날짜는 오늘이나 그 전으로 골라주세요.';
let now=null; // 지금 결과 화면의 분석 {id, at, weight, date, effort, own, barPos, hasBar, values, fixes, tips, wrote}

function download(name,text){
  const u=URL.createObjectURL(new Blob([text],{type:'application/json'})),a=el('a',{href:u,download:name});
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);
}
// 파일을 공유 창으로 건넨다. 홈 화면 앱에서는 내려받기가 안 될 수 있다. 공유할 수 없으면 내려받는다
export async function give(name,text){
  const files=[new File([text],name,{type:'application/json'})];
  if(navigator.canShare?.({files}))try{await navigator.share({files});return}catch(e){if(['AbortError','InvalidStateError'].includes(e.name))return} // 사용자가 닫았거나 이미 열려 있다
  download(name,text);
}
// 좁은 칸에서 "(위 2%)"가 갈라지지 않게 붙인다
export const table=(rows,values,hasBar)=>rows.replaceChildren(...values.map(m=>el('tr',{},...measureRow(m,hasBar).map(t=>el('td',{textContent:t.replace(/\((위|아래) /,'($1\u00a0')})))));

const note=t=>{$('lognote').textContent=t};
const broken=(what,e)=>{console.error(e);return what+' 브라우저의 개인정보 보호 모드이거나 저장 공간이 부족할 수 있습니다.'};
const LINE='운동일지 한 줄 복사',COACH='AI 코칭용 복사',long=n=>n.toLocaleString('ko-KR')+'자';
// 버튼 줄 바로 아래에 남긴 글이나 글상자를 지운다
const wipe=row=>{while(row.nextElementSibling?.classList.contains('copied'))row.nextElementSibling.remove()};
// 본인 영상이 아니면 복사하지 않고 까닭을 알린다
function copyCoach(q,b){
  const no=notOwn(q);if(!no){const text=coachText(q,have,loadSettings());return copyText(text,b,COACH,`복사했습니다 (${long(text.length)})`)}
  const row=b.parentElement;wipe(row);row.after(el('p',{className:'note copied',textContent:no}));
}
const copyLine=(q,b)=>copyText(sheetRow(q),b,LINE,'복사했습니다');
async function copyText(text,b,name,done){
  const row=b.parentElement;wipe(row);
  try{await navigator.clipboard.writeText(text);b.textContent=done;setTimeout(()=>{b.textContent=name},3000)}
  catch{const box=el('textarea',{className:'copy copied',readOnly:true,value:text});box.setAttribute('aria-label',name);row.after(box);box.select();b.textContent='아래 글을 복사하세요'}
}
const saved=async()=>(await allRecords()).map(fill); // 예전 기록에 없던 항목은 비어 있다
const own=q=>q.own==null?null:q.own?'yes':'no';
const choice=(label,names,value)=>{const s=el('select',{},...Object.entries({'':EMPTY,...names}).map(([k,t])=>el('option',{value:k,textContent:t})));s.value=value??'';s.setAttribute('aria-label',label);return s};
const line=(label,input)=>el('label',{className:'set'},el('span',{textContent:label}),input);
// 지난 기록에서 촬영 날짜, 힘든 정도, 본인 영상, 바 위치를 고친다
function editor(q){
  const day=el('input',{type:'date',value:q.date??'',max:dayOf(new Date())}),hard=el('input',{type:'text',inputMode:'decimal',value:q.effort??'',placeholder:'예: 8'}),mine=choice('본인 영상',OWN,own(q)),bar=choice('바 위치',BAR,q.barPos);
  const go=el('button',{textContent:'고친 내용 저장'}),msg=el('p',{className:'note'});msg.setAttribute('role','status');
  go.onclick=()=>turn(async()=>{
    const date=day.value||null,effort=parseEffort(hard.value);
    if(day.validity.badInput||date&&(!isDay(date)||date>dayOf(new Date()))){msg.textContent=BAD_DAY;return}
    if(effort===undefined){msg.textContent=BAD_HARD;return}
    const set={date,effort,own:mine.value?mine.value==='yes':null,barPos:bar.value||null};
    try{
      const old=(await saved()).find(o=>o.id===q.id);if(!old)throw new Error('지워진 기록입니다.');
      await putRecords([{...old,...set}]);if(now?.id===q.id){Object.assign(now,set);$('hard2').value=effort??'';about()}
      await list();note('기록을 고쳤습니다.');
    }catch(e){msg.textContent=broken('고치지 못했습니다.',e)}
  });
  return el('details',{className:'edit'},el('summary',{textContent:'기록 고치기'}),line('촬영 날짜',day),line('힘든 정도(1~10)',hard),line('본인 영상',mine),line('바 위치',bar),el('div',{className:'row'},go),msg);
}
function item(q){
  const name=shotText(q)+(q.weight==null?'':`, ${q.weight}kg`),d=el('details',{},el('summary',{textContent:name}));d.dataset.id=q.id;
  d.append(el('p',{className:'note',textContent:`힘든 정도 ${q.effort??EMPTY}, 본인 영상 ${q.own==null?EMPTY:q.own?'맞음':'아님'}, 바 위치 ${BAR[q.barPos]??EMPTY}. 분석한 때 ${dayText(new Date(q.at))}`}));
  const fix=el('ul');fix.append(...q.fixes.map((_,i)=>el('li',{textContent:fixText(q,i)})));d.append(fix);
  if(q.bottoms.length){
    const body=el('tbody');table(body,q.bottoms,q.hasBar);
    d.append(el('table',{},el('thead',{},el('tr',{},...['장면','골반 위치','기울기','일어나는 시간'].map(t=>el('th',{textContent:t})))),body));
  }
  const del=el('button',{textContent:'이 기록 지우기'});
  del.onclick=async()=>{
    if(!confirm(name+' 기록을 지울까요? 되돌릴 수 없습니다.'))return;
    try{await removeRecord(q.id);if(now?.id===q.id){for(const a of now.tips)a.answer=null;ready()}note('기록을 지웠습니다.');await list()}catch(e){note(broken('지우지 못했습니다.',e))}
  };
  const copy=el('button',{textContent:LINE});copy.onclick=()=>copyLine(q,copy);
  const ai=el('button',{textContent:COACH});ai.onclick=()=>copyCoach(q,ai);
  d.append(editor(q),el('div',{className:'row'},copy,ai,del));return d;
}
let have=[]; // 화면에 보이는 기록. 공유 창은 누른 즉시 열어야 해서 내보낼 때 다시 읽지 않는다
export async function list(){
  try{
    const all=have=newestFirst(await saved()),open=new Set([...$('logs').querySelectorAll('details[open][data-id]')].map(d=>d.dataset.id));
    $('logs').replaceChildren(...all.length?all.map(item):[el('p',{className:'note',textContent:'아직 저장한 기록이 없습니다. 홈 화면 앱과 사파리는 기록을 따로 보관할 수 있습니다. 사파리에서 쓰던 기록이 있으면, 사파리에서 "기록 내보내기"로 파일을 저장한 뒤 아래 버튼으로 불러오세요.'})]);
    for(const d of $('logs').children)if(open.has(d.dataset.id))d.open=true;
    versus();$('logpick').textContent=all.length?'기록 불러오기':'사파리에서 내보낸 기록 불러오기';
    $('logout').disabled=!all.length;
  }catch(e){note(broken('기록을 읽지 못했습니다.',e))}
}
// 저장 버튼과 맞음/틀림 버튼을 지금 상태에 맞춘다
const ready=()=>{$('keep').textContent='기록 저장';$('keepnote').textContent='';press()};
const press=()=>{for(const b of document.querySelectorAll('#fix button'))b.setAttribute('aria-pressed',now.tips[b.dataset.tip].answer===b.dataset.answer)};
export function offer(a){
  now={id:Date.now().toString(36)+Math.random().toString(36).slice(2,10),at:new Date(),apart:new Set(),...a,tips:a.tips.map(({kind})=>({kind,answer:null}))};
  [...$('fix').children].forEach((li,i)=>{if(now.tips[i])li.append(el('div',{className:'row'},...Object.entries(ANSWER).map(([k,t])=>{
    const b=el('button',{textContent:t});b.dataset.tip=i;b.dataset.answer=k;b.onclick=()=>answer(i,k);return b})))});
  $('kg').value=now.weight??'';$('hard2').value=now.effort??'';about();versus();$('line').textContent=LINE;$('coach').textContent=COACH;wipe($('coach').parentElement);ready();
}
// 지금 분석에 딸린 것을 알린다
const about=()=>{$('about').textContent=`촬영 날짜 ${now.date==null?EMPTY:shotText(now)}, 본인 영상 ${now.own?'맞음':'아님'}, 바 위치 ${BAR[now.barPos]??EMPTY}. 저장한 뒤 지난 기록에서 고칠 수 있습니다.`};
const record=q=>makeRecord({...q,rules:RULES});
// 지난 기록과의 비교 한 줄. 비교할 기록이 없으면 비운다
function versus(){
  if(!now)return;const weight=parseWeight($('kg').value),q=record({...now,weight:weight??null}),old=findPast(have,q);
  $('versus').textContent=old?pastText(old,q):'';coachLength();
}
// 지금 복사하면 나올 글의 길이. 나중에 비용을 셈할 때 쓴다
function coachLength(){
  const t=typed(),q=record({...now,...typeof t==='object'?t:{}}),text=coachText(q,have,loadSettings());
  $('coachlen').textContent=text?`지금 복사하면 ${long(text.length)}입니다. 지시문 ${long(PROMPT_LENGTH)}, 자료 ${long(text.length-PROMPT_LENGTH)}.`:notOwn(q);
}
$('kg').oninput=$('hard2').oninput=versus;
// 지금 분석. 사람을 다시 고를 때 적은 것을 이어 쓴다
export const current=()=>({...now,weight:parseWeight($('kg').value)??null,effort:parseEffort($('hard2').value)??null});
// 저장은 한 번에 하나씩 차례로 한다. 묻는 창이 겹치지 않게 한다
let last=Promise.resolve();
const turn=f=>last=last.then(f,f);
// 결과 화면에 적은 중량과 힘든 정도를 읽는다. 잘못 적었으면 글을 돌려준다
function typed(){
  const weight=parseWeight($('kg').value),effort=parseEffort($('hard2').value);
  return weight===undefined?BAD_KG:effort===undefined?BAD_HARD:{weight,effort};
}
// 저장한다. 같은 영상의 기록이 있으면 먼저 묻고, 고르기 전에는 아무것도 바꾸지 않는다. 취소하면 false
async function keep(q){
  const old=findSame((await saved()).filter(o=>!q.apart.has(o.id)),record(q));let kept='';
  if(old){
    const got=await askUser(['같은 영상을 분석한 기록이 있습니다.',`${shotText(old)}${old.weight==null?'':`, ${old.weight}kg`} (분석한 때 ${dayText(new Date(old.at))})`,'바꾸면 측정값과 고칠 점이 새 결과로 바뀝니다. 이번에 새로 적지 않은 촬영 날짜, 힘든 정도, 맞음/틀림 답은 기존 것을 남깁니다.'],{swap:'기존 기록 바꾸기',apart:'따로 저장',no:'취소'});
    if(got==='swap'){
      const next=takeOver(old,q,q.wrote),was=q.id;await putRecords([record(next)],was);Object.assign(q,next);kept='기존 기록을 바꿨습니다.';
    }else if(got==='apart'){const me=record(q);await putRecords([me]);for(const o of await saved())if(o.id!==q.id&&sameVideo(o,me))q.apart.add(o.id)}
    else return false;
  }else await putRecords([record(q)]);
  navigator.storage?.persist?.().catch(()=>{});
  if(now===q){press();$('hard2').value=q.effort??'';about();$('keep').textContent='고쳐서 다시 저장';$('keepnote').textContent=`${kept||'저장했습니다.'} ${q.weight==null?'중량은 적지 않았습니다.':q.weight+'kg'}`}
  note('');await list();return true;
}
const CANCEL='취소했습니다. 저장하지 않았고 기존 기록도 그대로입니다.';
// 같은 답을 다시 누르면 답을 지운다. 저장하지 못했거나 취소했으면 원래대로 돌린다
const answer=(i,k)=>turn(async()=>{
  const q=now,a=q.tips[i],old=a.answer,was={weight:q.weight,effort:q.effort},t=typed();a.answer=old===k?null:k;if(typeof t==='object')Object.assign(q,t);press();
  const back=m=>{a.answer=old;Object.assign(q,was);if(now===q){press();$('keepnote').textContent=m}};
  try{if(!await keep(q))back(CANCEL)}catch(e){back(broken('답을 저장하지 못했습니다.',e))}
});
$('keep').onclick=()=>turn(async()=>{
  const t=typed(),q=now,was={weight:q.weight,effort:q.effort};
  if(typeof t==='string'){$('keepnote').textContent=t;return}
  Object.assign(q,t);const back=m=>{Object.assign(q,was);if(now===q)$('keepnote').textContent=m};
  try{if(!await keep(q))back(CANCEL)}catch(e){back(broken('저장하지 못했습니다.',e))}
});
$('line').onclick=()=>{
  const t=typed();
  if(typeof t==='string'){$('keepnote').textContent=t;return}
  copyLine(record({...now,...t}),$('line'));
};
$('coach').onclick=()=>{
  const t=typed();
  if(typeof t==='string'){$('keepnote').textContent=t;return}
  copyCoach(record({...now,...t}),$('coach'));
};
// 설정
function showSettings(){const s=loadSettings();$('gkg').value=s.weight??'';$('gday').value=s.date??'';$('week').value=s.week??'';$('pos').value=s.barPos}
$('setsave').onclick=()=>{
  const weight=parseWeight($('gkg').value),week=parseWeek($('week').value),date=$('gday').value||null,say=t=>{$('setnote').textContent=t};
  if(weight===undefined)return say('목표 '+BAD_KG);
  if($('gday').validity.badInput||date&&!isDay(date))return say('목표 날짜를 다시 골라주세요.');
  if(week===undefined)return say('일주일 스쿼트 횟수는 1에서 14 사이의 숫자로 적어주세요.');
  try{saveSettings({weight,date,week,barPos:$('pos').value});say('설정을 저장했습니다.');versus()}catch(e){say(broken('저장하지 못했습니다.',e))}
};
showSettings();
$('logout').onclick=()=>give(`squat-records-${stamp(new Date())}.json`,exportRecords(have)).catch(e=>note(broken('내보내지 못했습니다.',e)));
// 다른 창에서 저장한 기록도 내보낼 수 있게, 앱으로 돌아올 때 다시 읽는다
document.addEventListener('visibilitychange',async()=>{if(!document.hidden)try{if(JSON.stringify(newestFirst(await saved()))!==JSON.stringify(have))await list()}catch{}});
$('logpick').onclick=()=>$('login').click();
$('login').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  let got;try{if(f.size>2e7)throw new Error('기록 파일이 너무 큽니다.');got=importRecords(await f.text())}catch(x){note(x.message);return}
  try{const add=onlyNew(await allRecords(),got);await putRecords(add);await list();note(`기록 ${add.length}개를 불러왔습니다.`+(got.length>add.length?` 이미 있는 ${got.length-add.length}개는 건너뛰었습니다.`:''))}catch(x){note(broken('불러오지 못했습니다.',x))}
};
list();
