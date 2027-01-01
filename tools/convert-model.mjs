// 공식 YOLO11n-pose 모델의 입력 크기를 640x640에서 세로 512, 가로 384로 바꾼다.
// public/pose/yolo11n_pose_512x384.bin을 만든 것과 같은 결과가 나온다. 설치할 것은 Node뿐이다.
// 1. https://github.com/ultralytics/assets/releases/download/v8.3.0/yolo11n-pose.onnx 를 내려받는다.
// 2. node tools/convert-model.mjs yolo11n-pose.onnx 새파일.bin
// 학습된 값은 그대로 두고, 크기에 따라 정해지는 값 9개와 입력·출력 크기만 바꾼다.
import{readFileSync,writeFileSync}from'node:fs';
import{createHash}from'node:crypto';

const H=512,W=384,STRIDES=[8,16,32];
const SOURCE='93e2866b0ce678f99b4dd88af0c12e9ea2edf079a361dc2ecbc6226b77ff6408';
const sha=b=>createHash('sha256').update(b).digest('hex');

// ONNX 파일(protobuf)을 [번호, 형식, 값] 목록으로 풀고 다시 묶는다
const num=(b,p)=>{let r=0,m=1,x;do{x=b[p.i++];r+=(x&127)*m;m*=128}while(x>127);return r};
const open=b=>{const p={i:0},o=[];while(p.i<b.length){const k=num(b,p),w=k&7;let v;
  if(w===0)v=num(b,p);else{const n=w===2?num(b,p):w===5?4:w===1?8:NaN;if(!n&&n!==0)throw Error('읽을 수 없는 파일입니다');v=b.subarray(p.i,p.i+=n)}
  o.push([k>>>3,w,v])}return o};
const size=n=>{const o=[];while(n>127){o.push(n%128|128);n=Math.floor(n/128)}return Buffer.from([...o,n])};
const pack=f=>Buffer.concat(f.flatMap(([k,w,v])=>[size(k*8+w),...(w===0?[size(v)]:w===2?[size(v.length),v]:[v])]));

const cells=STRIDES.flatMap(s=>Array.from({length:(H/s)*(W/s)},(_,i)=>[i%(W/s),Math.floor(i/(W/s)),s]));
const N=cells.length,last=[H/32,W/32];
const grid=a=>[...cells.map(c=>c[0]+a),...cells.map(c=>c[1]+a)],stride=cells.map(c=>c[2]);
const F=(dims,v)=>({dims,raw:Buffer.from(Float32Array.from(v).buffer)}),I=v=>({dims:[v.length],raw:Buffer.from(BigInt64Array.from(v,BigInt).buffer)});
const NEW={
  '/model.10/m/m.0/attn/Constant_output_0':I([1,2,128,last[0]*last[1]]),
  '/model.10/m/m.0/attn/Constant_3_output_0':I([1,128,...last]),
  '/model.23/dfl/Constant_output_0':I([1,4,16,N]),
  '/model.23/dfl/Constant_1_output_0':I([1,4,N]),
  '/model.23/Constant_13_output_0':F([1,2,N],grid(.5)),
  '/model.23/Constant_14_output_0':F([1,2,N],grid(.5)),
  '/model.23/Constant_16_output_0':F([1,N],stride),
  '/model.23/Constant_23_output_0':F([2,N],grid(0)),
  '/model.23/Constant_24_output_0':F([1,N],stride),
};

const left=new Set(Object.keys(NEW));
const tensor=b=>{const t=open(b),name=String(t.find(f=>f[0]===8)?.[2]),n=NEW[name];if(!n)return b;left.delete(name);
  let d=0;return pack(t.map(([k,w,v])=>k===1?[k,w,n.dims[d++]]:k===9?[k,w,n.raw]:[k,w,v]))};
// 입력과 출력의 크기: ValueInfo.type(2) > tensor_type(1) > shape(2) > dim(1) > dim_value(1)
const shape=(b,dims)=>{let d=0;const go=(b,path)=>pack(open(b).map(([k,w,v])=>k!==path[0]?[k,w,v]:path.length>1?[k,w,go(v,path.slice(1))]:[k,w,dims[d++]]));return go(b,[2,1,2,1,1])};
const graph=b=>pack(open(b).filter(f=>f[0]!==13) // 640 기준으로 적힌 중간 크기 설명은 뺀다
  .map(([k,w,v])=>[k,w,k===5?tensor(v):k===11?shape(v,[1,3,H,W]):k===12?shape(v,[1,56,N]):v]));

const[from,to]=process.argv.slice(2);
if(!from||!to){console.error('쓰는 법: node tools/convert-model.mjs yolo11n-pose.onnx 새파일.bin');process.exit(1)}
const src=readFileSync(from);
if(sha(src)!==SOURCE)console.warn('주의: 이 앱에 쓴 원본과 다른 파일입니다.');
const out=pack(open(src).map(([k,w,v])=>[k,w,k===7?graph(v):v]));
if(left.size){console.error('바꿀 값을 찾지 못했습니다:',[...left].join(', '));process.exit(1)}
writeFileSync(to,out);
const same=sha(out)===sha(readFileSync(new URL('../public/pose/yolo11n_pose_512x384.bin',import.meta.url)));
console.log(same?'앱에 든 모델과 똑같습니다.':'앱에 든 모델과 다릅니다.',out.length,sha(out));
