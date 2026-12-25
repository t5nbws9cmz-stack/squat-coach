// 자세 모델 불러오기와 detect()
import{v}from'./video.js';

const NH=512,NW=384,MODEL='pose/yolo11n_pose_512x384.bin';
const abs=p=>new URL(p,document.baseURI).href;
let ort,model,net;
const work=document.createElement('canvas');work.width=NW;work.height=NH;const wx=work.getContext('2d',{willReadFrequently:true}),input=new Float32Array(3*NH*NW);

// say(글, 진행률)로 진행을 알리고, check()는 취소됐으면 예외를 던진다
async function loadModel(say,check){
  if(model)return;
  const r=await fetch(MODEL);if(!r.ok)throw new Error('모델 파일을 받지 못했습니다 ('+r.status+').');
  const rd=r.body.getReader(),parts=[];let n=0;
  for(;;){const{done,value}=await rd.read();check();if(done)break;parts.push(value);n+=value.length;say('모델 받는 중 '+(n/1e6).toFixed(1)+'MB',Math.min(1,n/11667349))}
  const b=new Uint8Array(n);let o=0;for(const p of parts){b.set(p,o);o+=p.length}model=b;
}
export async function engine(say,check){
  await loadModel(say,check);
  if(net)return;
  say('분석 엔진 준비 중',null);
  ort??=await import(abs('pose/ort.wasm.min.mjs'));
  ort.env.wasm.numThreads=1;ort.env.wasm.wasmPaths={mjs:abs('pose/ort-wasm-simd-threaded.mjs'),wasm:abs('pose/ort-wasm-simd-threaded.wasm')};
  net=await ort.InferenceSession.create(model,{executionProviders:['wasm']});check();
}

// 영상의 한 부분(b, 픽셀)만 잘라 모델에 넣고, 좌표를 전체 화면 기준으로 되돌린다
export async function detect(b){
  const W=v.videoWidth,H=v.videoHeight,k=Math.min(NW/b.w,NH/b.h),n=NW*NH;
  wx.fillStyle='#727272';wx.fillRect(0,0,NW,NH);wx.drawImage(v,b.x,b.y,b.w,b.h,0,0,b.w*k,b.h*k);
  const d=wx.getImageData(0,0,NW,NH).data;for(let i=0;i<n;i++){input[i]=d[4*i]/255;input[n+i]=d[4*i+1]/255;input[2*n+i]=d[4*i+2]/255}
  const res=await net.run({images:new ort.Tensor('float32',input,[1,3,NH,NW])}),o=res[net.outputNames[0]],D=o.data,M=o.dims[2],C=[];
  for(let i=0;i<M;i++)if(D[4*M+i]>.2)C.push(i);
  C.sort((a,b)=>D[4*M+b]-D[4*M+a]);
  const box=i=>{const x=D[i],y=D[M+i],w=D[2*M+i]/2,h=D[3*M+i]/2;return[x-w,y-h,x+w,y+h]},area=q=>(q[2]-q[0])*(q[3]-q[1]);
  const iou=(p,q)=>{const w=Math.min(p[2],q[2])-Math.max(p[0],q[0]),h=Math.min(p[3],q[3])-Math.max(p[1],q[1]);if(w<=0||h<=0)return 0;return w*h/(area(p)+area(q)-w*h)};
  const G=[];
  for(const i of C){const q=box(i),g=G.find(g=>iou(g.q,q)>.6);if(!g){if(G.length<8)G.push({q,m:[i]})}else if(iou(g.q,q)>.8&&g.m.length<8)g.m.push(i)}
  // 같은 사람을 가리키는 후보 여러 개를 확신도만큼 섞어 떨림을 줄인다
  return G.map(g=>[...Array(17)].map((_,j)=>{
    let x=0,y=0,c=0,t=0;for(const i of g.m){const w=D[4*M+i]**2;x+=w*D[(5+3*j)*M+i];y+=w*D[(6+3*j)*M+i];c+=w*D[(7+3*j)*M+i];t+=w}
    return{x:(b.x+x/t/k)/W,y:(b.y+y/t/k)/H,v:c/t}}));
}
