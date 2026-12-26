// 첫 화면의 "인터넷 없이 쓸 준비"와 새 버전 알림. main.js가 고장 나도 새 버전으로 바꿀 수 있게 따로 실행된다.
import{fetchPose,poseReady,TOTAL,mb}from'./cache.js';

const $=i=>document.getElementById(i),sw=navigator.serviceWorker;
const META='squat-coach-meta',mark=n=>new URL('__'+n,document.baseURI).href;
const read=async n=>(await(await caches.open(META)).match(mark(n)))?.text();
let reg=null,use,latest,getting=false,later=null;

async function refresh(){
  let ok=false;
  try{[use,latest]=[await read('use'),await read('latest')];ok=!!use&&await caches.has('squat-coach-shell-'+use);if(!ok)reg?.active?.postMessage('shell');ok=ok&&await poseReady()}catch{}
  $('update').hidden=!latest||latest===use||latest===later;
  if(getting)return;
  $('ready').textContent=ok?'인터넷 없이 쓸 준비가 됐습니다.':reg?`아직 준비 전입니다. 미리 내려받으면 인터넷 없이도 쓸 수 있습니다. 약 ${Math.round(TOTAL/1e6)}MB라서 와이파이를 권합니다.`:'이 브라우저에서는 인터넷 없이 쓸 수 없습니다.';
  $('prep').hidden=ok||!reg;
}
$('prep').onclick=async()=>{
  let bad='';getting=true;$('prep').disabled=true;navigator.storage?.persist?.().catch(()=>{});
  try{if(!await fetchPose(n=>{$('ready').textContent=`내려받는 중입니다. ${mb(n)}/${mb(TOTAL)}MB`}))bad='휴대폰에 저장하지 못했습니다. 저장 공간이 부족하거나 개인정보 보호 모드일 수 있습니다.'}catch(e){bad=e.message}
  getting=false;$('prep').disabled=false;await refresh();if(bad)$('ready').textContent=bad;
};
// 준비 화면과 분석 중에는 알림도 보이지 않는다(app.css). 여기서 한 번 더 막는다
$('renew').onclick=async()=>{
  if(['who','busy'].includes(document.body.dataset.view))return;
  await(await caches.open(META)).put(mark('use'),new Response(latest));location.reload();
};
$('later').onclick=()=>{later=latest;$('update').hidden=true};

addEventListener('pose-saved',refresh);
if(sw){
  sw.onmessage=refresh;
  try{reg=await sw.register('sw.js',{updateViaCache:'none'})}catch(e){console.error(e)}
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){reg?.update().catch(()=>{});refresh()}});
}
refresh();
