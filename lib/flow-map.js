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
 *   (nút/liên kết không có "to" bị cảnh báo "chưa đi đâu"; thao tác tại chỗ — mở hộp thoại, lưu — ghi "tai_cho": true)
 *   "flows": [ { "id": "F1", "name": "Đăng nhập lần đầu", "nv": "NV1", "steps": ["login", "home"] } ] }
 *
 * v1.40.0 — XEM DUYỆT (mặc định khi mở trang) cho CHỦ trên điện thoại/máy tính: một màn một lúc, khung màn ở giữa, bấm nút có số
 * thì nhảy sang màn đích, thanh dưới "‹ Trước · tên luồng · bước n/N · Sau ›" (vuốt trái/phải đổi bước), luồng gom theo `nhom`
 * (danh sách gập); máy tính: danh sách luồng bên trái, khung màn (điện thoại/máy tính) giữa, "bấm gì → thấy gì" bên phải. Mã kỹ thuật
 * (mã luồng, §, #route, AC-n, "· n chạm") bị giấu. Sơ đồ nút + công cụ sửa = tab "Cho đội". Mỗi màn có HÌNH: `anh` (nhúng) hoặc khung
 * dây dựng từ `khoi` + các phần tử. Khai thêm: luồng `"nhom": "Chủ tàu"`; màn `"khoi": [{"kieu":"thanh-tren|menu-duoi|the|danh-sach|bang|anh",
 * "ten":"…","rong":true}]`; nút `"vitri": {"x":10,"y":60,"w":40,"h":12}` (% trên ảnh, nút có vòng số đúng chỗ); nút tại chỗ `"tai_cho": true`.
 *
 * v1.40.0 — ẢNH MÀN: thêm `"anh": "anh/login.png"` (đường dẫn tính từ file JSON; png/jpg/webp/svg ≤ 2 MB) vào một màn
 * thì ảnh được NHÚNG vào trang (data URI, trang vẫn tự chứa): hiện nhỏ trên thẻ màn, to ở ngăn chi tiết. Dùng ảnh chụp
 * bản dựng hoặc ảnh xuất từ Figma; trang này làm phụ lục của bản xin duyệt (ui-design-logic/references/15).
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
    // v1.40.0 — "nút chưa đi đâu": nút/liên kết không có `to` mà cũng không khai là thao tác tại chỗ (`"tai_cho": true`) là luồng đứt.
    for (const e of els) if ((e.kind === 'button' || e.kind === 'link') && !e.to && !e.tai_cho) warns.push(`màn "${s.id}", nút "${e.label || e.id}" chưa đi đâu — thiếu đích "to" (thao tác tại chỗ thì ghi "tai_cho": true)`);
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

const ANH_RE = /^data:image\/(png|jpeg|webp|svg\+xml);base64,[A-Za-z0-9+/=]+$/;
const ANH_MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
// Nhúng ảnh màn vào mô hình (chỉ ở CLI, trang không đọc đĩa). Trả danh sách nhắc cho ảnh thiếu/sai.
function nhungAnh(model, baseDir) {
  const nhac = [];
  for (const sc of model.screens || []) {
    if (!sc || !sc.anh) continue;
    const p = path.resolve(baseDir, String(sc.anh)); const mime = ANH_MIME[path.extname(p).toLowerCase()];
    if (!mime) { nhac.push(`màn "${sc.id}": ảnh "${sc.anh}" không phải png/jpg/webp/svg`); continue; }
    let st; try { st = fs.statSync(p); } catch { nhac.push(`màn "${sc.id}": không thấy ảnh "${sc.anh}"`); continue; }
    if (st.size > 2 * 1024 * 1024) { nhac.push(`màn "${sc.id}": ảnh "${sc.anh}" lớn hơn 2 MB — cắt hoặc nén trước`); continue; }
    sc.anhData = `data:${mime};base64,${fs.readFileSync(p).toString('base64')}`;
  }
  return nhac;
}

// ---- CSS xem duyệt (dấu /*RV*/ để self-test soát cỡ chữ ≥ 14px và vùng chạm ≥ 44px) ----
const RV_CSS = String.raw`/*RV*/
#shell{display:flex;flex-direction:column;height:100vh;height:100dvh}
.tabs{display:flex;gap:6px;padding:8px 12px;border-bottom:1px solid var(--line);background:var(--panel);flex:none;align-items:center}
.tabs button{min-height:44px;min-width:44px;padding:0 16px;font-size:15px;border:1px solid var(--line);border-radius:10px;background:none;cursor:pointer}
.tabs button[aria-selected=true]{background:var(--acc);border-color:var(--acc);color:#fff}
.tabs .ttl2{font-size:15px;font-weight:600;margin-left:auto;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
#rv{flex:1;min-height:0;display:flex;flex-direction:column;position:relative}
.rbody{flex:1;min-height:0;display:grid;grid-template-columns:300px minmax(0,1fr) 320px}
.rl{overflow:auto;padding:12px;border-right:1px solid var(--line);background:var(--panel)}
.rl details{margin:0 0 8px}.rl summary{min-height:44px;display:flex;align-items:center;font-size:15px;font-weight:600;cursor:pointer}
.fl2{display:block;width:100%;min-height:44px;text-align:left;padding:8px 12px;margin:0 0 6px;border:1px solid var(--line);border-radius:10px;background:none;cursor:pointer;font-size:15px}
.fl2.on{border-color:var(--acc);background:var(--acc2)}.fl2 small{display:block;font-size:14px;color:var(--mut)}
.rc{display:flex;flex-direction:column;align-items:center;min-width:0;min-height:0;overflow:auto;padding:16px 12px;gap:12px}
.rr{overflow:auto;padding:16px;border-left:1px solid var(--line);background:var(--panel)}
.dev{display:flex;gap:6px;margin:0 0 12px}.dev button{flex:1;min-height:44px;font-size:15px;border:1px solid var(--line);border-radius:10px;background:none;cursor:pointer}
.dev button[aria-pressed=true]{border-color:var(--acc);background:var(--acc2)}
#pick{display:none;min-height:44px;width:100%;font-size:15px;text-align:left;padding:0 12px;border:1px solid var(--line);border-radius:10px;background:var(--panel);cursor:pointer}
.ph{width:min(100%,360px);border:2px solid var(--line);border-radius:28px;background:var(--panel);overflow:hidden;display:flex;flex-direction:column;min-height:460px;flex:none}
.ph.dt{width:min(100%,920px);border-radius:12px;min-height:520px}
.pt{padding:12px 16px;font-size:16px;font-weight:600;border-bottom:1px solid var(--line);background:var(--bg)}
.pb{padding:12px;display:flex;flex-direction:column;gap:10px}
.ph.dt .pb{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));align-items:start}
.pb .wide{grid-column:1/-1}
.wt{font-size:14px;color:var(--mut);margin:0}
.wf{min-height:44px;display:flex;align-items:center;padding:0 12px;border:1px dashed var(--line);border-radius:10px;font-size:14px;color:var(--mut)}
.wl{border:1px solid var(--line);border-radius:10px;padding:10px 12px;font-size:14px;color:var(--mut)}.wl i{display:block;height:12px;margin:8px 0 0;border-radius:6px;background:var(--line)}.wl i:nth-child(3){width:70%}.wl i:nth-child(4){width:45%}
.wb{min-height:56px;display:flex;align-items:center;justify-content:center;text-align:center;padding:8px 12px;border-radius:12px;background:var(--acc2);font-size:14px}
.wb.thanh-tren{border-radius:0;background:var(--bg);border-bottom:1px solid var(--line)}.wb.menu-duoi{background:var(--bg);border-top:1px solid var(--line);order:99}
.wb.anh{min-height:120px;background:repeating-linear-gradient(45deg,var(--acc2),var(--acc2) 10px,var(--bg) 10px,var(--bg) 20px)}
.wbtn{position:relative;display:flex;align-items:center;width:100%;min-height:44px;padding:8px 12px;border:1px solid var(--line);border-radius:10px;background:var(--panel);font-size:15px;text-align:left;cursor:pointer}
.wbtn.pri{background:var(--acc);border-color:var(--acc);color:#fff}.wbtn.hl{outline:3px solid var(--acc);outline-offset:2px}
.num{display:inline-flex;align-items:center;justify-content:center;flex:none;width:26px;height:26px;margin-right:10px;border-radius:13px;background:var(--note);color:var(--noteink);border:1px solid var(--warn);font-size:14px;font-weight:700}
.pimg{display:block;width:100%;height:auto}
.hot{position:absolute;display:flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;border:2px solid var(--acc);border-radius:10px;background:rgba(31,111,235,.12);cursor:pointer}
.imgw{position:relative}
.cap{width:min(100%,360px);padding:12px 14px;border:1px solid var(--line);border-radius:12px;background:var(--panel);font-size:15px;line-height:1.45;flex:none}
.cap.dt{width:min(100%,920px)}
.cap b{font-weight:600}.cap ul{margin:6px 0 0;padding-left:0;list-style:none}.cap li{display:flex;align-items:flex-start;margin:6px 0;font-size:14px}
.rbar{flex:none;display:flex;align-items:center;gap:8px;padding:8px 12px;border-top:1px solid var(--line);background:var(--panel)}
.rbar button{flex:none;min-width:88px;min-height:44px;padding:0 14px;font-size:15px;border:1px solid var(--line);border-radius:10px;background:none;cursor:pointer}
.rbar button:disabled{opacity:.4;cursor:default}
.rbar .mid{flex:1;min-width:0;text-align:center;font-size:14px;line-height:1.3}.rbar .mid b{display:block;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rr h2{font-size:15px;margin:0 0 8px;color:var(--ink)}.rr p,.rr li{font-size:14px}
.rr .cap{display:block;width:auto;border:0;padding:0}
.capm{display:none}
@media (max-width:900px){
 .rbody{grid-template-columns:minmax(0,1fr)}
 .rl{display:none;position:absolute;left:0;right:0;top:0;bottom:0;z-index:5;border:0}.rl.open{display:block}
 .rr{display:none}.capm{display:block}.dev{display:none}#pick{display:block}
 .ph.dt{width:min(100%,360px);border-radius:28px}
 .tabs .ttl2{display:none}
 #team .bar{position:static}#team .app{height:auto}
}
/*/RV*/`;

const RV_HTML = String.raw`<div id="shell">
<div class="tabs" role="tablist"><button type="button" role="tab" id="tabRv" aria-selected="true">Xem duyệt</button><button type="button" role="tab" id="tabTeam" aria-selected="false">Cho đội</button><span class="ttl2" id="ttl2"></span></div>
<div id="rv"><div class="rbody">
<div class="rl" id="rl"><div class="dev" id="dev"><button type="button" id="dvP" aria-pressed="true">Điện thoại</button><button type="button" id="dvD" aria-pressed="false">Máy tính</button></div><div id="rlist"></div></div>
<div class="rc" id="rc"><button type="button" id="pick" aria-expanded="false"></button><div id="stage"></div><div id="capm" class="cap capm"></div></div>
<div class="rr" id="rr"><h2>Bấm gì → thấy gì</h2><div id="cap" class="cap"></div></div>
</div>
<div class="rbar"><button type="button" id="prv">‹ Trước</button><div class="mid" id="mid"></div><button type="button" id="nxt">Sau ›</button></div></div>
<div id="team" hidden>`;

const RV_JS = String.raw`
/* ===== XEM DUYỆT (mặc định): một màn một lúc, bấm nút nhảy sang màn đích, vuốt đổi bước ===== */
const RV={flow:null,idx:0,cur:null,hist:[],dev:'p'};
// Chế độ xem duyệt dành cho CHỦ: giấu mã kỹ thuật (mã luồng L01a, §, #route, AC-n, "· 3 chạm") khỏi mọi chữ hiện ra.
const fx=t=>String(t==null?'':t).replace(/#[A-Za-z0-9_\/<>.-]+/g,'').replace(/§\s*[\w.]+/g,'').replace(/\bAC-?\d+\b/g,'').replace(/\(\s*\)/g,'').replace(/\s{2,}/g,' ').replace(/^[\s·\-–:,]+/,'').replace(/[\s·\-–:,]+$/,'').trim();
const clean=n=>fx(String(n==null?'':n).replace(/^\s*[A-Z]{1,3}\d+[a-z]?\s*[.:·-]\s*/,'').replace(/\s*·\s*\d+\s*chạm.*$/,''));
const $=id=>document.getElementById(id);
const steps=()=>(RV.flow&&RV.flow.steps||[]).filter(by);
function rvWire(s){
 const els=(s.elements||[]);let n=0;
 const blk=(s.khoi||[]).map(b=>'<div class="wb '+esc(String(b.kieu||'').replace(/[^a-z-]/g,''))+(b.rong?' wide':'')+'">'+esc(fx(b.ten||''))+'</div>').join('');
 const nxt=steps()[RV.idx+1];
 const body=els.map(e=>{const k=e.kind||'text',lb=esc(fx(e.label||''));
  if(k==='button'||k==='link'){n++;const hl=RV.flow&&nxt&&e.to===nxt&&RV.cur===steps()[RV.idx]?' hl':'';
   return '<button type="button" class="wbtn'+(e.primary?' pri':'')+hl+'" data-i="'+n+'" data-to="'+esc(e.to||'')+'" data-e="'+esc(e.id||'')+'"><span class="num">'+n+'</span>'+lb+'</button>'}
  if(k==='field')return '<div class="wf">'+lb+'</div>';
  if(k==='list')return '<div class="wl">'+lb+'<i></i><i></i><i></i></div>';
  return '<p class="wt">'+lb+'</p>'}).join('');
 if(ANH_RE.test(s.anhData||'')){
  const clicks=els.filter(e=>(e.kind==='button'||e.kind==='link'));let m=0;const rest=[];
  const hot=clicks.map(e=>{m++;const v=e.vitri;
   if(v&&typeof v.x==='number')return '<button type="button" class="hot" style="left:'+v.x+'%;top:'+v.y+'%;width:'+(v.w||12)+'%;height:'+(v.h||8)+'%" data-i="'+m+'" data-to="'+esc(e.to||'')+'" data-e="'+esc(e.id||'')+'" aria-label="'+esc(fx(e.label||''))+'"><span class="num">'+m+'</span></button>';
   rest.push('<button type="button" class="wbtn'+(e.primary?' pri':'')+'" data-i="'+m+'" data-to="'+esc(e.to||'')+'" data-e="'+esc(e.id||'')+'"><span class="num">'+m+'</span>'+esc(fx(e.label||''))+'</button>');return ''}).join('');
  return '<div class="imgw"><img class="pimg" alt="'+esc('Hình màn '+fx(s.name||''))+'" src="'+s.anhData+'">'+hot+'</div>'+(rest.length?'<div class="pb">'+rest.join('')+'</div>':'');
 }
 return '<div class="pb">'+blk+body+'</div>';
}
function rvCaption(){
 const s=by(RV.cur);if(!s)return '';
 const btns=(s.elements||[]).filter(e=>e.kind==='button'||e.kind==='link');
 let t='';const st=steps();
 if(RV.flow&&RV.cur===st[RV.idx]&&RV.idx<st.length-1){
  const to=by(st[RV.idx+1]);const e=btns.find(x=>x.to===st[RV.idx+1]);const n=e?btns.indexOf(e)+1:0;
  t=e?'Ở màn <b>“'+esc(fx(s.name||''))+'”</b> bấm <b>“'+esc(fx(e.label||''))+'”</b> (số '+n+') → thấy màn <b>“'+esc(fx(to.name||''))+'”</b>'+(to.goal?': '+esc(fx(to.goal)):'')+'.':'Từ <b>“'+esc(fx(s.name||''))+'”</b> sang <b>“'+esc(fx(to.name||''))+'”</b> chưa có nút nối — đội sẽ sửa.';
 }else if(RV.flow&&RV.cur===st[RV.idx]&&st.length){t='Hết luồng. Bạn đang ở <b>“'+esc(fx(s.name||''))+'”</b>'+(s.goal?': '+esc(fx(s.goal)):'')+'.'}
 else t='Bạn đang ở <b>“'+esc(fx(s.name||''))+'”</b>'+(s.goal?': '+esc(fx(s.goal)):'')+'. Bấm nút có số để sang màn khác.';
 const ul=btns.length?'<ul>'+btns.map((e,i)=>'<li><span class="num">'+(i+1)+'</span><span>'+esc(fx(e.label||''))+(e.to&&by(e.to)?' → <b>'+esc(fx(by(e.to).name||''))+'</b>':' <span class="mut">(làm tại chỗ)</span>')+'</span></li>').join('')+'</ul>':'';
 return '<p style="margin:0">'+t+'</p>'+ul;
}
function rvList(){
 const g={};(M.flows||[]).forEach(f=>{const k=f.nhom||'Các luồng';(g[k]=g[k]||[]).push(f)});
 const curG=RV.flow&&(RV.flow.nhom||'Các luồng');
 let h='<button type="button" class="fl2'+(RV.flow?'':' on')+'" data-f="-1">Xem tự do từ màn đầu</button>';
 Object.keys(g).forEach((k,i)=>{h+='<details'+((curG?k===curG:i===0)?' open':'')+'><summary>'+esc(k)+' ('+g[k].length+')</summary>'+g[k].map(f=>'<button type="button" class="fl2'+(RV.flow===f?' on':'')+'" data-f="'+M.flows.indexOf(f)+'">'+esc(clean(f.name||f.id))+'<small>'+(f.steps||[]).length+' màn</small></button>').join('')+'</details>'});
 $('rlist').innerHTML=h;
 $('rlist').querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{const i=+b.dataset.f;RV.flow=i<0?null:M.flows[i];RV.idx=0;RV.hist=[];RV.cur=RV.flow?steps()[0]:(M.start||(S()[0]||{}).id);$('rl').classList.remove('open');$('pick').setAttribute('aria-expanded','false');rv()});
}
function rv(){
 if(!by(RV.cur))RV.cur=(RV.flow?steps()[0]:null)||M.start||(S()[0]||{}).id;
 const s=by(RV.cur);const st=steps();
 $('ttl2').textContent=clean(M.title||'');
 $('pick').textContent=(RV.flow?clean(RV.flow.name||RV.flow.id):'Xem tự do')+'  ▾';
 const dt=RV.dev==='d'&&innerWidth>900;
 $('stage').style.width='100%';$('stage').style.display='flex';$('stage').style.justifyContent='center';
 $('stage').innerHTML=s?'<div class="ph'+(dt?' dt':'')+'" id="ph"><div class="pt">'+esc(fx(s.name||''))+'</div>'+rvWire(s)+'</div>':'<p class="mut">Chưa có màn nào.</p>';
 const cap=rvCaption();$('cap').innerHTML=cap;$('capm').innerHTML=cap;
 $('mid').innerHTML='<b>'+esc(RV.flow?clean(RV.flow.name||RV.flow.id):'Xem tự do')+'</b>'+(RV.flow?'bước '+(RV.idx+1)+'/'+st.length:'bấm nút có số để đi tiếp');
 $('prv').disabled=RV.flow?(RV.cur===st[RV.idx]&&RV.idx===0):!RV.hist.length;$('nxt').disabled=RV.flow?RV.idx>=st.length-1:true;
 $('dvP').setAttribute('aria-pressed',!dt);$('dvD').setAttribute('aria-pressed',dt);
 $('stage').querySelectorAll('[data-to]').forEach(b=>b.onclick=()=>{const to=b.dataset.to;if(!to||!by(to))return;rvGo(to)});
 rvList();
}
function rvGo(to){
 const st=steps();
 if(RV.flow&&to===st[RV.idx+1]&&RV.cur===st[RV.idx])RV.idx++;else RV.hist.push(RV.cur);
 RV.cur=to;rv();$('rc').scrollTop=0;
}
function rvNext(){const st=steps();if(RV.flow&&RV.idx<st.length-1){RV.idx++;RV.cur=st[RV.idx];RV.hist=[];rv();$('rc').scrollTop=0}}
function rvPrev(){const st=steps();
 if(RV.flow){if(RV.cur!==st[RV.idx]){RV.cur=st[RV.idx]}else if(RV.idx>0){RV.idx--;RV.cur=st[RV.idx]}else return}
 else{if(!RV.hist.length)return;RV.cur=RV.hist.pop()}
 rv();$('rc').scrollTop=0}
$('nxt').onclick=rvNext;$('prv').onclick=rvPrev;
$('dvP').onclick=()=>{RV.dev='p';rv()};$('dvD').onclick=()=>{RV.dev='d';rv()};
$('pick').onclick=()=>{const o=$('rl').classList.toggle('open');$('pick').setAttribute('aria-expanded',o)};
let tx=null,ty=null;
$('rc').addEventListener('touchstart',e=>{const t=e.changedTouches[0];tx=t.clientX;ty=t.clientY},{passive:true});
$('rc').addEventListener('touchend',e=>{if(tx==null)return;const t=e.changedTouches[0],dx=t.clientX-tx,dy=t.clientY-ty;tx=null;if(Math.abs(dx)>60&&Math.abs(dx)>1.5*Math.abs(dy)){if(dx<0)rvNext();else rvPrev()}},{passive:true});
addEventListener('keydown',e=>{if($('rv').hidden||/INPUT|TEXTAREA|SELECT/.test((e.target||{}).tagName||''))return;if(e.key==='ArrowRight')rvNext();else if(e.key==='ArrowLeft')rvPrev()});
let built=false;
function tab(team){$('rv').hidden=team;$('team').hidden=!team;$('tabRv').setAttribute('aria-selected',!team);$('tabTeam').setAttribute('aria-selected',team);
 if(team){if(!built){built=true;build()}else draw()}else rv()}
$('tabRv').onclick=()=>tab(false);$('tabTeam').onclick=()=>tab(true);
RV.flow=(M.flows||[]).find(f=>(f.steps||[]).filter(by).length)||null;
if(RV.flow){RV.cur=(RV.flow.steps||[]).filter(by)[0]}else RV.cur=M.start||(S()[0]||{}).id;
addEventListener('resize',()=>{if(!$('rv').hidden)rv();else if(built)draw()});
rv();
`;

const RV_KIEM = String.raw`(function(){setTimeout(function(){var o={w:innerWidth,sw:Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)};var minF=99,minT=999,nT=0;var vis=function(e){var r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden'};document.querySelectorAll('#rv *').forEach(function(e){if(!vis(e))return;var own=[].some.call(e.childNodes,function(n){return n.nodeType===3&&n.textContent.trim()});if(own){var f=parseFloat(getComputedStyle(e).fontSize);if(f<minF)minF=f}if(e.matches('button,a,summary')){nT++;var r=e.getBoundingClientRect();minT=Math.min(minT,Math.min(r.width,r.height))}});o.minFont=minF;o.minTouch=minT;o.nTouch=nT;o.nScreen=document.querySelectorAll('#ph').length;var p=document.createElement('pre');p.id='kiem';p.style.display='none';p.textContent=JSON.stringify(o);document.body.appendChild(p)},300)})();`;

function render(model, opts = {}) {
  const title = String(model.title || 'Bản đồ luồng').replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
  const data = JSON.stringify(model).replace(/</g, '\\u003c');
  // Trang dùng CHÍNH hàm check/layout của file này (chép nguyên mã) — sửa trên trang thì máy kiểm lại y như CLI.
  const lib = `const NEED_STATES=${JSON.stringify(NEED_STATES)};\nconst ANH_RE=${ANH_RE.toString()};\n${check.toString()}\n${layout.toString()}`.replace(/<\/script/gi, '<\\/script');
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
.scr img.th{display:block;width:100%;height:auto;max-height:180px;object-fit:cover;object-position:top;border:1px solid var(--line);border-radius:8px;margin:0 0 8px}
.d img.big{display:block;width:100%;height:auto;border:1px solid var(--line);border-radius:8px;margin:0 0 8px}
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
@media (max-width:900px){.app{grid-template-columns:minmax(0,1fr);height:auto}aside{border:0;border-bottom:1px solid var(--line)}main{height:80vh;min-width:0}}
${RV_CSS}
#team{flex:1;min-height:0;overflow:auto}@media (min-width:901px){#team .app{height:100%;min-height:0}}[hidden]{display:none!important}
</style></head><body>
${RV_HTML}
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
</div></div>
<script>
${lib}
const ORIG=${data};
const KEY='flow-map:'+(ORIG.title||'')+':v1';
let M;try{M=JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){M=null}
if(!M)M=JSON.parse(JSON.stringify(ORIG));M.comments=M.comments||[];(M.screens||[]).forEach(s=>{const o=(ORIG.screens||[]).find(x=>x&&s&&x.id===s.id);if(s&&o&&o.anhData)s.anhData=o.anhData});
const W=220,GX=90,GY=40,cv=document.getElementById('cv'),ar=document.getElementById('ar');
const esc=t=>String(t==null?'':t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let cur=null,selEl=null,hist=[],flow=null,edit=false,dirty=false;
const S=()=>(M.screens||[]).filter(s=>s&&s.id),by=id=>S().find(s=>s.id===id);
const cOf=(sid,eid)=>M.comments.filter(c=>c.target===(eid?sid+'/'+eid:sid));
function persist(){dirty=true;try{localStorage.setItem(KEY,JSON.stringify(M,(k,v)=>k==='anhData'?undefined:v))}catch(e){}}
function uid(p,used){let i=1;while(used.has(p+i))i++;return p+i}
function build(){
 const res=check(M),pos=layout(M,res.start);cv.querySelectorAll('.scr').forEach(n=>n.remove());
 S().forEach(s=>{const el=document.createElement('div');el.className='scr';el.id='s-'+s.id;el.tabIndex=0;
  const nc=M.comments.filter(c=>!c.done&&(c.target===s.id||c.target.indexOf(s.id+'/')===0)).length;
  el.innerHTML=(nc?'<span class="pin" title="góp ý chưa xử lý">'+nc+'</span>':'')+(ANH_RE.test(s.anhData||'')?'<img class="th" alt="" src="'+s.anhData+'">':'')+'<h3>'+esc(s.name||s.id)+'</h3><p class="g">'+esc(s.goal||'')+'</p>'+(s.elements||[]).map(e=>{const k=e.kind||'text',dot=cOf(s.id,e.id).some(c=>!c.done)?'<span class="dot"></span>':'',sel=(cur===s.id&&selEl===e.id)?' sel':'';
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
  d.innerHTML='<h1>'+esc(s.name||s.id)+'</h1>'+(ANH_RE.test(s.anhData||'')?'<img class="big" alt="'+esc('Ảnh màn '+(s.name||s.id))+'" src="'+s.anhData+'">':'')+'<p>'+esc(s.goal||'')+'</p>'+tags('Vai',s.roles)+tags('Nghiệp vụ',s.nv)+tags('AC',s.ac)+tags('Trạng thái đã khai',s.states)+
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
document.getElementById('save').onclick=()=>{const blob=new Blob([JSON.stringify(M,(k,v)=>k==='anhData'?undefined:v,1)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=((M.title||'flows').replace(/[^\\p{L}\\p{N}]+/gu,'-').replace(/^-|-$/g,'')||'flows')+'.flows.json';a.click();dirty=false};
document.getElementById('reset').onclick=()=>{if(!confirm('Bỏ mọi thay đổi chưa lưu ra file và quay về bản gốc?'))return;try{localStorage.removeItem(KEY)}catch(e){}M=JSON.parse(JSON.stringify(ORIG));M.comments=M.comments||[];flow=null;cur=null;selEl=null;hist=[];dirty=false;build();document.getElementById('det').innerHTML='<p class="mut">Đã quay về bản gốc.</p>'};
addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
${RV_JS}
${opts.kiem ? RV_KIEM : ''}
</script></body></html>
`;
}


// Chrome/Chromium cho ca đo thật (tuỳ chọn): AI_SIMPLE_CHROME, vài đường dẫn thường gặp. Không thấy → null (bỏ ca đo, không FAIL).
function timChrome() {
  const c = [process.env.AI_SIMPLE_CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'].filter(Boolean);
  return c.find((p) => { try { return fs.existsSync(p); } catch { return false; } }) || null;
}
// Đo trang trong khung iframe ĐÚNG bề rộng W (cửa sổ headless hẹp nhất ~500px nên không đo 375 trực tiếp được); `script` chạy sau khi trang nạp, gọi done(obj).
function chromeRun(chrome, dir, html, W, script) {
  const { spawnSync } = require('child_process');
  const wrap = '<!doctype html><meta charset="utf-8"><iframe id="f" style="width:' + W + 'px;height:900px;border:0"></iframe><script>var f=document.getElementById("f");f.srcdoc=' + JSON.stringify(html).replace(/</g, '\\u003c') +
    ';function done(o){var p=document.createElement("pre");p.id="out";p.textContent=JSON.stringify(o);document.body.appendChild(p)}setTimeout(function(){try{' + script + '}catch(e){done({err:String(e)})}},1500)</script>';
  const file = path.join(dir, 'w' + W + '.html'); fs.writeFileSync(file, wrap);
  const r = spawnSync(chrome, ['--headless=new', '--disable-gpu', '--no-first-run', '--hide-scrollbars', '--window-size=1500,1000', '--virtual-time-budget=8000', '--dump-dom', 'file://' + file], { encoding: 'utf8', timeout: 90000 });
  const m = /<pre id="out">([\s\S]*?)<\/pre>/.exec(r.stdout || '');
  try { return m ? JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')) : null; } catch { return null; }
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
  const dead = JSON.parse(JSON.stringify(good)); dead.screens[0].elements.push({ id: 'd', label: 'Chết', kind: 'button' }, { id: 'e', label: 'Lưu', kind: 'button', tai_cho: true }, { id: 'f', label: 'Ghi chú', kind: 'text' });
  const dw = check(dead).warns.filter((w) => /chưa đi đâu/.test(w));
  ok('nút không có "to" → cảnh báo "chưa đi đâu"; nút "tai_cho" và phần tử không phải nút/liên kết thì không (chống oan)', dw.length === 1 && /"Chết"/.test(dw[0]));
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
  const os = require('os'); const td = fs.mkdtempSync(path.join(os.tmpdir(), 'flowanh-'));
  fs.writeFileSync(path.join(td, 'a.png'), Buffer.from('89504e470d0a1a0a', 'hex'));
  const wi = JSON.parse(JSON.stringify(good)); wi.screens[0].anh = 'a.png'; wi.screens[1].anh = 'khong-co.png';
  const ni = nhungAnh(wi, td);
  ok('ảnh màn có thật → nhúng data URI; ảnh thiếu → nhắc, không throw', ANH_RE.test(wi.screens[0].anhData || '') && !wi.screens[1].anhData && ni.some((x) => /không thấy ảnh "khong-co.png"/.test(x)));
  const pi = render(wi);
  ok('trang có ảnh vẫn tự chứa (ảnh là data:, không đường dẫn ngoài)', pi.includes('data:image/png;base64,') && !/src="a\.png"/.test(pi) && !/<(script|link)[^>]+(src|href)=["']https?:/i.test(pi));
  const ev = JSON.parse(JSON.stringify(good)); ev.screens[0].anhData = 'javascript:alert(1)'; const pe = render(ev);
  ok('anhData không phải data:image → trang không dùng (ANH_RE chặn)', /ANH_RE\.test\(s\.anhData/.test(pe));
  fs.rmSync(td, { recursive: true, force: true });
  // ── v1.40.0 — chế độ XEM DUYỆT cho chủ: tĩnh (luôn chạy) + đo thật bằng Chrome headless (chạy khi máy có Chrome/Chromium)
  const pr = render(good);
  ok('trang mặc định là "Xem duyệt"; "Cho đội" là tab thứ hai, chưa mở', /<button[^>]*id="tabRv"[^>]*aria-selected="true"/.test(pr) && /<button[^>]*id="tabTeam"[^>]*aria-selected="false"/.test(pr) && /<div id="team" hidden>/.test(pr));
  const rvCss = (pr.match(/\/\*RV\*\/([\s\S]*?)\/\*\/RV\*\//) || [])[1] || '';
  const fsz = [...rvCss.matchAll(/font-size:(\d+(?:\.\d+)?)px/g)].map((m) => +m[1]);
  ok(`chữ ở chế độ xem duyệt ≥ 14px (${fsz.length} khai báo, nhỏ nhất ${Math.min(...fsz)}px)`, fsz.length > 10 && Math.min(...fsz) >= 14);
  ok('vùng chạm ≥ 44px: tab, nút luồng, nút trên màn, thanh Trước/Sau đều khai min-height:44px', ['.tabs button', '.fl2', '.wbtn', '.rbar button', '.dev button', '#pick', '.hot'].every((k) => new RegExp(k.replace(/[.#]/g, '\\$&') + '\\{[^}]*min-height:44px').test(rvCss)));
  ok('thanh công cụ "Cho đội" không đè nội dung ở màn hẹp (position:static ≤ 900px)', /max-width:900px\)\{[\s\S]*#team \.bar\{position:static\}/.test(rvCss));
  ok('mã kỹ thuật bị giấu khỏi chữ xem duyệt (mã luồng, §, #route, AC-n, "· n chạm")', (() => { const m = /const fx=([^\n]*)\n/.exec(pr), c = /const clean=([^\n]*)\n/.exec(pr); if (!m || !c) return false; const FX = eval('(' + m[1].replace(/;$/, '') + ')'); const CL = eval('(function(){const fx=' + m[1].replace(/;$/, '') + ';return ' + c[1].replace(/;$/, '') + '})()'); return CL('L01a. Mở app khi có phiên · 3 chạm (>2)') === 'Mở app khi có phiên' && FX('Cần tôi #can-toi §2 AC-3 (403)') === 'Cần tôi (403)' && FX('Nút Lưu') === 'Nút Lưu'; })());
  const chrome = timChrome();
  if (!chrome) console.log('INFO flow-map: không thấy Chrome/Chromium (đặt AI_SIMPLE_CHROME=<đường dẫn>) → bỏ ca đo thật ở 375/1440; ca tĩnh ở trên vẫn chạy');
  else {
    const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
    const el = (id, label, to, x = {}) => Object.assign({ id, label, kind: 'button', to }, x);
    const mm = { title: 'Mẫu đo', start: 'a', screens: [
      { id: 'a', name: 'Trang chủ', goal: 'xem việc hôm nay', khoi: [{ kieu: 'thanh-tren', ten: 'Logo · Tìm kiếm' }, { kieu: 'the', ten: 'Việc hôm nay: 3 việc cần làm, hạn chót chiều nay' }, { kieu: 'menu-duoi', ten: 'Trang chủ · Việc · Hộp thư · Tôi' }],
        elements: [{ id: 't', label: 'Chào buổi sáng, anh Long — đây là danh sách việc của anh hôm nay, rất dài để thử xuống dòng trên màn hẹp', kind: 'text' }, el('b1', 'Xem việc đầu tiên', 'b', { primary: true }), el('b2', 'Mở hộp thư', 'c'), el('b3', 'Lưu nháp', undefined, { tai_cho: true }), { id: 'f', label: 'Tìm việc', kind: 'field' }, { id: 'l', label: 'Danh sách việc', kind: 'list' }] },
      { id: 'b', name: 'Chi tiết việc #can-toi', goal: 'xem và xử lý một việc', anhData: PNG, elements: [el('b4', 'Xong việc', 'a', { primary: true, vitri: { x: 10, y: 60, w: 40, h: 12 } }), el('b5', 'Hỏi lại', 'c')] },
      { id: 'c', name: 'Hộp thư', goal: 'đọc thư mới', elements: [el('b6', 'Về trang chủ', 'a', { primary: true })] }],
      flows: [{ id: 'L01a', name: 'L01a. Làm xong một việc · 2 chạm', nhom: 'Chủ', steps: ['a', 'b', 'a'] }, { id: 'L02', name: 'Đọc thư', nhom: 'Chủ', steps: ['a', 'c'] }] };
    ok('mẫu đo hợp lệ cho máy kiểm (không lỗi cứng)', check(mm).errors.length === 0);
    const html = render(mm, { kiem: true });
    const tmpd = fs.mkdtempSync(path.join(require('os').tmpdir(), 'fm-chrome-'));
    try {
      for (const W of [375, 1440]) {
        const r = chromeRun(chrome, tmpd, html, W, `
          var d=f.contentDocument,R={};function q(x){return d.querySelector(x)}function T(x){var e=q(x);return e?e.textContent.replace(/\\s+/g,' ').trim():null}
          R.kiem=JSON.parse(T('#kiem')||'null');R.mid0=T('#mid');R.title0=T('.pt');R.hl=!!q('.wbtn.hl');
          setTimeout(function(){var b=q('.wbtn.hl');if(b)b.click();setTimeout(function(){R.mid1=T('#mid');R.title1=T('.pt');R.img=!!q('.pimg');R.hot=!!q('.hot');
            var el=q('#rc'),mk=function(t,x){return new f.contentWindow.TouchEvent(t,{changedTouches:[new f.contentWindow.Touch({identifier:1,target:el,clientX:x,clientY:300})],bubbles:true})};
            el.dispatchEvent(mk('touchstart',300));el.dispatchEvent(mk('touchend',100));
            setTimeout(function(){R.mid2=T('#mid');el.dispatchEvent(mk('touchstart',100));el.dispatchEvent(mk('touchend',300));
              setTimeout(function(){R.mid3=T('#mid');q('#tabTeam').click();setTimeout(function(){var bar=q('#team .bar'),cv=q('#cv');R.teamShown=!q('#team').hidden;R.barBottom=bar?bar.getBoundingClientRect().bottom:null;R.cvTop=cv?cv.getBoundingClientRect().top:null;R.sw2=Math.max(d.documentElement.scrollWidth,d.body.scrollWidth);var as=q('#team aside');R.asideCut=as?as.scrollHeight-as.clientHeight:0;done(R)},500)},300)},300)},300)},300);`);
        const k = r && r.kiem;
        ok(`${W}px: đo được trang (Chrome headless)`, !!k && k.w === W);
        if (!k) continue;
        ok(`${W}px: không tràn ngang (rộng nội dung ${k.sw} ≤ khung ${k.w})`, k.sw <= k.w);
        ok(`${W}px: chữ nhỏ nhất ${k.minFont}px ≥ 14px`, k.minFont >= 14);
        ok(`${W}px: vùng chạm nhỏ nhất ${Math.round(k.minTouch)}px ≥ 44px (${k.nTouch} nút)`, k.minTouch >= 43.5);
        ok(`${W}px: mỗi lúc MỘT khung màn, đầu tiên là luồng "Làm xong một việc" (mã luồng/số chạm bị giấu) bước 1/3`, k.nScreen === 1 && /Làm xong một việc/.test(r.mid0) && !/L01a|chạm/.test(r.mid0) && /bước 1\/3/.test(r.mid0) && r.title0 === 'Trang chủ' && r.hl);
        ok(`${W}px: bấm nút trên màn → nhảy sang màn đích, thanh dưới sang bước 2/3; màn có hình + nút có vòng số đúng chỗ`, r.title1 === 'Chi tiết việc' && /bước 2\/3/.test(r.mid1) && r.img && r.hot);
        ok(`${W}px: vuốt trái → bước sau (3/3), vuốt phải → bước trước (2/3)`, /bước 3\/3/.test(r.mid2) && /bước 2\/3/.test(r.mid3));
        ok(`${W}px: tab "Cho đội" mở được; thanh công cụ không đè nội dung (đáy thanh ${Math.round(r.barBottom)} ≤ đỉnh sơ đồ ${Math.round(r.cvTop)}, cột chữ bên trái không bị cắt); không tràn ngang`, r.teamShown && r.barBottom <= r.cvTop + 1 && r.sw2 <= W && r.asideCut <= 1);
      }
    } finally { fs.rmSync(tmpd, { recursive: true, force: true }); }
  }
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
  for (const n of nhungAnh(model, path.dirname(path.resolve(inp)))) res.warns.push(n);
  fs.writeFileSync(out, render(model));
  console.log(`đã dựng ${out} · ${(model.screens || []).length} màn · ${(model.flows || []).length} luồng · ${res.errors.length} lỗi · ${res.warns.length} cảnh báo`);
  for (const e of res.errors) console.log('  LỖI: ' + e);
  for (const w of res.warns) console.log('  NHẮC: ' + w);
  process.exit(res.errors.length ? 1 : 0);
}

module.exports = { check, layout, render, main, nhungAnh, timChrome, chromeRun };
if (require.main === module) main(process.argv.slice(2));
