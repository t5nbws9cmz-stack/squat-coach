import test from'node:test';
import assert from'node:assert/strict';
import{hiddenLegs}from'../public/js/person.js';
import{pose}from'./helpers.mjs';

test('하체 잘림: 한쪽 다리라도 다 보이면 알리지 않는다',()=>{
  assert.deepEqual(hiddenLegs(pose()),[]);
  assert.deepEqual(hiddenLegs(pose({11:[.5,.5,.1],13:[.5,.6,.1],15:[.5,.8,.1]})),[]); // 반대쪽만 가려짐
});
test('하체 잘림: 양쪽 다 안 보이는 관절의 이름을 알린다',()=>{
  assert.deepEqual(hiddenLegs(pose({15:[.5,.9,.2],16:[.5,.9,.3]})),['발목']);
  assert.deepEqual(hiddenLegs(pose({13:[.5,.8,.4],14:[.5,.8,.4],15:[.5,.9,.2],16:[.5,.9,.3]})),['무릎','발목']);
});
test('하체 잘림: 화면 밖이나 맨 아래 끝에 붙은 점은 보이지 않는 것으로 본다',()=>{
  assert.deepEqual(hiddenLegs(pose({15:[.5,1.02],16:[.5,.998]})),['발목']);
  assert.deepEqual(hiddenLegs(pose({15:[.5,.97],16:[.5,.97]})),[]);
});
