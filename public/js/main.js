// 화면 전환, 이벤트, 분석 진행, 결과 글
import{v,videoSize,load,seek,paint,pixels}from'./video.js';
import{engine,detect}from'./pose.js';
import{find,follower}from'./person.js';
import{snap,tracker}from'./barbell.js';
import{prune,smooth,smoothBar}from'./track.js';
import{NAMES,body,lean,leanRange,depth,summarize,poseAt,barAt}from'./measure.js';
import{findBottoms,measureBottom}from'./squat.js';
import{advise}from'./advice.js';
import{clear,size,draw,drawZoom,drawWave}from'./draw.js';
import{buildExport,exportName}from'./export.js';

const $=i=>document.getElementById(i),FPS=15,MAXS=60;
let run=0,frames=[],near=0,url,file,stats={},both=false,start=0,me=null,bar=null,step=1,moving=0,zs=1,lows=[],values=[];

const say=(t,p)=>{$('msg').textContent=t;if(p==null)$('bar').removeAttribute('value');else $('bar').value=p};
class Stop extends Error{}
const check=id=>{if(id!==run)throw new Stop()};
const ready=id=>engine(say,()=>check(id));
const meL=()=>body(me,videoSize()).L;
const render=(p,b)=>draw(p,b,{frames,near,both,done:!$('ctl').hidden});

const view=n=>{for(const i of['busy','who','ctl'])$(i).hidden=i!==n;$('intro').hidden=true;$('work').hidden=false;$('res').hidden=true;$('err').hidden=true};
function fail(e){
  if(e instanceof Stop)return;
  $('work').hidden=true;$('intro').hidden=false;$('err').hidden=false;
  $('errmsg').textContent=(e?.message||String(e));console.error(e);
}

// 준비: 사람과 바벨 끝 고르기
function zoom(){
  const z=$('zoom');z.hidden=step!==2||!bar;if(!z.hidden)zs=drawZoom(z,bar,meL());
}
const barN=()=>bar&&{x:bar[0]/v.videoWidth,y:bar[1]/v.videoHeight};
function setStep(n){
  step=n;$('s1').setAttribute('aria-pressed',n===1);$('s2').setAttribute('aria-pressed',n===2);$('s2').disabled=!me;$('go').disabled=!me;
  if(n===2)$('hint').textContent=bar?'확대 화면을 눌러 빨간 원을 바벨 끝 동그란 단면에 맞춘 뒤 분석을 시작하세요.':'노란 선이 본인이 맞으면, 이제 카메라 쪽 바벨 끝을 누르세요. 바벨이 없으면 바로 분석해도 됩니다.';
  zoom();
}
const ASK='영상에서 본인 몸통을 누르세요.';
async function choose(pt){
  if(moving)return;moving=1;
  try{
    if(step===2&&me){bar=snap(pt,meL(),pixels);render(me,barN());setStep(2);return}
    $('go').disabled=true;$('hint').textContent='사람을 찾는 중입니다.';await paint();
    me=await find(pt,detect,videoSize());bar=null;render(me);
    if(me)setStep(2);else{setStep(1);$('hint').textContent='그 자리에서 사람을 찾지 못했습니다. 허리쯤을 다시 누르거나, 시작 장면을 조금 옮겨보세요.'}
  }catch(e){fail(e)}finally{const again=moving===2;moving=0;if(again)shift()}
}
function ask(){me=bar=null;setStep(1);$('hint').textContent=ASK;clear()}
async function open(){
  const id=++run;v.pause();frames=[];me=null;start=0;view('busy');say('영상 여는 중',null);scrollTo(0,0);clear();
  try{
    await load(url);
    check(id);size();if(!isFinite(v.duration)||v.duration<.3)throw new Error('영상 길이를 읽을 수 없습니다.');
    await ready(id);check(id);
    await seek(0);await paint();check(id);
    $('from').max=Math.max(0,v.duration-.3);$('from').value=0;view('who');size();ask();
  }catch(e){fail(e)}
}
async function shift(){ // 시작 장면 옮기기. 손을 움직이는 동안 마지막 위치만 처리
  if(moving){moving=2;return}moving=1;
  try{do{moving=1;start=+$('from').value;await seek(start);await paint()}while(moving===2);if(!$('who').hidden)ask()}catch(e){fail(e)}finally{moving=0}
}

