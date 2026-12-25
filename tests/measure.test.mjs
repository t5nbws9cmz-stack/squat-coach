import test from'node:test';
import assert from'node:assert/strict';
import{body,lean,leanRange,depth,summarize,poseAt,barAt}from'../public/js/measure.js';
import{S,pose,frame,near}from'./helpers.mjs';

test('기울기: 바벨 끝이 골반 바로 위면 0도',()=>{
  near(assert,lean(pose({11:[.5,.6]}),{x:.5,y:.3},0,S),0);
});
test('기울기: 0~1 좌표가 아니라 영상 픽셀로 잰다',()=>{
  const p=pose({11:[.5,.6]}),b={x:.7,y:.5}; // 가로 200px, 세로 200px
  near(assert,lean(p,b,0,S),45);
  near(assert,lean(p,b,0,{W:1000,H:1000}),Math.atan2(200,100)*180/Math.PI);
});
test('기울기: 왼쪽을 보든 오른쪽을 보든 같다',()=>{
  const p=pose({11:[.5,.6]});
  near(assert,lean(p,{x:.6,y:.4},0,S),lean(p,{x:.4,y:.4},0,S));
});
test('기울기: 카메라에 가까운 쪽 골반을 쓴다',()=>{
  const p=pose({11:[.5,.6],12:[.7,.6]}),b={x:.7,y:.5};
  near(assert,lean(p,b,0,S),45);near(assert,lean(p,b,1,S),0);
});
test('기울기: 바벨 끝이 골반보다 낮으면 90도를 넘는다',()=>{
  near(assert,lean(pose({11:[.5,.5]}),{x:.7,y:.6},0,S),135);
});
test('기울기: 사람이나 바벨이 없으면 null',()=>{
  assert.equal(lean(null,{x:.5,y:.5},0,S),null);assert.equal(lean(pose(),null,0,S),null);
});
test('기울기 범위: 최소, 최대, 골반이 가장 낮은 순간. 빈 장면은 건너뛴다',()=>{
  const F=[frame(0,pose({11:[.5,.5]}),{x:.5,y:.3}),frame(1,null,{x:.9,y:.3}),frame(2,pose({11:[.5,.7]}),{x:.7,y:.6}),frame(3,pose({11:[.5,.9]}),null)];
  const r=leanRange(F,0,S);
  near(assert,r.min,0);near(assert,r.max,45);near(assert,r.deep,45);assert.equal(r.t,2/15);
  assert.equal(leanRange([frame(0,null)],0,S),null);
});
test('몸 길이 L은 픽셀로 잰 몸통+허벅지+정강이',()=>{
  const p=pose({5:[.5,.2],11:[.5,.4],13:[.7,.4],15:[.7,.6]});
  near(assert,body(p,S).L,400+200+400);
});
test('깊이: 골반과 무릎 높이 비교는 L의 4%를 여유로 둔다',()=>{
  const at=y=>depth(pose({11:[.5,y],13:[.6,.6]}),0,1000,S); // 여유 40px = 0.02
  assert.equal(at(.619),0);assert.equal(at(.621),1);assert.equal(at(.579),-1);
});
test('요약: 가까운 쪽, 인식률, 놓친 장면',()=>{
  const right=pose({5:[.5,.2,.3],11:[.5,.4,.3],13:[.5,.5,.3],15:[.5,.7,.3],6:[.5,.2],12:[.5,.4],14:[.5,.5,.4],16:[.5,.7]});
  const r=summarize([frame(0,right,{x:.5,y:.2}),frame(1,null)],true,S);
  assert.equal(r.near,1);assert.deepEqual(r.rate,[50,50,0,50]);assert.equal(r.wide,0);
  assert.equal(summarize([frame(0,null)],false,S),null);
});
test('장면 사이는 이어서 보여주고, 한쪽이 비면 앞 장면을 그대로 쓴다',()=>{
  const F=[frame(0,pose({},.2),{x:.2,y:.5}),frame(1,pose({},.4),{x:.4,y:.5}),frame(2,null)];
  near(assert,poseAt(F,.5/15,0,15)[0].x,.3);near(assert,barAt(F,.5/15,0,15).x,.3);
  assert.equal(poseAt(F,1.5/15,0,15),F[1].p);assert.equal(poseAt(F,2/15,0,15),null);
});
