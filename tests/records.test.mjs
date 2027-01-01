import test from'node:test';
import assert from'node:assert/strict';
import{parseWeight,parseEffort,isDay,dayOf,shotDay,fill,makeRecord,exportRecords,importRecords,onlyNew,newestFirst,sameVideo,findSame,takeOver}from'../public/js/records.js';
import{RULES}from'../public/js/advice.js';
import{measureRow,sheetRow,shotText}from'../public/js/text.js';

const make=(id='a',at='2026-01-02T03:04:05.000Z',o={})=>makeRecord({id,at:new Date(at),weight:92.5,hasBar:true,fixes:['얕게 앉았습니다.'],tips:[{kind:'shallow',answer:'yes'}],rules:RULES,
  values:[{t:1.33333,level:-1,drop:-9.12345,lean:44.4444,rise:1.1,hipBar:Infinity},{t:6,level:null,drop:null,lean:null,rise:null,hipBar:null}],...o});
// 형식 1로 내보낸 파일. 배포해서 쓰던 기록이 이 모양이다
const old=(f=()=>{})=>{const o=JSON.parse(exportRecords([make()]));o.version=1;for(const q of o.records){for(const k of['date','effort','own','barPos'])delete q[k];delete q.rules.early}f(o,o.records[0]);return JSON.stringify(o)};

test('중량: 숫자와 소수점만 받고, 비우면 null',()=>{
  assert.equal(parseWeight(' 93 '),93);assert.equal(parseWeight('92,5'),92.5);assert.equal(parseWeight(''),null);
  for(const s of['abc','-5','0','501','1e2','93kg'])assert.equal(parseWeight(s),undefined,s);
});
test('기록: 내보낸 파일을 다시 불러오면 똑같다',()=>{
  const list=[make('a'),make('b')];assert.deepEqual(importRecords(exportRecords(list)),list);
});
test('기록: 정해진 항목만 저장한다',()=>{
  const q=make();assert.deepEqual(Object.keys(q),['id','at','weight','hasBar','bottoms','fixes','tips','rules','date','effort','own','barPos']);
  assert.deepEqual(q.bottoms[0],{t:1.333,level:-1,drop:-9.123,lean:44.444,rise:1.1,hipBar:99});
  assert.deepEqual(measureRow(q.bottoms[0],true),['1.3초','무릎보다 높음 (위 9%)','44°','1.1초']);
  assert.deepEqual(measureRow(q.bottoms[1],false),['6.0초','판단 불가','재지 않음','판단 불가']);
});
test('불러오기: 다른 파일이나 망가진 기록은 거절한다',()=>{
  const bad=(f)=>{const o=JSON.parse(exportRecords([make()]));f(o,o.records[0]);return JSON.stringify(o)};
  for(const t of['','null','[]','{"format":"squat-coords","frames":[]}',bad(o=>o.version=3),bad((o,q)=>q.at='어제'),bad((o,q)=>q.weight='93'),bad((o,q)=>delete q.bottoms),
    bad((o,q)=>q.bottoms[0].drop=null),bad((o,q)=>q.bottoms[0].level=5),bad((o,q)=>q.fixes=[{}]),bad((o,q)=>q.tips[0].answer='maybe'),bad((o,q)=>q.tips[0].kind='x'),bad((o,q)=>q.tips.push(q.tips[0])),bad((o,q)=>delete q.rules.lean),bad(o=>o.records.push(null)),bad((o,q)=>q.date='2026-02-30'),bad((o,q)=>delete q.date),bad((o,q)=>q.effort=11),bad((o,q)=>q.effort=7.3),bad((o,q)=>q.own='yes'),bad((o,q)=>q.barPos='front'),bad((o,q)=>delete q.rules.early)])assert.throws(()=>importRecords(t),/기록 파일/,t);
});
test('불러오기: 모르는 항목은 버린다',()=>{
  const o=JSON.parse(exportRecords([make()]));o.records[0].video='x';assert.deepEqual(importRecords(JSON.stringify(o)),[make()]);
});
test('예전 파일: 그대로 읽고, 없던 항목은 비워둔다',()=>{
  const[q]=importRecords(old()),want={...make(),rules:{...RULES,early:null}};
  assert.deepEqual(q,want);assert.deepEqual([q.date,q.effort,q.own,q.barPos],[null,null,null,null]);
  assert.deepEqual(importRecords(exportRecords([q])),[q]); // 새 형식으로 다시 내보내도 같다
  const raw=JSON.parse(old()).records[0];assert.deepEqual(fill(raw),want);assert.equal(raw.date,undefined); // 저장된 것은 건드리지 않는다
  assert.deepEqual(importRecords(old((o,q)=>{q.own=true;q.date='2026-01-01'}))[0],want); // 형식 1에 없던 항목은 믿지 않는다
});
test('새 항목: 내보냈다가 불러와도 그대로다',()=>{
  const list=[make('a',undefined,{date:'2026-01-01',effort:8.5,own:true,barPos:'high'}),make('b',undefined,{own:false,barPos:'low'})];assert.deepEqual(importRecords(exportRecords(list)),list);
});
test('힘든 정도와 날짜: 맞는 것만 받는다',()=>{
  assert.equal(parseEffort(' 8 '),8);assert.equal(parseEffort('8,5'),8.5);assert.equal(parseEffort(''),null);
  for(const s of['0','0.5','10.5','11','8.3','여덟'])assert.equal(parseEffort(s),undefined,s);
  assert.ok(isDay('2028-02-29'));for(const s of['2027-02-29','2027-1-1','',null,'2027-13-01'])assert.ok(!isDay(s),String(s));
});
test('촬영 날짜: 정렬은 촬영 날짜로 하고, 없으면 분석한 날이라고 밝힌다',()=>{
  const at=new Date(2026,0,5,23,30),a=make('a',at,{date:'2026-01-03'}),b=make('b',at);
  assert.equal(shotDay(a),'2026-01-03');assert.equal(shotDay(b),dayOf(at));assert.equal(shotText(a),'2026년 1월 3일');assert.equal(shotText(b),'2026년 1월 5일 (분석한 날)');
  const late=make('c',new Date(2026,0,9),{date:'2026-01-01'});assert.deepEqual(newestFirst([late,a,b]).map(q=>q.id),['b','a','c']);
  assert.equal(sheetRow(a).split('\t')[0],'2026-01-03');
});
const set=(id,ts,o={})=>make(id,undefined,{weight:93,values:ts.map(t=>({t,level:0,drop:0,lean:30,rise:.8,hipBar:.8})),...o});
test('같은 영상: 중량, 앉은 수, 모든 시각이 맞아야 한다',()=>{
  const a=set('a',[22,25]);
  assert.ok(sameVideo(a,set('b',[22.2,24.8])));assert.ok(!sameVideo(a,set('b',[22,25.21])));assert.ok(!sameVideo(a,set('b',[22])));assert.ok(!sameVideo(a,set('b',[22,25],{weight:90})));
  assert.ok(sameVideo(set('a',[3],{weight:null}),set('b',[3],{weight:null})));assert.ok(!sameVideo(set('a',[]),set('b',[])));
  assert.equal(findSame([a],a),null);assert.equal(findSame([a,set('b',[22,25],{date:'2026-03-01'})],set('c',[22,25])).id,'b');
});
test('기존 기록 바꾸기: 측정값은 새것, 새로 적지 않은 것은 기존 것',()=>{
  const was=set('a',[22],{date:'2026-01-01',effort:7,own:false,barPos:null}),now=set('b',[22.1],{date:'2026-02-02',own:true,barPos:'high',tips:[{kind:'shallow',answer:null}]});
  const q=takeOver(was,now);
  assert.deepEqual([q.id,q.at,q.date,q.effort,q.own,q.barPos,q.tips[0].answer,q.bottoms[0].t],['a',was.at,'2026-01-01',7,false,null,'yes',22.1]);
  const w=takeOver(was,{...now,effort:9,tips:[{kind:'shallow',answer:'no'}]},{date:true,own:true});assert.deepEqual([w.date,w.effort,w.own,w.barPos,w.tips[0].answer],['2026-02-02',9,true,'high','no']);
  assert.equal(takeOver({...was,date:null},now).date,null); // 모르던 촬영 날짜를 오늘로 채우지 않는다
});
test('합치기: 이미 있는 것과 겹친 것은 빼고, 최근 것부터 보여준다',()=>{
  assert.deepEqual(onlyNew([make('a')],[make('a'),make('b'),make('b')]).map(q=>q.id),['b']);
  assert.deepEqual(newestFirst([make('a'),make('b','2026-02-01T00:00:00.000Z')]).map(q=>q.id),['b','a']);
});