async function analyze(){
  const id=++run;v.pause();frames=[];stats={};view('busy');say('준비 중',null);scrollTo(0,0);
  try{
    await ready(id);check(id);await seek(start);await paint();check(id);
    const S=videoSize(),first=body(me,S),follow=bar&&tracker(bar,first.L,first.top,pixels,S),next=follower(me,detect,S);
    const end=Math.min(v.duration,start+MAXS),dur=end-start,N=Math.max(1,Math.floor(dur*FPS)),t0=performance.now();
    let ai=0;
    for(let i=0;i<N;i++){
      const t=Math.min(start+i/FPS,v.duration-.02);await seek(Math.min(t+.008,v.duration-.02));await paint();check(id); // 장면 경계를 피한다
      const a=performance.now();
      const hit=await next(),p=hit?hit.p:null,b=follow?follow(hit&&hit.o.top):null;
      check(id);ai+=performance.now()-a;
      frames.push({t,p,b});render(p,b);
      const left=(performance.now()-t0)/(i+1)*(N-i-1)/1000;
      say(`관절 찾는 중 ${i+1}/${N}`+(i>8?`, 약 ${Math.ceil(left)}초 남음`:''),(i+1)/N);
    }
    prune(frames);smooth(frames);smoothBar(frames);
    stats={sec:(performance.now()-t0)/1000,ms:ai/N,N,dur,end,cut:v.duration-start>MAXS+.1,lost:frames.filter(f=>!f.p).length};
    finish();
  }catch(e){fail(e)}
}

