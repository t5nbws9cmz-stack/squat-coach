// 관절선, 바벨 궤적, 확대 화면, 골반 높이 그래프 그리기
import{v,videoSize}from'./video.js';
import{IDX,body}from'./measure.js';

const c=document.getElementById('c'),x=c.getContext('2d'),LINKS=[[0,1],[1,2],[2,3]];
const ratio=()=>Math.min(2,devicePixelRatio||1);

export const clear=()=>x.clearRect(0,0,c.width,c.height);
export function size(){
  const b=v.getBoundingClientRect(),d=ratio();
  if(!b.width)return;c.style.width=b.width+'px';c.style.height=b.height+'px';c.width=b.width*d;c.height=b.height*d;
}
// done: 결과 화면이면 true. 이때 궤적은 최근 3초만, 반대쪽 다리는 both일 때만 그린다
export function draw(p,b,{frames,near,both,done}){
  clear();const X=q=>q.x*c.width,Y=q=>q.y*c.height,dpr=ratio();
  if(b&&frames.length){ // 지나온 길
    x.lineWidth=1.5*dpr;x.strokeStyle='#ff5a52';x.beginPath();let on=0;const until=done?v.currentTime:1e9,from=done?until-3:0;
    for(const f of frames){if(!f.b||f.t>until||f.t<from){on=0;continue}on?x.lineTo(X(f.b),Y(f.b)):x.moveTo(X(f.b),Y(f.b));on=1}x.stroke()}
  if(p)skeleton(p,b,near,!done||both);
  if(b){x.beginPath();x.arc(X(b),Y(b),4*dpr,0,7);x.fillStyle='#ff5a52';x.fill();x.lineWidth=1.5*dpr;x.strokeStyle='#fff';x.stroke()}
}
function skeleton(p,b,near,far){
  const u=Math.max(1.1*ratio(),body(p,videoSize()).L*c.width/v.videoWidth/75);
  const side=(s,main)=>{
    const P=IDX[s].map(i=>p[i]),X=q=>q.x*c.width,Y=q=>q.y*c.height;
    x.lineCap='round';
    for(const[w,col]of[[main?2.2:1.4,'rgba(0,0,0,.55)'],[main?1.2:.7,main?'#ffd21f':'#fff']]){
      x.lineWidth=w*u;x.strokeStyle=col;
      for(const[i,j]of LINKS){const a=i===0&&b&&main?{...b,v:1}:P[i],d=P[j];if(b&&!main&&i===0)continue;x.globalAlpha=Math.min(a.v,d.v)<.5?.3:1;x.beginPath();x.moveTo(X(a),Y(a));x.lineTo(X(d),Y(d));x.stroke()}}
    for(const q of b?P.slice(1):P){x.globalAlpha=q.v<.5?.4:1;x.beginPath();x.arc(X(q),Y(q),(main?1.5:.9)*u,0,7);x.fillStyle=q.v<.5?'#ff5a52':main?'#ffd21f':'#fff';x.fill();x.lineWidth=.4*u;x.strokeStyle='#14171c';x.stroke()}
    x.globalAlpha=1};
  if(far)side(1-near,false);side(near,true);
}
// 바벨 끝 둘레를 z에 확대해 그리고, 몇 배로 키웠는지 돌려준다
export function drawZoom(z,bar,L){
  const q=z.getContext('2d'),R=.1*L,ring=.034*L*280/(2*R),zs=280/(2*R);
  q.fillStyle='#000';q.fillRect(0,0,280,280);
  const W=v.videoWidth,H=v.videoHeight,a=Math.max(0,bar[0]-R),b=Math.max(0,bar[1]-R),X=Math.min(W,bar[0]+R),Y=Math.min(H,bar[1]+R);
  q.drawImage(v,a,b,X-a,Y-b,(a-bar[0]+R)*zs,(b-bar[1]+R)*zs,(X-a)*zs,(Y-b)*zs);
  for(const[w,c]of[[5,'#000'],[2,'#ff5a52']]){q.lineWidth=w;q.strokeStyle=c;q.beginPath();q.arc(140,140,ring,0,7);q.moveTo(132,140);q.lineTo(148,140);q.moveTo(140,132);q.lineTo(140,148);q.stroke()}
  return zs;
}
// 골반 높이 그래프. 그렸으면 true
export function drawWave(g,{frames,near,start,dur,lows}){
  if(!frames.length)return false;const w=g.clientWidth,h=g.clientHeight,i=IDX[near][1];if(!w)return false;
  const ys=frames.map(f=>f.p&&f.p[i].v>=.5?f.p[i].y:null),k=ys.filter(y=>y!=null),lo=Math.min(...k),hi=Math.max(...k),r=Math.max(hi-lo,.04);
  let d='',pen=0;ys.forEach((y,n)=>{if(y==null){pen=0;return}d+=(pen?'L':'M')+((frames[n].t-start)/dur*w).toFixed(1)+' '+(8+(y-lo)/r*(h-16)).toFixed(1);pen=1});
  // 앉은 순간. 확실하지 않으면 속을 비운다
  const dots=lows.map(q=>`<circle cx="${((q.t-start)/dur*w).toFixed(1)}" cy="${(8+(frames[q.i].p[i].y-lo)/r*(h-16)).toFixed(1)}" r="5" fill="${q.sure?'#fff':'#1b2027'}" stroke="${q.sure?'#1b2027':'#fff'}" stroke-width="2"/>`).join('');
  g.innerHTML=`<rect width="${w}" height="${h}" rx="6" fill="#1b2027"/><path d="${d}" fill="none" stroke="#ffd21f" stroke-width="2.5" stroke-linejoin="round"/>${dots}<line id="cur" y1="0" y2="${h}" stroke="#fff" stroke-width="2"/>`;
  return true;
}
