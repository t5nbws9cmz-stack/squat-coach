import test from'node:test';
import assert from'node:assert/strict';
import{median,differ,findPast,pastText}from'../public/js/compare.js';
import{makeRecord}from'../public/js/records.js';
import{tidy,parseWeek}from'../public/js/settings.js';
import{RULES}from'../public/js/advice.js';

let n=0;
const rec=(o={},...sets)=>makeRecord({id:'r'+n++,at:new Date(2026,5,1),weight:90,date:'2026-05-01',own:true,barPos:'high',hasBar:true,fixes:[],tips:[],rules:RULES,
  values:(sets.length?sets:[[0,30,.8]]).map(([drop,lean,rise],i)=>({t:n*10+i*3,level:drop==null?null:0,drop,lean,rise,hipBar:.8})),...o});

test('가운데 값: 못 잰 값은 빼고, 짝수면 가운데 둘의 평균',()=>{
  assert.equal(median([3,null,1,2]),2);assert.equal(median([4,1,3,2]),2.5);assert.equal(median([null]),null);assert.equal(median([]),null);
});
test('차이: 정한 폭까지는 비슷한 것으로 본다',()=>{
  const d=(...b)=>differ(rec({},[0,30,.8]),rec({},b));
  assert.deepEqual(d(1.5,25,.9),{drop:0,lean:0,rise:0});
  const q=d(-1.6,35.1,.69);assert.ok(Math.abs(q.drop+1.6)<1e-9&&Math.abs(q.lean-5.1)<1e-9&&Math.abs(q.rise+.11)<1e-9);
  assert.deepEqual(d(null,null,null),{});
});
test('차이: 바 위치가 다르거나 모르면 기울기를 비교하지 않는다',()=>{
  for(const barPos of['low',null])assert.deepEqual(Object.keys(differ(rec({barPos}),rec())),['drop','rise']);
  assert.deepEqual(Object.keys(differ(rec({barPos:null}),rec({barPos:null}))),['drop','rise']);
});
test('지난 기록: 중량이 가장 비슷한 것, 같으면 최근 것',()=>{
  const q=rec({weight:93,date:'2026-06-01'}),a=rec({weight:90}),b=rec({weight:90,date:'2026-05-20'}),c=rec({weight:100,date:'2026-05-30'}),e=rec({weight:96,date:'2026-05-02'});
  assert.equal(findPast([a,b,c],q),b);assert.equal(findPast([a,c,e,q],q),e); // 3kg 차이로 같으면 더 최근
  assert.equal(findPast([],q),null);
});
test('지난 기록: 본인 기록이 아니거나 모르는 것, 중량이 없는 것, 더 나중 것, 같은 영상은 뺀다',()=>{
  const q=rec({weight:93,date:'2026-06-01'});
  assert.equal(findPast([rec({own:false}),rec({own:null}),rec({weight:null}),rec({date:'2026-06-02'}),{...q,id:'다시'}],q),null);
  const ok=rec();for(const o of[{own:false},{own:null},{weight:null}])assert.equal(findPast([ok],{...q,...o}),null);
  assert.equal(findPast([rec({},[null,null,null])],q),null);
});
test('비교 문장: 날짜, 중량, 차이가 들어간다',()=>{
  assert.equal(pastText(rec({},[0,30,.8]),rec({},[2,36.5,.85])),'지난 기록(2026년 5월 1일, 90kg)과 비교: 깊이 2.0%p 더 깊음, 기울기 6.5도 더 숙임, 일어나는 시간 비슷함');
  assert.match(pastText(rec({date:null}),rec({},[-3,20,1])),/\(2026년 6월 1일 \(분석한 날\), 90kg\).*3\.0%p 더 얕음.*10\.0도 덜 숙임.*0\.20초 더 걸림$/);
});
test('설정: 바 위치의 기본값은 하이바이고, 망가진 값은 비운다',()=>{
  assert.deepEqual(tidy(null),{weight:null,date:null,week:null,barPos:'high'});assert.deepEqual(tidy({weight:'x',date:'2027-02-30',week:99,barPos:'x',a:1}),tidy(null));
  const s={weight:120,date:'2027-06-01',week:2,barPos:'low'};assert.deepEqual(tidy(s),s);
  assert.equal(parseWeek('2'),2);assert.equal(parseWeek(''),null);for(const t of['0','15','1.5','두 번'])assert.equal(parseWeek(t),undefined,t);
});
