import test from'node:test';
import assert from'node:assert/strict';
import fs from'node:fs';
import{coachData,coachText,notOwn,WHY}from'../public/js/coach.js';
import{PROMPT}from'../public/js/coach-prompt.js';
import{makeRecord,importRecords,exportRecords}from'../public/js/records.js';
import{tidy}from'../public/js/settings.js';
import{RULES}from'../public/js/advice.js';

let n=0;
const B=(o={})=>({t:n*20+(o.at??0),level:0,drop:.84,lean:30.26,rise:.766,hipBar:.844,...o});
const rec=(o={})=>{n++;return makeRecord({id:'비밀번호'+n,at:new Date(2026,5,1,21,34),weight:90,date:'2026-05-01',effort:8,own:true,barPos:'high',hasBar:true,values:[B(),B({at:3})],fixes:['잰 항목 중에 알림 기준을 넘은 것이 없습니다.'],tips:[],rules:RULES,...o})};
const S=tidy({weight:120,date:'2026-12-31',week:2}),LOST={level:null,drop:null,lean:null,rise:null,hipBar:null};

test('자료: 기록이 하나뿐이면 지난 기록이 없다고 적는다',()=>{
  const q=rec(),d=coachData(q,[q],S);
  assert.deepEqual(d.지난_기록,[]);assert.equal(d.지난_기록_없음,'비교할 본인 기록이 아직 없음');
  assert.deepEqual(d.설정,{목표_중량_kg:120,목표_날짜:'2026-12-31',일주일_스쿼트_횟수:2,바_위치:'하이바'});
  assert.deepEqual(d.이번_기록,{촬영_날짜:'2026-05-01',중량_kg:90,바_위치:'하이바',힘든_정도:8,
    회차별:[1,2].map(회=>({회,깊이:.8,기울기:30.3,일어나는_시간:.77,골반_대_바벨:.84})),고칠_점:[],고칠_점_없음:'잰 항목 중에 알림 기준을 넘은 것이 없습니다.'});
});
test('자료: 바벨을 고르지 않았으면 기울기와 비율이 없는 까닭을 적는다',()=>{
  const d=coachData(rec({hasBar:false,values:[B({lean:null,hipBar:null}),B({at:3,lean:null,hipBar:null})]}),[],S).이번_기록;
  assert.deepEqual(d.없는_값,[{항목:['기울기'],회:'전체',이유:WHY.bar},{항목:['골반_대_바벨'],회:'전체',이유:WHY.bar}]);
  assert.deepEqual(d.회차별[0],{회:1,깊이:.8,기울기:null,일어나는_시간:.77,골반_대_바벨:null});
});
test('자료: 몸이나 바벨을 놓친 회는 몇 번째인지와 까닭을 적는다',()=>{
  const d=coachData(rec({values:[B(),B({at:3,...LOST}),B({at:6,lean:null,hipBar:null}),B({at:9,rise:null,hipBar:null})]}),[],S).이번_기록,why=(k,i)=>d.없는_값.find(g=>g.항목[0]===k&&g.회.includes(i))?.이유;
  for(const k of['깊이','기울기','일어나는_시간','골반_대_바벨'])assert.equal(why(k,2),WHY.body,k);
  assert.equal(why('기울기',3),WHY.track);assert.equal(why('골반_대_바벨',3),WHY.track);assert.equal(why('일어나는_시간',4),WHY.stand);assert.equal(why('골반_대_바벨',4),WHY.stand);
  // null인 값에는 모두 까닭이 있다
  for(const r of d.회차별)for(const k in r)if(r[k]===null)assert.ok(why(k,r.회),k+r.회);
  assert.equal(coachData(rec({values:[B({hipBar:Infinity})]}),[],S).이번_기록.회차별[0].골반_대_바벨,'10배 이상');
  assert.deepEqual(coachData(rec({values:[]}),[],S).이번_기록.없는_값,[{항목:['회차별'],이유:WHY.none}]);
});
test('자료: 적지 않은 것은 비워두고 그렇다고 적는다',()=>{
  const d=coachData(rec({weight:null,date:null,effort:null,barPos:null}),[],tidy(null));
  assert.deepEqual(d.이번_기록.없는_값,[{항목:['촬영_날짜','중량_kg','바_위치','힘든_정도'],이유:WHY.blank}]);assert.equal(d.이번_기록.분석한_날짜,'2026-06-01');
  assert.deepEqual(d.설정.없는_값,[{항목:['목표_중량_kg','목표_날짜','일주일_스쿼트_횟수'],이유:WHY.blank}]);
});
test('자료: 고칠 점과 내가 누른 답이 짝을 이룬다',()=>{
  const d=coachData(rec({fixes:['얕게','숙임','느림'],tips:[{kind:'shallow',answer:'yes'},{kind:'lean',answer:'no'},{kind:'slow',answer:null}]}),[],S).이번_기록;
  assert.deepEqual(d.고칠_점,[{내용:'얕게',내_답:'맞음'},{내용:'숙임',내_답:'틀림'},{내용:'느림',내_답:null}]);assert.equal(d.고칠_점_없음,undefined);
});
test('자료: 본인 영상이 아니거나 모르는 기록은 어디에도 들어가지 않는다',()=>{
  for(const own of[false,null]){const q=rec({own});assert.equal(coachData(q,[rec()],S),null);assert.equal(coachText(q,[rec()],S),null);assert.ok(notOwn(q))}
  assert.equal(notOwn(rec()),'');
  const q=rec(),others=[rec({own:false,weight:777,fixes:['남의 기록']}),rec({own:null,weight:778,fixes:['모르는 기록']})],text=coachText(q,[...others,q],S);
  assert.doesNotMatch(text,/777|778|남의 기록|모르는 기록/);assert.equal(coachData(q,others,S).지난_기록.length,0);
  // 예전 기록(형식 1)은 본인 표시가 없으므로 들어가지 않는다
  const o=JSON.parse(exportRecords([rec()]));o.version=1;assert.equal(coachData(q,importRecords(JSON.stringify(o)),S).지난_기록.length,0);
});
test('자료: 지난 기록은 최근 다섯 개까지, 나중에 찍은 것과 같은 영상은 뺀다',()=>{
  const q=rec({date:'2026-05-20'}),list=[1,2,3,4,5,6,7].map(i=>rec({date:`2026-05-0${i}`}));
  const dup={...list[6],id:'또'},late=rec({date:'2026-05-21'}),again={...q,id:'다시'};
  assert.deepEqual(coachData(q,[q,late,again,dup,...list],S).지난_기록.map(r=>r.촬영_날짜),[7,6,5,4,3].map(i=>`2026-05-0${i}`));
});
test('자료: 기록 번호, 시각, 좌표, 기기 정보가 없다',()=>{
  const text=coachText({...rec({date:null}),video:'x.mov',frames:[1]},[rec()],S),data=text.slice(PROMPT.length);
  assert.doesNotMatch(data,/비밀번호|T\d\d:|21:34|x\.mov|frames|Mozilla|iPhone|"(id|at|t|rules|hasBar)"/);assert.deepEqual(JSON.parse(data),coachData(rec({id:'z',date:null}),[rec()],S));
});
test('지시문: 요청한 내용이 들어 있고 자료 앞에 붙는다',()=>{
  assert.ok(coachText(rec(),[],S).startsWith(PROMPT));
  for(const w of['걸림돌이 되는 것 1개','없으면 없다고','떠올릴 말 한마디','알 수 없는 것','"추측"','조금 높게 잡힌다','실제 상체 각도와 다르다','하이바','깊이 1.5%p, 기울기 5도, 일어나는 시간 0.1초 이내','허리 말림, 무릎 모임, 발뒤꿈치, 약한 근육','전문가 상담'])assert.ok(PROMPT.includes(w),w);
  for(const k of['깊이','기울기','일어나는_시간','골반_대_바벨','힘든_정도','내_답','없는_값'])assert.ok(PROMPT.includes(k),k);
});
test('보내지 않기: 새 코드에 인터넷으로 보내는 기능이 없다',()=>{
  for(const f of['coach','coach-prompt','log','compare','settings'])assert.doesNotMatch(fs.readFileSync(new URL(`../public/js/${f}.js`,import.meta.url),'utf8'),/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|https?:/,f);
});
