#!/usr/bin/env node
/**
 * feature — hồ sơ một tính năng: đường đi qua các trạm nằm ở MỘT chỗ, và vòng hội tụ "còn thiếu gì" (v1.29.0).
 *
 * Vì sao: sản phẩm từng bước của một tính năng (bản giao việc, ba-spec, file luồng, design-spec, thiết kế kỹ thuật,
 * danh sách việc, kết quả nghiệm thu) nằm rải rác, nên không ai trả lời nhanh được "tính năng này đã qua trạm nào,
 * còn thiếu gì". Ý tưởng hồ sơ-theo-tính-năng và vòng hội tụ lấy từ github/spec-kit (NOTICE `SK-*`), viết lại theo
 * luật của ta: hồ sơ chỉ TRỎ tới spec đang sống trong app-map, không chép (hai nơi giữ một sự thật là hai nơi lệch).
 *
 * Hồ sơ: docs/features/<NNN-ten>/
 *   README.md        tên, mã việc (dùng chung với `ai-simple team`), khối "Liên kết" trỏ tới từng sản phẩm
 *   01-giao-viec.md  bản giao việc (owner-proxy)
 *   02-ban-xin-duyet.html  bản xin duyệt giao diện, MỘT file HTML tự chứa (v1.40.0; khuôn
 *                    skills/ui-design-logic/assets/ban-xin-duyet.html, luật references/15). Tên cũ 02-*.html vẫn nhận.
 *   02b-tham-dinh.md phiếu thẩm định bản (vai KHÁC người làm bản): dòng "Kết luận: ĐẠT|CHƯA ĐẠT". Tên cũ 02b-*.md vẫn nhận.
 *   02c-chu-duyet.md chủ duyệt bản: dòng "Kết luận: DUYỆT|CHƯA DUYỆT" — trạm dừng trước khi dựng code giao diện.
 *   05-viec.md       danh sách việc
 *   06-nghiem-thu.md kết luận của verifier (dòng "Kết luận: ĐẠT" hoặc "Kết luận: CHƯA ĐẠT")
 *   00-lenh-va-quyet-dinh.md  SINH TỰ ĐỘNG mỗi lần `feature status` (v1.31.0): lệnh của chủ (docs/team/lenh.jsonl) và quyết
 *                    định (docs/team/quyet-dinh.md) gắn tính năng này — đừng sửa tay, sửa ở nguồn
 *   con-thieu.md     vòng hội tụ: mỗi dòng một việc còn thiếu do verifier ghi — `- [ ] <việc> | tiêu chí: … | vai: … | nguồn: …`
 *
 * Dùng:  ai-simple feature new "<tên>"      tạo hồ sơ mới (mã tăng dần)
 *        ai-simple feature status [mã]       từng trạm có chưa, còn thiếu bao nhiêu việc, đã hội tụ chưa
 *        ai-simple feature kiem-ban <file.html>  máy kiểm bản xin duyệt theo khuôn (exit 1 khi thiếu phần)
 *        node lib/feature.js --self-test
 */
'use strict';
const fs = require('fs');
const path = require('path');

const DIR = path.join('docs', 'features');
// Trạm theo dây chuyền. `link` = đọc từ khối Liên kết của README; `file` = file trong chính hồ sơ.
const STEPS = [
  { key: 'giao-viec', name: 'Bản giao việc', role: 'owner-proxy', file: '01-giao-viec.md' },
  { key: 'ba-spec', name: 'ba-spec', role: 'ba-expert', link: true },
  { key: 'luong', name: 'Luồng bấm được', role: 'prototype-planner', link: true, optional: true },
  { key: 'design-spec', name: 'design-spec', role: 'ui-expert', link: true, optional: true },
  { key: 'ban-xin-duyet', name: 'Bản xin duyệt', role: 'prototype-planner', glob: /^02(-[^.]*)?\.html$/, ui: true },
  { key: 'tham-dinh', name: 'Thẩm định bản', role: 'owner-proxy/verifier', glob: /^02b(-[^.]*)?\.md$/, ui: true, verdict: true },
  { key: 'chu-duyet', name: 'Chủ duyệt bản', role: 'chủ (PM ghi)', glob: /^02c(-[^.]*)?\.md$/, ui: true, verdict: true },
  { key: 'thiet-ke', name: 'Thiết kế kỹ thuật', role: 'srd-expert', link: true, optional: true },
  { key: 'viec', name: 'Danh sách việc', role: 'agent chính', file: '05-viec.md' },
  { key: 'nghiem-thu', name: 'Nghiệm thu', role: 'verifier', file: '06-nghiem-thu.md' },
];

function slug(s) {
  return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'tinh-nang';
}

