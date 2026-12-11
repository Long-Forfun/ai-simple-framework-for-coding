#!/usr/bin/env node
/**
 * flow-map — bản đồ luồng bấm được: mọi màn, mọi nút, mọi luồng trên MỘT trang HTML (v1.29.0).
 *
 * Vì sao: owner muốn thứ "thông minh hơn Figma" — nhìn được toàn bộ luồng, bấm nút ở màn này thì nhảy sang màn
 * kia ngay trên cùng một màn hình, và mỗi màn/nút nối về nghiệp vụ (NV) + AC của ba-spec. Figma vẽ màn đẹp nhưng
 * không biết luồng nào phục vụ nghiệp vụ nào, nút nào chưa đi đâu, màn nào không ai tới được.
 *
 * Vào: một file JSON (agent `prototype-planner` viết từ ba-spec + design-spec). Ra: một file HTML tự chứa, không
 * cần mạng, không thư viện ngoài. Máy kiểm luôn: nút trỏ màn không có, bước luồng không có nút nối, màn không ai
 * tới được, màn thiếu/thừa nút chính, màn chưa khai trạng thái trống/đang tải/lỗi.
 *
 * Dùng:  ai-simple flow-map <flows.json> [-o out.html]      |   node lib/flow-map.js --self-test
 *
 * JSON:
 * { "title": "…", "start": "<id màn đầu>",
 *   "screens": [ { "id": "login", "name": "Đăng nhập", "roles": ["chủ tàu"], "nv": ["NV1"], "ac": ["AC-1"],
 *                  "goal": "user đến để làm gì", "states": ["trống","đang tải","lỗi"],
 *                  "elements": [ { "id": "b1", "label": "Đăng nhập", "kind": "button|link|field|text|list",
 *                                  "primary": true, "to": "home", "ac": ["AC-1"], "note": "…" } ] } ],
 *   "flows": [ { "id": "F1", "name": "Đăng nhập lần đầu", "nv": "NV1", "steps": ["login", "home"] } ] }
 */
'use strict';
const fs = require('fs');
const path = require('path');

const NEED_STATES = ['trống', 'đang tải', 'lỗi'];

function check(model) {
  const errors = []; const warns = [];
  const screens = Array.isArray(model.screens) ? model.screens : [];
  const ids = new Set();
  for (const s of screens) {
    if (!s || !s.id) { errors.push('có màn thiếu "id"'); continue; }
    if (ids.has(s.id)) errors.push(`màn "${s.id}" khai hai lần`);
    ids.add(s.id);
  }
  const incoming = new Map([...ids].map((i) => [i, 0]));
  for (const s of screens) {
    if (!s || !s.id) continue;
    const els = Array.isArray(s.elements) ? s.elements : [];
    for (const e of els) {
      if (e.to && !ids.has(e.to)) errors.push(`màn "${s.id}", nút "${e.label || e.id}" trỏ tới màn "${e.to}" không có`);
      if (e.to && ids.has(e.to) && e.to !== s.id) incoming.set(e.to, incoming.get(e.to) + 1);
    }
    const prim = els.filter((e) => e.primary).length;
    if (prim === 0) warns.push(`màn "${s.id}" chưa có nút chính (primary)`);
    if (prim > 1) warns.push(`màn "${s.id}" có ${prim} nút chính — một màn một nút chính`);
    const st = (s.states || []).map((x) => String(x).toLowerCase());
    const miss = NEED_STATES.filter((x) => !st.includes(x));
    if (miss.length) warns.push(`màn "${s.id}" chưa khai trạng thái: ${miss.join(', ')}`);
    if (!s.goal) warns.push(`màn "${s.id}" chưa ghi "user đến để làm gì"`);
  }
  const open = (model.comments || []).filter((c) => c && !c.done).length;
  if (open) warns.push(`còn ${open} góp ý chưa xử lý`);
  const start = model.start || (screens[0] && screens[0].id);
  for (const [id, n] of incoming) if (n === 0 && id !== start) warns.push(`màn "${id}" không có nút nào dẫn tới (không ai tới được)`);
  for (const f of model.flows || []) {
    const steps = f.steps || [];
    for (const st of steps) if (!ids.has(st)) errors.push(`luồng "${f.id || f.name}" có bước "${st}" không phải màn nào`);
    for (let i = 0; i + 1 < steps.length; i++) {
      const a = screens.find((s) => s && s.id === steps[i]);
      if (a && ids.has(steps[i + 1]) && !(a.elements || []).some((e) => e.to === steps[i + 1])) {
        warns.push(`luồng "${f.id || f.name}": từ "${steps[i]}" sang "${steps[i + 1]}" không có nút nào`);
      }
    }
  }
  return { errors, warns, start };
}