test('운동일지 한 줄: 날짜, 종목, 중량, 고칠 점, 측정값이 탭으로 나뉜다',()=>{
  const q={...make(),at:new Date(2026,0,2,3,4).toISOString()},cells=sheetRow(q).split('\t');
  assert.deepEqual(cells,['2026-01-02','스쿼트','92.5','얕게 앉았습니다. (내 답: 맞음)','1.3초: 골반 무릎보다 높음 (위 9%), 기울기 44°, 일어나는 시간 1.1초 / 6.0초: 골반 판단 불가, 기울기 판단 불가, 일어나는 시간 판단 불가']);
  const none=sheetRow({...q,weight:null,tips:[],fixes:['알림 기준을 넘은 것이 없습니다.'],bottoms:[]}).split('\t');
  assert.deepEqual(none.slice(1),['스쿼트','','없음','']);
  assert.equal(sheetRow({...q,tips:[],fixes:['판단 불가: 몸을 놓쳤습니다.']}).split('\t')[3],'판단 불가: 몸을 놓쳤습니다.');
});
test('운동일지 한 줄: 불러온 기록의 글이 칸을 나누거나 수식이 되지 않는다',()=>{
  const c=sheetRow({...make(),fixes:['=IMPORTXML("x")\t나\n다']}).split('\t');assert.equal(c.length,5);assert.ok(c[3].startsWith("'="));assert.ok(!c[3].includes('\n'));
});
