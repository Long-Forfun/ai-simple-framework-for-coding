#!/usr/bin/env node
/* Cổng HỒ SƠ NHÂN SỰ (v1.33.0) — mỗi vai như một người thật: có VAI TRÒ, PHẠM VI, KỸ NĂNG, BỘ NHỚ,
 * ĐẦU VÀO/ĐẦU RA, CHỈ SỐ. Kiểm 6 mục `## ` (ngoài khối code), mỗi mục phải có nội dung.
 *   node lib/ho-so-nhan-su.js                 repo nguồn: templates/*.agent.md.template — thiếu mục → FAIL (exit 1)
 *   node lib/ho-so-nhan-su.js --project <dir> project tiêu thụ: <dir>/.claude/agents/*.md — thiếu mục → WARN (exit 0)
 *   node lib/ho-so-nhan-su.js --self-test
 * Chống oan: agent do project TỰ VIẾT không bị chặn — chỉ WARN (WARN không kéo FAIL). Zero dependency. */
'use strict';
const fs = require('fs');
const path = require('path');
const os = require('os');

const MUC = ['Vai trò', 'Phạm vi', 'Kỹ năng', 'Bộ nhớ', 'Đầu vào / Đầu ra', 'Chỉ số'];

function thieuMuc(text) {
  const have = new Map(); let fence = false; let cur = null;
  for (const l of String(text).replace(/\r\n/g, '\n').split('\n')) {
    if (/^```/.test(l)) { fence = !fence; if (cur) have.set(cur, true); continue; }
    if (!fence && /^## /.test(l)) { cur = l.slice(3).trim(); if (!have.has(cur)) have.set(cur, false); continue; }
    if (cur && l.trim()) have.set(cur, true);
  }
  return MUC.filter((m) => {
    const k = [...have.keys()].find((h) => h === m || h.startsWith(m + ' '));
    return !k || !have.get(k);
  });
}

function soat(files) { // → [{ file, thieu: [...] }] chỉ file thiếu
  const out = [];
  for (const f of files) { const t = thieuMuc(fs.readFileSync(f, 'utf8')); if (t.length) out.push({ file: f, thieu: t }); }
  return out;
}
const tplFiles = (root) => { const d = path.join(root, 'templates'); return fs.existsSync(d) ? fs.readdirSync(d).filter((f) => f.endsWith('.agent.md.template')).sort().map((f) => path.join(d, f)) : []; };
const projFiles = (root) => { const d = path.join(root, '.claude', 'agents'); return fs.existsSync(d) ? fs.readdirSync(d).filter((f) => f.endsWith('.md')).sort().map((f) => path.join(d, f)) : []; };

function selfTest() {
  let fail = 0; const ok = (n, c) => { console.log(`  ${c ? 'PASS' : 'FAIL'} ${n}`); if (!c) fail++; };
  const du = MUC.map((m) => `## ${m}\n\nnội dung\n`).join('\n');
  ok('đủ 6 mục → không thiếu', thieuMuc(du).length === 0);
  ok('thiếu Chỉ số → báo đúng mục', JSON.stringify(thieuMuc(du.replace('## Chỉ số', '## Khác'))) === '["Chỉ số"]');
  ok('mục rỗng (chỉ tiêu đề) → tính là thiếu', thieuMuc(du.replace('## Kỹ năng\n\nnội dung\n', '## Kỹ năng\n\n')).includes('Kỹ năng'));
  ok('"## Bộ nhớ" nằm TRONG khối code không tính', thieuMuc(du.replace('## Bộ nhớ\n\nnội dung\n', '```markdown\n## Bộ nhớ\nx\n```\n')).includes('Bộ nhớ'));
  ok('tiêu đề có hậu tố ("## Bộ nhớ (v1.29)") vẫn nhận', thieuMuc(du.replace('## Bộ nhớ', '## Bộ nhớ (v1.29)')).length === 0);
  ok('CRLF (Windows) vẫn nhận', thieuMuc(du.replace(/\n/g, '\r\n')).length === 0);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hoso-'));
  try {
    fs.mkdirSync(path.join(tmp, 'templates')); fs.mkdirSync(path.join(tmp, '.claude', 'agents'), { recursive: true });
    fs.writeFileSync(path.join(tmp, 'templates', 'a.agent.md.template'), du);
    fs.writeFileSync(path.join(tmp, 'templates', 'b.agent.md.template'), '# b\n## Vai trò\nx\n');
    ok('repo nguồn: template thiếu mục → bị bắt (FAIL)', soat(tplFiles(tmp)).length === 1 && run(['--root', tmp]) === 1);
    fs.writeFileSync(path.join(tmp, 'templates', 'b.agent.md.template'), du);
    ok('repo nguồn: đủ → exit 0', run(['--root', tmp]) === 0);
    fs.writeFileSync(path.join(tmp, '.claude', 'agents', 'tu-viet.md'), '---\nname: tu-viet\n---\n# Vai tự viết\nlàm việc riêng\n');
    ok('CHỐNG OAN: agent project tự viết thiếu mục → chỉ WARN, exit 0', soat(projFiles(tmp)).length === 1 && run(['--project', tmp]) === 0);
    ok('project không có .claude/agents → exit 0', run(['--project', path.join(tmp, 'khong-co')]) === 0);
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  console.log(fail ? `ho-so-nhan-su self-test: ${fail} FAIL` : 'ho-so-nhan-su self-test: PASS');
  return fail ? 1 : 0;
}

function run(argv, log = () => {}) {
  const i = argv.indexOf('--project');
  if (i >= 0) {
    const bad = soat(projFiles(argv[i + 1] || '.'));
    for (const b of bad) log(`  WARN ${path.basename(b.file)}: thiếu mục ${b.thieu.join(', ')} (hồ sơ nhân sự 6 mục — xem templates/*.agent.md.template)`);
    log(bad.length ? `ho-so-nhan-su: ${bad.length} agent thiếu mục (WARN, không chặn)` : 'ho-so-nhan-su: PASS');
    return 0;
  }
  const r = argv.indexOf('--root');
  const files = tplFiles(r >= 0 ? argv[r + 1] : path.join(__dirname, '..'));
  const bad = soat(files);
  for (const b of bad) log(`  FAIL ${path.basename(b.file)}: thiếu mục ${b.thieu.join(', ')}`);
  log(bad.length ? `ho-so-nhan-su: ${bad.length}/${files.length} template thiếu mục — FAIL` : `ho-so-nhan-su: ${files.length} template đủ 6 mục — PASS`);
  return bad.length ? 1 : 0;
}

module.exports = { thieuMuc, soat, projFiles, tplFiles, MUC };
if (require.main === module) {
  const a = process.argv.slice(2);
  process.exit(a.includes('--self-test') ? selfTest() : run(a, console.log));
}
