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
  const res = check(model);
  const pos = layout(model, res.start);
  const data = JSON.stringify({ model, pos, errors: res.errors, warns: res.warns, start: res.start }).replace(/</g, '\\u003c');
  const title = String(model.title || 'Bản đồ luồng').replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
  return `<!doctype html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<style>
:root{--bg:#f6f7f9;--panel:#fff;--ink:#1d232b;--mut:#5b6573;--line:#d5dae1;--acc:#1f6feb;--acc2:#e8f0fe;--warn:#9a6700;--err:#cf222e;--ok:#1a7f37}
@media (prefers-color-scheme:dark){:root{--bg:#0f1318;--panel:#171c23;--ink:#e6e9ee;--mut:#9aa4b2;--line:#2c343f;--acc:#5b9cff;--acc2:#16263f;--warn:#d4a72c;--err:#ff7b72;--ok:#56d364}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:14px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}
.app{display:grid;grid-template-columns:260px 1fr 320px;height:100vh}
aside{background:var(--panel);border-right:1px solid var(--line);overflow:auto;padding:16px}
aside.r{border-right:0;border-left:1px solid var(--line)}
h1{font-size:16px;margin:0 0 12px}h2{font-size:13px;margin:16px 0 8px;color:var(--mut);font-weight:600}
.flow{display:block;width:100%;text-align:left;padding:8px 10px;margin:0 0 6px;border:1px solid var(--line);border-radius:8px;background:none;color:inherit;cursor:pointer;font:inherit}
.flow.on{border-color:var(--acc);background:var(--acc2)}.flow small{color:var(--mut)}
.issue{font-size:12px;margin:0 0 6px;padding-left:10px;border-left:3px solid var(--warn)}.issue.e{border-color:var(--err)}
main{position:relative;overflow:auto}#cv{position:relative;padding:24px}svg{position:absolute;left:0;top:0;pointer-events:none;overflow:visible}
.scr{position:absolute;width:220px;background:var(--panel);border:1px solid var(--line);border-radius:18px;padding:12px;box-shadow:0 1px 2px rgba(0,0,0,.06);cursor:pointer}
.scr.on{border-color:var(--acc);box-shadow:0 0 0 3px var(--acc2)}.scr.dim{opacity:.35}
.scr h3{font-size:13px;margin:0 0 2px}.scr .g{font-size:11px;color:var(--mut);margin:0 0 8px}
.el{display:block;width:100%;min-height:32px;margin:0 0 6px;padding:6px 8px;border:1px solid var(--line);border-radius:8px;background:none;color:inherit;font:inherit;font-size:12px;text-align:left}
.el.button,.el.link{cursor:pointer}.el.primary{background:var(--acc);border-color:var(--acc);color:#fff}
.el.field{border-style:dashed}.el.text,.el.list{border:0;padding:2px 0;color:var(--mut)}
.el:focus-visible,.flow:focus-visible,.scr:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
.tag{display:inline-block;font-size:11px;padding:1px 6px;border-radius:10px;background:var(--acc2);margin:0 4px 4px 0}
.d p{margin:0 0 6px}.d ul{margin:0 0 8px;padding-left:18px}.mut{color:var(--mut)}
.bar{position:sticky;top:0;z-index:2;display:flex;gap:8px;padding:8px 24px;background:var(--bg);border-bottom:1px solid var(--line)}
.bar button{padding:6px 10px;border:1px solid var(--line);border-radius:8px;background:var(--panel);color:inherit;font:inherit;cursor:pointer;min-height:32px}
@media (max-width:900px){.app{grid-template-columns:1fr;height:auto}aside{border:0;border-bottom:1px solid var(--line)}main{height:80vh}}
</style></head><body>
<div class="app">
<aside><h1>${title}</h1><h2>Luồng</h2><div id="flows"></div><h2>Máy kiểm</h2><div id="iss"></div></aside>
<main><div class="bar"><button id="all" type="button">Xem tất cả</button><button id="back" type="button">Quay lại màn trước</button><span id="crumb" class="mut" style="align-self:center"></span></div><div id="cv"><svg id="ar"></svg></div></main>
<aside class="r"><div id="det" class="d"><p class="mut">Bấm một màn để xem nghiệp vụ, AC và trạng thái. Bấm nút trong màn để đi sang màn tiếp theo.</p></div></aside>
</div>
<script>
const D=${data};const M=D.model,S=(M.screens||[]).filter(s=>s&&s.id),by=Object.fromEntries(S.map(s=>[s.id,s]));
const W=220,GX=90,GY=40,cv=document.getElementById('cv'),ar=document.getElementById('ar');
const esc=t=>String(t==null?'':t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let cur=null,hist=[],flow=null;const colH={};
S.forEach(s=>{const p=D.pos[s.id],el=document.createElement('div');el.className='scr';el.id='s-'+s.id;el.tabIndex=0;
 el.innerHTML='<h3>'+esc(s.name||s.id)+'</h3><p class="g">'+esc(s.goal||'')+'</p>'+(s.elements||[]).map(e=>{const k=e.kind||'text';
  return (k==='button'||k==='link')?'<button type="button" class="el '+k+(e.primary?' primary':'')+'" data-to="'+esc(e.to||'')+'" data-el="'+esc(e.id||'')+'">'+esc(e.label||e.id)+(e.to?' →':'')+'</button>':'<div class="el '+k+'">'+esc(e.label||e.id)+'</div>'}).join('');
 cv.appendChild(el);el.addEventListener('click',ev=>{const b=ev.target.closest('button.el');if(b&&b.dataset.to){go(b.dataset.to,s.id,b.dataset.el)}else show(s.id)});});
function place(){const top={};S.forEach(s=>{const p=D.pos[s.id],el=document.getElementById('s-'+s.id);const y=top[p.col]||0;el.style.left=(24+p.col*(W+GX))+'px';el.style.top=(24+y)+'px';top[p.col]=y+el.offsetHeight+GY});
 const w=Math.max(...S.map(s=>24+(D.pos[s.id].col+1)*(W+GX))),h=Math.max(400,...Object.values(top))+48;cv.style.width=w+'px';cv.style.height=h+'px';ar.setAttribute('width',w);ar.setAttribute('height',h);draw()}
function draw(){const c=cv.getBoundingClientRect();let out='<defs><marker id="m" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="currentColor"/></marker></defs>';
 const fs=flow?flow.steps:null;
 S.forEach(s=>(s.elements||[]).forEach(e=>{if(!e.to||!by[e.to]||e.to===s.id)return;const b=document.querySelector('#s-'+CSS.escape(s.id)+' [data-el="'+CSS.escape(e.id||'')+'"]'),t=document.getElementById('s-'+e.to);if(!b||!t)return;
  const r=b.getBoundingClientRect(),q=t.getBoundingClientRect(),x1=r.right-c.left,y1=r.top+r.height/2-c.top,x2=(q.left<r.left?q.right:q.left)-c.left,y2=q.top+20-c.top,mx=(x1+x2)/2;
  const inF=fs&&fs.indexOf(s.id)>=0&&fs[fs.indexOf(s.id)+1]===e.to;const col=inF?'var(--acc)':'var(--line)';
  out+='<path d="M'+x1+' '+y1+' C'+mx+' '+y1+' '+mx+' '+y2+' '+x2+' '+y2+'" fill="none" stroke="'+col+'" stroke-width="'+(inF?3:1.5)+'" style="color:'+col+'" marker-end="url(#m)"/>'}));ar.innerHTML=out}
function show(id){cur=id;document.querySelectorAll('.scr').forEach(e=>e.classList.toggle('on',e.id==='s-'+id));const s=by[id];
 const L=(t,a)=>a&&a.length?'<p><b>'+t+'</b></p><p>'+a.map(x=>'<span class="tag">'+esc(x)+'</span>').join('')+'</p>':'';
 document.getElementById('det').innerHTML='<h1>'+esc(s.name||s.id)+'</h1><p>'+esc(s.goal||'')+'</p>'+L('Vai',s.roles)+L('Nghiệp vụ',s.nv)+L('AC',s.ac)+L('Trạng thái đã khai',s.states)+
  '<p><b>Nút và đi đâu</b></p><ul>'+(s.elements||[]).filter(e=>e.kind==='button'||e.kind==='link').map(e=>'<li>'+esc(e.label||e.id)+(e.primary?' (chính)':'')+(e.to?' → '+esc((by[e.to]||{}).name||e.to):' <span class="mut">(chưa đi đâu)</span>')+(e.ac&&e.ac.length?' <span class="mut">'+esc(e.ac.join(', '))+'</span>':'')+(e.note?'<br><span class="mut">'+esc(e.note)+'</span>':'')+'</li>').join('')+'</ul>';
 document.getElementById('crumb').textContent=hist.concat([id]).map(x=>(by[x]||{}).name||x).join(' → ');
 document.getElementById('s-'+id).scrollIntoView({block:'nearest',inline:'nearest',behavior:'smooth'})}
function go(to,from){if(cur!==from)hist=[from];else hist.push(cur);cur=null;show(to)}
document.getElementById('back').onclick=()=>{if(hist.length){const p=hist.pop();cur=null;show(p)}};
document.getElementById('all').onclick=()=>{flow=null;hist=[];document.querySelectorAll('.flow').forEach(b=>b.classList.remove('on'));document.querySelectorAll('.scr').forEach(e=>e.classList.remove('dim','on'));document.getElementById('crumb').textContent='';draw()};
const fl=document.getElementById('flows');(M.flows||[]).forEach(f=>{const b=document.createElement('button');b.type='button';b.className='flow';b.innerHTML=esc(f.name||f.id)+'<br><small>'+esc([f.nv,(f.steps||[]).length+' bước'].filter(Boolean).join(' · '))+'</small>';
 b.onclick=()=>{flow=f;document.querySelectorAll('.flow').forEach(x=>x.classList.toggle('on',x===b));document.querySelectorAll('.scr').forEach(e=>e.classList.toggle('dim',(f.steps||[]).indexOf(e.id.slice(2))<0));hist=[];cur=null;draw();if((f.steps||[])[0])show(f.steps[0])};fl.appendChild(b)});
if(!fl.children.length)fl.innerHTML='<p class="mut">Chưa khai luồng.</p>';
const iss=document.getElementById('iss');iss.innerHTML=(D.errors.map(x=>'<p class="issue e">'+esc(x)+'</p>').join('')+D.warns.map(x=>'<p class="issue">'+esc(x)+'</p>').join(''))||'<p class="mut">Không có lỗi nào.</p>';
addEventListener('resize',draw);cv.parentElement.addEventListener('scroll',()=>{});place();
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
