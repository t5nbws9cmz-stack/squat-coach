import test from'node:test';
import assert from'node:assert/strict';
import{buildExport,exportName}from'../public/js/export.js';
import{S,pose,frame}from'./helpers.mjs';

test('내보내기: 좌표와 설정만 넣고 JSON으로 되읽을 수 있다',()=>{
  const F=[frame(0,pose({5:[.1234567,.2]}),{x:.3,y:.4,c:.8}),frame(1,null)];
  const o=JSON.parse(JSON.stringify(buildExport({frames:F,size:S,fps:15,start:0,near:1,hasBar:true})));
  assert.deepEqual(Object.keys(o),['format','version','video','fps','start','near','hasBar','frames']);
  assert.deepEqual(o.video,{width:1000,height:2000});
  assert.equal(o.frames[0].p.length,17);assert.deepEqual(o.frames[0].p[5],{x:.123457,y:.2,v:.9});
  assert.deepEqual(o.frames[0].b,{x:.3,y:.4});assert.deepEqual(o.frames[1],{t:.066667,p:null,b:null});
});
test('내보내기: 파일 이름은 .gitignore가 막는 형식이다',()=>{
  assert.equal(exportName(new Date(2026,0,2,3,4,5)),'squat-coords-20260102-030405.json');
});
