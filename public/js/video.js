// 영상 열기, 장면 이동, 영상에서 픽셀 읽기
export const v=document.getElementById('v');
export const videoSize=()=>({W:v.videoWidth,H:v.videoHeight});

export const once=(el,ev,ms)=>new Promise((ok,no)=>{
  const end=f=>()=>{clearTimeout(t);el.removeEventListener(ev,a);el.removeEventListener('error',b);f()};
  const a=end(ok),b=end(()=>no(new Error('이 영상 형식을 열 수 없습니다. 아이폰 사진 앱에서 다시 고르거나 다른 영상으로 해보세요.')));
  const t=setTimeout(end(()=>no(new Error('영상 읽기가 너무 오래 걸립니다. 더 짧은 영상으로 해보세요.'))),ms);
  el.addEventListener(ev,a);el.addEventListener('error',b)});
export const paint=()=>new Promise(r=>{let d=0;const f=()=>{if(!d){d=1;r()}};requestAnimationFrame(()=>setTimeout(f,0));setTimeout(f,60)});
export async function load(url){
  const p=once(v,'loadeddata',60000);v.src=url;v.load();v.play().then(()=>v.pause()).catch(()=>{});await p;v.pause();
}
export async function seek(t){
  if(Math.abs(v.currentTime-t)<.001&&v.readyState>=2)return;
  const p=once(v,'seeked',8000);v.currentTime=t;await p;
}

const bc=document.createElement('canvas'),bx=bc.getContext('2d',{willReadFrequently:true});
export function pixels(cx,cy,h,k){ // (cx,cy) 둘레를 한 변 2h+1 점으로
  const n=2*h+1;if(bc.width!==n){bc.width=bc.height=n}bx.fillStyle='#777';bx.fillRect(0,0,n,n);
  const W=v.videoWidth,H=v.videoHeight,x0=cx-(h+.5)/k,y0=cy-(h+.5)/k,a=Math.max(0,x0),b=Math.max(0,y0),X=Math.min(W,x0+n/k),Y=Math.min(H,y0+n/k);
  if(X-a>1&&Y-b>1)bx.drawImage(v,a,b,X-a,Y-b,(a-x0)*k,(b-y0)*k,(X-a)*k,(Y-b)*k);
  return{d:bx.getImageData(0,0,n,n).data,n};
}
