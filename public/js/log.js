// 기록 저장과 지난 기록 화면
import{allRecords,putRecords,removeRecord}from'./store.js';
import{parseWeight,makeRecord,exportRecords,importRecords,onlyNew,newestFirst}from'./records.js';
import{measureRow,dayText,stamp,fixText,sheetRow,ANSWER}from'./text.js';
import{RULES}from'./advice.js';

const $=i=>document.getElementById(i),el=(t,p={},...c)=>{const e=Object.assign(document.createElement(t),p);e.append(...c);return e};
export const BAD_KG='중량은 0보다 크고 500 이하인 숫자로 적어주세요.';
let now=null; // 지금 결과 화면의 분석 {id, at, weight, hasBar, values, fixes, tips}

export function download(name,text){
  const u=URL.createObjectURL(new Blob([text],{type:'application/json'})),a=el('a',{href:u,download:name});
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);
}
export const table=(rows,values,hasBar)=>rows.replaceChildren(...values.map(m=>el('tr',{},...measureRow(m,hasBar).map(t=>el('td',{textContent:t})))));

const note=t=>{$('lognote').textContent=t};
const broken=(what,e)=>{console.error(e);return what+' 브라우저의 개인정보 보호 모드이거나 저장 공간이 부족할 수 있습니다.'};
const LINE='운동일지 한 줄 복사';
async function copyLine(q,b){
  const text=sheetRow(q),row=b.parentElement;if(row.nextElementSibling?.className==='copy')row.nextElementSibling.remove();
  try{await navigator.clipboard.writeText(text);b.textContent='복사했습니다';setTimeout(()=>{b.textContent=LINE},2000)}
  catch{const box=el('textarea',{className:'copy',readOnly:true,value:text});box.setAttribute('aria-label','운동일지 한 줄');row.after(box);box.select();b.textContent='아래 글을 복사하세요'}
}
function item(q){
  const name=dayText(new Date(q.at))+(q.weight==null?'':`, ${q.weight}kg`),d=el('details',{},el('summary',{textContent:name}));
  const fix=el('ul');fix.append(...q.fixes.map((_,i)=>el('li',{textContent:fixText(q,i)})));d.append(fix);
  if(q.bottoms.length){
    const body=el('tbody');table(body,q.bottoms,q.hasBar);
    d.append(el('table',{},el('thead',{},el('tr',{},...['장면','골반 위치','기울기','일어나는 시간'].map(t=>el('th',{textContent:t})))),body));
  }
  const del=el('button',{textContent:'이 기록 지우기'});
  del.onclick=async()=>{
    if(!confirm(name+' 기록을 지울까요? 되돌릴 수 없습니다.'))return;
    try{await removeRecord(q.id);if(now?.id===q.id){now.weight=null;for(const a of now.tips)a.answer=null;ready()}note('기록을 지웠습니다.');await list()}catch(e){note(broken('지우지 못했습니다.',e))}
  };
  const copy=el('button',{textContent:LINE});copy.onclick=()=>copyLine(q,copy);
  d.append(el('div',{className:'row'},copy,del));return d;
}
export async function list(){
  try{
    const all=newestFirst(await allRecords());
    $('logs').replaceChildren(...all.length?all.map(item):[el('p',{className:'note',textContent:'아직 저장한 기록이 없습니다.'})]);
    $('logout').disabled=!all.length;
  }catch(e){note(broken('기록을 읽지 못했습니다.',e))}
}
// 저장 버튼과 맞음/틀림 버튼을 지금 상태에 맞춘다
const ready=()=>{$('keep').textContent='기록 저장';$('keepnote').textContent='';press()};
const press=()=>{for(const b of document.querySelectorAll('#fix button'))b.setAttribute('aria-pressed',now.tips[b.dataset.tip].answer===b.dataset.answer)};
export function offer(a){
  now={id:Date.now().toString(36)+Math.random().toString(36).slice(2,10),at:new Date(),weight:null,...a,tips:a.tips.map(({kind})=>({kind,answer:null}))};
  [...$('fix').children].forEach((li,i)=>{if(now.tips[i])li.append(el('div',{className:'row'},...Object.entries(ANSWER).map(([k,t])=>{
    const b=el('button',{textContent:t});b.dataset.tip=i;b.dataset.answer=k;b.onclick=()=>answer(i,k);return b})))});
  $('kg').value=now.weight??'';$('line').textContent=LINE;document.querySelector('#keepbox .copy')?.remove();ready();
}
async function keep(q){
  await putRecords([makeRecord({...q,rules:RULES})]);navigator.storage?.persist?.().catch(()=>{});
  if(now===q){$('keep').textContent='중량 고쳐서 다시 저장';$('keepnote').textContent=`저장했습니다. ${q.weight==null?'중량은 적지 않았습니다.':q.weight+'kg'}`}
  note('');await list();
}
// 같은 답을 다시 누르면 답을 지운다. 저장하지 못했으면 원래대로 돌린다
async function answer(i,k){
  const q=now,a=q.tips[i],old=a.answer,kg=parseWeight($('kg').value);a.answer=old===k?null:k;if(kg!==undefined)q.weight=kg;press();
  try{await keep(q)}catch(e){a.answer=old;if(now===q){press();$('keepnote').textContent=broken('답을 저장하지 못했습니다.',e)}}
}
$('keep').onclick=async()=>{
  const weight=parseWeight($('kg').value),q=now,old=q.weight;
  if(weight===undefined){$('keepnote').textContent=BAD_KG;return}
  q.weight=weight;
  try{await keep(q)}catch(e){q.weight=old;$('keepnote').textContent=broken('저장하지 못했습니다.',e)}
};
$('line').onclick=()=>{
  const weight=parseWeight($('kg').value);
  if(weight===undefined){$('keepnote').textContent=BAD_KG;return}
  copyLine(makeRecord({...now,weight,rules:RULES}),$('line'));
};
$('logout').onclick=async()=>{try{download(`squat-records-${stamp(new Date())}.json`,exportRecords(newestFirst(await allRecords())))}catch(e){note(broken('내보내지 못했습니다.',e))}};
$('logpick').onclick=()=>$('login').click();
$('login').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  let got;try{if(f.size>2e7)throw new Error('기록 파일이 너무 큽니다.');got=importRecords(await f.text())}catch(x){note(x.message);return}
  try{const add=onlyNew(await allRecords(),got);await putRecords(add);await list();note(`기록 ${add.length}개를 불러왔습니다.`+(got.length>add.length?` 이미 있는 ${got.length-add.length}개는 건너뛰었습니다.`:''))}catch(x){note(broken('불러오지 못했습니다.',x))}
};
list();
