// Native MathML: no CDN, no parser dependency. Only conservative notation
// tokens are converted; all prose and unsupported expressions remain text.
const NS='http://www.w3.org/1998/Math/MathML';
const supMap={'⁰':'0','¹':'1','²':'2','³':'3','⁴':'4','⁵':'5','⁶':'6','⁷':'7','⁸':'8','⁹':'9','⁻':'−'};
export const mathTokens=text=>Array.from(String(text).matchAll(/\([^()\n]{1,40}\)\s*\/\s*\([^()\n]{1,40}\)|(?<![\p{L}\d])[−-]?\d*[A-Za-z]\s*\/\s*[−-]?\d+|(?<![\p{L}\d])(?:[−-]?\d+\s*\/\s*[−-]?\d+)(?![\p{L}\d\/])|[A-Za-z0-9)](?:[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+|\^[−-]?\d+)|√(?:\([^()\n]{1,70}\)|[−-]?\d+(?:\.\d+)?)/gu),m=>({value:m[0],start:m.index,end:m.index+m[0].length}));
function m(tag,value){const node=document.createElementNS(NS,tag);if(value!=null)node.textContent=value;return node}
function inline(token){
 const root=m('math');root.setAttribute('aria-label',token);root.classList.add('math-inline');
 if(token.includes('/')&&!token.startsWith('√')){const [a,b]=token.split('/').map(x=>x.trim().replaceAll('-','−')),frac=m('mfrac');const part=v=>m(/^[−\d.]+$/.test(v)?'mn':'mtext',v.replace(/^\((.*)\)$/,'$1'));frac.append(part(a),part(b));root.append(frac)}
 else if(token.startsWith('√')){const radical=m('msqrt'),value=token.slice(1);radical.append(m(value.startsWith('(')?'mtext':'mn',value.startsWith('(')?value.slice(1,-1):value));root.append(radical)}
 else{const base=token[0],exp=token.slice(1).replace(/^\^/,'');const pow=m('msup');pow.append(m(/\d/.test(base)?'mn':base===')'?'mo':'mi',base),m('mn',Array.from(exp,c=>supMap[c]||c).join('')));root.append(pow)}
 return root;
}
export function appendMath(node,text){text=String(text??'');let i=0;for(const t of mathTokens(text)){if(t.start>i)node.append(document.createTextNode(text.slice(i,t.start)));node.append(inline(t.value));i=t.end}if(i<text.length)node.append(document.createTextNode(text.slice(i)));return node;}
export function mathElement(tag,text,cls){const node=document.createElement(tag);if(cls)node.className=cls;return appendMath(node,text)}
export function promptElement(text){
 const h=document.createElement('h2');h.className='question-title';h.id='question-prompt';
 const matched=String(text).match(/^If\s+([^,]{3,110}),\s+(.+)$/s);
 if(matched&&/[=<>≤≥]/.test(matched[1])&&!/\b(?:is|are|has|have|when|there)\b/i.test(matched[1])){
  const label=document.createElement('span');label.className='math-given';label.textContent='If';
  const focal=mathElement('span',matched[1],'math-focus'),rest=mathElement('span',matched[2],'math-ask');h.append(label,focal,rest);
 }else appendMath(h,text);return h;
}
export function tableElement(table){if(!table||!Array.isArray(table.headers)||!Array.isArray(table.rows))return null;const outer=document.createElement('div');outer.className='math-table-scroll';const el=document.createElement('table');el.className='math-table';el.setAttribute('aria-label','Question data');const head=document.createElement('thead'),hr=document.createElement('tr');table.headers.forEach(v=>hr.append(mathElement('th',v)));head.append(hr);el.append(head);const body=document.createElement('tbody');for(const row of table.rows){const tr=document.createElement('tr');for(const val of row)tr.append(mathElement('td',val));body.append(tr)}el.append(body);outer.append(el);return outer}
