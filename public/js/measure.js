// 좌표로 하는 계산. DOM과 video를 쓰지 않는다.
// S = {W, H}: 영상의 가로, 세로 픽셀. 좌표는 0~1이라 각도와 거리를 구할 때 반드시 곱한다.
export const NAMES=['어깨','골반','무릎','발목'];
export const IDX=[[5,11,13,15],[6,12,14,16]]; // 왼쪽, 오른쪽: 어깨 골반 무릎 발목

export const gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
// 사람의 크기와 위치(픽셀). L = 몸통+허벅지+정강이 길이라서 앉아도 크게 변하지 않는다
export function body(p,{W,H}){
  const P=i=>[p[i].x*W,p[i].y*H],m=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
  const L=Math.max(...IDX.map(I=>gap(P(I[0]),P(I[1]))+gap(P(I[1]),P(I[2]))+gap(P(I[2]),P(I[3]))))||1;
  const xs=IDX.flat().map(i=>p[i].x*W);
  return{L,x0:Math.min(...xs),x1:Math.max(...xs),top:m(P(5),P(6)),hip:m(P(11),P(12)),foot:m(P(15),P(16)),low:Math.max(P(15)[1],P(16)[1])};
}
// 바벨 끝과 골반을 이은 선이 수직에서 벗어난 각도
export function lean(p,b,near,{W,H}){if(!p||!b)return null;const h=p[IDX[near][1]];return Math.atan2(Math.abs(b.x-h.x)*W,(h.y-b.y)*H)*180/Math.PI}
// 기울기의 범위와 가장 낮은 순간의 값. 바벨과 골반이 함께 잡힌 장면이 없으면 null
export function leanRange(frames,near,S){
  const A=frames.map(f=>lean(f.p,f.b,near,S)).filter(a=>a!=null);if(!A.length)return null;
  const hip=IDX[near][1],deep=frames.filter(f=>f.p&&f.b).reduce((a,f)=>f.p[hip].y>a.p[hip].y?f:a);
  return{min:Math.min(...A),max:Math.max(...A),t:deep.t,deep:lean(deep.p,deep.b,near,S)};
}
// 골반이 무릎보다 낮으면 1, 높으면 -1, 비슷하면 0
export function depth(p,near,L,{H}){const dy=(p[IDX[near][1]].y-p[IDX[near][2]].y)*H;return Math.abs(dy)<.04*L?0:dy>0?1:-1}
// 카메라에 가까운 쪽, 관절별 인식률(%), 어깨 폭/몸통 비율. 사람이 한 번도 안 잡혔으면 null
export function summarize(frames,hasBar,{W,H}){
  const ok=frames.filter(f=>f.p),avg=(a,f)=>a.reduce((s,q)=>s+f(q),0)/(a.length||1);
  if(!ok.length)return null;
  const s=[0,1].map(s=>avg(ok,f=>avg(IDX[s],i=>f.p[i].v))),near=s[0]>=s[1]?0:1,I=IDX[near];
  const seen=q=>q.v>=.5&&q.x>=0&&q.x<=1&&q.y>=0&&q.y<=1;
  const rate=NAMES.map((n,j)=>Math.round(100*frames.filter(f=>f.p&&seen(f.p[I[j]])).length/frames.length));
  // 정면에 가까울수록 두 어깨 사이가 몸통 길이에 비해 넓다
  const wide=avg(ok,f=>Math.abs(f.p[5].x-f.p[6].x)*W/(Math.hypot((f.p[I[0]].x-f.p[I[1]].x)*W,(f.p[I[0]].y-f.p[I[1]].y)*H)||1));
  if(hasBar)rate[0]=Math.round(100*frames.filter(f=>f.b).length/frames.length);
  return{near,rate,wide};
}
// 두 프레임 사이를 이어 부드럽게
const index=(frames,t,start,fps)=>Math.max(0,Math.min(frames.length-1,Math.floor((t-start)*fps)));
export function poseAt(frames,t,start,fps){
  const i=index(frames,t,start,fps),a=frames[i],b=frames[i+1];
  if(!a?.p||!b?.p)return a?.p;const k=Math.max(0,Math.min(1,(t-a.t)*fps));
  return a.p.map((q,j)=>({x:q.x+(b.p[j].x-q.x)*k,y:q.y+(b.p[j].y-q.y)*k,v:Math.min(q.v,b.p[j].v)}));
}
export function barAt(frames,t,start,fps){
  const i=index(frames,t,start,fps),a=frames[i]?.b,b=frames[i+1]?.b;
  if(!a||!b)return a;const k=Math.max(0,Math.min(1,(t-frames[i].t)*fps));return{x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k};
}
