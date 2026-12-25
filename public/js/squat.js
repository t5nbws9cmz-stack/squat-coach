// 앉은 순간(최저점) 찾기. DOM과 video를 쓰지 않는다.
import{IDX,body}from'./measure.js';

const DROP=.12; // 몸 길이(L)의 12% 넘게 내려갔다가 올라와야 앉은 것으로 본다. 임시값
const EDGE=.2;  // 최저점 앞뒤로 이만큼(초) 끊기지 않고 보여야 믿는다

// 발목에서 잰 골반 높이가 가장 낮은 장면을 [{i, t, sure}]로 돌려준다. i는 frames 번호.
// 걸을 때의 흔들림은 DROP보다 작아서 빠진다. 발목을 기준으로 삼아 화면이 함께 움직인 것도 빠진다.
export function findBottoms(frames,near,S){
  const[,hip,,foot]=IDX[near],ok=f=>f.p&&f.p[hip].v>=.5&&f.p[foot].v>=.5;
  // 앉으면 L이 줄어들므로 선 자세의 값(위에서 10% 자리)을 쓴다
  const Ls=frames.filter(ok).map(f=>body(f.p,S).L).sort((a,b)=>b-a);if(!Ls.length)return[];
  const L=Ls[Math.floor(Ls.length*.1)],out=[];
  let top=-Infinity,low=null; // top: 직전에 가장 높았던 골반, low: 내려간 뒤 가장 낮은 장면
  frames.forEach((f,i)=>{
    if(!ok(f))return;
    const h=(f.p[foot].y-f.p[hip].y)*S.H/L;
    if(!low){if(h>top)top=h;else if(top-h>DROP)low={i,h}}
    else if(h<low.h)low={i,h};
    else if(h-low.h>DROP){out.push(low.i);top=h;low=null}
  });
  return out.map(i=>{
    const t=frames[i].t,by=frames.filter(f=>Math.abs(f.t-t)<=EDGE+1e-6);
    return{i,t,sure:by.every(ok)};
  });
}
