// 사람 고르기와 따라가기. DOM과 video를 쓰지 않고, 자세를 찾는 detect(b)는 넘겨받는다.
import{NAMES,IDX,body,gap}from'./measure.js';

// 본인 주변만 자른다. r이 작을수록 옆 사람이 덜 들어오지만, 지금 몸이 차지한 폭은 항상 넣는다
export function around(o,r,{W,H}){
  const cx=(o.foot[0]+o.hip[0])/2;
  const x=Math.max(0,Math.min(cx-r*o.L,o.x0-.12*o.L)),y=Math.max(0,o.low-1.65*o.L),X=Math.min(W,Math.max(cx+r*o.L,o.x1+.12*o.L)),Y=Math.min(H,o.low+.25*o.L);
  return{x,y,w:Math.max(32,X-x),h:Math.max(32,Y-y),foot:o.foot,L:o.L};
}
// 어깨 > 골반 > 발 순서가 아니면 모델이 지어낸 뒤집힌 자세다. 깊이 앉아도 골반은 발목보다 위에 있다
export const upright=o=>o.foot[1]>o.hip[1]+.05*o.L&&o.top[1]<o.hip[1]-.05*o.L;
// 점과 선분 사이 거리
function off(p,a,b){const X=b[0]-a[0],Y=b[1]-a[1],k=Math.max(0,Math.min(1,((p[0]-a[0])*X+(p[1]-a[1])*Y)/(X*X+Y*Y||1)));return gap(p,[a[0]+k*X,a[1]+k*Y])}
// 누른 곳의 사람을 찾는다. 바벨이 얼굴을 가리면 모델은 얼굴이 보이는 옆 사람을 고르므로,
// 누른 곳을 여러 크기로 좁고 길게 잘라 보고 몸통이 누른 곳에 가장 가까운 사람을 고른다
export async function find(pt,detect,S){
  const{W,H}=S,C=[];
  for(const k of[1,.75,.55,.4]){
    const h=H*k,w=Math.min(W,h*.75),b={x:Math.min(W-w,Math.max(0,pt[0]-w/2)),y:Math.min(H-h,Math.max(0,pt[1]-h*.42)),w,h};
    for(const p of await detect(b)){
      const o=body(p,S),d=Math.min(off(pt,o.top,o.hip),off(pt,o.hip,o.foot)+.05*o.L)/o.L;
      if(d>.22||!upright(o))continue;
      const see=Math.max(...IDX.map(I=>I.slice(1).reduce((a,n)=>a+p[n].v,0)/3));
      const cut=b.y+b.h<H-2&&o.low>b.y+b.h*.95; // 발이 잘린 조각에서는 자세를 지어낸다
      C.push({p,o,cost:Math.max(0,d-.08)+.5*(1-see)+(cut?.4:0)});
    }
  }
  // 자르는 크기를 바꿔도 비슷하게 나온 자세일수록 믿는다
  for(const a of C)a.sum=a.cost-.08*Math.min(5,C.filter(b=>b!==a&&(gap(a.o.top,b.o.top)+gap(a.o.hip,b.o.hip)+gap(a.o.foot,b.o.foot))/3<.12*a.o.L).length);
  return C.sort((a,b)=>a.sum-b.sum)[0]?.p||null;
}
// 골반, 무릎, 발목 중 화면에 보이지 않는 것의 이름. 한쪽 다리라도 다 보이면 빈 목록
export function hiddenLegs(p){
  const seen=q=>q.v>=.5&&q.x>=0&&q.x<=1&&q.y>=0&&q.y<=.99; // 맨 아래 끝에 붙은 점은 잘린 다리를 지어낸 것으로 본다
  return IDX.map(I=>NAMES.filter((_,j)=>j&&!seen(p[I[j]]))).sort((a,b)=>a.length-b.length)[0];
}
// 직전 위치, 발이 있던 자리, 몸 크기가 모두 비슷한 사람만 본인으로 본다
export function match(all,last,anchor,lost,S){
  let best=null,bc=9;
  for(const p of all){
    const o=body(p,S),L=last.L,move=(gap(o.top,last.top)+gap(o.hip,last.hip))/2/L,feet=gap(o.foot,anchor)/L,big=Math.abs(Math.log(o.L/L));
    if(!upright(o)||move>Math.min(.4,.25+lost*.01)||feet>.25||big>.75)continue;
    const cost=move+.6*feet+.2*big;if(cost<bc){bc=cost;best={p,o}}
  }
  return best;
}
// 고른 사람 p에서 출발해, 부를 때마다 지금 장면의 본인 {p, o} 또는 null을 돌려준다
export function follower(p,detect,S){
  let last=body(p,S),anchor=last.foot,rad=.65,box=around(last,rad,S),lost=0;
  return async()=>{
    let hit=match(await detect(box),last,anchor,lost,S);
    // 옆 사람만 잡혔으면 자르는 폭을 바꿔가며 다시 찾고, 성공한 폭을 이어서 쓴다
    if(!hit&&lost<8)for(const q of[.42,.3]){
      const b=around({...last,foot:anchor},q,S);hit=match(await detect(b),last,anchor,lost,S);if(hit){rad=q;box=b;break}
    }
    if(!hit){lost++;return null}
    const o=hit.o;
    lost=0;last={...o,L:Math.max(last.L*.995,o.L*.2+last.L*.8)};anchor=[anchor[0]*.9+o.foot[0]*.1,anchor[1]*.9+o.foot[1]*.1];
    if(gap(o.foot,box.foot)>.25*box.L||box.x>0&&o.x0<box.x+.04*o.L||box.x+box.w<S.W&&o.x1>box.x+box.w-.04*o.L)box=around(last,rad,S);
    return hit;
  };
}
