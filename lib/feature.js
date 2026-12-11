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
 *   05-viec.md       danh sách việc
 *   06-nghiem-thu.md kết luận của verifier (dòng "Kết luận: ĐẠT" hoặc "Kết luận: CHƯA ĐẠT")
 *   00-lenh-va-quyet-dinh.md  SINH TỰ ĐỘNG mỗi lần `feature status` (v1.31.0): lệnh của chủ (docs/team/lenh.jsonl) và quyết
 *                    định (docs/team/quyet-dinh.md) gắn tính năng này — đừng sửa tay, sửa ở nguồn
 *   con-thieu.md     vòng hội tụ: mỗi dòng một việc còn thiếu do verifier ghi — `- [ ] <việc> | tiêu chí: … | vai: … | nguồn: …`
 *
 * Dùng:  ai-simple feature new "<tên>"      tạo hồ sơ mới (mã tăng dần)
 *        ai-simple feature status [mã]       từng trạm có chưa, còn thiếu bao nhiêu việc, đã hội tụ chưa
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
    const st = {};
    for (const s of STEPS) {
      let have; let where;
      if (s.link) { where = links[s.key] || ''; have = !!where && fs.existsSync(path.join(root, where)); if (where && !have) where += ' (không tìm thấy file)'; }
      else { where = path.join(DIR, id, s.file); have = fs.existsSync(path.join(root, where)) && !placeholder(fs.readFileSync(path.join(root, where), 'utf8')); }
      st[s.key] = have;
      L.push(`  ${have ? 'có  ' : s.optional ? '—   ' : 'CHƯA'} ${s.name.padEnd(18)} ${s.role.padEnd(18)} ${where || (s.optional ? '(không áp dụng hoặc chưa trỏ)' : '')}`);
    }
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
    rows.push({ id, task, steps: st, open: open.length, verdict, converged, qd });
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
  fs.rmSync(d, { recursive: true, force: true });
  console.log(rc ? 'feature self-test: CÓ FAIL' : 'feature self-test: ALL PASS');
  process.exit(rc);
}

function main(argv) {
  if (argv.includes('--self-test')) return selfTest();
  const [cmd, ...rest] = argv; let r;
  if (cmd === 'new') r = create(process.cwd(), rest.join(' '), new Date().toISOString().slice(0, 10));
  else if (cmd === 'status' || !cmd) r = status(process.cwd(), rest[0]);
  else r = { code: 2, out: 'dùng: ai-simple feature new "<tên>" | ai-simple feature status [mã]' };
  console.log(r.out); process.exit(r.code);
}

module.exports = { create, status, main };
if (require.main === module) main(process.argv.slice(2));
