// 기록을 이 휴대폰의 브라우저 저장소(IndexedDB)에 넣고 꺼낸다
let opening;
const db=()=>opening??=new Promise((ok,no)=>{
  const q=indexedDB.open('squat-coach',1);
  q.onupgradeneeded=()=>q.result.createObjectStore('records',{keyPath:'id'});
  q.onsuccess=()=>{q.result.onclose=()=>{opening=null};ok(q.result)};q.onerror=()=>{opening=null;no(q.error)};
});
// 저장이 정말 끝난 뒤(oncomplete)에 돌려준다
const work=async(mode,f)=>{
  const t=(await db()).transaction('records',mode),q=f(t.objectStore('records'));
  return new Promise((ok,no)=>{t.oncomplete=()=>ok(q?.result);t.onerror=t.onabort=()=>no(t.error)});
};
export const allRecords=()=>work('readonly',s=>s.getAll());
export const putRecords=list=>work('readwrite',s=>{for(const q of list)s.put(q)});
export const removeRecord=id=>work('readwrite',s=>{s.delete(id)});
