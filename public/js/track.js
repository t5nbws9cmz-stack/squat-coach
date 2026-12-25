// 분석이 끝난 frames를 다듬는다. frames를 직접 고친다. DOM과 video를 쓰지 않는다.

// 0.2초 넘게 놓쳤다면 가려진 것이므로, 그 앞뒤 두 장도 믿지 않고 버린다
export function prune(frames){
  const hit=frames.map(f=>!!f.p);
  for(let a=0;a<hit.length;){if(hit[a]){a++;continue}let b=a;while(b<hit.length&&!hit[b])b++;
    if(b-a>=3)for(const i of[a-1,a-2,b,b+1])if(frames[i])frames[i].p=null;
    a=b}
}
const median=(a,b,d)=>Math.max(Math.min(a,b),Math.min(Math.max(a,b),d)),mean=(a,b,d)=>(a+2*b+d)/4;
// 여러 명을 찾는 방식은 떨림 보정이 없어 직접 줄인다: 앞뒤 세 장의 중간값, 그다음 평균
export function smooth(frames){
  const pass=f=>{const src=frames.map(q=>q.p);frames.forEach((q,i)=>{const a=src[i-1],b=src[i],d=src[i+1];
    if(a&&b&&d)q.p=b.map((o,j)=>({...o,x:f(a[j].x,o.x,d[j].x),y:f(a[j].y,o.y,d[j].y)}))})};
  pass(median);pass(mean);
}
export function smoothBar(frames){
  const pass=f=>{const src=frames.map(q=>q.b);frames.forEach((q,i)=>{const a=src[i-1],b=src[i],d=src[i+1];if(a&&b&&d)q.b={x:f(a.x,b.x,d.x),y:f(a.y,b.y,d.y)}})};
  pass(median);pass(mean);
}
