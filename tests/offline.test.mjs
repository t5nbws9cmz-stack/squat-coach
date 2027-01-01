import test from'node:test';
import assert from'node:assert/strict';
import fs from'node:fs';
import path from'node:path';
import{createHash}from'node:crypto';

const root=path.join(import.meta.dirname,'..','public'),read=p=>fs.readFileSync(path.join(root,p));
globalThis.self=globalThis;await import('../public/files.js');
const{SHELL,POSE}=globalThis.APP,all=fs.readdirSync(root,{recursive:true,withFileTypes:true}).filter(f=>f.isFile()).map(f=>path.relative(root,path.join(f.parentPath,f.name)).replaceAll('\\','/'));

test('저장 목록: 화면 파일이 빠짐없이 들어 있다',()=>{
  assert.deepEqual([...SHELL].sort(),all.filter(p=>!p.startsWith('pose/')&&p!=='sw.js').sort());
});
test('저장 목록: 모델 파일의 크기와 지문이 실제와 같다',()=>{
  assert.deepEqual(POSE.map(q=>q[0]).sort(),all.filter(p=>p.startsWith('pose/')).sort());
  for(const[p,size,hash]of POSE){const b=read(p);assert.equal(b.length,size,p);assert.equal(createHash('sha256').update(b).digest('hex'),hash,p)}
});
test('배포 버전: 바꿔 적을 자리가 한 곳씩 있다',()=>{
  assert.equal(String(read('sw.js')).match(/^const VERSION='dev';/gm)?.length,1);assert.equal(String(read('index.html')).match(/버전 dev</g)?.length,1);
  assert.equal(String(read('index.html')).match(/squat-coach\/(tree|blob)\/main["/]/g)?.length,2);
});
test('manifest: 경로가 모두 상대 경로이고 아이콘이 있다',()=>{
  const m=JSON.parse(read('manifest.webmanifest'));
  for(const p of[m.start_url,m.scope,...m.icons.map(i=>i.src)])assert.ok(!/^(\/|https?:)/.test(p),p);
  for(const i of m.icons){const b=read(i.src);assert.equal(`${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`,i.sizes)}
});
test('화면: 바깥에서 불러오는 것과 CSP가 막는 style, script가 없다',()=>{
  const h=String(read('index.html')),src=[...h.matchAll(/<(?:link|script|img|source)[^>]*(?:href|src)="([^"]+)"/g)].map(m=>m[1]);
  assert.ok(src.length>4);for(const s of src)assert.ok(!/^(\/|https?:)/.test(s),s);
  assert.ok(!/ style=|<style|<script>| on\w+="/.test(h));assert.ok(!/시험/.test(h));
  for(const p of SHELL.filter(p=>p.startsWith('js/')))assert.ok(!/ style="|https?:\/\/(?!www\.w3)/.test(String(read(p))),p);
});
