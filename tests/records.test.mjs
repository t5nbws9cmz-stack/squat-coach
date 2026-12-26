import test from'node:test';
import assert from'node:assert/strict';
import{parseWeight,makeRecord,exportRecords,importRecords,onlyNew,newestFirst}from'../public/js/records.js';
import{RULES}from'../public/js/advice.js';
import{measureRow}from'../public/js/text.js';

const make=(id='a',at='2026-01-02T03:04:05.000Z')=>makeRecord({id,at:new Date(at),weight:92.5,hasBar:true,fixes:['얕게 앉았습니다.'],tips:[{kind:'shallow',answer:'yes'}],rules:RULES,
  values:[{t:1.33333,level:-1,drop:-9.12345,lean:44.4444,rise:1.1,hipBar:Infinity},{t:6,level:null,drop:null,lean:null,rise:null,hipBar:null}]});

test('중량: 숫자와 소수점만 받고, 비우면 null',()=>{
  assert.equal(parseWeight(' 93 '),93);assert.equal(parseWeight('92,5'),92.5);assert.equal(parseWeight(''),null);
  for(const s of['abc','-5','0','501','1e2','93kg'])assert.equal(parseWeight(s),undefined,s);
});
test('기록: 내보낸 파일을 다시 불러오면 똑같다',()=>{
  const list=[make('a'),make('b')];assert.deepEqual(importRecords(exportRecords(list)),list);
});
test('기록: 정해진 항목만 저장한다',()=>{
  const q=make();assert.deepEqual(Object.keys(q),['id','at','weight','hasBar','bottoms','fixes','tips','rules']);
  assert.deepEqual(q.bottoms[0],{t:1.333,level:-1,drop:-9.123,lean:44.444,rise:1.1,hipBar:99});
  assert.deepEqual(measureRow(q.bottoms[0],true),['1.3초','무릎보다 높음 (위 9%)','44°','1.1초']);
  assert.deepEqual(measureRow(q.bottoms[1],false),['6.0초','판단 불가','재지 않음','판단 불가']);
});
test('불러오기: 다른 파일이나 망가진 기록은 거절한다',()=>{
  const bad=(f)=>{const o=JSON.parse(exportRecords([make()]));f(o,o.records[0]);return JSON.stringify(o)};
  for(const t of['','null','[]','{"format":"squat-coords","frames":[]}',bad(o=>o.version=2),bad((o,q)=>q.at='어제'),bad((o,q)=>q.weight='93'),bad((o,q)=>delete q.bottoms),
    bad((o,q)=>q.bottoms[0].drop=null),bad((o,q)=>q.bottoms[0].level=5),bad((o,q)=>q.fixes=[{}]),bad((o,q)=>q.tips[0].answer='maybe'),bad((o,q)=>q.tips[0].kind='x'),bad((o,q)=>q.tips.push(q.tips[0])),bad((o,q)=>delete q.rules.lean),bad(o=>o.records.push(null))])assert.throws(()=>importRecords(t),/기록 파일/,t);
});
test('불러오기: 모르는 항목은 버린다',()=>{
  const o=JSON.parse(exportRecords([make()]));o.records[0].video='x';assert.deepEqual(importRecords(JSON.stringify(o)),[make()]);
});
test('합치기: 이미 있는 것과 겹친 것은 빼고, 최근 것부터 보여준다',()=>{
  assert.deepEqual(onlyNew([make('a')],[make('a'),make('b'),make('b')]).map(q=>q.id),['b']);
  assert.deepEqual(newestFirst([make('a'),make('b','2026-02-01T00:00:00.000Z')]).map(q=>q.id),['b','a']);
});
