// 고를 것을 묻는 창. 고른 버튼의 이름을 돌려주고, 그냥 닫으면 null을 돌려준다.
const el=(t,p={})=>Object.assign(document.createElement(t),p);
export function askUser(text,choices){
  return new Promise(ok=>{
    const d=el('dialog',{className:'ask'}),row=el('div',{className:'row'});let got=null;
    d.append(...text.map(t=>el('p',{textContent:t})),row);d.setAttribute('aria-label',text[0]);
    for(const[k,t]of Object.entries(choices))row.append(el('button',{textContent:t,onclick:()=>{got=k;d.close()}}));
    d.onclose=()=>{d.remove();ok(got)};d.tabIndex=-1;document.body.append(d);d.showModal();d.focus(); // 어느 버튼도 미리 골라두지 않는다
  });
}