// Xếp màn theo cột: cột = số bước ngắn nhất từ màn đầu (BFS theo nút). Màn không tới được xếp cột cuối.
function layout(model, start) {
  const screens = (model.screens || []).filter((s) => s && s.id);
  const by = new Map(screens.map((s) => [s.id, s]));
  const level = new Map(); const q = [];
  if (by.has(start)) { level.set(start, 0); q.push(start); }
  while (q.length) {
    const id = q.shift();
    for (const e of by.get(id).elements || []) if (e.to && by.has(e.to) && !level.has(e.to)) { level.set(e.to, level.get(id) + 1); q.push(e.to); }
  }
  const maxL = Math.max(0, ...level.values());
  for (const s of screens) if (!level.has(s.id)) level.set(s.id, maxL + 1);
  const cols = new Map();
  for (const s of screens) { const l = level.get(s.id); if (!cols.has(l)) cols.set(l, []); cols.get(l).push(s.id); }
  const pos = {};
  for (const [l, list] of cols) list.forEach((id, r) => { pos[id] = { col: l, row: r }; });
  return pos;
}

function render(model) {
  const title = String(model.title || 'Bản đồ luồng').replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
  const data = JSON.stringify(model).replace(/</g, '\\u003c');
  // Trang dùng CHÍNH hàm check/layout của file này (chép nguyên mã) — sửa trên trang thì máy kiểm lại y như CLI.
  const lib = `const NEED_STATES=${JSON.stringify(NEED_STATES)};\n${check.toString()}\n${layout.toString()}`.replace(/<\/script/gi, '<\\/script');
  return `<!doctype html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<style>
:root{--bg:#f6f7f9;--panel:#fff;--ink:#1d232b;--mut:#5b6573;--line:#d5dae1;--acc:#1f6feb;--acc2:#e8f0fe;--warn:#9a6700;--err:#cf222e;--note:#fff4c2;--noteink:#5c4400}
@media (prefers-color-scheme:dark){:root{--bg:#0f1318;--panel:#171c23;--ink:#e6e9ee;--mut:#9aa4b2;--line:#2c343f;--acc:#5b9cff;--acc2:#16263f;--warn:#d4a72c;--err:#ff7b72;--note:#3a3110;--noteink:#f2d675}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:14px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}
.app{display:grid;grid-template-columns:260px 1fr 340px;height:100vh}
aside{background:var(--panel);border-right:1px solid var(--line);overflow:auto;padding:16px}aside.r{border-right:0;border-left:1px solid var(--line)}
h1{font-size:16px;margin:0 0 12px}h2{font-size:13px;margin:16px 0 8px;color:var(--mut);font-weight:600}
button,input,select,textarea{font:inherit;color:inherit}
.btn{padding:6px 10px;min-height:32px;border:1px solid var(--line);border-radius:8px;background:var(--panel);cursor:pointer}
.btn.pri{background:var(--acc);border-color:var(--acc);color:#fff}.btn.on{border-color:var(--acc);background:var(--acc2)}.btn.del{color:var(--err)}
.flow{display:block;width:100%;text-align:left;padding:8px 10px;margin:0 0 6px;border:1px solid var(--line);border-radius:8px;background:none;cursor:pointer}
.flow.on{border-color:var(--acc);background:var(--acc2)}.flow small{color:var(--mut)}
.issue{font-size:12px;margin:0 0 6px;padding-left:10px;border-left:3px solid var(--warn)}.issue.e{border-color:var(--err)}
main{position:relative;overflow:auto}#cv{position:relative;padding:24px}svg{position:absolute;left:0;top:0;pointer-events:none;overflow:visible}
.scr{position:absolute;width:220px;background:var(--panel);border:1px solid var(--line);border-radius:18px;padding:12px;cursor:pointer}
.scr.on{border-color:var(--acc);box-shadow:0 0 0 3px var(--acc2)}.scr.dim{opacity:.35}
.scr h3{font-size:13px;margin:0 0 2px}.scr .g{font-size:11px;color:var(--mut);margin:0 0 8px}
.pin{position:absolute;top:-8px;right:-8px;min-width:22px;height:22px;padding:0 6px;border-radius:11px;background:var(--note);color:var(--noteink);font-size:11px;font-weight:600;display:flex;align-items:center;justify-content:center;border:1px solid var(--warn)}
.el{position:relative;display:block;width:100%;min-height:32px;margin:0 0 6px;padding:6px 8px;border:1px solid var(--line);border-radius:8px;background:none;font-size:12px;text-align:left}
.el.button,.el.link{cursor:pointer}.el.primary{background:var(--acc);border-color:var(--acc);color:#fff}
.el.field{border-style:dashed}.el.text,.el.list{border:0;padding:2px 0;color:var(--mut)}.el.sel{outline:2px solid var(--warn);outline-offset:1px}
.el .dot{position:absolute;top:-6px;right:-6px;width:12px;height:12px;border-radius:6px;background:var(--note);border:1px solid var(--warn)}
:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
.tag{display:inline-block;font-size:11px;padding:1px 6px;border-radius:10px;background:var(--acc2);margin:0 4px 4px 0}
.d p{margin:0 0 6px}.d ul{margin:0 0 8px;padding-left:18px}.mut{color:var(--mut)}
.d label{display:block;font-size:12px;color:var(--mut);margin:8px 0 2px}.d input,.d select,.d textarea{width:100%;padding:6px 8px;border:1px solid var(--line);border-radius:8px;background:var(--bg);min-height:32px}
.d textarea{min-height:60px;resize:vertical}.row{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}
.cm{background:var(--note);color:var(--noteink);border-radius:8px;padding:8px;margin:0 0 6px;font-size:12px}.cm.done{opacity:.55;text-decoration:line-through}
.bar{position:sticky;top:0;left:0;z-index:2;display:flex;gap:8px;flex-wrap:wrap;padding:8px 24px;background:var(--bg);border-bottom:1px solid var(--line)}
#crumb{align-self:center}
@media (max-width:900px){.app{grid-template-columns:1fr;height:auto}aside{border:0;border-bottom:1px solid var(--line)}main{height:80vh}}
</style></head><body>
<div class="app">
<aside><h1 id="ttl">${title}</h1><h2>Luồng</h2><div id="flows"></div><h2>Máy kiểm</h2><div id="iss"></div><h2>Góp ý</h2><div id="allc"></div></aside>
<main><div class="bar">
<button class="btn" id="edit" type="button" aria-pressed="false">Sửa trên bản</button>
<button class="btn" id="addS" type="button" hidden>+ Màn</button>
<button class="btn" id="all" type="button">Xem tất cả</button>
<button class="btn" id="back" type="button">Quay lại</button>
<button class="btn pri" id="save" type="button">Lưu file luồng</button>
<button class="btn" id="reset" type="button">Bỏ thay đổi</button>
<span id="crumb" class="mut"></span></div><div id="cv"><svg id="ar"></svg></div></main>
<aside class="r"><div id="det" class="d"><p class="mut">Bấm một màn để xem nghiệp vụ, AC, trạng thái và góp ý. Bấm nút trong màn để sang màn tiếp theo. Bật "Sửa trên bản" để đổi nhãn, đổi nút dẫn đi đâu, thêm hoặc xoá màn và nút.</p></div></aside>
</div>
<script>
${lib}
const ORIG=${data};
const KEY='flow-map:'+(ORIG.title||'')+':v1';
let M;try{M=JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){M=null}
if(!M)M=JSON.parse(JSON.stringify(ORIG));M.comments=M.comments||[];
const W=220,GX=90,GY=40,cv=document.getElementById('cv'),ar=document.getElementById('ar');
const esc=t=>String(t==null?'':t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let cur=null,selEl=null,hist=[],flow=null,edit=false,dirty=false;
const S=()=>(M.screens||[]).filter(s=>s&&s.id),by=id=>S().find(s=>s.id===id);
const cOf=(sid,eid)=>M.comments.filter(c=>c.target===(eid?sid+'/'+eid:sid));
function persist(){dirty=true;try{localStorage.setItem(KEY,JSON.stringify(M))}catch(e){}}
function uid(p,used){let i=1;while(used.has(p+i))i++;return p+i}
function build(){
 const res=check(M),pos=layout(M,res.start);cv.querySelectorAll('.scr').forEach(n=>n.remove());
 S().forEach(s=>{const el=document.createElement('div');el.className='scr';el.id='s-'+s.id;el.tabIndex=0;
  const nc=M.comments.filter(c=>!c.done&&(c.target===s.id||c.target.indexOf(s.id+'/')===0)).length;
  el.innerHTML=(nc?'<span class="pin" title="góp ý chưa xử lý">'+nc+'</span>':'')+'<h3>'+esc(s.name||s.id)+'</h3><p class="g">'+esc(s.goal||'')+'</p>'+(s.elements||[]).map(e=>{const k=e.kind||'text',dot=cOf(s.id,e.id).some(c=>!c.done)?'<span class="dot"></span>':'',sel=(cur===s.id&&selEl===e.id)?' sel':'';
   return (k==='button'||k==='link')?'<button type="button" class="el '+k+(e.primary?' primary':'')+sel+'" data-to="'+esc(e.to||'')+'" data-el="'+esc(e.id||'')+'">'+dot+esc(e.label||e.id)+(e.to?' →':'')+'</button>':'<div class="el '+k+sel+'" data-el="'+esc(e.id||'')+'">'+dot+esc(e.label||e.id)+'</div>'}).join('');
  cv.appendChild(el);
  el.addEventListener('click',ev=>{const b=ev.target.closest('[data-el]');
   if(edit&&b){selEl=b.dataset.el;show(s.id);return}
   if(b&&b.dataset.to){go(b.dataset.to,s.id)}else{selEl=null;show(s.id)}})});
 const top={};S().forEach(s=>{const p=pos[s.id],el=document.getElementById('s-'+s.id);const y=top[p.col]||0;el.style.left=(24+p.col*(W+GX))+'px';el.style.top=(56+y)+'px';top[p.col]=y+el.offsetHeight+GY});
 const w=Math.max(600,...S().map(s=>24+(pos[s.id].col+1)*(W+GX))),h=Math.max(400,...Object.values(top))+96;cv.style.width=w+'px';cv.style.height=h+'px';ar.setAttribute('width',w);ar.setAttribute('height',h);
 if(flow)S().forEach(s=>document.getElementById('s-'+s.id).classList.toggle('dim',(flow.steps||[]).indexOf(s.id)<0));
 if(cur&&by(cur))document.getElementById('s-'+cur).classList.add('on');
 document.getElementById('iss').innerHTML=(res.errors.map(x=>'<p class="issue e">'+esc(x)+'</p>').join('')+res.warns.map(x=>'<p class="issue">'+esc(x)+'</p>').join(''))||'<p class="mut">Không có lỗi nào.</p>';
 const ac=M.comments.filter(c=>!c.done);document.getElementById('allc').innerHTML=ac.length?ac.map(c=>'<p class="cm"><b>'+esc(c.target)+'</b><br>'+esc(c.text)+'</p>').join(''):'<p class="mut">Chưa có góp ý mở.</p>';
 flows();draw()}
function draw(){const c=cv.getBoundingClientRect();let out='<defs><marker id="m" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="currentColor"/></marker></defs>';
 const fs=flow?flow.steps:null;
 S().forEach(s=>(s.elements||[]).forEach(e=>{if(!e.to||!by(e.to)||e.to===s.id)return;const b=document.querySelector('#s-'+CSS.escape(s.id)+' [data-el="'+CSS.escape(e.id||'')+'"]'),t=document.getElementById('s-'+e.to);if(!b||!t)return;
  const r=b.getBoundingClientRect(),q=t.getBoundingClientRect(),x1=r.right-c.left,y1=r.top+r.height/2-c.top,x2=(q.left<r.left?q.right:q.left)-c.left,y2=q.top+20-c.top,mx=(x1+x2)/2;
  const inF=fs&&fs.indexOf(s.id)>=0&&fs[fs.indexOf(s.id)+1]===e.to;const col=inF?'var(--acc)':'var(--line)';
  out+='<path d="M'+x1+' '+y1+' C'+mx+' '+y1+' '+mx+' '+y2+' '+x2+' '+y2+'" fill="none" stroke="'+col+'" stroke-width="'+(inF?3:1.5)+'" style="color:'+col+'" marker-end="url(#m)"/>'}));ar.innerHTML=out}
function tags(t,a){return a&&a.length?'<p><b>'+t+'</b></p><p>'+a.map(x=>'<span class="tag">'+esc(x)+'</span>').join('')+'</p>':''}
function commentBox(sid,eid){const list=cOf(sid,eid);
 return '<h2>Góp ý '+(eid?'cho nút này':'cho màn này')+'</h2>'+list.map(c=>'<p class="cm'+(c.done?' done':'')+'">'+esc(c.text)+'<br><span class="mut">'+esc(c.at||'')+'</span> <button class="btn" type="button" data-done="'+M.comments.indexOf(c)+'">'+(c.done?'Mở lại':'Đã xử lý')+'</button></p>').join('')+
 '<textarea id="cIn" aria-label="Góp ý"></textarea><div class="row"><button class="btn pri" type="button" id="cAdd">Ghim góp ý</button></div>'}
function show(id){cur=id;const s=by(id);if(!s)return;document.querySelectorAll('.scr').forEach(e=>e.classList.toggle('on',e.id==='s-'+id));
 const d=document.getElementById('det');const e=selEl&&(s.elements||[]).find(x=>x.id===selEl);
 if(edit&&e){const opts='<option value="">(chưa đi đâu)</option>'+S().map(x=>'<option value="'+esc(x.id)+'"'+(x.id===e.to?' selected':'')+'>'+esc(x.name||x.id)+'</option>').join('');
  d.innerHTML='<h1>Nút trong "'+esc(s.name)+'"</h1><label for="fL">Nhãn</label><input id="fL" value="'+esc(e.label||'')+'">'+
  '<label for="fK">Loại</label><select id="fK">'+['button','link','field','text','list'].map(k=>'<option'+(k===(e.kind||'text')?' selected':'')+'>'+k+'</option>').join('')+'</select>'+
  '<label for="fT">Bấm thì sang màn</label><select id="fT">'+opts+'</select>'+
  '<label><input type="checkbox" id="fP" style="width:auto;min-height:0"'+(e.primary?' checked':'')+'> Nút chính của màn</label>'+
  '<label for="fA">AC (cách nhau dấu phẩy)</label><input id="fA" value="'+esc((e.ac||[]).join(', '))+'">'+
  '<label for="fN">Ghi chú</label><input id="fN" value="'+esc(e.note||'')+'">'+
  '<div class="row"><button class="btn pri" type="button" id="fOk">Lưu nút</button><button class="btn" type="button" id="fUp">Lên</button><button class="btn del" type="button" id="fDel">Xoá nút</button><button class="btn" type="button" id="fBack">Về màn</button></div>'+commentBox(s.id,e.id);
  const get=x=>document.getElementById(x);
  get('fOk').onclick=()=>{e.label=get('fL').value.trim()||e.label;e.kind=get('fK').value;e.to=get('fT').value||undefined;e.primary=get('fP').checked||undefined;const a=get('fA').value.split(',').map(x=>x.trim()).filter(Boolean);e.ac=a.length?a:undefined;e.note=get('fN').value.trim()||undefined;persist();build();show(s.id)};
  get('fUp').onclick=()=>{const i=s.elements.indexOf(e);if(i>0){s.elements.splice(i,1);s.elements.splice(i-1,0,e);persist();build();show(s.id)}};
  get('fDel').onclick=()=>{s.elements.splice(s.elements.indexOf(e),1);selEl=null;persist();build();show(s.id)};
  get('fBack').onclick=()=>{selEl=null;build();show(s.id)};
 }else if(edit){
  d.innerHTML='<h1>Sửa màn</h1><label for="sN">Tên màn</label><input id="sN" value="'+esc(s.name||'')+'"><label for="sG">User đến để làm gì</label><input id="sG" value="'+esc(s.goal||'')+'">'+
  '<label for="sR">Vai</label><input id="sR" value="'+esc((s.roles||[]).join(', '))+'"><label for="sV">Nghiệp vụ</label><input id="sV" value="'+esc((s.nv||[]).join(', '))+'"><label for="sA">AC</label><input id="sA" value="'+esc((s.ac||[]).join(', '))+'">'+
  '<label for="sT">Trạng thái đã khai</label><input id="sT" value="'+esc((s.states||[]).join(', '))+'">'+
  '<div class="row"><button class="btn pri" type="button" id="sOk">Lưu màn</button><button class="btn" type="button" id="sAddB">+ Nút</button><button class="btn" type="button" id="sAddT">+ Chữ</button><button class="btn del" type="button" id="sDel">Xoá màn</button></div>'+
  '<p class="mut">Bấm một nút trên màn để sửa nút đó.</p>'+commentBox(s.id);
  const get=x=>document.getElementById(x),L=v=>v.split(',').map(x=>x.trim()).filter(Boolean);
  get('sOk').onclick=()=>{s.name=get('sN').value.trim()||s.name;s.goal=get('sG').value.trim();s.roles=L(get('sR').value);s.nv=L(get('sV').value);s.ac=L(get('sA').value);s.states=L(get('sT').value);persist();build();show(s.id)};
  const add=k=>{s.elements=s.elements||[];const id=uid('e',new Set(s.elements.map(x=>x.id)));s.elements.push({id,label:k==='button'?'Nút mới':'Chữ mới',kind:k});selEl=id;persist();build();show(s.id)};
  get('sAddB').onclick=()=>add('button');get('sAddT').onclick=()=>add('text');
  get('sDel').onclick=()=>{if(!confirm('Xoá màn "'+(s.name||s.id)+'"? Nút trỏ tới màn này sẽ thành "chưa đi đâu".'))return;M.screens=M.screens.filter(x=>x!==s);S().forEach(x=>(x.elements||[]).forEach(e=>{if(e.to===s.id)delete e.to}));(M.flows||[]).forEach(f=>f.steps=(f.steps||[]).filter(t=>t!==s.id));cur=null;persist();build();document.getElementById('det').innerHTML='<p class="mut">Đã xoá màn.</p>'};
 }else{
  d.innerHTML='<h1>'+esc(s.name||s.id)+'</h1><p>'+esc(s.goal||'')+'</p>'+tags('Vai',s.roles)+tags('Nghiệp vụ',s.nv)+tags('AC',s.ac)+tags('Trạng thái đã khai',s.states)+
  '<p><b>Nút và đi đâu</b></p><ul>'+(s.elements||[]).filter(e=>e.kind==='button'||e.kind==='link').map(e=>'<li>'+esc(e.label||e.id)+(e.primary?' (chính)':'')+(e.to?' → '+esc((by(e.to)||{}).name||e.to):' <span class="mut">(chưa đi đâu)</span>')+(e.ac&&e.ac.length?' <span class="mut">'+esc(e.ac.join(', '))+'</span>':'')+(e.note?'<br><span class="mut">'+esc(e.note)+'</span>':'')+'</li>').join('')+'</ul>'+commentBox(s.id);
 }
 const ci=document.getElementById('cAdd');if(ci)ci.onclick=()=>{const t=document.getElementById('cIn').value.trim();if(!t)return;M.comments.push({target:selEl&&edit?s.id+'/'+selEl:s.id,text:t,at:new Date().toISOString().slice(0,16).replace('T',' '),done:false});persist();build();show(s.id)};
 d.querySelectorAll('[data-done]').forEach(b=>b.onclick=()=>{const c=M.comments[+b.dataset.done];c.done=!c.done;persist();build();show(s.id)});
 document.getElementById('crumb').textContent=hist.concat([id]).map(x=>(by(x)||{}).name||x).join(' → ');
 document.getElementById('s-'+id).scrollIntoView({block:'nearest',inline:'nearest',behavior:'smooth'})}
function go(to,from){if(cur!==from)hist=[from];else hist.push(cur);cur=null;selEl=null;show(to)}
function flows(){const fl=document.getElementById('flows');fl.innerHTML='';(M.flows||[]).forEach(f=>{const b=document.createElement('button');b.type='button';b.className='flow'+(flow===f?' on':'');b.innerHTML=esc(f.name||f.id)+'<br><small>'+esc([f.nv,(f.steps||[]).length+' bước'].filter(Boolean).join(' · '))+'</small>';
 b.onclick=()=>{flow=f;hist=[];cur=null;selEl=null;build();if((f.steps||[])[0])show(f.steps[0])};fl.appendChild(b)});if(!fl.children.length)fl.innerHTML='<p class="mut">Chưa khai luồng.</p>'}
document.getElementById('back').onclick=()=>{if(hist.length){const p=hist.pop();cur=null;show(p)}};
document.getElementById('all').onclick=()=>{flow=null;hist=[];selEl=null;build();document.getElementById('crumb').textContent=''};
document.getElementById('edit').onclick=ev=>{edit=!edit;ev.currentTarget.classList.toggle('on',edit);ev.currentTarget.setAttribute('aria-pressed',edit);document.getElementById('addS').hidden=!edit;selEl=null;build();if(cur)show(cur)};
document.getElementById('addS').onclick=()=>{const id=uid('man-moi-',new Set(S().map(x=>x.id)));M.screens.push({id,name:'Màn mới',goal:'',states:[],elements:[]});persist();build();show(id)};
document.getElementById('save').onclick=()=>{const blob=new Blob([JSON.stringify(M,null,1)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=((M.title||'flows').replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,'')||'flows')+'.flows.json';a.click();dirty=false};
document.getElementById('reset').onclick=()=>{if(!confirm('Bỏ mọi thay đổi chưa lưu ra file và quay về bản gốc?'))return;try{localStorage.removeItem(KEY)}catch(e){}M=JSON.parse(JSON.stringify(ORIG));M.comments=M.comments||[];flow=null;cur=null;selEl=null;hist=[];dirty=false;build();document.getElementById('det').innerHTML='<p class="mut">Đã quay về bản gốc.</p>'};
addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});addEventListener('resize',draw);build();
</script></body></html>
`;
}