function list(root) {
  const d = path.join(root, DIR);
  if (!fs.existsSync(d)) return [];
  return fs.readdirSync(d).filter((x) => /^\d{3}-/.test(x) && fs.statSync(path.join(d, x)).isDirectory()).sort();
}

function create(root, title, today) {
  if (!title || !String(title).trim()) return { code: 2, out: 'cần tên tính năng: ai-simple feature new "<tên>"' };
  const nums = list(root).map((x) => parseInt(x, 10));
  const n = String((nums.length ? Math.max(...nums) : 0) + 1).padStart(3, '0');
  const id = `${n}-${slug(title)}`; const dir = path.join(root, DIR, id);
  fs.mkdirSync(dir, { recursive: true });
  const task = `F-${n}`;
  fs.writeFileSync(path.join(dir, 'README.md'), `# ${String(title).trim()}

- Mã việc: ${task} (dùng chung với \`ai-simple team log --task ${task}\`)
- Mở ngày: ${today}
- Giao diện: có <!-- có = phải qua bản xin duyệt + thẩm định + chủ duyệt trước khi dựng code (ui-design-logic/references/15); không = việc không đổi màn hay luồng -->

## Liên kết
<!-- Trỏ tới sản phẩm đang sống ở chỗ chính của nó — KHÔNG chép nội dung vào đây. Chưa có thì để trống sau dấu hai chấm. -->
- ba-spec:
- luong:
- design-spec:
- thiet-ke:

## Ghi chú
`);
  fs.writeFileSync(path.join(dir, '01-giao-viec.md'), '# Bản giao việc\n\n<!-- owner-proxy dán bản giao việc (mục tiêu, phạm vi, điều đã chốt, câu hỏi) vào đây -->\n');
  fs.writeFileSync(path.join(dir, '05-viec.md'), '# Danh sách việc\n\n<!-- mỗi dòng: - [ ] <việc> | vai: <vai> | AC: <AC> -->\n');
  fs.writeFileSync(path.join(dir, 'con-thieu.md'), '# Còn thiếu (vòng hội tụ)\n\n<!-- verifier ghi mỗi điểm chưa đạt một dòng: - [ ] <việc> | tiêu chí: <…> | vai: <vai> | nguồn: <AC hoặc file:dòng>. Xong thì đổi thành - [x]. -->\n');
  return { code: 0, out: `đã tạo ${path.join(DIR, id)} · mã việc ${task}`, id, task };
}

