// 분석 결과를 좌표 JSON으로 만든다. 영상, 사진, 영상 파일 이름은 넣지 않는다. DOM과 video를 쓰지 않는다.
const r=n=>Math.round(n*1e6)/1e6;
export function buildExport({frames,size,fps,start,near,hasBar}){
  return{
    format:'squat-coords',version:1,
    video:{width:size.W,height:size.H}, // 좌표는 0~1이므로 각도와 거리를 구할 때 곱한다
    fps,start:r(start),near,hasBar,
    frames:frames.map(f=>({
      t:r(f.t),
      p:f.p?f.p.map(q=>({x:r(q.x),y:r(q.y),v:r(q.v)})):null,
      b:f.b?{x:r(f.b.x),y:r(f.b.y)}:null,
    })),
  };
}
export function exportName(d){
  const z=n=>String(n).padStart(2,'0');
  return`squat-coords-${d.getFullYear()}${z(d.getMonth()+1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}.json`;
}