function selfTest() {
  let rc = 0; const ok = (n, c) => { console.log(`${c ? 'PASS' : 'FAIL'}: ${n}`); if (!c) rc = 1; };
  const good = { title: 'Mẫu', start: 'a', screens: [
    { id: 'a', name: 'Đăng nhập', goal: 'vào app', states: ['trống', 'đang tải', 'lỗi'], elements: [{ id: 'b', label: 'Vào', kind: 'button', primary: true, to: 'h' }] },
    { id: 'h', name: 'Trang chủ', goal: 'xem tin', states: ['trống', 'đang tải', 'lỗi'], elements: [{ id: 'x', label: 'Xem', kind: 'button', primary: true, to: 'a' }] }],
  flows: [{ id: 'F1', name: 'Vào app', steps: ['a', 'h'] }] };
  const g = check(good);
  ok('mô hình hợp lệ → 0 lỗi, 0 cảnh báo (chống-oan)', g.errors.length === 0 && g.warns.length === 0);
  const bad = JSON.parse(JSON.stringify(good));
  bad.screens[0].elements[0].to = 'khong-co'; bad.flows[0].steps.push('ma'); bad.screens.push({ id: 'mo', name: 'Mồ côi', elements: [] });
  const b = check(bad);
  ok('nút trỏ màn không có → lỗi', b.errors.some((e) => /trỏ tới màn "khong-co"/.test(e)));
  ok('bước luồng không phải màn → lỗi', b.errors.some((e) => /bước "ma"/.test(e)));
  ok('màn không ai tới được → cảnh báo', b.warns.some((w) => /"mo" không có nút nào dẫn tới/.test(w)));
  ok('màn thiếu nút chính + thiếu trạng thái + thiếu mục tiêu → cảnh báo', b.warns.some((w) => /"mo" chưa có nút chính/.test(w)) && b.warns.some((w) => /"mo" chưa khai trạng thái/.test(w)) && b.warns.some((w) => /"mo" chưa ghi/.test(w)));
  ok('bước luồng không có nút nối → cảnh báo', b.warns.some((w) => /từ "a" sang "h" không có nút/.test(w)));
  const two = JSON.parse(JSON.stringify(good)); two.screens[0].elements.push({ id: 'c', label: 'Khác', kind: 'button', primary: true });
  ok('hai nút chính trên một màn → cảnh báo', check(two).warns.some((w) => /2 nút chính/.test(w)));
  const p = layout(good, 'a');
  ok('xếp cột theo số bước từ màn đầu', p.a.col === 0 && p.h.col === 1);
  const evil = JSON.parse(JSON.stringify(good)); evil.title = '</script><script>alert(1)</script>'; evil.screens[0].name = '<img src=x onerror=alert(1)>';
  const html = render(evil);
  ok('nhãn chứa mã độc không phá trang (thoát ký tự ở tiêu đề + dữ liệu nhúng)', !/<\/script><script>alert/.test(html) && !/<img src=x/.test(html) && /&lt;\/script&gt;/.test(html));
  ok('HTML tự chứa: không tải tài nguyên ngoài', !/<(script|link)[^>]+(src|href)=["']https?:/i.test(render(good)));
  const cm = JSON.parse(JSON.stringify(good)); cm.comments = [{ target: 'a/b', text: 'đổi nhãn', done: false }, { target: 'h', text: 'xong', done: true }];
  ok('góp ý chưa xử lý → cảnh báo đếm đúng (góp ý đã xử lý không tính)', check(cm).warns.some((w) => /còn 1 góp ý/.test(w)));
  const page = render(cm);
  const sc = page.slice(page.indexOf('<script>') + 8, page.lastIndexOf('</script>'));
  let synOk = true; try { new Function(sc); } catch (e) { synOk = false; console.log('  ' + e.message); }
  ok('mã trên trang (gồm check/layout nhúng) đúng cú pháp', synOk);
  ok('trang có chế độ sửa, ghim góp ý, lưu file luồng', /id="edit"/.test(page) && /Ghim góp ý/.test(page) && /\.flows\.json/.test(page));
  console.log(rc ? 'flow-map self-test: CÓ FAIL' : 'flow-map self-test: ALL PASS');
  process.exit(rc);
}

function main(argv) {
  if (argv.includes('--self-test')) return selfTest();
  const inp = argv.find((a) => !a.startsWith('-')); const oi = argv.indexOf('-o');
  if (!inp) { console.log('dùng: ai-simple flow-map <flows.json> [-o out.html]'); process.exit(2); }
  let model; try { model = JSON.parse(fs.readFileSync(inp, 'utf8')); } catch (e) { console.log(`không đọc được ${inp}: ${e.message}`); process.exit(2); }
  const out = oi >= 0 && argv[oi + 1] ? argv[oi + 1] : inp.replace(/\.json$/i, '') + '.html';
  const res = check(model);
  fs.writeFileSync(out, render(model));
  console.log(`đã dựng ${out} · ${(model.screens || []).length} màn · ${(model.flows || []).length} luồng · ${res.errors.length} lỗi · ${res.warns.length} cảnh báo`);
  for (const e of res.errors) console.log('  LỖI: ' + e);
  for (const w of res.warns) console.log('  NHẮC: ' + w);
  process.exit(res.errors.length ? 1 : 0);
}

module.exports = { check, layout, render, main };
if (require.main === module) main(process.argv.slice(2));