function readLinks(readme) {
  const out = {};
  for (const line of readme.split(/\r?\n/)) { const m = line.match(/^- (ba-spec|luong|design-spec|thiet-ke):\s*(.*)$/); if (m) out[m[1]] = m[2].trim(); }
  return out;
}
// File khung = chỉ có tiêu đề đầu (#) và chú thích. Bỏ đúng dòng tiêu đề ĐẦU TIÊN, giữ các tiêu đề khác (vd "## Kết luận: ĐẠT").
const placeholder = (t) => !t.replace(/<!--[\s\S]*?-->/g, '').replace(/^\s*# [^\n]*\n?/, '').trim();

function writeLenhQd(root, dir, task) {
  const res = { lenh: 0, hieuLuc: 0, daThay: 0, lat: 0 };
  if (!task) return res;
  let team; try { team = require(path.join(__dirname, 'team.js')); } catch { return res; }
  const lenh = [];
  const lp = team.lenhPath(root);
  if (fs.existsSync(lp)) for (const l of fs.readFileSync(lp, 'utf8').split(/\r?\n/)) { if (!l.trim()) continue; try { const r = JSON.parse(l); if (r.tinh_nang === task) lenh.push(r); } catch { /* */ } }
  const qs = team.readQD(root).filter((q) => q.tinh_nang === task);
  Object.assign(res, { lenh: lenh.length, hieuLuc: qs.filter((q) => q.hieuLuc).length, daThay: qs.filter((q) => !q.hieuLuc).length, lat: lenh.filter((r) => r.lat).length });
  if (!lenh.length && !qs.length) return res;
  const body = [`# Lệnh và quyết định — ${task}`, '', '<!-- SINH TỰ ĐỘNG bởi `ai-simple feature status` từ docs/team/lenh.jsonl + docs/team/quyet-dinh.md. Đừng sửa tay. -->', '',
    '## Quyết định', ...(qs.length ? qs.map((q) => `- ${q.hieuLuc ? '' : '~~'}[${q.id}] ${q.text}${q.hieuLuc ? '' : '~~ (đã thay)'} · ${q.ngay || '?'}${q.thay_the ? ' · thay ' + q.thay_the : ''}`) : ['- (chưa có)']), '',
    '## Lệnh của chủ', ...(lenh.length ? lenh.map((r) => `- ${String(r.ts).slice(0, 16).replace('T', ' ')} ${String(r.text).replace(/\s+/g, ' ')}${r.lat ? ` — có thể lật ${r.lat}` : ''}`) : ['- (chưa có)']), ''].join('\n');
  const p = path.join(dir, '00-lenh-va-quyet-dinh.md');
  if (!fs.existsSync(p) || fs.readFileSync(p, 'utf8') !== body) fs.writeFileSync(p, body);
  return res;
}

// ── v1.40.0 — BẢN XIN DUYỆT (ui-design-logic/references/15). Máy kiểm phần đo được; phần còn lại là việc người thẩm định.
// Chỉ kiểm cấu trúc khi file theo khuôn mới (có data-ban-xin-duyet) — bản khuôn cũ báo INFO, không FAIL (chống-oan).
const SOT_LAI = [ // chữ sót lại / mã kỹ thuật không được lọt vào bản gửi chủ (ý TS-copy + G11)
  [/lorem ipsum/i, 'lorem ipsum'], [/\bTODO\b/, 'TODO'], [/\bundefined\b/, 'undefined'], [/\bNaN\b/, 'NaN'],
  [/\[object Object\]/, '[object Object]'], [/\[TH[ỬU][^\]]*\]/i, 'nhãn thử [THỬ…]'], [/\{\{[^}]*\}\}/, 'biến chưa thay {{…}}'],
  [/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/i, 'mã uuid'], [/Chắc chắn rồi|Hy vọng điều này giúp/i, 'câu thừa của máy'],
  [/TÊN TÍNH NĂNG|TÊN MỤC|TÊN NÚT|TÊN VIỆC|TÊN MÀN MẶC ĐỊNH|TÊN LOẠI NGƯỜI DÙNG|CÂU HỎI\?/, 'chữ giữ chỗ của khuôn chưa thay'],
];
function kiemBan(html) {
  const loi = []; const nhac = [];
  if (!/data-ban-xin-duyet/.test(html)) return { khuon: false, loi, nhac: ['bản không theo khuôn v1.40 (thiếu data-ban-xin-duyet) — máy không kiểm cấu trúc, người thẩm định soát bằng mắt theo references/15 §3'] };
  const body = html.replace(/<!--[\s\S]*?-->/g, '');
  if (!/<meta[^>]+name=["']viewport["']/i.test(body)) loi.push('thiếu <meta name="viewport"> — điện thoại sẽ thu nhỏ cả trang, không đọc được');
  const ngoai = [];
  for (const m of body.matchAll(/<(img|script|iframe|source|video|audio)\b[^>]*\bsrc=["']([^"']*)["']/gi)) if (!/^data:/i.test(m[2])) ngoai.push(m[2].slice(0, 60));
  for (const m of body.matchAll(/<link\b[^>]*\bhref=["']([^"']*)["']/gi)) if (!/^data:/i.test(m[1])) ngoai.push(m[1].slice(0, 60));
  for (const m of body.matchAll(/url\(\s*["']?(https?:|\/\/)[^)]*\)/gi)) ngoai.push(m[0].slice(0, 60));
  if (ngoai.length) loi.push(`không tự chứa: ${ngoai.length} tài nguyên ngoài (vd ${ngoai[0]}) — nhúng ảnh dạng data:image/…;base64`);
  if (!/data-tom-tat/.test(body)) loi.push('thiếu bảng tóm tắt đầu trang (data-tom-tat)');
  const cq = body.match(/<[^>]*data-can-quyet[^>]*>([\s\S]*?)<\/section>/i);
  if (!cq) loi.push('thiếu mục "Điều cần anh quyết" (data-can-quyet)');
  else { const n = (cq[1].match(/<li\b/gi) || []).length; if (n > 3) loi.push(`"Điều cần anh quyết" có ${n} câu — tối đa 3`); if (n === 0 && !/Không có điều cần quyết/i.test(cq[1])) nhac.push('"Điều cần anh quyết" trống — ghi "Không có điều cần quyết." cho rõ'); }
  // Chia theo loại người dùng: đoạn từ một data-loai tới data-loai kế (hoặc phụ lục / hết trang).
  const mo = [...body.matchAll(/<section\b[^>]*data-loai=["']([^"']*)["'][^>]*>/gi)];
  if (!mo.length) loi.push('không có loại người dùng nào (section data-loai)');
  const het = (() => { const i = body.search(/data-phu-luc/); return i < 0 ? body.length : i; })();
  const loai = mo.map((m, i) => ({ ten: m[1], doan: body.slice(m.index, i + 1 < mo.length ? mo[i + 1].index : het) }));
  let soLuong = 0; let maxClick = 0;
  for (const l of loai) {
    for (const [phan, ten] of [['man-chinh', 'màn chính theo menu'], ['luong', 'các luồng'], ['thong-tin', 'thông tin khi bấm']])
      if (!new RegExp(`data-phan=["']${phan}["']`).test(l.doan)) loi.push(`loại "${l.ten}": thiếu phần "${ten}" (data-phan="${phan}")`);
    const mc = l.doan.match(/data-phan=["']man-chinh["'][^>]*data-so-muc=["'](\d+)["']/) || l.doan.match(/data-so-muc=["'](\d+)["'][^>]*data-phan=["']man-chinh["']/);
    if (/data-phan=["']man-chinh["']/.test(l.doan) && !mc) loi.push(`loại "${l.ten}": phần màn chính chưa ghi số mục menu (data-so-muc)`);
    const lu = l.doan.match(/<section\b[^>]*data-phan=["']luong["'][^>]*>/i);
    if (lu && !/data-cach-dem=["'][^"']{8,}["']/.test(lu[0])) loi.push(`loại "${l.ten}": chưa ghi một câu cách đếm click (data-cach-dem)`);
    const ds = [...l.doan.matchAll(/<article\b[^>]*data-luong[^>]*>([\s\S]*?)<\/article>/gi)];
    if (lu && !ds.length) loi.push(`loại "${l.ten}": phần luồng chưa có luồng nào (article data-luong)`);
    for (const [k, a] of ds.entries()) {
      soLuong++;
      const tc = a[0].match(/data-tong-click=["'](\d+)["']/);
      if (!tc) loi.push(`loại "${l.ten}", luồng ${k + 1}: chưa ghi tổng click (data-tong-click)`); else maxClick = Math.max(maxClick, +tc[1]);
      const buoc = [...a[1].matchAll(/<li\b[^>]*data-buoc[^>]*>([\s\S]*?)(?=<li\b[^>]*data-buoc|<\/ol>)/gi)];
      if (!buoc.length) loi.push(`loại "${l.ten}", luồng ${k + 1}: không có bước nào (li data-buoc)`);
      buoc.forEach((b, j) => {
        if (!/<img\b/i.test(b[1])) loi.push(`loại "${l.ten}", luồng ${k + 1}, bước ${j + 1}: không có ảnh`);
        else if (!/class=["'][^"']*\bcho-bam\b/.test(b[1])) loi.push(`loại "${l.ten}", luồng ${k + 1}, bước ${j + 1}: ảnh chưa đánh dấu chỗ bấm (class="cho-bam")`);
        if (!/→/.test(b[1].replace(/<[^>]+>/g, ''))) nhac.push(`loại "${l.ten}", luồng ${k + 1}, bước ${j + 1}: chưa có dòng "bấm gì → thấy gì"`);
      });
    }
    const tt = l.doan.match(/data-phan=["']thong-tin["'][\s\S]*$/);
    if (tt && !/data-nhom-menu/.test(tt[0])) nhac.push(`loại "${l.ten}": phần thông tin khi bấm chưa nhóm theo mục menu (data-nhom-menu)`);
  }
  const chu = body.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, '').replace(/<[^>]+>/g, ' ').replace(/data:[^\s"']+/g, '');
  const altText = [...body.matchAll(/\balt=["']([^"']*)["']/gi)].map((m) => m[1]).join(' ');
  for (const [re, ten] of SOT_LAI) if (re.test(chu) || re.test(altText)) loi.push(`chữ sót lại / mã kỹ thuật trong bản: ${ten}`);
  return { khuon: true, loi, nhac, soLoai: loai.length, soLuong, maxClick };
}
function findFile(dir, re) { try { return fs.readdirSync(dir).filter((f) => re.test(f)).sort()[0] || null; } catch { return null; } }
function laGiaoDien(rd, links, dir) {
  const m = rd.match(/^- Giao diện:\s*(có|không)/mi);
  if (m) return m[1].toLowerCase() === 'có';
  return !!(links['design-spec'] || findFile(dir, /^02(-[^.]*)?\.html$/)); // hồ sơ cũ không khai: suy từ design-spec / bản đã có
}

function status(root, which) {
  const all = list(root);
  if (!all.length) return { code: 0, out: 'chưa có hồ sơ tính năng nào — tạo bằng: ai-simple feature new "<tên>"', rows: [] };
  const pick = which ? all.filter((x) => x === which || x.startsWith(which + '-') || x.startsWith(String(which).replace(/^F-/, '') + '-')) : all;
  if (!pick.length) return { code: 2, out: `không có hồ sơ "${which}"`, rows: [] };
  const L = []; const rows = [];
  for (const id of pick) {
    const dir = path.join(root, DIR, id); const rd = fs.existsSync(path.join(dir, 'README.md')) ? fs.readFileSync(path.join(dir, 'README.md'), 'utf8') : '';
    const links = readLinks(rd); const task = (rd.match(/Mã việc:\s*(F-\d+)/) || [])[1] || '';
    L.push(`── ${id}${task ? ' (' + task + ')' : ''}`);
    const st = {}; const ui = laGiaoDien(rd, links, dir); const ketLuan = {}; let ban = null;
    for (const s of STEPS) {
      let have; let where;
      if (s.ui && !ui) { st[s.key] = false; L.push(`  —    ${s.name.padEnd(18)} ${s.role.padEnd(18)} (hồ sơ ghi không có giao diện)`); continue; }
      if (s.link) { where = links[s.key] || ''; have = !!where && fs.existsSync(path.join(root, where)); if (where && !have) where += ' (không tìm thấy file)'; }
      else if (s.glob) {
        const f = findFile(dir, s.glob); where = f ? path.join(DIR, id, f) : '';
        const txt = f ? fs.readFileSync(path.join(dir, f), 'utf8') : '';
        if (s.verdict) {
          const kl = /Kết luận:\s*(CHƯA ĐẠT|CHƯA DUYỆT)/i.test(txt) ? 'chua' : /Kết luận:\s*(ĐẠT|DUYỆT)/i.test(txt) ? 'dat' : (f ? 'chua-ghi' : null);
          ketLuan[s.key] = kl; have = kl === 'dat';
          if (f && kl !== 'dat') where += kl === 'chua' ? ' (kết luận: chưa)' : ' (chưa có dòng Kết luận)';
        } else { have = !!f && !placeholder(txt); if (have && s.key === 'ban-xin-duyet') ban = kiemBan(txt); }
      }
      else { where = path.join(DIR, id, s.file); have = fs.existsSync(path.join(root, where)) && !placeholder(fs.readFileSync(path.join(root, where), 'utf8')); }
      st[s.key] = have;
      L.push(`  ${have ? 'có  ' : s.optional ? '—   ' : 'CHƯA'} ${s.name.padEnd(18)} ${s.role.padEnd(18)} ${where || (s.optional ? '(không áp dụng hoặc chưa trỏ)' : '')}`);
    }
    if (ban) {
      if (ban.khuon) L.push(`  máy kiểm bản: ${ban.loi.length} lỗi · ${ban.nhac.length} nhắc · ${ban.soLoai} loại người dùng · ${ban.soLuong} luồng · click nhiều nhất ${ban.maxClick}`);
      for (const x of ban.loi.slice(0, 6)) L.push(`    LỖI  ${x}`);
      for (const x of ban.nhac.slice(0, ban.khuon ? 3 : 1)) L.push(`    NHẮC ${x}`);
    }
    // Trạm dừng: đã có việc dựng (05-viec có nội dung) mà chủ chưa duyệt bản → nêu rõ (team check WARN khi giao frontend-dev).
    const thieuDuyet = ui && !st['chu-duyet'];
    if (thieuDuyet && st.viec) L.push('  THIẾU TRẠM DUYỆT: có danh sách việc nhưng chủ chưa duyệt bản xin duyệt — chưa giao dựng code giao diện (references/15)');
    const qd = writeLenhQd(root, dir, task);
    L.push(`  lệnh của chủ: ${qd.lenh} · quyết định: ${qd.hieuLuc} hiệu lực, ${qd.daThay} đã thay${qd.lat ? ` · ${qd.lat} lệnh có thể lật QD` : ''}`);
    const ct = fs.existsSync(path.join(dir, 'con-thieu.md')) ? fs.readFileSync(path.join(dir, 'con-thieu.md'), 'utf8') : '';
    const open = (ct.match(/^- \[ \] .+$/gm) || []); const done = (ct.match(/^- \[x\] .+$/gim) || []).length;
    const nt = fs.existsSync(path.join(dir, '06-nghiem-thu.md')) ? fs.readFileSync(path.join(dir, '06-nghiem-thu.md'), 'utf8') : '';
    const verdict = /Kết luận:\s*CHƯA ĐẠT/i.test(nt) ? 'chua-dat' : /Kết luận:\s*ĐẠT/i.test(nt) ? 'dat' : 'chua-co';
    const converged = verdict === 'dat' && open.length === 0;
    L.push(`  còn thiếu: ${open.length} việc mở · ${done} đã xong · nghiệm thu: ${{ dat: 'ĐẠT', 'chua-dat': 'CHƯA ĐẠT', 'chua-co': 'chưa có' }[verdict]}`);
    for (const o of open.slice(0, 8)) L.push(`    ${o.slice(6, 150)}`);
    L.push(converged ? '  ĐÃ HỘI TỤ — nghiệm thu đạt, không còn việc thiếu' : '  chưa hội tụ');
    rows.push({ id, task, steps: st, open: open.length, verdict, converged, qd, ui, thieuDuyet, ketLuan, ban, luongFile: links.luong || '' });
  }
  return { code: 0, out: L.join('\n'), rows };
}

function selfTest() {
  const os = require('os');
  let rc = 0; const ok = (n, c) => { console.log(`${c ? 'PASS' : 'FAIL'}: ${n}`); if (!c) rc = 1; };
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'feat-'));
  ok('chưa có hồ sơ → báo, không throw', /chưa có hồ sơ/.test(status(d).out));
  ok('tên rỗng → từ chối', create(d, '  ', '2026-12-05').code === 2);
  const a = create(d, 'Dùng thử premium', '2026-12-05');
  const b = create(d, 'Đổi vai người dùng', '2026-12-05');
  ok('mã tăng dần + tên thư mục không dấu', a.id === '001-dung-thu-premium' && b.id === '002-doi-vai-nguoi-dung' && b.task === 'F-002');
  let s = status(d, 'F-001').rows[0];
  ok('hồ sơ mới: file khung chỉ có chú thích → tính là CHƯA (chống đếm khống)', !s.steps['giao-viec'] && !s.steps.viec && s.verdict === 'chua-co' && !s.converged);
  const dir = path.join(d, DIR, a.id);
  fs.mkdirSync(path.join(d, 'docs', 'app-map'), { recursive: true }); fs.writeFileSync(path.join(d, 'docs', 'app-map', '20-ba-spec-x.md'), '# x\n');
  fs.writeFileSync(path.join(dir, 'README.md'), fs.readFileSync(path.join(dir, 'README.md'), 'utf8').replace('- ba-spec:', '- ba-spec: docs/app-map/20-ba-spec-x.md').replace('- luong:', '- luong: docs/flows/khong-co.flows.json'));
  fs.writeFileSync(path.join(dir, '01-giao-viec.md'), '# Bản giao việc\n- Mục tiêu: x\n');
  fs.writeFileSync(path.join(dir, '06-nghiem-thu.md'), '## Kết luận: CHƯA ĐẠT\n');
  fs.appendFileSync(path.join(dir, 'con-thieu.md'), '- [ ] Thiếu nhánh lỗi mất sóng | tiêu chí: AC-08 | vai: coder | nguồn: AC-08\n- [x] Nhãn dài | tiêu chí: ≤2 chữ | vai: frontend-dev | nguồn: x\n');
  const r = status(d, 'F-001'); s = r.rows[0];
  ok('file nghiệm thu chỉ có dòng "## Kết luận" vẫn tính là có (chống bỏ sót)', s.steps['nghiem-thu'] === true);
  ok('liên kết trỏ file có thật → có; trỏ file không có → báo không tìm thấy', s.steps['ba-spec'] && !s.steps.luong && /không tìm thấy file/.test(r.out));
  ok('con-thieu: 1 mở, 1 xong; nghiệm thu CHƯA ĐẠT → chưa hội tụ', s.open === 1 && s.verdict === 'chua-dat' && !s.converged && /Thiếu nhánh lỗi/.test(r.out));
  fs.writeFileSync(path.join(dir, 'con-thieu.md'), fs.readFileSync(path.join(dir, 'con-thieu.md'), 'utf8').replace('- [ ] Thiếu', '- [x] Thiếu'));
  fs.writeFileSync(path.join(dir, '06-nghiem-thu.md'), '## Kết luận: ĐẠT\n');
  ok('hết việc mở + nghiệm thu ĐẠT → ĐÃ HỘI TỤ', status(d, 'F-001').rows[0].converged && /ĐÃ HỘI TỤ/.test(status(d, 'F-001').out));
  fs.mkdirSync(path.join(d, 'docs', 'team'), { recursive: true });
  fs.writeFileSync(path.join(d, 'docs', 'team', 'lenh.jsonl'), '{"ts":"2026-12-05T01:00:00Z","phien":"s","tinh_nang":"F-001","text":"làm dùng thử 7 ngày"}\n{"ts":"2026-12-05T02:00:00Z","phien":"s","text":"việc khác"}\n');
  fs.writeFileSync(path.join(d, 'docs', 'team', 'quyet-dinh.md'), '- [QD-001] Dùng thử 7 ngày | tinh_nang: F-001 | ngay: 2026-12-05\n- [QD-002] Dùng thử 14 ngày | tinh_nang: F-001 | ngay: 2026-12-06 | thay_the: QD-001\n');
  const q = status(d, 'F-001');
  ok('00-lenh-va-quyet-dinh.md sinh từ sổ; status hiện 1 hiệu lực, 1 đã thay, 1 lệnh', /quyết định: 1 hiệu lực, 1 đã thay/.test(q.out) && q.rows[0].qd.lenh === 1 && /~~\[QD-001\]/.test(fs.readFileSync(path.join(dir, '00-lenh-va-quyet-dinh.md'), 'utf8')));
  ok('không truyền mã → liệt kê mọi hồ sơ', status(d).rows.length === 2);
  // ── v1.40.0 bản xin duyệt + trạm chủ duyệt
  const tplP = path.join(__dirname, '..', 'skills', 'ui-design-logic', 'assets', 'ban-xin-duyet.html');
  const tpl = fs.readFileSync(tplP, 'utf8');
  const filled = tpl.replace(/TÊN TÍNH NĂNG/g, 'Duyệt nhiệm vụ').replace(/TÊN LOẠI NGƯỜI DÙNG/g, 'Lãnh đạo').replace(/TÊN MÀN MẶC ĐỊNH/g, 'Tổng quan')
    .replace(/TÊN MỤC/g, 'Tổng quan').replace(/TÊN NÚT/g, 'Duyệt').replace(/TÊN VIỆC/g, 'Duyệt hoàn thành').replace(/CÂU HỎI\?/g, 'Có cho trả lại không?');
  let k = kiemBan(filled);
  ok('bản điền đủ theo khuôn → 0 lỗi (chống-oan), đếm đúng 1 loại, 1 luồng, click 2', k.khuon && k.loi.length === 0 && k.soLoai === 1 && k.soLuong === 1 && k.maxClick === 2);
  ok('khuôn chưa điền → lỗi "chữ giữ chỗ"', kiemBan(tpl).loi.some((x) => /giữ chỗ/.test(x)));
  ok('bước có ảnh nhưng không đánh dấu chỗ bấm → lỗi', kiemBan(filled.replace(/<span class="cho-bam"[^>]*>2<\/span>/, '')).loi.some((x) => /bước 2: ảnh chưa đánh dấu chỗ bấm/.test(x)));
  ok('ảnh trỏ file ngoài → lỗi không tự chứa', kiemBan(filled.replace(/src="data:image\/svg\+xml;base64,[^"]+"/, 'src="anh/b1.png"')).loi.some((x) => /không tự chứa/.test(x)));
  ok('4 điều cần quyết → lỗi tối đa 3', kiemBan(filled.replace('<ol>\n<li>', '<ol><li>a</li><li>b</li><li>c</li>\n<li>')).loi.some((x) => /tối đa 3/.test(x)));
  ok('loại người dùng thiếu phần thông tin khi bấm → lỗi', kiemBan(filled.replace('data-phan="thong-tin"', 'data-x="y"')).loi.some((x) => /thiếu phần "thông tin khi bấm"/.test(x)));
  ok('luồng không ghi tổng click → lỗi', kiemBan(filled.replace(' data-tong-click="2"', '')).loi.some((x) => /tổng click/.test(x)));
  ok('nhãn thử [THỬ F001] trong alt ảnh → lỗi chữ sót lại', kiemBan(filled.replace('alt="Bước 1 trên máy tính"', 'alt="[THỬ F001] bước 1"')).loi.some((x) => /nhãn thử/.test(x)));
  ok('thiếu meta viewport → lỗi', kiemBan(filled.replace(/<meta name="viewport"[^>]*>/, '')).loi.some((x) => /viewport/.test(x)));
  k = kiemBan('<html><body><img src="data:image/png;base64,AAAA"><p>[THỬ] khuôn cũ</p></body></html>');
  ok('bản khuôn cũ (không data-ban-xin-duyet) → không lỗi, chỉ nhắc soát bằng mắt (chống-oan)', !k.khuon && k.loi.length === 0 && k.nhac.length === 1);
  const c = create(d, 'Màn duyệt', '2026-12-12'); const cd = path.join(d, DIR, c.id);
  let sr = status(d, c.task).rows[0];
  ok('hồ sơ mới mặc định "Giao diện: có"; chưa có việc → chưa báo thiếu trạm', sr.ui && !sr.steps['chu-duyet'] && !/THIẾU TRẠM DUYỆT/.test(status(d, c.task).out));
  fs.writeFileSync(path.join(cd, '05-viec.md'), '# Danh sách việc\n- [ ] dựng màn | vai: frontend-dev | AC: AC-1\n');
  ok('có việc dựng mà chủ chưa duyệt → THIẾU TRẠM DUYỆT', status(d, c.task).rows[0].thieuDuyet && /THIẾU TRẠM DUYỆT/.test(status(d, c.task).out));
  fs.writeFileSync(path.join(cd, '02-ban-xin-duyet.html'), filled);
  fs.writeFileSync(path.join(cd, '02b-tham-dinh.md'), '# Thẩm định\nKết luận: ĐẠT\n');
  fs.writeFileSync(path.join(cd, '02c-chu-duyet.md'), '# Chủ duyệt\nKết luận: CHƯA DUYỆT\n');
  sr = status(d, c.task).rows[0];
  ok('chủ ghi CHƯA DUYỆT → trạm chưa mở; bản + thẩm định ĐẠT được nhận', sr.steps['ban-xin-duyet'] && sr.steps['tham-dinh'] && !sr.steps['chu-duyet'] && sr.thieuDuyet && sr.ban && sr.ban.loi.length === 0);
  fs.writeFileSync(path.join(cd, '02c-chu-duyet.md'), '# Chủ duyệt\nKết luận: DUYỆT\n- Ngày: 2026-12-12\n');
  sr = status(d, c.task).rows[0];
  ok('chủ ghi DUYỆT → trạm mở, hết báo thiếu', sr.steps['chu-duyet'] && !sr.thieuDuyet);
  fs.writeFileSync(path.join(cd, 'README.md'), fs.readFileSync(path.join(cd, 'README.md'), 'utf8').replace(/- Giao diện: có/, '- Giao diện: không'));
  fs.rmSync(path.join(cd, '02c-chu-duyet.md'));
  sr = status(d, c.task).rows[0];
  ok('hồ sơ ghi "Giao diện: không" → không đòi trạm duyệt (chống-oan)', !sr.ui && !sr.thieuDuyet);
  const old = path.join(d, DIR, a.id); fs.writeFileSync(path.join(old, 'README.md'), fs.readFileSync(path.join(old, 'README.md'), 'utf8').replace(/^- Giao diện:.*\n/m, ''));
  fs.writeFileSync(path.join(old, '05-viec.md'), '# Danh sách việc\n- [ ] sửa API | vai: coder | AC: AC-2\n');
  ok('hồ sơ cũ không khai Giao diện, không design-spec, không bản → không đòi trạm (chống-oan)', !status(d, 'F-001').rows[0].ui && !status(d, 'F-001').rows[0].thieuDuyet);
  fs.writeFileSync(path.join(old, '02-ban-mau.html'), '<html><body>bản cũ</body></html>');
  ok('hồ sơ cũ có 02-ban-mau.html (tên cũ) → nhận là có giao diện + có bản', status(d, 'F-001').rows[0].ui && status(d, 'F-001').rows[0].steps['ban-xin-duyet']);
  fs.rmSync(d, { recursive: true, force: true });
  console.log(rc ? 'feature self-test: CÓ FAIL' : 'feature self-test: ALL PASS');
  process.exit(rc);
}

function main(argv) {
  if (argv.includes('--self-test')) return selfTest();
  const [cmd, ...rest] = argv; let r;
  if (cmd === 'new') r = create(process.cwd(), rest.join(' '), new Date().toISOString().slice(0, 10));
  else if (cmd === 'status' || !cmd) r = status(process.cwd(), rest[0]);
  else if (cmd === 'kiem-ban') {
    const f = rest[0];
    if (!f || !fs.existsSync(f)) r = { code: 2, out: 'dùng: ai-simple feature kiem-ban <đường dẫn bản xin duyệt .html>' };
    else {
      const k = kiemBan(fs.readFileSync(f, 'utf8'));
      const out = [k.khuon ? `kiem-ban ${f}: ${k.loi.length} lỗi · ${k.nhac.length} nhắc · ${k.soLoai} loại người dùng · ${k.soLuong} luồng · click nhiều nhất ${k.maxClick}` : `kiem-ban ${f}: INFO`];
      for (const x of k.loi) out.push('  LỖI  ' + x);
      for (const x of k.nhac) out.push('  NHẮC ' + x);
      out.push(k.loi.length ? 'kiem-ban: CHƯA ĐẠT phần máy kiểm — sửa rồi chạy lại' : (k.khuon ? 'kiem-ban: phần máy kiểm đạt — người thẩm định soát tiếp theo references/15 §3' : ''));
      r = { code: k.loi.length ? 1 : 0, out: out.filter(Boolean).join('\n') };
    }
  }
  else r = { code: 2, out: 'dùng: ai-simple feature new "<tên>" | ai-simple feature status [mã] | ai-simple feature kiem-ban <file.html>' };
  console.log(r.out); process.exit(r.code);
}

module.exports = { create, status, main, kiemBan };
if (require.main === module) main(process.argv.slice(2));
