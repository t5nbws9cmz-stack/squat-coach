// 직접 만든 가짜 좌표. 실제 사람의 영상에서 나온 값이 아니다.
export const S={W:1000,H:2000};
// 관절 17개를 한 점에 두고, 필요한 관절만 옮긴다. {번호: [x, y, v]}
export const pose=(over={},x=.5,y=.5,v=.9)=>[...Array(17)].map((_,i)=>{const o=over[i];return o?{x:o[0],y:o[1],v:o[2]??v}:{x,y,v}});
export const frame=(i,p,b=null)=>({t:i/15,p,b});
export const near=(assert,a,b,e=1e-9)=>assert.ok(Math.abs(a-b)<e,`${a} != ${b}`);
