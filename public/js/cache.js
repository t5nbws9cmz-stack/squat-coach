// 모델과 실행 엔진(pose/)을 휴대폰에 저장하고 꺼낸다. 크기와 지문이 맞는 파일만 저장하므로, 받다가 끊긴 것은 남지 않는다.
import'../files.js';

const{POSE}=self.APP,STORE='squat-coach-pose';
const at=([p,,h])=>new URL(`${p}?h=${h.slice(0,8)}`,document.baseURI).href; // 내용이 바뀌면 주소도 바뀐다
export const poseUrl=name=>at(POSE.find(([p])=>p==='pose/'+name));
export const TOTAL=POSE.reduce((a,q)=>a+q[1],0),mb=n=>(n/1e6).toFixed(1);
const FAIL='모델을 다 받지 못했습니다. 인터넷 연결을 확인하고 다시 해보세요.';

export async function poseReady(){
  const c=await caches.open(STORE);for(const q of POSE)if(!await c.match(at(q)))return false;
  return true;
}
// 저장한 것이 있으면 그것을, 없으면 인터넷에서 가져온다
export async function openPose(name){
  const u=poseUrl(name);let r;try{r=await(await caches.open(STORE)).match(u)}catch{}
  r??=await fetch(u).catch(()=>null);if(!r?.ok)throw new Error(FAIL);
  return r;
}
async function load([p,size,hash],tell,signal){
  for(const cache of['default','reload']){
    const out=new Uint8Array(size);let n=0,type;
    try{
      const r=await fetch(at([p,size,hash]),{cache,signal});if(!r.ok)throw 0;type=r.headers.get('content-type')||'';
      const rd=r.body.getReader();
      for(;;){const{done,value}=await rd.read();if(done)break;if(n+value.length<=size)out.set(value,n);n+=value.length;tell(Math.min(n,size))}
    }catch{throw new Error(FAIL)}
    if(n===size){const d=crypto.subtle&&new Uint8Array(await crypto.subtle.digest('SHA-256',out));if(!d||[...d].map(b=>b.toString(16).padStart(2,'0')).join('')===hash)return new Response(out,{headers:{'content-type':type}})}
  }
  throw new Error(FAIL);
}
async function run(tell,signal){
  let c;try{c=await caches.open(STORE)}catch{return false}
  const lost=[];let done=0;for(const q of POSE)if(await c.match(at(q)))done+=q[1];else lost.push(q);
  for(const q of lost){
    const r=await load(q,n=>tell(done+n),signal);
    try{await c.put(at(q),r)}catch{return false}
    done+=q[1];
  }
  const now=POSE.map(at);for(const k of await c.keys())if(!now.includes(k.url))await c.delete(k); // 예전 모델
  if(lost.length)dispatchEvent(new Event('pose-saved'));
  return true;
}
// 없는 파일만 받아 저장한다. 저장할 수 없는 브라우저면 false. step(받은 바이트)이 예외를 던지면 그 사람은 그만두고, 기다리는 사람이 없으면 내려받기도 멈춘다.
// 첫 화면의 내려받기와 분석 준비가 겹쳐도 한 번만 받는다
let job=null;
export function fetchPose(step){
  if(!job){
    const who=new Set(),stop=new AbortController(),me=job={who};
    const tell=n=>{for(const q of[...who])try{q.step(n)}catch(e){who.delete(q);q.no(e)}if(!who.size){if(job===me)job=null;stop.abort()}};
    const end=(k,x)=>{if(job===me)job=null;for(const q of who)q[k](x)};
    run(tell,stop.signal).then(x=>end('ok',x),e=>end('no',e));
  }
  return new Promise((ok,no)=>job.who.add({step,ok,no}));
}
