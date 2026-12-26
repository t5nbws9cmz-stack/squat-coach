import test from'node:test';
import assert from'node:assert/strict';
import{standing,findBottoms,splitSquats,measureBottom}from'../public/js/squat.js';
import{advise}from'../public/js/advice.js';
import{body}from'../public/js/measure.js';
import{S,pose,near}from'./helpers.mjs';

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

test('일어나는 시간: 최저점에서 내려간 거리의 90%를 되돌아올 때까지',()=>{
  const F=clip([0,0,.1,.2,.3,.2,.1,0,0]); // 최저점은 4번, 0.03 높이는 6번과 7번 사이의 70%
  near(assert,findBottoms(F,0,S)[0].rise,2.7/15,1e-6);
});
test('일어나는 시간: 덜 일어선 채 끝나거나 중간에 놓치면 알 수 없다',()=>{
  assert.equal(findBottoms(clip([0,0,.1,.2,.3,.2,.1]),0,S)[0].rise,null);
  const F=clip([0,0,.1,.2,.3,.25,.2,.15,.12,.08,.04,0]);F[8].p=null;
  const q=findBottoms(F,0,S)[0];assert.equal(q.sure,true);assert.equal(q.rise,null);
});
test('일어나는 시간: 다 일어서기 전에 더 깊이 앉으면 알 수 없다',()=>{
  const q=findBottoms(clip([0,0,.1,.2,.3,.2,.1,.2,.3,.34,.2,.1,0,0]),0,S);
  assert.deepEqual(q.map(a=>a.i),[4,9]);assert.equal(q[0].rise,null);
});
test('측정값: 깊이는 무릎과의 높이 차이, 기울기는 최저점의 값',()=>{
  const at=(y,v)=>[{t:0,p:pose({11:[.5,y],13:[.6,.6,v]}),b:{x:.5+.1,y:y-.05}}],q={i:0,t:0,sure:true,rise:1.2};
  const m=measureBottom(at(.65),q,0,S,1000);
  assert.equal(m.level,1);near(assert,m.drop,10);near(assert,m.lean,45);assert.equal(m.rise,1.2);
  assert.equal(measureBottom(at(.61),q,0,S,1000).level,0);assert.equal(measureBottom(at(.5),q,0,S,1000).level,-1);
  assert.equal(measureBottom(at(.65,.3),q,0,S,1000).level,null);
});
test('측정값: 확실하지 않은 순간은 모두 비우고, 바벨이 없으면 기울기만 비운다',()=>{
  const F=[{t:0,p:pose(),b:null}];
  assert.deepEqual(measureBottom(F,{i:0,t:0,sure:false,rise:1},0,S,1000),{level:null,drop:null,lean:null,rise:null,hipBar:null});
  const m=measureBottom(F,{i:0,t:0,sure:true,rise:1},0,S,1000);assert.equal(m.lean,null);assert.equal(m.rise,1);
});

test('엉덩이 먼저 들림: 일어나는 초반에 골반과 바벨이 올라간 거리를 비교한다',()=>{
  const go=(bar,shift)=>{const F=clip([0,0,.15,.3,.25,.18,.1,0,0],shift);F.forEach((f,i)=>f.b={x:.5,y:bar[i]+(shift?.(i)??0)});return measureBottom(F,findBottoms(F,0,S)[0],0,S,1000).hipBar};
  // 최저점 3번에서 5번까지 골반은 0.06 올라간다
  near(assert,go([.2,.2,.3,.4,.38,.34,.3,.2,.2]),1);
  near(assert,go([.2,.2,.3,.4,.39,.37,.3,.2,.2]),2);
  near(assert,go([.2,.2,.3,.4,.39,.37,.3,.2,.2],i=>i*.01),2);
  assert.equal(go([.2,.2,.3,.4,.4,.41,.3,.2,.2]),Infinity);
});

test('한 세트 통째로: 18% 숙임, 34% 스쿼트 5회, 15% 숙임에서 5회만 남고 고칠 점이 없다',()=>{
  const F=clip([...rest(10),...dip(16,.18),...rest(15),...Array(5).fill([...dip(30,.34),...rest(10)]).flat(),...dip(16,.15),...rest(10)]);
  // 깊이 내려갈수록 상체를 숙이는 사람. 얕은 움직임을 처음으로 삼으면 나머지가 모두 "더 숙임"으로 보인다
  F.forEach(f=>{const h=f.p[11],d=(h.y-.4)*2;f.b={x:h.x-.4*Math.tan(d*70*Math.PI/180),y:h.y-.2}});
  const all=findBottoms(F,0,S),{squats,skipped}=splitSquats(all),ms=l=>l.map(q=>({t:q.t,...measureBottom(F,q,0,S,1000)}));
  assert.equal(all.length,7);assert.equal(squats.length,5);
  assert.deepEqual(skipped.map(q=>q.i),[all[0].i,all[6].i]);
  near(assert,all[0].fall,.18,1e-6);near(assert,all[1].fall,.34,1e-6);near(assert,all[6].fall,.15,1e-6);
  assert.ok(ms(squats).every(m=>m.drop!=null&&m.lean!=null&&m.rise!=null&&m.hipBar!=null));
  assert.deepEqual(advise(ms(squats)),[]);
  assert.equal(advise(ms(all)).some(a=>a.kind==='lean'),true); // 빼지 않으면 틀린 알림이 나온다
});
test('얕은 움직임: 가장 깊은 것의 60%부터 스쿼트로 본다',()=>{
  const q=fall=>({fall}),n=l=>splitSquats(l.map(q)).squats.map(a=>a.fall);
  assert.deepEqual(n([.18,.3,.17]),[.18,.3]);assert.deepEqual(n([.2]),[.2]);assert.deepEqual(n([]),[]);
  assert.deepEqual(splitSquats([q(.2),q(.3)],{fall:.7}).skipped,[q(.2)]);
});

test('깊이: 앉은 장면에서 시작해도 서 있을 때의 몸 길이로 잰다',()=>{
  // 앉을수록 허벅지가 짧게 보이는 사람. 서 있을 때 1000px, 앉으면 800px
  const F=[...rest(10),...dip(30,.3),...rest(10),...dip(30,.3),...rest(10)].map((d,i)=>({t:i/15,b:null,
    p:pose({5:[.5,.2+d/2+d/3],11:[.5,.4+d/2+d/6],13:[.5,.55+d/6],15:[.5,.7]})}));
  const low=F.slice(25),go=G=>{const L=standing(G,0,S),q=findBottoms(G,0,S).at(-1);return{L,drop:measureBottom(G,q,0,S,L).drop}};
  assert.ok(Math.abs(body(low[0].p,S).L-body(F[0].p,S).L)>100);
  near(assert,go(F).L,1000,1e-6);near(assert,go(low).L,1000,1e-6);near(assert,go(low).drop,go(F).drop,1e-6);
  assert.equal(standing([{t:0,p:null}],0,S),null);
});
