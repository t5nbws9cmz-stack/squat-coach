// 앉은 순간(최저점) 찾기. DOM과 video를 쓰지 않는다.
import{IDX,body,lean,depth}from'./measure.js';
import{RULES}from'./advice.js';

const DROP=.12; // 몸 길이(L)의 12% 넘게 내려갔다가 올라와야 앉은 것으로 본다. 임시값
const UP=.9;    // 내려간 거리의 90%를 되돌아오면 다 일어선 것으로 본다. 임시값
const EARLY=1/3; // 일어나는 초반: 내려간 거리의 1/3을 되돌아올 때까지
const EDGE=.2;  // 최저점 앞뒤로 이만큼(초) 끊기지 않고 보여야 믿는다

const seen=near=>{const[,hip,,foot]=IDX[near];return f=>f.p&&f.p[hip].v>=.5&&f.p[foot].v>=.5};
// 서 있을 때의 몸 길이(픽셀). 앉으면 화면에 보이는 길이가 줄어들므로 긴 쪽에서 10% 자리의 값을 쓴다.
// 어느 장면에서 분석을 시작했는지와 상관없다. 사람이 안 잡혔으면 null
export function standing(frames,near,S){
  const Ls=frames.filter(seen(near)).map(f=>body(f.p,S).L).sort((a,b)=>b-a);
  return Ls[Math.floor(Ls.length*.1)]??null;
}
// 발목에서 잰 골반 높이가 가장 낮은 장면을 [{i, t, sure, fall, rise, early}]로 돌려준다. i는 frames 번호,
// fall은 내려간 거리(몸 길이 대비), rise는 최저점에서 다 일어설 때까지 걸린 초. 중간에 놓쳤거나 덜 일어선 채 끝나면 null.
// early는 일어나는 초반이 끝나는 frames 번호 또는 null.
// 걸을 때의 흔들림은 DROP보다 작아서 빠진다. 발목을 기준으로 삼아 화면이 함께 움직인 것도 빠진다.
export function findBottoms(frames,near,S){
  const[,hip,,foot]=IDX[near],ok=seen(near),L=standing(frames,near,S),out=[];if(!L)return out;
  let top=-Infinity,low=null; // top: 직전에 가장 높았던 골반, low: 내려간 뒤 가장 낮은 장면
  const H=frames.map(f=>ok(f)?(f.p[foot].y-f.p[hip].y)*S.H/L:null);
  H.forEach((h,i)=>{
    if(h==null)return;
    if(!low){if(h>top)top=h;else if(top-h>DROP)low={i,h,top}}
    else if(h<low.h)low={i,h,top:low.top};
    else if(h-low.h>DROP){out.push(low);top=h;low=null}
  });
  // 최저점 q에서 내려간 거리의 part만큼 되돌아온 때를 찾는다
  const back=(q,part)=>{
    const goal=q.h+part*(q.top-q.h);
    for(let i=q.i+1;i<H.length&&H[i]!=null;i++){
      if(H[i]-q.h<-1e-9)return null; // 다 일어서기 전에 다시 앉았다
      if(H[i]>=goal){const a=frames[i-1].t,k=(goal-H[i-1])/(H[i]-H[i-1]);return{i,sec:a+(frames[i].t-a)*k-frames[q.i].t}}
    }
    return null;
  };
  return out.map(q=>{
    const i=q.i;
    const t=frames[i].t,by=frames.filter(f=>Math.abs(f.t-t)<=EDGE+1e-6);
    return{i,t,sure:by.every(ok),fall:q.top-q.h,rise:back(q,UP)?.sec??null,early:back(q,EARLY)?.i??null};
  });
}
// 바벨을 뽑거나 되돌려 놓으려고 숙인 것처럼 얕은 움직임을 스쿼트에서 뺀다
export function splitSquats(lows,R=RULES){
  const most=Math.max(...lows.map(q=>q.fall)),deep=q=>q.fall>=most*R.fall-1e-9;
  return{squats:lows.filter(deep),skipped:lows.filter(q=>!deep(q))};
}
// 앉은 순간 q의 측정값. L은 서 있을 때의 몸 길이(standing). 믿을 수 없는 값은 null
//   level: 골반이 무릎보다 낮으면 1, 비슷하면 0, 높으면 -1.  drop: 그 차이(몸 길이 대비 %, 낮으면 +)
//   hipBar: 일어나는 초반에 골반이 올라간 거리 ÷ 바벨 끝이 올라간 거리. 바벨이 안 올라갔으면 Infinity
export function measureBottom(frames,q,near,S,L){
  if(!q.sure)return{level:null,drop:null,lean:null,rise:null,hipBar:null};
  const{p,b}=frames[q.i],[,hip,knee,foot]=IDX[near],e=q.early==null?null:frames[q.early],see=p[knee].v>=.5;
  // 발목을 기준으로 재서 화면이 움직인 만큼은 뺀다
  const up=(a,c)=>(a.y-p[foot].y)-(c.y-e.p[foot].y);
  const bar=b&&e?.b?up(b,e.b):null,hipBar=bar==null?null:bar>0?up(p[hip],e.p[hip])/bar:Infinity;
  return{level:see?depth(p,near,L,S):null,drop:see?(p[hip].y-p[knee].y)*S.H/L*100:null,lean:lean(p,b,near,S),rise:q.rise,hipBar};
}