// 결과
function finish(){
  const S=videoSize(),sum=summarize(frames,!!bar,S);
  if(!sum){$('work').hidden=true;$('intro').hidden=false;$('err').hidden=false;$('errmsg').textContent='영상에서 사람을 찾지 못했습니다. 전신이 나오는 밝은 영상으로 해보세요.';return}
  near=sum.near;const{rate,wide}=sum,names=[...NAMES];if(bar)names[0]='바벨 끝';
  const low=Math.min(...rate),tips=[];
  const bad=names.filter((n,j)=>rate[j]<90);
  if(bad.length)tips.push(bad.join(', ')+' 인식률이 90%보다 낮습니다. 머리부터 발끝까지 화면에 들어오는지, 원판이나 기구가 가리지 않는지 확인하세요.');
  if(wide>.4)tips.push('대각선이나 정면, 뒤쪽에서 찍은 영상으로 보입니다. 몸의 바로 옆에 휴대폰을 두고 다시 찍어보세요.');
  if(stats.cut)tips.push('영상이 길어 시작 장면부터 60초만 분석했습니다.');
  if(stats.lost)tips.push(`${stats.N}장 중 ${stats.lost}장에서 본인을 놓쳤습니다. 다른 사람이나 기구에 가려진 구간일 수 있습니다.`);
  if(!bar)tips.push('바벨 끝을 고르지 않아 상체 기울기는 재지 않았습니다.');
  if(!tips.length)tips.push('이제 아래 안내대로 점의 위치가 맞는지 눈으로 확인하세요.');
  $('verdict').textContent=low>=90&&wide<=.4?'관절이 끊기지 않고 잡혔습니다':low>=90?'관절은 잡혔지만 촬영 각도가 맞지 않습니다':low>=70?'대체로 잡혔지만 놓친 구간이 있습니다':'이 영상은 분석에 쓰기 어렵습니다';
  $('tips').replaceChildren(...tips.map(t=>Object.assign(document.createElement('li'),{textContent:t})));
  $('bars').innerHTML=names.map((n,j)=>`<div class="b${rate[j]<90?' low':''}"><span>${n}</span><i><b style="width:${rate[j]}%"></b></i><span>${rate[j]}%</span></div>`).join('');
  $('speed').textContent=`${stats.dur.toFixed(1)}초 영상을 ${stats.sec.toFixed(1)}초에 분석했습니다. 한 장에 ${Math.round(stats.ms)}ms.`;
  lows=findBottoms(frames,near,S);values=lows.map(q=>({t:q.t,...measureBottom(frames,q,near,S,meL())}));listLows();listMeasures();listAdvice(wide);
  $('out').value=['[스쿼트 관절선 시험 결과]',$('verdict').textContent,names.map((n,j)=>n+' '+rate[j]+'%').join(', '),barLine(S),lowLine(),...measureLines(),...fixes.map(t=>'고칠 점: '+t),
    `기준 쪽: ${near?'오른쪽':'왼쪽'}, 어깨 폭/몸통 비율 ${wide.toFixed(2)}`,$('speed').textContent,`영상 ${S.W}x${S.H}, ${stats.N}장, 놓친 장면 ${stats.lost}장, 시작 ${start.toFixed(1)}초`,navigator.userAgent].join('\n');
  $('out').hidden=true;$('copy').textContent='결과 복사';
  view('ctl');$('res').hidden=false;$('seek').min=start;$('seek').max=stats.end;wave();v.currentTime=start;$('seek').value=start;show();
}
function barLine(S){
  if(!bar)return'바벨: 고르지 않음';
  const r=leanRange(frames,near,S);if(!r)return'바벨: 추적 실패';
  return`바벨-골반 기울기 ${Math.round(r.min)}~${Math.round(r.max)}도, 가장 낮은 순간(${r.t.toFixed(1)}초) ${Math.round(r.deep)}도`;
}
const lowName=q=>q.t.toFixed(1)+'초'+(q.sure?'':' (판단 불가)');
const lowLine=()=>'앉은 순간: '+(lows.map(lowName).join(', ')||'찾지 못함');
const goLow=q=>{v.pause();v.currentTime=Math.min(q.t+.008,v.duration-.02)}; // 장면 경계를 피한다
const NA='판단 불가',LEVEL={0:'무릎과 비슷',1:'무릎보다 낮음','-1':'무릎보다 높음'};
const pct=d=>{const n=Math.round(d);return(n>0?'아래 ':n<0?'위 ':'')+Math.abs(n)+'%'};
const measured=()=>values.map(m=>[m.t.toFixed(1)+'초',m.level==null?NA:`${LEVEL[m.level]} (${pct(m.drop)})`,m.lean!=null?Math.round(m.lean)+'°':!bar?'재지 않음':NA,m.rise==null?NA:m.rise.toFixed(1)+'초']);
const measureLines=()=>measured().map(([t,d,l,r])=>`${t}: 골반 ${d}, 기울기 ${l}, 일어나는 시간 ${r}`);
function listMeasures(){
  $('meas').hidden=!lows.length;
  $('rows').replaceChildren(...measured().map(c=>{const r=document.createElement('tr');r.append(...c.map(t=>Object.assign(document.createElement('td'),{textContent:t})));return r}));
}
// 고칠 점 문장. 근거 장면과 측정값을 반드시 붙인다
const each=(a,f)=>a.items.map(q=>`${q.t.toFixed(1)}초 장면 ${f(q.value)}`).join(', ');
const FIX={
  hips:a=>`일어날 때 엉덩이가 먼저 들렸습니다. 가슴과 엉덩이가 함께 올라오게 해보세요. 근거: 일어나는 초반에 골반이 바벨보다 더 올라간 정도, ${each(a,v=>v<10?v.toFixed(1)+'배':'10배 이상')}`,
  shallow:a=>`얕게 앉았습니다. 조금 더 깊이 앉아보세요. 근거: 무릎과 비교한 골반 위치, ${each(a,v=>pct(v))}, 기준 깊이는 ${pct(a.base)}`,
  lean:a=>`처음보다 상체를 더 숙였습니다. 가슴을 세운 채 내려가 보세요. 근거: 기울기 ${each(a,v=>Math.round(v)+'°')}, 처음은 ${Math.round(a.base)}°`,
  slow:a=>`일어나는 속도가 느려졌습니다. 지쳤다는 신호일 수 있습니다. 근거: ${each(a,v=>v.toFixed(1)+'초 걸림')}, 처음은 ${a.base.toFixed(1)}초`,
};
let fixes=[];
function listAdvice(wide){
  const known=values.filter(m=>m.level!=null||m.lean!=null||m.rise!=null),gaps=values.some(m=>m.level==null||m.rise==null||bar&&(m.lean==null||m.hipBar==null)),notes=[];
  if(wide>.4)fixes=['판단 불가: 옆에서 찍은 영상이 아니어서 자세를 판단하지 않았습니다.'];
  else if(!known.length)fixes=['판단 불가: '+(lows.length?'앉은 순간에 몸을 놓쳤습니다.':'앉은 순간을 찾지 못했습니다.')];
  else{
    fixes=advise(values).map(a=>FIX[a.kind](a));
    if(!fixes.length)fixes=['잰 항목 중에 알림 기준을 넘은 것이 없습니다.'];
    if(gaps)notes.push('판단 불가인 값은 빼고 봤습니다.');
    if(!bar)notes.push('바벨 끝을 고르지 않아 기울기와 엉덩이 들림은 보지 않았습니다.');
    if(values.length===1)notes.push('한 번만 앉아서 기울기와 속도의 변화는 비교하지 않았습니다.');
    else if(bar&&values[0].lean==null||values[0].rise==null)notes.push('처음 앉은 순간을 다 재지 못해 비교하지 못한 항목이 있습니다.');
  }
  notes.push('기준은 임시값이라 틀릴 수 있습니다. 허리 말림과 무릎 모임은 보지 않습니다. 통증이 있으면 운동을 멈추고 전문가와 상담하세요.');
  $('fix').replaceChildren(...fixes.map(t=>Object.assign(document.createElement('li'),{textContent:t})));$('fixnote').textContent=notes.join(' ');
}
function listLows(){
  $('lows').textContent=!lows.length?'앉은 순간을 찾지 못했습니다. 앉았다가 일어서는 모습이 모두 나와야 합니다.':lows.every(q=>q.sure)?'':'판단 불가는 그 근처에서 몸을 놓친 장면이 있다는 뜻입니다.';
  $('jump').replaceChildren(...lows.map(q=>{const b=Object.assign(document.createElement('button'),{textContent:lowName(q)});b.setAttribute('aria-label','앉은 순간 '+lowName(q)+'로 이동');b.onclick=()=>goLow(q);return b}));
}
function show(){
  if($('ctl').hidden)return;
  const S=videoSize(),stop=v.paused&&lows.find(q=>Math.abs(q.t+.008-v.currentTime)<.004),t=stop?stop.t:v.currentTime,P=poseAt(frames,t,start,FPS),B=bar?barAt(frames,t,start,FPS):null;render(P,B);
  const a=lean(P,B,near,S);
  $('now').textContent=!P?'이 장면은 판단 불가':(a!=null?`상체 기울기 ${Math.round(a)}°, `:'')+{0:'골반과 무릎이 비슷한 높이',1:'골반이 무릎보다 낮음','-1':'골반이 무릎보다 높음'}[depth(P,near,meL(),S)];
  const l=$('cur');if(l){const w=(t-start)/stats.dur*100+'%';l.setAttribute('x1',w);l.setAttribute('x2',w)}
}
function wave(){if(drawWave($('g'),{frames,near,start,dur:stats.dur,lows}))show()}
const tick=()=>{
  if($('ctl').hidden)return;
  if(v.currentTime>=stats.end-.03&&!v.paused)v.pause();
  $('seek').value=v.currentTime;show();if(!v.paused)requestAnimationFrame(tick)};
