#!/usr/bin/env node
/**
 * seed-scan — quét lịch sử git tìm ỨNG VIÊN để nạp bộ nhớ cho đội hình agent (v1.29.0).
 *
 * Trí nhớ của một vai chỉ đáng tin khi mỗi mục truy được về bằng chứng. Nguồn bằng chứng rẻ và sẵn
 * nhất là lịch sử commit: lần chủ dự án bắt sửa, lần revert, lần "chốt". Lệnh này CHỈ lọc ứng viên
 * (đọc `git log`, không sửa gì, không gọi mạng) — việc phân vai và viết thành mục nhớ là của
 * `owner-proxy`/`architect`, và user duyệt diff trước khi commit.
 *
 * Hai nguồn (đo 2026-12-04: dự án C có 0 ứng viên trong 780 commit nhưng 149 file tài liệu ghi "đã chốt"):
 *   - commit: tiêu đề `git log` (revert, lần chủ dự án bắt sửa, lần "chốt");
 *   - docs (--docs): dòng trong *.md đã commit có dấu quyết định ("đã chốt", "<chủ dự án> chốt/bảo/nói", "Sổ đã chốt"…),
 *     evidence = path:dòng. Đọc qua `git ls-files` + `git show HEAD:<file>` nên chạy được cả trên clone sparse.
 *
 * Dùng:  ai-simple seed-scan <repo> [<repo>...] [--owner "<tên chủ dự án>"] [--max 2000] [--docs] [--json]
 *        node lib/seed-scan.js --self-test
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

// Loại tín hiệu → regex trên dòng tiêu đề commit. Thứ tự là độ ưu tiên: một commit chỉ vào loại đầu tiên khớp.
function kinds(owner) {
  const esc = owner ? owner.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : null;
  return [
    ['revert', /^revert\b|\brevert\(/i],
    ...(esc ? [['chu-du-an', new RegExp(esc, 'i')]] : []),
    ['chot', /\bchốt\b|chủ dự án|\bper (owner|request)\b|\bas requested\b|\bowner (decided|asked|wants)\b/i],
    // "không còn" cố ý KHÔNG nằm ở đây: đo 2026-12-04 trên dự án D, 6/6 dòng khớp cụm đó là mô tả sửa lỗi, không phải quyết định.
    ['bo-luat', /bỏ luật|xoá luật|xóa luật|gỡ hẳn|bỏ hẳn|ko cần|không cần nữa/i],
    ['lam-lai', /làm lại|viết lại|sửa lại|đổi lại/i],
  ];
}

function scanRepo(repo, { owner, max }) {
  const r = spawnSync('git', ['-C', repo, 'log', `-n${max}`, '--date=short', '--format=%h%x09%ad%x09%s'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0) return { repo, error: (r.stderr || '').trim().split('\n').pop() || 'không đọc được git log', total: 0, hits: [] };
  const ks = kinds(owner); const hits = []; let total = 0;
  for (const line of r.stdout.split('\n')) {
    if (!line) continue; total++;
    const [sha, date, ...rest] = line.split('\t'); const subject = rest.join('\t');
    const k = ks.find(([, re]) => re.test(subject));
    if (k) hits.push({ repo: path.basename(path.resolve(repo)), sha, date, kind: k[0], subject });
  }
  return { repo, total, hits };
}

// Dòng tài liệu mang quyết định. Bỏ qua: changelog/nhật ký (lịch sử, không phải luật đang chạy), _generated, node_modules.
const DOC_SKIP = /(^|\/)(node_modules|_generated|vendor|dist|build)\/|CHANGELOG|HISTORY/i;
function docRegex(owner) {
  const esc = owner ? owner.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : null;
  const parts = ['đã chốt', 'chốt lại', 'quyết định đã chốt', 'chủ dự án (chốt|bảo|nói|duyệt|muốn|yêu cầu)', 'owner (decided|chốt|wants|asked)'];
  if (esc) parts.push(`${esc}[^.\n]{0,40}(chốt|bảo|nói|duyệt|muốn|yêu cầu|chê|không cần|ko cần|bỏ)`);
  return new RegExp(parts.join('|'), 'i');
}
function scanDocs(repo, { owner }) {
  const ls = spawnSync('git', ['-C', repo, 'ls-files', '-z', '--', '*.md'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (ls.status !== 0) return { repo, error: 'không đọc được git ls-files', files: 0, hits: [] };
  const re = docRegex(owner); const hits = []; let files = 0;
  for (const f of ls.stdout.split('\0').filter(Boolean)) {
    if (DOC_SKIP.test(f)) continue;
    const r = spawnSync('git', ['-C', repo, 'show', `HEAD:${f}`], { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
    if (r.status !== 0) continue; files++;
    r.stdout.split(/\r?\n/).forEach((line, i) => {
      const t = line.trim();
      if (t.length < 12 || /^<!--|^#/.test(t)) return; // heading "Sổ đã chốt" là nhãn mục, không phải một quyết định
      if (re.test(t)) hits.push({ repo: path.basename(path.resolve(repo)), file: f, line: i + 1, kind: 'doc', subject: t.replace(/\s+/g, ' ').slice(0, 220) });
    });
  }
  return { repo, files, hits };
}

function report(results) {
  const L = [];
  for (const r of results) {
    L.push(`── seed-scan ${r.repo}${r.files !== undefined ? ' (tài liệu)' : ''}`);
    if (r.error) { L.push(`  bỏ qua: ${r.error}`); continue; }
    if (r.files !== undefined) {
      const byFile = {}; for (const h of r.hits) byFile[h.file] = (byFile[h.file] || 0) + 1;
      L.push(`  ${r.files} file .md đã đọc · ${r.hits.length} dòng quyết định trong ${Object.keys(byFile).length} file`);
      for (const h of r.hits.slice(0, 25)) L.push(`  ${h.file}:${h.line} ${h.subject.slice(0, 140)}`);
      if (r.hits.length > 25) L.push(`  … còn ${r.hits.length - 25} dòng (dùng --json để lấy đủ)`);
      continue;
    }
    const by = {}; for (const h of r.hits) by[h.kind] = (by[h.kind] || 0) + 1;
    L.push(`  ${r.total} commit đã đọc · ${r.hits.length} ứng viên` + (r.hits.length ? ` (${Object.entries(by).map(([k, n]) => `${k}: ${n}`).join(' · ')})` : ''));
    for (const h of r.hits.slice(0, 40)) L.push(`  ${h.sha} ${h.date} [${h.kind}] ${h.subject.slice(0, 150)}`);
    if (r.hits.length > 40) L.push(`  … còn ${r.hits.length - 40} dòng (dùng --json để lấy đủ)`);
  }
  L.push('Ứng viên KHÔNG phải mục nhớ: mỗi dòng phải được đọc (git show <sha>), phân vai, viết lại thành một khẳng định có `bỏ khi`, rồi user duyệt.');
  return L.join('\n');
}

function selfTest() {
  const os = require('os');
  let rc = 0; const ok = (n, c) => { console.log(`${c ? 'PASS' : 'FAIL'}: ${n}`); if (!c) rc = 1; };
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'seed-'));
  const g = (...a) => spawnSync('git', ['-C', d, '-c', 'user.email=t@t.t', '-c', 'user.name=t', ...a], { encoding: 'utf8' });
  spawnSync('git', ['init', '-q', d]);
  const c = (m) => { fs.appendFileSync(path.join(d, 'f.txt'), m + '\n'); g('add', '-A'); g('commit', '-qm', m); };
  c('feat(don): tao don hang'); c('fix(don): sua loi tinh tong'); c('revert(lo-trinh): bỏ quy dầu ra tiền — anh Minh "ko cần"');
  c('feat(vai): Chủ tàu lên thẻ 1 (anh Minh 09/11)'); c('docs: chủ dự án chốt tab Báo cáo giữ admin-only'); c('fix: bỏ luật chữ to, gỡ hẳn sàn 18px'); c('fix(ui): lỗi tải không còn giả làm trống');
  fs.mkdirSync(path.join(d, 'docs'), { recursive: true });
  fs.writeFileSync(path.join(d, 'docs', 'spec.md'), '# Spec\n## Sổ đã chốt\n- Tab Báo cáo admin-only — anh Minh chốt 28/10\n- Phí giao 0đ, đã chốt với khách\n- Một dòng bình thường không có quyết định\n');
  fs.writeFileSync(path.join(d, 'CHANGELOG.md'), '- đã chốt bản 1.0\n');
  g('add', '-A'); g('commit', '-qm', 'docs: them spec');
  const dd = scanDocs(d, { owner: 'anh Minh' });
  ok('docs: bắt 2 dòng quyết định trong spec kèm path:dòng, bỏ CHANGELOG và dòng thường (chống-oan)', dd.hits.length === 2 && dd.hits.every((h) => h.file === 'docs/spec.md') && dd.hits[0].line === 3);
  const r = scanRepo(d, { owner: 'anh Minh', max: 100 });
  ok('đọc đủ 8 commit, 4 ứng viên; feat/fix thường và câu sửa lỗi có "không còn" không vào (chống-oan)', r.total === 8 && r.hits.length === 4);
  ok('phân loại theo thứ tự ưu tiên: revert thắng tên chủ dự án', r.hits.find((h) => /quy dầu/.test(h.subject)).kind === 'revert' && r.hits.some((h) => h.kind === 'chu-du-an') && r.hits.some((h) => h.kind === 'chot') && r.hits.some((h) => h.kind === 'bo-luat'));
  ok('không truyền --owner → không có loại chu-du-an, vẫn chạy', !scanRepo(d, { owner: '', max: 100 }).hits.some((h) => h.kind === 'chu-du-an'));
  const bad = scanRepo(path.join(d, 'khong-co'), { owner: '', max: 10 });
  ok('thư mục không phải git → báo bỏ qua, không throw', !!bad.error && /bỏ qua/.test(report([bad])));
  ok('--max giới hạn số commit đọc', scanRepo(d, { owner: '', max: 2 }).total === 2);
  ok('docs trên thư mục không phải git → báo bỏ qua, không throw', !!scanDocs(path.join(d, 'khong-co'), { owner: '' }).error);
  fs.rmSync(d, { recursive: true, force: true });
  console.log(rc ? 'seed-scan self-test: CÓ FAIL' : 'seed-scan self-test: ALL PASS');
  process.exit(rc);
}

function main(argv) {
  if (argv.includes('--self-test')) return selfTest();
  const repos = []; let owner = ''; let max = 2000; let json = false; let docs = false;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--owner') owner = argv[++i] || '';
    else if (argv[i] === '--max') max = Math.max(1, parseInt(argv[++i], 10) || 2000);
    else if (argv[i] === '--json') json = true;
    else if (argv[i] === '--docs') docs = true;
    else repos.push(argv[i]);
  }
  if (!repos.length) repos.push('.');
  const results = repos.flatMap((r) => (docs ? [scanRepo(r, { owner, max }), scanDocs(r, { owner })] : [scanRepo(r, { owner, max })]));
  console.log(json ? JSON.stringify(results.flatMap((r) => r.hits), null, 1) : report(results));
  process.exit(0);
}

module.exports = { scanRepo, scanDocs, report, main };
if (require.main === module) main(process.argv.slice(2));
