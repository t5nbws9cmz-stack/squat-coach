// 바벨 끝 맞추기와 추적. DOM과 video를 쓰지 않고, 픽셀은 넘겨받은 함수로 읽는다.
// 바벨 끝 추적: 끝 단면만 동그랗게 기억한다. 넓게 잡으면 뒤의 벽이나 머리를 따라가게 된다
const T=10,DISC=[];
for(let y=-T;y<=T;y++)for(let i=-T;i<=T;i++){const r=Math.hypot(i,y)/T;if(r<=1)DISC.push([i,y,r<.75?1:(1-r)/.25+.02])}
const DW=DISC.reduce((a,d)=>a+d[2],0);
function patch(g,cx,cy){ // 밝기 차이를 없앤 무늬
  const o=new Float32Array(DISC.length*3);let m=0,q=0,z=0;
  for(const[i,y,w]of DISC){const a=4*((cy+y)*g.n+cx+i);for(let c=0;c<3;c++){const e=g.d[a+c];o[z++]=e;m+=w*e}}
  m/=3*DW;z=0;for(const[,,w]of DISC)for(let c=0;c<3;c++,z++){o[z]-=m;q+=w*o[z]*o[z]}
  q=Math.sqrt(q)||1;return o.map(e=>e/q);
}
// pixels(cx,cy,h,k)는 video.js의 함수, S는 영상 크기. 돌려준 함수를 장면마다 부르면 바벨 끝 또는 null이 나온다
export function tracker(pt,L,top,pixels,{W,H}){
  const k=T/(.042*L),first=patch(pixels(pt[0],pt[1],T,k),T,T);
  let cur=first,p=[...pt],vel=[0,0],miss=0,off=top?[pt[0]-top[0],pt[1]-top[1]]:null;
  return top=>{
    // 바벨은 어깨에 얹혀 있으므로 몸이 움직인 만큼 옮긴 곳에서 찾기 시작한다
    const go=[p[0]+vel[0]*.8,p[1]+vel[1]*.8],on=top&&off?[top[0]+off[0],top[1]+off[1]]:null;
    const c0=on?[(go[0]+on[0])/2,(go[1]+on[1])/2]:go,S=Math.ceil((on?.2:.24)*L*k),h=S+T+1,g=pixels(c0[0],c0[1],h,k),D=[];
    for(const[i,y,w]of DISC)D.push(4*(y*g.n+i),w);
    const near=(x,y,a,r)=>((c0[0]+x/k-a[0])**2+(c0[1]+y/k-a[1])**2)/(r*L)**2;
    const fit=(i,j)=>{
      const o=4*((h+j)*g.n+h+i);let sm=0,sq=0,a=0,b=0,z=0;
      for(let q=0;q<D.length;q+=2){const w=D[q+1],e=o+D[q];for(let c=0;c<3;c++,z++){const u=g.d[e+c],wu=w*u;sm+=wu;sq+=wu*u;a+=wu*first[z];b+=wu*cur[z]}}
      const sd=Math.sqrt(Math.max(60*DW,sq-sm*sm/(3*DW)));return Math.max(a,b)/sd;
    };
    const val=(i,j)=>{if(miss<3&&near(i,j,go,.13+.03*miss)>1)return[-9,0,i,j]; // 한 장 사이에 갈 수 없는 거리
      const c=fit(i,j);return[c-(miss>2?0:.1*Math.min(2,near(i,j,go,.12)))-(on?.15*Math.min(3,near(i,j,on,.15)):0),c,i,j]};
    let best=[-9];for(let j=-S;j<=S;j+=2)for(let i=-S;i<=S;i+=2){const q=val(i,j);if(q[0]>best[0])best=q}
    for(let r=0;r<2;r++){const[,,I,J]=best;for(let j=J-1;j<=J+1;j++)for(let i=I-1;i<=I+1;i++)if(Math.abs(i)<=S&&Math.abs(j)<=S){const q=val(i,j);if(q[0]>best[0])best=q}}
    const[,c,i,j]=best;
    if(c<(miss>2?.62:.5)){miss++;vel=[0,0];if(on)p=on;return null}
    const sub=(a,b,d)=>{const q=a-2*b+d;return q<0?Math.max(-.5,Math.min(.5,(a-d)/(2*q))):0};
    const q=[c0[0]+(i+sub(fit(i-1,j),c,fit(i+1,j)))/k,c0[1]+(j+sub(fit(i,j-1),c,fit(i,j+1)))/k];
    vel=miss?[0,0]:[q[0]-p[0],q[1]-p[1]];miss=0;p=q;
    if(top)off=off?[off[0]*.75+(q[0]-top[0])*.25,off[1]*.75+(q[1]-top[1])*.25]:[q[0]-top[0],q[1]-top[1]];
    if(c>.65){const u=patch(pixels(q[0],q[1],T,k),T,T);cur=cur.map((a,z)=>.7*a+.3*u[z])}
    return{x:q[0]/W,y:q[1]/H,c};
  };
}
// 누른 곳 근처에서 동그란 테두리가 가장 뚜렷한 중심으로 맞춘다
export function snap(pt,L,pixels){
  const k=20/(.06*L),R=20,M=14,h=R+M+2,g=pixels(pt[0],pt[1],h,k),lum=new Float32Array(g.n*g.n);
  for(let i=0;i<lum.length;i++)lum[i]=.3*g.d[4*i]+.59*g.d[4*i+1]+.11*g.d[4*i+2];
  const at=(x,y)=>lum[Math.round(y)*g.n+Math.round(x)],A=[...Array(24)].map((_,i)=>[Math.cos(i*Math.PI/12),Math.sin(i*Math.PI/12)]);
  let best=0,out=pt;
  for(let j=-M;j<=M;j++)for(let i=-M;i<=M;i++){
    if(i*i+j*j>M*M)continue;
    for(let q=6;q<=18;q++){
      let s=0,n=0;for(const[c,d]of A){const e=at(h+i+c*(q+1),h+j+d*(q+1))-at(h+i+c*(q-1),h+j+d*(q-1));s+=Math.max(-40,Math.min(40,e));if(Math.abs(e)>8)n++}
      const v=Math.abs(s)/24*(n/24)*(1-.35*Math.hypot(i,j)/M);if(v>best){best=v;out=[pt[0]+i/k,pt[1]+j/k]}
    }
  }
  return best>6?out:pt;
}
