import test from'node:test';
import assert from'node:assert/strict';
import{advise,steady,RULES}from'../public/js/advice.js';
import{tipText,keptText}from'../public/js/text.js';

const m=(t,o={})=>({t,drop:-1,lean:20,rise:1,hipBar:.8,...o});
const kinds=ms=>advise(ms).map(a=>a.kind);

test('고칠 점: 기준 안이면 아무것도 고르지 않는다',()=>{
  assert.deepEqual(advise([m(1),m(5,{drop:-2.1,lean:29.9,rise:1.49,hipBar:1.49})]),[]);
  assert.deepEqual(advise([]),[]);
});
test('고칠 점: 기준을 넘은 장면과 값을 근거로 붙인다',()=>{
  for(const drop of[-2.3,-8])assert.deepEqual(advise([m(1),m(5,{drop})]),[{kind:'shallow',base:.8,items:[{n:2,t:5,value:drop}]}]);
  assert.deepEqual(advise([m(1),m(5,{lean:30})]),[{kind:'lean',base:20,items:[{n:2,t:5,value:30}]}]);
  assert.deepEqual(advise([m(1),m(5,{rise:1.5})]),[{kind:'slow',base:1,items:[{n:2,t:5,value:1.5}]}]);
  assert.deepEqual(kinds([m(1,{hipBar:Infinity})]),['hips']);
});
test('고칠 점: 여러 번 나타난 것부터 두 개까지만 고른다',()=>{
  assert.deepEqual(kinds([m(1),m(5,{hipBar:2,lean:35,rise:2}),m(9,{lean:35,rise:2})]),['slow','lean']);
  assert.deepEqual(kinds([m(1,{hipBar:2,drop:-9}),m(5,{lean:40})]),['shallow','hips']);
});
test('고칠 점: 잴 수 없는 값은 건너뛰고, 첫 장면을 못 쟀으면 비교하지 않는다',()=>{
  assert.deepEqual(kinds([m(1),m(5,{drop:null,lean:null,rise:null,hipBar:null})]),[]);
  assert.deepEqual(kinds([m(1,{lean:null,rise:null}),m(5,{lean:60,rise:5})]),[]);
});

test('고칠 점: 반복된 수가 같으면 기준을 크게 벗어난 것부터',()=>{
  assert.deepEqual(kinds([m(1),m(5,{hipBar:1.6,lean:50,rise:1.8})]),['lean','slow']);
  assert.deepEqual(kinds([m(1),m(5,{hipBar:Infinity,lean:50,drop:-30})]),['hips','shallow']);
  assert.deepEqual(kinds([m(1),m(5,{lean:80,rise:1.6}),m(9,{rise:1.6})]),['slow','lean']); // 크기보다 반복이 먼저
});
test('잘 유지된 값: 가장 여유 있는 것 하나를 고른다',()=>{
  assert.deepEqual(steady([m(1),m(5,{lean:21,drop:-2,rise:1.3})]),{kind:'lean',base:20,worst:{n:2,t:5,value:21}});
  assert.equal(steady([m(1,{drop:2}),m(5,{drop:1,lean:28,rise:1.3})]).kind,'shallow');
});
test('잘 유지된 값: 한 번만 앉았거나 못 잰 값으로는 유지됐다고 하지 않는다',()=>{
  assert.equal(steady([m(1,{drop:null,hipBar:null})]),null);
  assert.equal(steady([m(1,{drop:null,hipBar:null}),m(5,{drop:null,hipBar:null,lean:null,rise:null})]),null);
  assert.equal(steady([m(1,{drop:null,hipBar:null,rise:null}),m(5,{drop:null,hipBar:null,rise:null,lean:5})]),null); // 15도 달라짐
});
test('문장: 몇 번째, 몇 초, 측정값, 떠올릴 말이 들어간다',()=>{
  const [a]=advise([m(1),m(5,{lean:32}),m(9,{lean:35})]);
  assert.equal(tipText(a),'2번째(5.0초), 3번째(9.0초)에 상체가 처음보다 12도, 15도 더 숙여졌습니다. 일어설 때 가슴과 엉덩이를 같이 올려보세요.');
  for(const o of[{hipBar:Infinity},{hipBar:2},{drop:-9},{lean:40},{rise:2}]){const t=tipText(advise([m(1),m(5,o)])[0]);assert.match(t,/^2번째\(5\.0초\)에 .*보세요\.$/);assert.doesNotMatch(t,/NaN|undefined|Infinity|허리|발뒤꿈치|무릎이 모/)}
  for(const k of['hips','shallow','lean','slow'])assert.doesNotMatch(keptText({kind:k,base:1,worst:{n:1,t:1,value:1}}),/NaN|undefined/);
  assert.equal(Object.keys(RULES).length,6);
});