function save(){
  const data=buildExport({frames,size:videoSize(),fps:FPS,start,near,hasBar:!!bar});
  const u=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));
  const a=Object.assign(document.createElement('a'),{href:u,download:exportName(new Date())});
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);
}

v.addEventListener('play',()=>{if(!$('ctl').hidden){$('play').textContent='멈춤';tick()}});
v.addEventListener('pause',()=>{$('play').textContent='재생'});
v.addEventListener('seeked',show);
$('play').onclick=()=>{if(!v.paused)return v.pause();if(v.currentTime>=stats.end-.1||v.currentTime<start)v.currentTime=start;v.playbackRate=$('slow').ariaPressed==='true'?.5:1;v.play().catch(()=>{})};
$('slow').onclick=e=>{const on=e.currentTarget.getAttribute('aria-pressed')!=='true';e.currentTarget.setAttribute('aria-pressed',on);v.playbackRate=on?.5:1};
$('both').onclick=e=>{both=!both;e.currentTarget.setAttribute('aria-pressed',both);show()};
$('seek').oninput=e=>{v.pause();v.currentTime=+e.target.value;show()};
// 그래프의 점 근처를 톡 누르면 정확히 그 장면으로 맞춘다. 끌어서 옮길 때는 맞추지 않는다
let downX=0;$('seek').onpointerdown=e=>{downX=e.clientX};
$('seek').onclick=e=>{
  const b=$('g').getBoundingClientRect(),far=q=>Math.abs(b.left+(q.t-start)/stats.dur*b.width-e.clientX);
  if(!e.detail||Math.abs(e.clientX-downX)>8||!lows.length)return;
  const q=lows.reduce((a,c)=>far(c)<far(a)?c:a);if(far(q)<20)goLow(q);
};
$('stop').onclick=()=>{run++;$('work').hidden=true;$('intro').hidden=false};
$('s1').onclick=()=>{setStep(1);$('hint').textContent=me?'다른 사람을 고르려면 그 사람 몸통을 누르세요.':ASK};
$('s2').onclick=()=>setStep(2);
$('zoom').onclick=e=>{const b=e.currentTarget.getBoundingClientRect();bar=[bar[0]+((e.clientX-b.left)/b.width*280-140)/zs,bar[1]+((e.clientY-b.top)/b.height*280-140)/zs];render(me,barN());setStep(2)};
$('from').oninput=shift;
$('go').onclick=()=>{if(me&&!moving)analyze()};
$('back').onclick=()=>$('file').click();
$('stage').onclick=e=>{if($('who').hidden||moving)return;const b=v.getBoundingClientRect();choose([(e.clientX-b.left)/b.width*v.videoWidth,(e.clientY-b.top)/b.height*v.videoHeight])};
$('again').onclick=async()=>{const id=++run;v.pause();try{await ready(id);view('who');size();scrollTo(0,0);$('from').value=start;await seek(start);await paint();check(id);ask()}catch(e){fail(e)}};
$('copy').onclick=async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText($('out').value);b.textContent='복사했습니다'}catch{$('out').hidden=false;$('out').select();b.textContent='아래 글을 복사하세요'}};
$('save').onclick=save;
for(const i of['file','file2'])$(i).onchange=e=>{file=e.target.files[0];e.target.value='';if(!file)return;if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(file);open()};
const ro=new ResizeObserver(()=>{size();if(!$('ctl').hidden)wave()});ro.observe(v);
