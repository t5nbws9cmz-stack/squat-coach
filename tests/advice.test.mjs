import test from'node:test';
import assert from'node:assert/strict';
import{advise}from'../public/js/advice.js';

const m=(t,o={})=>({t,drop:-1,lean:20,rise:1,hipBar:.8,...o});
const kinds=ms=>advise(ms).map(a=>a.kind);

test('고칠 점: 기준 안이면 아무것도 고르지 않는다',()=>{
  assert.deepEqual(advise([m(1),m(5,{drop:-3.9,lean:29.9,rise:1.49,hipBar:1.49})]),[]);
  assert.deepEqual(advise([]),[]);
});
test('고칠 점: 기준을 넘은 장면과 값을 근거로 붙인다',()=>{
  assert.deepEqual(advise([m(1),m(5,{drop:-8})]),[{kind:'shallow',base:-1,items:[{t:5,value:-8}]}]);
  assert.deepEqual(advise([m(1),m(5,{lean:30})]),[{kind:'lean',base:20,items:[{t:5,value:30}]}]);
  assert.deepEqual(advise([m(1),m(5,{rise:1.5})]),[{kind:'slow',base:1,items:[{t:5,value:1.5}]}]);
  assert.deepEqual(kinds([m(1,{hipBar:Infinity})]),['hips']);
});
test('고칠 점: 여러 번 나타난 것부터 두 개까지만 고른다',()=>{
  assert.deepEqual(kinds([m(1),m(5,{hipBar:2,lean:35,rise:2}),m(9,{lean:35,rise:2})]),['lean','slow']);
  assert.deepEqual(kinds([m(1,{hipBar:2,drop:-9}),m(5,{lean:40})]),['hips','shallow']);
});
test('고칠 점: 잴 수 없는 값은 건너뛰고, 첫 장면을 못 쟀으면 비교하지 않는다',()=>{
  assert.deepEqual(kinds([m(1),m(5,{drop:null,lean:null,rise:null,hipBar:null})]),[]);
  assert.deepEqual(kinds([m(1,{lean:null,rise:null}),m(5,{lean:60,rise:5})]),[]);
});
