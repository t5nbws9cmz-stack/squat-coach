import test from'node:test';
import assert from'node:assert/strict';
import{findBottoms}from'../public/js/squat.js';
import{S,pose}from'./helpers.mjs';

// 골반 높이만 바꾼 가짜 사람. 몸 길이는 1000px이고 d는 내려간 거리(몸 길이 대비)
const at=(d,shift=0)=>pose({5:[.5,.2+d/2+shift],11:[.5,.4+d/2+shift],13:[.5,.55+shift],15:[.5,.7+shift]});
const clip=(ds,shift=()=>0)=>ds.map((d,i)=>({t:i/15,p:d==null?null:at(d,shift(i)),b:null}));
const dip=(n,d)=>[...Array(n+1)].map((_,i)=>d*Math.sin(Math.PI*i/n)),rest=n=>Array(n).fill(0);
const idx=F=>findBottoms(F,0,S).map(q=>q.i);

test('앉은 순간: 앉을 때마다 가장 낮은 장면을 찾는다',()=>{
  assert.deepEqual(idx(clip([...rest(10),...dip(30,.35),...rest(10),...dip(20,.3),...rest(5)])),[25,61]);
});
test('앉은 순간: 한 번만 앉은 영상도 찾는다',()=>{
  assert.deepEqual(idx(clip([...rest(5),...dip(20,.3)])),[15]);
});
test('앉은 순간: 살짝 흔들린 것은 세지 않는다',()=>{
  assert.deepEqual(idx(clip([...dip(10,.08),...dip(10,.05),...rest(5)])),[]);
});
test('앉은 순간: 올라오다 잠깐 멈칫해도 하나로 본다',()=>{
  assert.deepEqual(idx(clip([0,.1,.2,.3,.35,.3,.26,.29,.3,.2,.1,0])),[4]);
});
test('앉은 순간: 화면이 통째로 움직인 것은 앉은 것이 아니다',()=>{
  assert.deepEqual(idx(clip(rest(40),i=>.15*Math.sin(Math.PI*i/39))),[]);
});
test('앉은 순간: 앉은 채로 시작하거나 끝나면 최저점을 알 수 없어 뺀다',()=>{
  assert.deepEqual(idx(clip([.3,.3,.2,.1,0,0])),[]);
  assert.deepEqual(idx(clip([0,0,.1,.2,.3,.3])),[]);
});
test('앉은 순간: 최저점 근처를 놓쳤으면 확실하지 않다고 표시한다',()=>{
  const d=[...rest(10),...dip(30,.35),...rest(10)],F=clip(d);
  assert.equal(findBottoms(F,0,S)[0].sure,true);
  for(const i of[26,27,28])F[i].p=null;assert.equal(findBottoms(F,0,S)[0].sure,false);
});
test('앉은 순간: 확신도가 낮은 점은 쓰지 않고, 사람이 없으면 빈 목록이다',()=>{
  const F=clip([...rest(5),...dip(20,.3)]);F.forEach(f=>f.p[11].v=.3);
  assert.deepEqual(idx(F),[]);assert.deepEqual(findBottoms(clip([null,null]),0,S),[]);
});
