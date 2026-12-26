// 서비스 워커: 인터넷이 없어도 화면과 모델을 열어준다.
// 'dev'는 배포할 때 .github/workflows/pages.yml이 커밋 번호로 바꾼다. 그래서 배포할 때마다 새 버전이 된다.
const VERSION='dev';
importScripts('files.js?v='+VERSION);

const META='squat-coach-meta',POSE='squat-coach-pose',shell=v=>'squat-coach-shell-'+v;
const at=p=>new URL(p,registration.scope).href;
// 표시 두 개를 적어둔다. use: 지금 보여줄 버전, latest: 받아둔 가장 새 버전.
// 브라우저는 앱을 껐다 켜면 서비스 워커를 저절로 바꾸므로, 보여줄 버전은 따로 적고 사용자가 누를 때만 페이지가 바꾼다.
const read=async n=>(await(await caches.open(META)).match(at('__'+n)))?.text();
const write=async(n,v)=>(await caches.open(META)).put(at('__'+n),new Response(v));

// 화면 파일을 모두 받은 뒤에만 저장한다. 하나라도 못 받으면 예외가 나고 예전 버전이 그대로 남는다
async function saveShell(){
  const got=await Promise.all(self.APP.SHELL.map(async p=>{
    const r=await fetch(at(p)+'?v='+VERSION,{cache:'reload'});if(!r.ok)throw new Error(p+' '+r.status);
    return[p,new Response(await r.blob(),{headers:{'content-type':r.headers.get('content-type')||''}})];
  }));
  const c=await caches.open(shell(VERSION));for(const[p,r]of got)await c.put(at(p),r);
  const use=await read('use');
  if(!use||!await caches.has(shell(use)))await write('use',VERSION);
  await write('latest',VERSION);
  for(const w of await clients.matchAll({includeUncontrolled:true}))w.postMessage('shell');
}
async function clean(){
  const keep=[shell(VERSION),shell(await read('use'))];
  for(const n of await caches.keys())if(n.startsWith(shell(''))&&!keep.includes(n))await caches.delete(n);
}
self.oninstall=e=>{self.skipWaiting();e.waitUntil(saveShell())};
self.onactivate=e=>e.waitUntil(clean().then(()=>clients.claim()));
self.onmessage=e=>{if(e.data==='shell')e.waitUntil(saveShell().catch(()=>{}))}; // 저장한 것이 지워졌을 때 다시 받는다

async function fromShell(req,p){
  if(VERSION==='dev')try{return await fetch(req)}catch{} // 개발 중에는 늘 새 파일을 본다
  try{const r=await(await caches.open(shell(await read('use')))).match(at(p));if(r)return r}catch{}
  return fetch(req);
}
async function fromPose(req){
  try{const r=await(await caches.open(POSE)).match(req.url);if(r)return r}catch{}
  return fetch(req);
}
self.onfetch=e=>{
  const q=e.request,u=new URL(q.url);if(q.method!=='GET'||!u.href.startsWith(registration.scope))return;
  const p=u.pathname.slice(new URL(registration.scope).pathname.length);
  if(p.startsWith('pose/'))e.respondWith(fromPose(q));
  else if(q.mode==='navigate'&&p==='')e.respondWith(fromShell(q,'index.html'));
  else if(!u.search&&self.APP.SHELL.includes(p))e.respondWith(fromShell(q,p));
};
