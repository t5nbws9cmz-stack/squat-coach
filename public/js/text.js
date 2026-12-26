// 측정값을 화면 글로 바꾼다. DOM과 video를 쓰지 않는다.
export const NA='판단 불가';
const LEVEL={0:'무릎과 비슷',1:'무릎보다 낮음','-1':'무릎보다 높음'};
export const pct=d=>{const n=Math.round(d);return(n>0?'아래 ':n<0?'위 ':'')+Math.abs(n)+'%'};
// [장면, 골반 위치, 기울기, 일어나는 시간]
export const measureRow=(m,hasBar)=>[m.t.toFixed(1)+'초',m.level==null?NA:`${LEVEL[m.level]} (${pct(m.drop)})`,m.lean!=null?Math.round(m.lean)+'°':!hasBar?'재지 않음':NA,m.rise==null?NA:m.rise.toFixed(1)+'초'];
const z=n=>String(n).padStart(2,'0');
export const stamp=d=>`${d.getFullYear()}${z(d.getMonth()+1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}`;
export const dayText=d=>`${d.getFullYear()}년 ${d.getMonth()+1}월 ${d.getDate()}일 ${z(d.getHours())}:${z(d.getMinutes())}`;
