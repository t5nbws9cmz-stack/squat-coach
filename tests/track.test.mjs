import test from'node:test';
import assert from'node:assert/strict';
import{prune,smooth,smoothBar}from'../public/js/track.js';
import{pose,frame,near}from'./helpers.mjs';

// '1'은 잡힌 장면, '0'은 놓친 장면
const make=s=>[...s].map((c,i)=>frame(i,c==='1'?pose():null,{x:.5,y:.5}));
const seen=F=>F.map(f=>f.p?1:0).join('');
const pruned=s=>{const F=make(s);prune(F);return seen(F)};

test('놓친 구간: 두 장까지는 앞뒤를 남긴다',()=>{
  assert.equal(pruned('1110111'),'1110111');
  assert.equal(pruned('11100111'),'11100111');
});
test('놓친 구간: 세 장부터 앞뒤 두 장씩 버린다',()=>{
  assert.equal(pruned('111100011111'),'110000000111');
});
test('놓친 구간: 영상의 처음과 끝에서도 동작한다',()=>{
  assert.equal(pruned('0001111'),'0000011');
  assert.equal(pruned('1111000'),'1100000');
  assert.equal(pruned('1000'),'0000');
  assert.equal(pruned(''),'');
});
test('놓친 구간: 버린 장면 때문에 다음 구간까지 줄줄이 버리지 않는다',()=>{
  assert.equal(pruned('1111000111101111'),'1100000001101111');
});
test('놓친 구간: 바벨 좌표는 건드리지 않는다',()=>{
  const F=make('1100011');prune(F);assert.ok(F.every(f=>f.b));
});

const line=xs=>xs.map((x,i)=>frame(i,x==null?null:pose({},x,x),x==null?null:{x,y:x}));
const xs=F=>F.map(f=>f.p?f.p[0].x:null);
const close=(a,b)=>{assert.equal(a.length,b.length);a.forEach((v,i)=>v==null||b[i]==null?assert.equal(v,b[i]):near(assert,v,b[i]))};

test('떨림 보정: 한 장만 튄 값은 없앤다',()=>{
  const F=line([.5,.5,.9,.5,.5]);smooth(F);close(xs(F),[.5,.5,.5,.5,.5]);
});
test('떨림 보정: 일정하게 움직이는 값은 바꾸지 않는다',()=>{
  const F=line([.1,.2,.3,.4,.5]);smooth(F);close(xs(F),[.1,.2,.3,.4,.5]);
});
test('떨림 보정: 중간값 다음에 1:2:1 평균을 낸다',()=>{
  const F=line([0,0,0,.4,.4,.4]);smooth(F);close(xs(F),[0,0,.1,.3,.4,.4]);
});
test('떨림 보정: 빈 장면은 채우지 않고, 그 옆 장면도 그대로 둔다',()=>{
  const F=line([.5,.9,null,.1,.5]);smooth(F);close(xs(F),[.5,.9,null,.1,.5]);
});
test('떨림 보정: 확신도는 바꾸지 않는다',()=>{
  const F=line([.1,.9,.1]);F[1].p[0].v=.33;smooth(F);assert.equal(F[1].p[0].v,.33);
});
test('바벨 떨림 보정도 같은 방식이다',()=>{
  const F=line([.5,.5,.9,.5,null,.7]);smoothBar(F);close(F.map(f=>f.b?.y??null),[.5,.5,.5,.5,null,.7]);
  assert.equal(F[4].b,null);
});
