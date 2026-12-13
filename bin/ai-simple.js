#!/usr/bin/env node
/* ai-simple — CLI cho lớp máy (deterministic) của phương pháp ai-simple-product-dev.
 * Não (routing /fl, /audit, verify-on-use) sống trong Claude Code skill cùng repo;
 * CLI này cài và bảo trì phần chạy-không-cần-AI: hook, doc-health, templates, workflow.
 * Zero dependency — chỉ Node built-ins. */
'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawnSync, spawn } = require('child_process');

const PKG_ROOT = path.join(__dirname, '..');
const PKG = JSON.parse(fs.readFileSync(path.join(PKG_ROOT, 'package.json'), 'utf8'));
const TPL = (name) => path.join(PKG_ROOT, 'templates', name);

// ---------- helpers ----------
function findSh() {
  // 1. PATH
  const probe = spawnSync(process.platform === 'win32' ? 'where' : 'which', ['sh'], { encoding: 'utf8' });
  if (probe.status === 0 && probe.stdout.trim()) return probe.stdout.trim().split(/\r?\n/)[0];
  // 2. Suy từ git (Git for Windows luôn kèm sh)
  const git = spawnSync('git', ['--exec-path'], { encoding: 'utf8' });
  if (git.status === 0) {
    const execPath = git.stdout.trim(); // ...\Git\mingw64\libexec\git-core
    const candidates = [
      path.join(execPath, '..', '..', '..', 'bin', 'sh.exe'),
      path.join(execPath, '..', '..', '..', 'usr', 'bin', 'sh.exe'),
    ];
    for (const c of candidates) if (fs.existsSync(c)) return c;
  }
  // 3. Vị trí phổ biến trên Windows
  for (const c of ['C:\\Program Files\\Git\\bin\\sh.exe', 'C:\\Program Files\\Git\\usr\\bin\\sh.exe'])
    if (fs.existsSync(c)) return c;
  return null;
}

function sh(scriptAndArgs, opts = {}) {
  const shPath = findSh();
  if (!shPath) return { status: 127, stdout: '', stderr: 'khong tim thay sh (can Git for Windows hoac POSIX shell)' };
  const r = spawnSync(shPath, scriptAndArgs, { encoding: 'utf8', cwd: opts.cwd || process.cwd(), env: opts.env ? { ...process.env, ...opts.env } : process.env });
  return { status: r.status === null ? 1 : r.status, stdout: r.stdout || '', stderr: r.stderr || '' };
}

// v1.27.0 — spec ĐANG NẰM TRÊN ĐĨA có qua cổng không. Cổng commit chỉ soi file staged, nên spec viết trước
// khi có cổng (hoặc commit lúc junction chưa cài) nằm trên nhánh chính mà không ai biết — đo 2026-11-16:
// 3/10 ba-spec của dự án A có 0 AC. Chạy verifier CỦA PACKAGE (không qua junction: 3/4 repo tiêu thụ không
// có junction ba-flow-logic, 1 repo giữ bản copy cũ). Chỉ PASS/WARN — không bao giờ FAIL doctor: spec cũ
// viết theo luật cũ không phải setup hỏng. Không có spec / không có sh → im lặng hoặc WARN.
function specOnDiskChecks(cwd) {
  const out = [];
  const ver = require(path.join(PKG_ROOT, 'package.json')).version;
  for (const [skill, script, label] of [['ba-flow-logic', 'ba-verify.sh', 'ba-spec'], ['ui-design-logic', 'design-verify.sh', 'design-spec']]) {
    const r = sh([path.join(PKG_ROOT, 'skills', skill, script)], { cwd });
    if (r.status === 127) { out.push({ name: `${label} trên đĩa`, status: 'WARN', note: 'không tìm thấy sh — chưa kiểm được' }); continue; }
    const parts = (r.stdout + r.stderr).split('── lint ').slice(1);
    if (parts.length === 0) continue; // không có spec loại này
    const bad = parts.filter((seg) => /\bBLOCK\b/.test(seg)).map((seg) => seg.split('\n')[0].trim());
    out.push({
      name: `${label} trên đĩa qua cổng (${parts.length} file, luật v${ver})`,
      status: bad.length ? 'WARN' : 'PASS',
      note: bad.length ? `${bad.length} file không qua ${script}: ${bad.slice(0, 3).map((f) => path.basename(f)).join(', ')}${bad.length > 3 ? '…' : ''} — cổng commit chỉ soi file staged nên spec cũ lọt` : '',
    });
  }
  return out;
}

function git(args, opts = {}) {
  const r = spawnSync('git', args, { encoding: 'utf8', cwd: opts.cwd || process.cwd() });
  return { status: r.status === null ? 1 : r.status, stdout: (r.stdout || '').trim(), stderr: r.stderr || '' };
}

function inGitRepo() { return git(['rev-parse', '--is-inside-work-tree']).status === 0; }

function readVersionMarker(file) {
  try {
    const head = fs.readFileSync(file, 'utf8').split('\n').slice(0, 5).join('\n');
    const m = head.match(/ai-simple-version:\s*([0-9][0-9a-zA-Z.\-]*)/);
    return m ? m[1] : null;
  } catch { return null; }
}

function stampVersion(content, version = PKG.version) {
  return content.replace(/(ai-simple-version:\s*)[0-9][0-9a-zA-Z.\-]*/, `$1${version}`);
}

// ---------- update GỘP 3 CHIỀU (v1.25.0) ----------
// Bug thật (dự án A 2026-11-05): `update` GHI ĐÈ hook/command bằng template mới, chỉ cứu vài dòng CONFIG
// → xoá gate riêng project tự thêm (1d-q, 1d-r…) + câu chữ riêng trong .claude/commands. Sửa gốc:
// lưu BẢN GỐC (template đã stamp) lúc init/update vào `.ai-simple/base/<dest>` (commit cùng repo để máy
// khác cũng có), lần sau gộp 3 chiều ours/base/new bằng `git merge-file`. Không có bản gốc → dựng lại từ
// lịch sử git của package (repo nguồn); vẫn không có → KHÔNG ghi đè, để `<dest>.ai-simple-new` (--force = hành vi cũ).
const BASE_DIR = path.join('.ai-simple', 'base');
const UPDATE_MANAGED = new Set(['.githooks/pre-commit', 'scripts/doc-health-report.sh', '.claude/commands/audit.md', '.claude/commands/fl.md', '.claude/commands/learn.md', '.claude/commands/giao.md', '.github/workflows/doc-health.yml']);
// v1.29.0 — file agent của đội hình cũng do `update` quản (gộp 3 chiều: project đổi dòng `model:` hay thêm ranh giới riêng thì ở lại,
// sửa upstream vào). Trước đó `init` giữ nguyên file đã có nên bản vá vai không bao giờ tới project đã cài.
const ROSTER = ['owner-proxy', 'architect', 'ba-expert', 'srd-expert', 'ui-expert', 'voice-config-expert', 'prototype-planner', 'proportion-expert', 'coder', 'frontend-dev', 'mobile-dev', 'db-expert', 'optimizer', 'module-packager', 'reverse-engineer', 'qa', 'compat-qa', 'security-expert', 'patch-keeper', 'verifier', 'devops', 'doc-writer', 'video-producer', 'mkt-video', 'vendor-manager', 'sre-monitor', 'cskh', 'email-officer', 'data-analyst', 'privacy-officer', 'payment-officer', 'arch-critic', 'ux-researcher', 'workflow-architect', 'dx-engineer', 'ux-architect', 'ui-designer', 'frontend-developer', 'evidence-collector', 'accessibility-auditor', 'ui-finish-gate-reviewer'];
// context-router KHÔNG do update quản: mỗi project viết lại nó theo bộ tài liệu riêng (đo khi nâng dự án A 1.25 → 1.29:
// router đã viết lại hẳn → gộp 3 chiều xung đột 2 chỗ). Đoạn bộ nhớ của router thêm tay theo RE-APPLY.
for (const r of ROSTER) UPDATE_MANAGED.add(`.claude/agents/${r}.md`);
const normEol = (s) => s.replace(/\r\n/g, '\n');
// v1.40 — .bak của update cũ giống HỆT tệp đang cài ngoài dòng version = rác (không chứa gì mà tệp/bản gốc không có).
const stripVer = (t) => normEol(t).replace(/(ai-simple-version:\s*)[0-9][0-9a-zA-Z.\-]*/, '$1X');
function redundantBaks(dests) {
  const out = [];
  for (const d of dests) {
    const bak = d + '.bak';
    try { if (fs.existsSync(bak) && fs.existsSync(d) && stripVer(fs.readFileSync(bak, 'utf8')) === stripVer(fs.readFileSync(d, 'utf8'))) out.push(bak); } catch { /* không đọc được → coi như không thừa */ }
  }
  return out;
}
function writeBase(dest, raw) {
  const p = path.join(BASE_DIR, dest);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, normEol(raw), 'utf8');
}
function applyPreserved(content, preserved) {
  for (const [k, line] of Object.entries(preserved)) content = content.replace(new RegExp(`^${k}.*$`, 'm'), () => line);
  return content;
}
// Bản template ĐÚNG lúc phát hành `version`: commit CŨ NHẤT có package.json.version === version (commit
// phát hành). Chọn commit cũ nhất là cố ý: nếu bản cài thực ra lấy từ commit muộn hơn, phần chênh hiện ra
// như "hai bên cùng thêm" → gộp sạch; chọn commit muộn thì sửa upstream bản cài THIẾU sẽ bị gộp thành "xoá".
function reconstructBase(tplRel, version, root = PKG_ROOT) {
  if (!version) return null;
  const top = git(['rev-parse', '--show-toplevel'], { cwd: root });
  if (top.status !== 0) return null;
  // Package nằm ở thư mục con của repo (từ v1.40: xưởng ở AI-Assistant/xuong, ADR 0026) → vẫn dùng lịch sử, miễn
  // package.json của nó được git theo dõi; nằm trong node_modules của repo KHÁC → không dùng lịch sử của repo đó.
  try {
    if (fs.realpathSync(top.stdout) !== fs.realpathSync(root)) {
      if (/(^|[\\/])node_modules([\\/]|$)/.test(path.relative(fs.realpathSync(top.stdout), fs.realpathSync(root)))) return null;
      if (git(['ls-files', '--error-unmatch', 'package.json'], { cwd: root }).status !== 0) return null;
    }
  } catch { return null; }
  const log = git(['log', '--format=%H', '--', 'package.json'], { cwd: root });
  if (log.status !== 0) return null;
  let hit = null;
  for (const c of log.stdout.split('\n').filter(Boolean).slice(0, 400)) {
    const pj = git(['show', `${c}:./package.json`], { cwd: root }); // './' = tính từ thư mục package, không từ gốc repo
    try { if (JSON.parse(pj.stdout).version === version) hit = c; else if (hit) break; } catch { /* commit hỏng package.json → bỏ qua */ }
  }
  if (!hit) return null;
  const t = spawnSync('git', ['show', `${hit}:./${tplRel}`], { encoding: 'utf8', cwd: root });
  return t.status === 0 ? stampVersion(t.stdout, version) : null;
}
// Trả { state, note }: SAME | NEW | OK (bản cài chưa sửa tay → thay thẳng) | MERGED (giữ sửa tay) |
// CONFLICT (không ghi; để <dest>.ai-simple-merge) | HELD (thiếu bản gốc; để <dest>.ai-simple-new) | FORCED.
function mergeManaged(dest, nextRawIn, { keys = [], tplRel = null, oldVersion = null, force = false, root = PKG_ROOT } = {}) {
  const nextRaw = normEol(nextRawIn);
  const write = (content) => {
    // GIỮ quyền file cũ (đo trên dự án A: chmod 755 vô điều kiện làm .md/.yml hiện "đổi mode" trong git).
    const mode = fs.existsSync(dest) ? fs.statSync(dest).mode & 0o777 : (content.startsWith('#!') ? 0o755 : 0o644);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, content, 'utf8');
    try { fs.chmodSync(dest, mode); } catch { /* Windows */ }
  };
  if (!fs.existsSync(dest)) { write(nextRaw); writeBase(dest, nextRaw); return { state: 'NEW', note: 'cài mới' }; }
  const ours = normEol(fs.readFileSync(dest, 'utf8'));
  // Lần trước CONFLICT: user đã `mv <dest>.ai-simple-merge <dest>` và gỡ hết dấu xung đột → chốt bản gốc chờ
  // (bản mới của lần đó) thành bản gốc. Còn file .ai-simple-merge hoặc còn dấu <<<<<<< → coi như CHƯA giải.
  const pend = path.join(BASE_DIR, dest) + '.pending';
  if (fs.existsSync(pend) && !fs.existsSync(dest + '.ai-simple-merge') && !/^(<{7}|>{7}) /m.test(ours)) {
    writeBase(dest, fs.readFileSync(pend, 'utf8')); fs.rmSync(pend, { force: true });
  }
  const preserved = {};
  for (const k of keys) { const m = ours.match(new RegExp(`^${k}.*$`, 'm')); if (m) preserved[k] = m[0]; }
  const next = applyPreserved(nextRaw, preserved);
  const cfg = keys.length ? ` (config giữ: ${Object.keys(preserved).length}/${keys.length})` : '';
  if (ours === next) { writeBase(dest, nextRaw); return { state: 'SAME', note: 'đã khớp bản mới' }; }
  const bp = path.join(BASE_DIR, dest);
  let baseRaw = fs.existsSync(bp) ? normEol(fs.readFileSync(bp, 'utf8')) : null;
  let baseSrc = 'bản gốc đã lưu';
  if (!baseRaw && tplRel) { baseRaw = reconstructBase(tplRel, readVersionMarker(dest) || oldVersion, root); baseSrc = 'bản gốc dựng từ lịch sử git package'; }
  if (baseRaw) baseRaw = normEol(baseRaw);
  if (!baseRaw) {
    if (force) { fs.copyFileSync(dest, dest + '.bak'); write(next); writeBase(dest, nextRaw); return { state: 'FORCED', note: `GHI ĐÈ theo --force${cfg}; bản cũ: ${dest}.bak` }; }
    fs.writeFileSync(dest + '.ai-simple-new', next, 'utf8');
    return { state: 'HELD', note: `KHÔNG ghi đè — thiếu bản gốc để gộp, có thể mất phần project tự sửa. Bản mới: ${dest}.ai-simple-new (so tay rồi chép), hoặc chạy lại với --force để ghi đè (giữ .bak)` };
  }
  const base = applyPreserved(baseRaw, preserved);
  // v1.40: chưa sửa tay (ours === base) thì bản cũ đã nằm trong .ai-simple/base + git → KHÔNG để .bak (trước đây mỗi lần update
  // sinh một .bak cho MỌI tệp quản, khác bản mới đúng dòng version — rác chưa commit). .bak chỉ còn khi có phần project tự sửa (MERGED/FORCED).
  if (ours === base) { write(next); writeBase(dest, nextRaw); return { state: 'OK', note: `chưa sửa tay → thay bản mới${cfg}` }; }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ais-merge-'));
  try {
    const [fo, fb, fn] = ['ours', 'base', 'new'].map((n) => path.join(tmp, n));
    fs.writeFileSync(fo, ours); fs.writeFileSync(fb, base); fs.writeFileSync(fn, next);
    const r = spawnSync('git', ['merge-file', '-p', '-L', `${dest} (đang cài)`, '-L', 'bản gốc', '-L', `ai-simple v${PKG.version}`, fo, fb, fn], { encoding: 'utf8' });
    if (r.status === 0 && r.stdout === ours) { writeBase(dest, nextRaw); return { state: 'SAME', note: `gộp xong KHÔNG đổi gì (bản mới chỉ khác ở chỗ project đã tự sửa; ${baseSrc})` }; }
    if (r.status === 0) { fs.copyFileSync(dest, dest + '.bak'); write(r.stdout); writeBase(dest, nextRaw); return { state: 'MERGED', note: `gộp 3 chiều, GIỮ phần project tự sửa (${baseSrc})${cfg}; bản cũ: ${dest}.bak` }; }
    if (r.status > 0) {
      if (fs.existsSync(dest + '.ai-simple-merge')) return { state: 'CONFLICT', note: `đang chờ giải — ${dest}.ai-simple-merge đã có (KHÔNG ghi đè phần anh đang sửa dở). Giải xong: \`mv ${dest}.ai-simple-merge ${dest}\` rồi chạy lại update` };
      fs.writeFileSync(dest + '.ai-simple-merge', r.stdout, 'utf8');
      fs.mkdirSync(path.dirname(pend), { recursive: true }); fs.writeFileSync(pend, nextRaw, 'utf8');
      return { state: 'CONFLICT', note: `${r.status} chỗ xung đột — KHÔNG ghi. Sửa các khối <<<<<<< trong ${dest}.ai-simple-merge, rồi \`mv ${dest}.ai-simple-merge ${dest}\` và chạy lại update (lần đó mới chốt bản gốc)` };
    }
    return { state: 'CONFLICT', note: `git merge-file lỗi: ${(r.stderr || '').trim()}` };
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}

// ---------- update channel (kênh báo bản mới — 2 nguồn vì README document 2 đường cài) ----------
// GitHub là nguồn gốc (npm có thể trễ vài version — đã xảy ra thật, xem README ⚠ npx 404).
// LUẬT CHỐNG-OAN: mọi lỗi mạng/timeout/registry chết → trả null, KHÔNG BAO GIỜ throw hay kéo FAIL.
const UPDATE_SOURCES = {
  npm: 'https://registry.npmjs.org/ai-simple/latest',
  github: 'https://raw.githubusercontent.com/Long-Forfun/ai-simple--skill-product-dev/main/package.json',
};
const UPDATE_CACHE_TTL_S = 7 * 24 * 3600; // cache 7 ngày trong .git/ — không gọi mạng mỗi lần doctor

function semverCmp(a, b) {
  const pa = String(a).split('.').map((n) => parseInt(n, 10) || 0);
  const pb = String(b).split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0);
  return 0;
}

function updateCachePath() {
  const common = git(['rev-parse', '--git-common-dir']);
  if (common.status !== 0) return null;
  return path.join(path.resolve(process.cwd(), common.stdout), 'ai-simple', 'update-check.json');
}

async function fetchVersion(url, timeoutMs, fetchFn) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const res = await (fetchFn || fetch)(url, { signal: ctl.signal });
    if (!res.ok) return null;
    const j = await res.json();
    return typeof j.version === 'string' ? j.version : null;
  } catch { return null; } finally { clearTimeout(t); }
}

async function checkLatestVersion({ fetchFn = null, cachePath = undefined, now = Date.now(), timeoutMs = 3000 } = {}) {
  // Trả { latest, source, npm, github, cached? } hoặc null (offline/tắt/không có dữ liệu).
  if (process.env.AI_SIMPLE_NO_UPDATE_CHECK === '1') return null;
  const cp = cachePath === undefined ? updateCachePath() : cachePath; // truyền null = không cache (self-test)
  if (cp) {
    try {
      const c = JSON.parse(fs.readFileSync(cp, 'utf8'));
      if (now / 1000 - c.checked_epoch < UPDATE_CACHE_TTL_S && c.latest) return { ...c, cached: true };
    } catch { /* cache hỏng/chưa có — đi hỏi mạng */ }
  }
  const [npmV, ghV] = await Promise.all([
    fetchVersion(UPDATE_SOURCES.npm, timeoutMs, fetchFn),
    fetchVersion(UPDATE_SOURCES.github, timeoutMs, fetchFn),
  ]);
  if (!npmV && !ghV) return null;
  const source = ghV && (!npmV || semverCmp(ghV, npmV) > 0) ? 'github' : 'npm';
  const result = { latest: source === 'github' ? ghV : npmV, source, npm: npmV, github: ghV };
  if (cp) {
    try {
      fs.mkdirSync(path.dirname(cp), { recursive: true });
      fs.writeFileSync(cp, JSON.stringify({ ...result, checked_epoch: Math.floor(now / 1000) }), 'utf8');
    } catch { /* .git read-only (worktree/CI) — check vẫn chạy, chỉ mất cache */ }
  }
  return result;
}

function updateCommandFor(up) {
  // npm có bản mới nhất → đường npm (ngắn); npm trễ → đường GitHub (README ⚠ đã document)
  return up.npm && semverCmp(up.npm, up.latest) === 0
    ? 'npx ai-simple@latest update'
    : 'npx github:Long-Forfun/ai-simple--skill-product-dev update';
}

function parseChangelogDelta(text, fromV, toV) {
  // Trích các mục CHANGELOG trong khoảng (fromV, toV] — mới nhất trước.
  // RE-APPLY convention: dòng `**RE-APPLY**: <việc project tiêu thụ cần làm lại>` trong mục version.
  // BUG THẬT đã bắt trên dữ liệu sống (v1.17.1): CHANGELOG.md trên Windows là CRLF (.gitattributes chỉ
  // ép eol=lf cho *.sh), mà trong JS `.` KHÔNG khớp `\r` (nó là line terminator) → `(.+)$` fail →
  // checklist RE-APPLY chết IM LẶNG, `update` in "không có — update xong là xong" dù CHANGELOG có 5 dòng.
  // Fixture cũ dùng chuỗi LF ghép trong code nên không bao giờ chạm ca này. Chuẩn hoá trước khi parse.
  text = String(text).replace(/\r\n?/g, '\n');
  const heads = [];
  const re = /^## v([0-9][\w.\-]*)[^\n]*$/gm;
  let m;
  while ((m = re.exec(text))) heads.push({ version: m[1], title: m[0].replace(/^## /, ''), index: m.index, end: m.index + m[0].length });
  const out = [];
  for (let i = 0; i < heads.length; i++) {
    const h = heads[i];
    if (semverCmp(h.version, fromV) <= 0 || semverCmp(h.version, toV) > 0) continue;
    const body = text.slice(h.end, i + 1 < heads.length ? heads[i + 1].index : text.length);
    // v1.19.0 (audit độc lập 2026-08-16, M3) — GOM DÒNG NỐI: CHANGELOG xuống dòng theo lề ~100 ký tự,
    // regex một-dòng cắt checklist giữa câu (3/8 mục bị cụt, mất đúng phần "phải làm gì"). Dòng tiếp
    // theo được coi là phần nối khi nó thụt lề và KHÔNG mở bullet/heading mới.
    const reapply = [];
    const lines = body.split('\n');
    for (let li = 0; li < lines.length; li++) {
      const rm = lines[li].match(/^\s*(?:[-*]\s+)?\*\*RE-APPLY\*\*:\s*(.+)$/);
      if (!rm) continue;
      let acc = rm[1].trim();
      for (let k = li + 1; k < lines.length; k++) {
        const nx = lines[k];
        if (!/^\s{2,}\S/.test(nx)) break;            // hết thụt lề → hết đoạn
        if (/^\s*(?:[-*]\s+|#{1,6}\s)/.test(nx)) break; // bullet/heading mới → mục khác
        acc += ' ' + nx.trim();
        li = k;
      }
      reapply.push(acc);
    }
    out.push({ version: h.version, title: h.title, reapply });
  }
  return out;
}

// ---------- junction skill (Wave 3 — collision-fix, dùng chung init/update) ----------
// Kế hoạch hội đồng: init cũ SKIP im lặng MỌI đích tồn tại → bản copy STALE tiếp tục được load
// (đo thật: dự án A có thư mục thật ai-simple-product-dev description còn "12 nguyên tắc").
// Luật mới: junction sẵn → no-op có báo (idempotent); THƯ MỤC THẬT → in tóm tắt khác biệt, chỉ thay
// khi có cờ consent --replace-stale-skills (vết trong lịch sử lệnh): backup <tên>.bak rồi thay junction —
// không tự xoá, không SKIP im lặng; .bak đã tồn tại → báo và dừng phần đó (không bak-2 vô hạn).
function skillDesc(dir) {
  try {
    const m = fs.readFileSync(path.join(dir, 'SKILL.md'), 'utf8').match(/^description:\s*(.*)$/m);
    return m ? m[1].slice(0, 90) : '(không đọc được description)';
  } catch { return '(không có SKILL.md)'; }
}
// v1.40 (ADR 0026): liên kết đang trỏ vào đường PHÁT HÀNH cũ `…/ai-simple-framework-for-coding/skills/<skill>` mà nguồn thật nay là
// `…/AI-Assistant/xuong/skills/<skill>` → đổi đích (chỉ gỡ/đặt lại liên kết, không đụng thư mục thật). Liên kết trỏ chỗ khác (user tự đặt) giữ nguyên.
// Trả 'retargeted' | 'err' | null (không phải ca này).
function retargetStaleJunction(src, dst, name, log = console.log) {
  let tgt = null; try { tgt = fs.readlinkSync(dst); } catch { return null; }
  if (!(tgt && /[\\/]ai-simple-framework-for-coding[\\/]skills[\\/][^\\/]+[\\/]?$/.test(tgt) && fs.existsSync(src))) return null;
  let same = false; try { same = fs.realpathSync(path.resolve(path.dirname(dst), tgt)) === fs.realpathSync(src); } catch { /* đích cũ đã hỏng → coi như khác */ }
  if (same) return null;
  try { fs.unlinkSync(dst); fs.symlinkSync(src, dst, 'junction'); log(`  OK    .claude/skills/${name} — đổi đích từ ${tgt} sang nguồn xưởng ${src}`); return 'retargeted'; }
  catch (e) { log(`  WARN  .claude/skills/${name}: không đổi được đích liên kết (${e.code || e.message}) — \`ln -sfn ${src} ${dst}\``); return 'err'; }
}
function installSkillJunction(src, dst, name, { replaceStale = false, log = console.log } = {}) {
  let st = null; try { st = fs.lstatSync(dst); } catch { /* chưa có */ }
  if (st && st.isSymbolicLink()) {
    const rt = retargetStaleJunction(src, dst, name, log); if (rt) return rt;
    log(`  OK    .claude/skills/${name} — junction sẵn có (no-op)`); return 'ok';
  }
  if (st && st.isDirectory()) {
    log(`  WARN  .claude/skills/${name} là THƯ MỤC THẬT (bản copy — sẽ drift, không nhận update):`);
    log(`        bản tại chỗ : ${skillDesc(dst)}`);
    log(`        bản package : ${skillDesc(src)}`);
    if (!replaceStale) { log(`        → chạy lại với --replace-stale-skills để backup ${name}.bak + thay junction (không tự xoá)`); return 'stale-kept'; }
    const bak = dst + '.bak';
    if (fs.existsSync(bak)) { log(`        BACKUP đã tồn tại: ${bak} — dọn/di chuyển rồi chạy lại (không backup đè)`); return 'bak-exists'; }
    fs.renameSync(dst, bak);
    log(`        OK backup → ${bak}`);
  } else if (st) { log(`  WARN  .claude/skills/${name}: tồn tại nhưng không phải junction/thư mục — bỏ qua`); return 'odd'; }
  try {
    fs.symlinkSync(src, dst, 'junction'); // Windows: junction không cần admin; POSIX: dir symlink
    log(`  OK    .claude/skills/${name} (junction → package — không copy, chống drift)`);
    return 'created';
  } catch (e) { log(`  WARN  .claude/skills/${name}: không tạo được junction (${e.code || e.message}) — tạo tay theo README §Cài 5 skill`); return 'err'; }
}
// v1.28.0 — kho nhớ cấp USER (tầng 2 của bộ nhớ theo vai): gu của user cho từng vai chuyên gia, dùng chung
// MỌI repo trên MÁY NÀY. Owner chốt 2026-11-26: chỉ lưu trên máy, không remote. Có git local để hoàn tác.
// Mỗi project trỏ tới bằng liên kết .claude/ai-simple-user (per-machine, gitignore — giống junction skill).
const USER_LINK = path.join('.claude', 'ai-simple-user');
// v1.38 (ADR 0025) — công ty đã cài mà repo chưa khai khách: nhắc (WARN, không chặn; lượt ghi "chưa xếp"). Không hỏi tương tác: init/update chạy không có người ngồi.
function khachHint() {
  try { if (require('../lib/company.js').companyInstalled() && !require('../lib/khach.js').khachOf(process.cwd())) console.log('  WARN  repo chưa khai KHÁCH (lượt ghi "chưa xếp") — `npx ai-simple team khach <mã>` (mã chữ thường, ví dụ khach-a; một repo chỉ thuộc một khách)'); } catch { /* */ }
}
function userHomeDir() { return process.env.AI_SIMPLE_USER_HOME || path.join(os.homedir(), '.ai-simple-user'); }
function ensureUserHome({ home = userHomeDir(), link = USER_LINK, log = console.log } = {}) {
  // v1.29.0 — owner muốn một nhân viên đã nạp trí nhớ dùng được ở mọi repo, mọi máy, mọi phiên cloud: kho nhớ cấp user
  // có thể là clone của MỘT repo riêng tư do user chỉ định qua AI_SIMPLE_USER_REMOTE (đặt ở môi trường, ngoài thứ agent
  // ghi được). Chỉ clone khi kho chưa tồn tại — không bao giờ đè kho đang có.
  const remote = process.env.AI_SIMPLE_USER_REMOTE;
  const empty = !fs.existsSync(home) || fs.readdirSync(home).length === 0;
  if (remote && empty) {
    const r = spawnSync('git', ['clone', '-q', remote, home], { encoding: 'utf8' });
    log(r.status === 0 ? `  OK    ${home} — kho nhớ cấp user lấy về từ remote của user (đồng bộ: \`ai-simple user sync\`)`
      : `  WARN  không clone được kho nhớ cấp user từ AI_SIMPLE_USER_REMOTE — dùng kho trống trên máy (${(r.stderr || '').trim().split('\n').pop() || 'lỗi git'})`);
  }
  for (const d of ['agent-memory', 'learning', 'logic']) fs.mkdirSync(path.join(home, d), { recursive: true });
  if (!fs.existsSync(path.join(home, '.git'))) {
    const r = spawnSync('git', ['init', '-q', home], { encoding: 'utf8' });
    log(r.status === 0 ? `  OK    ${home} — kho nhớ cấp user, git local không remote (sửa sai bằng git revert)`
      : `  WARN  ${home}: không git init được — tầng nhớ cấp user sẽ không có lịch sử để hoàn tác`);
  }
  let st = null; try { st = fs.lstatSync(link); } catch { /* chưa có */ }
  if (st && st.isSymbolicLink()) { log(`  OK    ${link} — liên kết kho nhớ cấp user sẵn có (no-op)`); return 'ok'; }
  if (st) { log(`  WARN  ${link} tồn tại nhưng không phải liên kết — bỏ qua (dời đi rồi chạy lại)`); return 'odd'; }
  fs.mkdirSync(path.dirname(link), { recursive: true });
  try {
    fs.symlinkSync(home, link, 'junction');
    log(`  OK    ${link} → ${home} (agent mọi repo đọc chung gu của user theo vai)`);
    return 'created';
  } catch (e) { log(`  WARN  ${link}: không tạo được liên kết (${e.code || e.message}) — agent chỉ còn bộ nhớ của repo`); return 'err'; }
}
// `ai-simple user status|sync` — xem và đồng bộ kho nhớ cấp user. sync = pull --ff-only rồi push; hai bên lệch nhau thì
// DỪNG và báo (không tự gộp, không stash, không force — trí nhớ của user không được mất vì một lần gộp máy).
function userGit(home, args) { return spawnSync('git', ['-C', home, ...args], { encoding: 'utf8' }); }
function userStatus(home = userHomeDir()) {
  const L = [`── kho nhớ cấp user: ${home}`];
  if (!fs.existsSync(path.join(home, '.git'))) { L.push('  chưa có — chạy `ai-simple init` ở một project'); return { code: 0, out: L.join('\n') }; }
  const remote = userGit(home, ['remote', 'get-url', 'origin']);
  L.push(remote.status === 0 ? `  remote: có (origin) — dùng chung được ở máy khác và phiên cloud` : '  remote: KHÔNG — chỉ trên máy này (máy khác và phiên cloud không thấy)');
  const dirty = userGit(home, ['status', '--porcelain']).stdout.trim();
  if (dirty) L.push(`  có ${dirty.split('\n').length} thay đổi chưa commit — commit trước khi sync`);
  const md = path.join(home, 'agent-memory');
  if (fs.existsSync(md)) for (const f of fs.readdirSync(md).filter((x) => x.endsWith('.md') && x !== 'README.md').sort()) {
    const n = (fs.readFileSync(path.join(md, f), 'utf8').match(/^- \[M-\d+\]/gm) || []).length;
    L.push(`  ${f.replace(/\.md$/, '')}: ${n} mục`);
  }
  return { code: 0, out: L.join('\n') };
}
function userSync(home = userHomeDir()) {
  if (!fs.existsSync(path.join(home, '.git'))) return { code: 1, out: 'chưa có kho nhớ cấp user — chạy `ai-simple init` ở một project' };
  if (userGit(home, ['remote', 'get-url', 'origin']).status !== 0) return { code: 1, out: 'kho nhớ cấp user chưa có remote — user tự thêm: git -C ' + home + ' remote add origin <repo riêng tư của bạn> (agent không tự thêm remote)' };
  if (userGit(home, ['status', '--porcelain']).stdout.trim()) return { code: 1, out: 'còn thay đổi chưa commit trong kho nhớ cấp user — commit rồi sync lại' };
  const hasHead = userGit(home, ['rev-parse', '--verify', '-q', 'HEAD']).status === 0;
  const br = hasHead ? userGit(home, ['rev-parse', '--abbrev-ref', 'HEAD']).stdout.trim() : '';
  const fetch = userGit(home, ['fetch', '-q', 'origin']);
  if (fetch.status !== 0) return { code: 1, out: 'không tới được remote: ' + (fetch.stderr || '').trim().split('\n').pop() };
  const remoteHas = br && userGit(home, ['rev-parse', '--verify', '-q', `origin/${br}`]).status === 0;
  if (remoteHas) {
    const pull = userGit(home, ['merge', '--ff-only', '-q', `origin/${br}`]);
    if (pull.status !== 0) return { code: 1, out: 'kho trên máy và remote đã LỆCH nhau (cả hai bên có sửa) — không tự gộp. Xem: git -C ' + home + ' log --oneline --graph --all -10, gộp tay rồi sync lại' };
  }
  if (!hasHead) return { code: 0, out: 'kho trên máy chưa có commit nào — chưa có gì để đẩy' };
  const push = userGit(home, ['push', '-q', '-u', 'origin', br]);
  return push.status === 0 ? { code: 0, out: `đã đồng bộ kho nhớ cấp user (${br})` } : { code: 1, out: 'push bị từ chối: ' + (push.stderr || '').trim().split('\n').pop() };
}
function cmdUser(sub) {
  const r = sub === 'sync' ? userSync() : sub === 'status' || !sub ? userStatus() : { code: 2, out: 'dùng: ai-simple user <status|sync>' };
  console.log(r.out); process.exit(r.code);
}
function ensureUserLayer() {
  try {
    const gi = fs.existsSync('.gitignore') ? fs.readFileSync('.gitignore', 'utf8') : '';
    if (!gi.includes('.claude/ai-simple-user')) {
      fs.appendFileSync('.gitignore', `${gi.endsWith('\n') || gi === '' ? '' : '\n'}# Kho nhớ cấp user per-machine (ai-simple init) — gu riêng của user, cấm commit vào repo\n.claude/ai-simple-user\n`);
      console.log('  OK    .gitignore += .claude/ai-simple-user');
    }
  } catch { /* gitignore read-only: doctor sẽ nhắc */ }
  ensureUserHome();
  // v1.40 — sổ repo tiêu thụ (~/.ai-simple-user/repos.json) cho `lan-ban`; repo trong thư mục tạm (self-test, stranger-path) không vào sổ.
  try { const real = fs.realpathSync(process.cwd()); if (!real.startsWith(fs.realpathSync(os.tmpdir()))) require('../lib/lan-ban.js').register(process.cwd()); } catch { /* ghi sổ không bao giờ làm hỏng init/update */ }
}
function warnTrackedSkillPaths() {
  const tr = git(['ls-files', '.claude/skills/']);
  if (tr.status === 0 && tr.stdout.trim()) {
    console.log('  WARN  git đang TRACK path dưới .claude/skills/ (gitignore BẤT LỰC với file đã track — commit sẽ tái diễn copy=drift #08/#10):');
    console.log(tr.stdout.split('\n').slice(0, 3).map((l) => '        ' + l).join('\n'));
    console.log('        → gỡ index (KHÔNG đụng working tree/junction): git rm -r --cached .claude/skills/<tên> rồi commit');
  }
}

function copyTemplate(src, dest, { force = false, transform = null } = {}) {
  if (fs.existsSync(dest) && !force) return { action: 'SKIP (đã tồn tại — dùng --force để ghi đè, hoặc `update` để nâng cấp giữ config)', dest };
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  let content = fs.readFileSync(src, 'utf8');
  content = stampVersion(content);
  if (transform) content = transform(content);
  fs.writeFileSync(dest, content, 'utf8'); // Node ghi UTF-8 không BOM — an toàn tiếng Việt
  try { fs.chmodSync(dest, 0o755); } catch { /* Windows: không cần */ }
  return { action: 'OK', dest };
}

// LƯU Ý replacement: luôn dùng REPLACER FUNCTION (() => line) thay vì chuỗi —
// config chứa "$'" (vd regex kết thúc $') sẽ bị String.replace hiểu là "phần sau match"
// và nhân bản file (bug bắt được khi tự test v1.1.0).
const STACKS = {
  supabase: null, // default trong template
  prisma: (c) => c
    .replace(/^MIGRATIONS_PATTERN=.*$/m, () => "MIGRATIONS_PATTERN='prisma/migrations/.*\\.sql$'")
    .replace(/^SELF_TEST_MIGRATION_SAMPLE=.*$/m, () => "SELF_TEST_MIGRATION_SAMPLE='prisma/migrations/20240101000000_init/migration.sql'"),
  custom: (c) => c, // giữ default, người dùng tự sửa CONFIG — doctor sẽ nhắc qua self-test
};

const FILES = [
  { tpl: 'CLAUDE.md.template',               dest: 'CLAUDE.md',                              stackable: false },
  { tpl: 'app-map-README.md.template',       dest: 'docs/app-map/README.md',                 stackable: false },
  { tpl: 'pre-commit.hook.template',         dest: '.githooks/pre-commit',                   stackable: true  },
  { tpl: 'doc-health-report.sh.template',    dest: 'scripts/doc-health-report.sh',           stackable: false },
  { tpl: 'fl.command.md.template',           dest: '.claude/commands/fl.md',                 stackable: false },
  { tpl: 'audit.command.md.template',        dest: '.claude/commands/audit.md',              stackable: false },
  { tpl: 'learn.command.md.template',        dest: '.claude/commands/learn.md',              stackable: false },
  { tpl: 'giao.command.md.template',         dest: '.claude/commands/giao.md',               stackable: false },
  { tpl: 'context-router.agent.md.template', dest: '.claude/agents/context-router.md',       stackable: false },
  // v1.27.0 (ADR 004) — agent chuyên gia = vỏ mỏng trỏ skill + bộ nhớ theo vai trong git (docs/agent-memory)
  { tpl: 'ba-expert.agent.md.template',       dest: '.claude/agents/ba-expert.md',            stackable: false },
  { tpl: 'ui-expert.agent.md.template',       dest: '.claude/agents/ui-expert.md',            stackable: false },
  { tpl: 'security-expert.agent.md.template', dest: '.claude/agents/security-expert.md',      stackable: false },
  { tpl: 'verifier.agent.md.template',        dest: '.claude/agents/verifier.md',             stackable: false },
  // v1.29.0 — đủ đội hình cố định theo vòng đời việc: đặc tả kỹ thuật → dựng giao diện / code logic → kiểm thử (QC = verifier ở trên)
  { tpl: 'srd-expert.agent.md.template',      dest: '.claude/agents/srd-expert.md',           stackable: false },
  { tpl: 'frontend-dev.agent.md.template',    dest: '.claude/agents/frontend-dev.md',         stackable: false },
  { tpl: 'coder.agent.md.template',           dest: '.claude/agents/coder.md',                stackable: false },
  { tpl: 'qa.agent.md.template',              dest: '.claude/agents/qa.md',                   stackable: false },
  { tpl: 'devops.agent.md.template',          dest: '.claude/agents/devops.md',               stackable: false },
  { tpl: 'owner-proxy.agent.md.template',     dest: '.claude/agents/owner-proxy.md',          stackable: false },
  { tpl: 'architect.agent.md.template',       dest: '.claude/agents/architect.md',            stackable: false },
  { tpl: 'compat-qa.agent.md.template',       dest: '.claude/agents/compat-qa.md',            stackable: false },
  { tpl: 'vendor-manager.agent.md.template',  dest: '.claude/agents/vendor-manager.md',       stackable: false },
  { tpl: 'optimizer.agent.md.template',       dest: '.claude/agents/optimizer.md',            stackable: false },
  { tpl: 'patch-keeper.agent.md.template',    dest: '.claude/agents/patch-keeper.md',         stackable: false },
  { tpl: 'db-expert.agent.md.template',       dest: '.claude/agents/db-expert.md',            stackable: false },
  { tpl: 'mobile-dev.agent.md.template',      dest: '.claude/agents/mobile-dev.md',           stackable: false },
  { tpl: 'prototype-planner.agent.md.template',    dest: '.claude/agents/prototype-planner.md',         stackable: false },
  { tpl: 'proportion-expert.agent.md.template', dest: '.claude/agents/proportion-expert.md',   stackable: false },
  { tpl: 'doc-writer.agent.md.template',      dest: '.claude/agents/doc-writer.md',           stackable: false },
  { tpl: 'video-producer.agent.md.template',  dest: '.claude/agents/video-producer.md',       stackable: false },
  { tpl: 'mkt-video.agent.md.template',       dest: '.claude/agents/mkt-video.md',            stackable: false },
  // v1.32.0 — khối Vận hành & Khách hàng + hai vai chuyên môn thiếu (ADR 004 §v1.32)
  { tpl: 'sre-monitor.agent.md.template',     dest: '.claude/agents/sre-monitor.md',          stackable: false },
  { tpl: 'cskh.agent.md.template',            dest: '.claude/agents/cskh.md',                 stackable: false },
  { tpl: 'data-analyst.agent.md.template',    dest: '.claude/agents/data-analyst.md',         stackable: false },
  { tpl: 'privacy-officer.agent.md.template', dest: '.claude/agents/privacy-officer.md',      stackable: false },
  { tpl: 'payment-officer.agent.md.template', dest: '.claude/agents/payment-officer.md',      stackable: false },
  { tpl: 'module-packager.agent.md.template', dest: '.claude/agents/module-packager.md',      stackable: false },
  { tpl: 'email-officer.agent.md.template',   dest: '.claude/agents/email-officer.md',        stackable: false },
  { tpl: 'voice-config-expert.agent.md.template', dest: '.claude/agents/voice-config-expert.md', stackable: false },
  { tpl: 'reverse-engineer.agent.md.template', dest: '.claude/agents/reverse-engineer.md',    stackable: false },
  { tpl: 'arch-critic.agent.md.template',     dest: '.claude/agents/arch-critic.md',          stackable: false },
  // v1.40.0 — đội làm lại UI/UX 4 pha (vai chuyên biệt, chỉ vào repo khi có trong bien-che.json; nguồn msitarzewski/agency-agents MIT, xem NOTICE.md)
  { tpl: 'ux-researcher.agent.md.template', dest: '.claude/agents/ux-researcher.md', stackable: false },
  { tpl: 'workflow-architect.agent.md.template', dest: '.claude/agents/workflow-architect.md', stackable: false },
  { tpl: 'dx-engineer.agent.md.template', dest: '.claude/agents/dx-engineer.md', stackable: false },
  { tpl: 'ux-architect.agent.md.template', dest: '.claude/agents/ux-architect.md', stackable: false },
  { tpl: 'ui-designer.agent.md.template', dest: '.claude/agents/ui-designer.md', stackable: false },
  { tpl: 'frontend-developer.agent.md.template', dest: '.claude/agents/frontend-developer.md', stackable: false },
  { tpl: 'evidence-collector.agent.md.template', dest: '.claude/agents/evidence-collector.md', stackable: false },
  { tpl: 'accessibility-auditor.agent.md.template', dest: '.claude/agents/accessibility-auditor.md', stackable: false },
  { tpl: 'ui-finish-gate-reviewer.agent.md.template', dest: '.claude/agents/ui-finish-gate-reviewer.md', stackable: false },
  { tpl: 'dep-audit.workflow.yml.template',   dest: 'docs/_templates/dep-audit.workflow.yml.template', stackable: false },
  { tpl: 'agent-memory-README.md.template',   dest: 'docs/agent-memory/README.md',            stackable: false },
  { tpl: 'doc-health.workflow.yml.template', dest: '.github/workflows/doc-health.yml',       stackable: false, optionalFlag: 'no-workflow' },
  // Bộ template viết-doc để dành trong repo (copy khi cần viết doc mới)
  { tpl: 'app-map-doc.md.template',          dest: 'docs/_templates/app-map-doc.md.template',          stackable: false },
  { tpl: 'ADR.md.template',                  dest: 'docs/_templates/ADR.md.template',                  stackable: false },
  { tpl: 'runbook.md.template',              dest: 'docs/_templates/runbook.md.template',              stackable: false },
  { tpl: 'state-registry.md.template',       dest: 'docs/_templates/state-registry.md.template',       stackable: false },
  { tpl: 'ops-schedules.md.template',        dest: 'docs/_templates/ops-schedules.md.template',        stackable: false },
  { tpl: 'ops-external-services.md.template',dest: 'docs/_templates/ops-external-services.md.template',stackable: false },
  { tpl: 'contract-doc.md.template',         dest: 'docs/_templates/contract-doc.md.template',         stackable: false },
  // v1.27.0 — 2 doc TUỲ CHỌN, không gate: chuẩn kỹ thuật chung (quy ước của công ty/đội) + thiết kế kỹ thuật cho phần không UI
  { tpl: 'engineering-standards.md.template',dest: 'docs/_templates/engineering-standards.md.template',stackable: false },
  { tpl: 'tech-design.md.template',          dest: 'docs/_templates/tech-design.md.template',          stackable: false },
  // Wave 3 — template SỐNG TRONG SKILL (self-contained; tpl chứa '/' = path từ PKG_ROOT, không qua templates/)
  { tpl: 'skills/security-logic/security-review.md.template', dest: 'docs/_templates/security-review.md.template', stackable: false },
  { tpl: 'skills/ui-design-logic/design-spec.md.template',    dest: 'docs/_templates/design-spec.md.template',     stackable: false },
];

function runSelfTests() {
  const results = [];
  if (fs.existsSync('.githooks/pre-commit')) {
    const r = sh(['.githooks/pre-commit', '--self-test']);
    results.push({ name: 'hook --self-test', ok: r.status === 0, out: r.stdout + r.stderr });
  } else results.push({ name: 'hook --self-test', ok: false, out: '.githooks/pre-commit không tồn tại' });
  if (fs.existsSync('scripts/doc-health-report.sh')) {
    const r = sh(['scripts/doc-health-report.sh', '--self-test']);
    results.push({ name: 'report --self-test', ok: r.status === 0, out: r.stdout + r.stderr });
  } else results.push({ name: 'report --self-test', ok: false, out: 'scripts/doc-health-report.sh không tồn tại' });
  return results;
}

// ---------- commands ----------
function cmdInit(args) {
  if (!inGitRepo()) { console.error('FAIL: không phải git repo. Chạy `git init` trước — toàn bộ enforcement sống trên git.'); process.exit(1); }
  const stack = (args.stack || 'supabase').toLowerCase();
  if (!(stack in STACKS)) { console.error(`FAIL: --stack phải là ${Object.keys(STACKS).join('|')}`); process.exit(1); }
  // M7: nhận ĐỦ các tên profile trong SKILL.md — về bộ file, mọi profile ≠ tiny cài như core
  // (khác biệt giữa scale/contracts/ops/optimization/parallel nằm ở NGUYÊN TẮC KÍCH HOẠT
  // trong SKILL.md/methodology, không phải ở file cài — in note cho rõ, đừng FAIL người dùng).
  const PROFILES = ['tiny', 'core', 'full', 'scale', 'contracts', 'ops', 'optimization', 'parallel', 'security'];
  const profile = (args.profile || '').toLowerCase();
  if (profile && !PROFILES.includes(profile)) { console.error(`FAIL: --profile phải là ${PROFILES.join('|')}`); process.exit(1); }
  if (profile && !['tiny', 'core', 'full', ''].includes(profile))
    console.log(`Profile '${profile}': bộ file cài giống core — khác biệt là nguyên tắc nào BẬT (xem SKILL.md §Bước 0 + methodology tương ứng).\n`);

  // R18 — auto-detect: gợi ý profile theo tải thật, không theo đức tin
  const tracked = git(['ls-files']);
  const fileCount = tracked.status === 0 && tracked.stdout ? tracked.stdout.split('\n').length : 0;
  if (!profile && fileCount > 0 && fileCount < 10)
    console.log(`GỢI Ý (R19): repo chỉ ${fileCount} file — cân nhắc \`ai-simple init --profile tiny\` (chỉ CLAUDE.md + risk tier, chi phí ≈ 0; scale-up sau qua doctor).\n`);

  console.log(`ai-simple v${PKG.version} — init (stack: ${stack}${profile ? `, profile: ${profile}` : ''})\n`);

  // R19 — profile tiny: chỉ CLAUDE.md bản TINY (01 + 06, KHÔNG tham chiếu /fl, hook,
  // app-map — những thứ tiny cố ý không cài; M8: template full ở đây = AI gọi lệnh ma).
  if (profile === 'tiny') {
    const r = copyTemplate(TPL('CLAUDE.tiny.md.template'), 'CLAUDE.md', { force: !!args.force });
    console.log(`  ${r.action === 'OK' ? 'OK   ' : 'SKIP '} CLAUDE.md (bản tiny)`);
    console.log('\nProfile tiny: xong. Khi repo lớn (≥ 30 file / có DB / nhiều flow) chạy lại `ai-simple init` để lên core — doctor sẽ nhắc.');
    process.exit(0);
  }

  // v1.33.0 (ADR 005) — công ty đã cài ở cấp người dùng → KHÔNG chép 26 vai: vai lõi đã có ở ~/.claude/agents,
  // vai chuyên biệt chỉ chép khi có trong .ai-simple/bien-che.json. --local hoặc chưa có công ty → đủ đội như v1.32.
  const company = require('../lib/company.js');
  const wantRoles = new Set(company.projectRoles(process.cwd(), { local: !!args.local }));
  if (company.companyInstalled() && !args.local) {
    if (!company.readBienChe(process.cwd())) { company.writeBienChe(process.cwd(), company.suggest(process.cwd()).vai); console.log('  OK    .ai-simple/bien-che.json — biên chế đề xuất theo dấu vết repo (sửa: `ai-simple team bien-che them|bo <vai>`)'); }
    console.log(`  INFO  công ty đã cài: vai lõi dùng bản cấp người dùng; chép vào repo ${wantRoles.size} vai chuyên biệt theo biên chế (đủ đội cho người clone không có công ty: --local)`);
  }
  for (const f of FILES) {
    if (f.optionalFlag && args[f.optionalFlag]) { console.log(`  SKIP  ${f.dest} (--${f.optionalFlag})`); continue; }
    const roleM = f.dest.match(/^\.claude\/agents\/(.+)\.md$/);
    if (roleM && ROSTER.includes(roleM[1]) && !wantRoles.has(roleM[1]) && !fs.existsSync(f.dest)) continue;
    const transform = f.stackable ? STACKS[stack] : null;
    const r = copyTemplate(f.tpl.includes('/') ? path.join(PKG_ROOT, f.tpl) : TPL(f.tpl), f.dest, { force: !!args.force, transform });
    console.log(`  ${r.action === 'OK' ? 'OK   ' : 'SKIP '} ${f.dest}${r.action.startsWith('SKIP') ? ' — đã tồn tại' : ''}`);
    // v1.25.0 — lưu bản gốc cho file `update` quản, để lần update sau gộp 3 chiều (không xoá sửa tay).
    if (r.action === 'OK' && UPDATE_MANAGED.has(f.dest)) writeBase(f.dest, stampVersion(fs.readFileSync(TPL(f.tpl), 'utf8')));
  }

  // v1.31.0 — log đội TỰ ĐỘNG: chép lib/team.js thành .claude/hooks/ai-simple-team.js + GHÉP (không đè) hook vào .claude/settings.json
  for (const m of require('../lib/team.js').installTeamHook(process.cwd(), path.join(PKG_ROOT, 'lib', 'team.js'))) console.log(`  ${m.status.padEnd(5)} ${m.msg}`);
  khachHint();
  const hp = git(['config', 'core.hooksPath', '.githooks']);
  console.log(`  ${hp.status === 0 ? 'OK   ' : 'FAIL '} git config core.hooksPath .githooks`);

  // Phần NÃO: junction 4 skill vào .claude/skills — hội đồng 2026-08-13: init chưa từng cài skill,
  // project tiêu thụ chỉ có mỗi ai-simple-product-dev trong .claude/skills, còn dòng wire
  // design-verify trỏ đường dẫn không ai tạo. JUNCTION, KHÔNG COPY (bài học #08/#10: copy = drift).
  const skillsSrc = path.join(PKG_ROOT, 'skills');
  if (fs.existsSync(skillsSrc)) {
    fs.mkdirSync(path.join('.claude', 'skills'), { recursive: true });
    // Junction là artifact PER-MACHINE — git trên Windows recurse junction thành BẢN COPY đầy đủ
    // khi add (đo thật 2026-08-14: 29 file trùng lặp suýt vào commit) = đúng "copy = drift" #08/#10.
    // → tự thêm gitignore, mỗi máy clone chạy lại `ai-simple init` để có junction.
    try {
      const gi = fs.existsSync('.gitignore') ? fs.readFileSync('.gitignore', 'utf8') : '';
      if (!gi.includes('.claude/skills/')) {
        fs.appendFileSync('.gitignore', `${gi.endsWith('\n') || gi === '' ? '' : '\n'}# Junction skill per-machine (ai-simple init) — cam commit: git recurse junction = copy = drift\n.claude/skills/\n`);
        console.log('  OK    .gitignore += .claude/skills/ (junction không được commit)');
      }
    } catch { /* gitignore read-only: bỏ qua, doctor sẽ nhắc */ }
    for (const s of fs.readdirSync(skillsSrc)) {
      const src = path.join(skillsSrc, s);
      if (!fs.statSync(src).isDirectory()) continue;
      installSkillJunction(src, path.join('.claude', 'skills', s), s, { replaceStale: !!args['replace-stale-skills'] });
    }
    warnTrackedSkillPaths();
  }
  ensureUserLayer();

  console.log('\nSelf-test (tin instrument sau khi nó tự chứng minh):');
  let failed = false;
  for (const t of runSelfTests()) {
    console.log(`  ${t.ok ? 'PASS ' : 'FAIL '} ${t.name}`);
    if (!t.ok) { failed = true; console.log(t.out.split('\n').map((l) => '        ' + l).join('\n')); }
  }
  if (stack === 'custom') console.log('\nLƯU Ý stack custom: sửa CONFIG trong .githooks/pre-commit (MIGRATIONS_PATTERN, SELF_TEST_*) rồi chạy `ai-simple doctor`.');
  console.log('\nTiếp theo: điền placeholder {{...}} trong CLAUDE.md; doc gắn code khai covers:/last_verified:/ttl_days:;');
  console.log('máy clone mới chỉ cần chạy lại: git config core.hooksPath .githooks (hoặc `ai-simple doctor` sẽ nhắc).');
  // v1.11.0 — PreToolUse guard là OPT-IN: chỉ IN hướng dẫn, KHÔNG tự cài (SKILL.md ui-ux-triage §12: "cần user đồng ý").
  console.log('\n(Tuỳ chọn, KHÔNG tự cài) Guard chặn lệnh git phá dirty (reset/checkout --/stash/restore) cho Claude Code:');
  console.log('  1. cp node_modules/ai-simple/templates/pretooluse-git-guard.sh .claude/  (hoặc từ repo nguồn)');
  console.log('  2. Thêm vào .claude/settings.json: {"hooks":{"PreToolUse":[{"matcher":"Bash","hooks":[{"type":"command","command":"sh .claude/pretooluse-git-guard.sh"}]}]}}');
  console.log('  Đây là rào VÔ Ý (pattern-match, không chặn lách chủ đích) — đọc header script trước khi bật.');
  process.exit(failed ? 1 : 0);
}

async function cmdDoctor() {
  console.log(`ai-simple v${PKG.version} — doctor\n`);
  const checks = [];
  const add = (name, status, note = '') => checks.push({ name, status, note });

  add('git repo', inGitRepo() ? 'PASS' : 'FAIL', inGitRepo() ? '' : 'chạy git init');

  // Profile tiny (R19): CLAUDE.md có + không hook + repo nhỏ = setup tiny HỢP LỆ —
  // không được phán "hỏng" vì thiếu những thứ tiny cố ý không cài (lời hứa trong SKILL.md).
  // N1 vòng 2: tiny chỉ hợp lệ khi KHÔNG có dấu vết core nào — repo đã init core mà mất
  // .githooks (hook đang im lặng không chạy!) tuyệt đối không được false-PASS thành "tiny".
  const trackedR = git(['ls-files']);
  const trackedCount = trackedR.status === 0 && trackedR.stdout ? trackedR.stdout.split('\n').length : 0;
  const coreTraces = fs.existsSync('scripts/doc-health-report.sh') || fs.existsSync('docs/app-map')
    || fs.existsSync('.claude/commands/fl.md') || git(['config', 'core.hooksPath']).stdout === '.githooks';
  const isTiny = fs.existsSync('CLAUDE.md') && !fs.existsSync('.githooks/pre-commit') && !coreTraces && trackedCount > 0 && trackedCount < 30;
  if (!isTiny && coreTraces && !fs.existsSync('.githooks/pre-commit'))
    add('HOOK MẤT nhưng repo có dấu vết core', 'FAIL', 'core.hooksPath/app-map/scripts tồn tại mà .githooks/pre-commit biến mất — hook đang KHÔNG chạy im lặng; `ai-simple init --force` hoặc `update` để cài lại');
  if (isTiny) {
    const size = fs.statSync('CLAUDE.md').size;
    add(`profile tiny (${trackedCount} file tracked)`, 'PASS', 'CLAUDE.md + risk tier — đúng thiết kế, không thiếu gì');
    add(`CLAUDE.md ${size} chars`, size <= 24000 ? 'PASS' : 'WARN', size > 24000 ? 'vượt budget — root diet (01)' : '');
    console.log('  Trigger scale-up (khi chạm → `ai-simple init` để lên core):');
    console.log('    ≥ 30 file / có DB+migrations / nhiều flow / ≥ 2 người-agent cùng sửa / process chạy nền');
    for (const c of checks) console.log(`  ${c.status.padEnd(5)} ${c.name}${c.note ? ' — ' + c.note : ''}`);
    console.log('\nOK: setup tiny lành mạnh.');
    process.exit(0);
  }
  const hp = git(['config', 'core.hooksPath']);
  add('core.hooksPath = .githooks', hp.stdout === '.githooks' ? 'PASS' : 'FAIL', hp.stdout ? `đang là '${hp.stdout}'` : 'chưa set — hook KHÔNG chạy; `git config core.hooksPath .githooks`');

  for (const [file, label] of [['.githooks/pre-commit', 'hook'], ['scripts/doc-health-report.sh', 'doc-health-report']]) {
    if (!fs.existsSync(file)) { add(`${label} tồn tại`, 'FAIL', `thiếu ${file} — chạy \`ai-simple init\``); continue; }
    add(`${label} tồn tại`, 'PASS');
    const v = readVersionMarker(file);
    if (v === PKG.version) add(`${label} version ${v}`, 'PASS');
    else add(`${label} version`, 'WARN', `bản cài ${v || 'không rõ'} ≠ CLI ${PKG.version} — chạy \`ai-simple update\` (giữ nguyên CONFIG)`);
  }

  // Kênh báo bản mới (OS-style "Check for Updates") — hỏi npm + GitHub, cache 7 ngày.
  // Offline/timeout → up === null → KHÔNG in gì, tuyệt đối không FAIL/WARN oan (fixture trong self-test).
  // v1.40: nguồn "bản mới nhất" là XƯỞNG CỤC BỘ (cong-ty.json, ADR 0026) — npm/GitHub chỉ là đường lùi khi máy chưa biết xưởng; trước đây
  // doctor hỏi npm/GitHub (không còn nhận bản phát hành) nên báo sai "đã mới nhất".
  const loc = require('../lib/team.js').latestLocal();
  const up = loc ? null : await checkLatestVersion();
  if (loc) {
    if (semverCmp(loc.version, PKG.version) > 0) add(`xưởng cục bộ đã lên v${loc.version}`, 'WARN', `CLI đang v${PKG.version} — chạy \`${loc.xuong ? `node "${path.join(loc.xuong, 'bin', 'ai-simple.js')}" update` : 'npx ai-simple update'}\`; update xong sẽ in mục RE-APPLY từ CHANGELOG`);
    else add(`update-check: v${PKG.version} khớp xưởng cục bộ v${loc.version}`, 'PASS');
  } else if (up && semverCmp(up.latest, PKG.version) > 0)
    add(`bản mới v${up.latest} có trên ${up.source}`, 'WARN',
      `CLI đang v${PKG.version} — chạy \`${updateCommandFor(up)}\` (giữ CONFIG, backup .bak); update xong sẽ in mục RE-APPLY từ CHANGELOG`);
  else if (up) add(`update-check: v${PKG.version} là bản mới nhất${up.cached ? ' (cache ≤ 7 ngày)' : ''}`, 'PASS');

  for (const t of runSelfTests()) add(t.name, t.ok ? 'PASS' : 'FAIL', t.ok ? '' : t.out.split('\n').find((l) => l.includes('FAIL')) || 'xem output');

  // v1.27.0 — bộ nhớ theo vai của agent chuyên gia: chỉ kiểm khi project ĐÃ có docs/agent-memory
  // (project cũ chưa cài agent không bị WARN/FAIL oan). Lệch hình dạng = FAIL vì bộ nhớ nạp thẳng vào AI.
  const memVerify = path.join(PKG_ROOT, 'skills', 'ai-simple-product-dev', 'agent-memory-verify.sh');
  if (fs.existsSync('docs/agent-memory') && fs.existsSync(memVerify)) {
    const r = sh([memVerify]);
    const out = (r.stdout + r.stderr).split('\n');
    const suspect = out.filter((l) => l.startsWith('WARN')).length;
    add('agent-memory (mã + evidence + last_verified + bỏ-khi)', r.status !== 0 ? 'FAIL' : suspect ? 'WARN' : 'PASS',
      r.status !== 0 ? (out.find((l) => l.startsWith('FAIL')) || 'xem `sh .claude/skills/ai-simple-product-dev/agent-memory-verify.sh`') : suspect ? `${suspect} mục SUSPECT quá hạn — đối chiếu lại rồi sửa last_verified` : '');
  }

  // v1.28.0 — tầng nhớ cấp user: chỉ nhắc khi project ĐÃ dùng agent chuyên gia (có docs/agent-memory).
  if (fs.existsSync('docs/agent-memory')) {
    let ul = null; try { ul = fs.lstatSync(USER_LINK); } catch { /* chưa có */ }
    if (!ul) add('kho nhớ cấp user (.claude/ai-simple-user)', 'WARN', 'chưa có — agent không mang gu của user sang repo này: chạy `ai-simple init`');
    else if (fs.existsSync(memVerify)) {
      let home = USER_LINK; try { home = fs.realpathSync(USER_LINK); } catch { /* giữ link */ }
      const r = sh([memVerify], { cwd: home, env: { MEM_DIR: 'agent-memory', MEM_EVENTS: 'learning/events.jsonl' } });
      const out = (r.stdout + r.stderr).split('\n');
      const warn = out.filter((l) => l.startsWith('WARN')).length;
      add(`kho nhớ cấp user ${home}`, r.status !== 0 ? 'FAIL' : warn ? 'WARN' : 'PASS',
        r.status !== 0 ? (out.find((l) => l.startsWith('FAIL')) || 'xem agent-memory-verify.sh') : warn ? (out.find((l) => l.startsWith('WARN')) || '') : '');
    }
  }

  if (fs.existsSync('CLAUDE.md')) {
    const size = fs.statSync('CLAUDE.md').size;
    add(`CLAUDE.md ${size} chars`, size <= 24000 ? 'PASS' : 'WARN', size > 24000 ? 'vượt budget ~6K tokens — root diet (nguyên tắc 01)' : '');
  } else add('CLAUDE.md', 'WARN', 'chưa có — AI session mới sẽ mù context');

  if (fs.existsSync('docs/app-map')) {
    const docs = [];
    (function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory() && e.name !== '_generated') walk(p); else if (e.name.endsWith('.md')) docs.push(p); } })('docs/app-map');
    const withCovers = docs.filter((d) => { try { return /^covers:/im.test(fs.readFileSync(d, 'utf8').split('\n').slice(0, 10).join('\n')); } catch { return false; } });
    add(`app-map: ${docs.length} docs, ${withCovers.length} có covers`, withCovers.length > 0 || docs.length <= 1 ? 'PASS' : 'WARN', withCovers.length === 0 && docs.length > 1 ? 'doc gắn code chưa khai covers: — nằm ngoài 2 cổng bảo vệ (nguyên tắc 12)' : '');
    add('doc-status.md', fs.existsSync('docs/app-map/_generated/doc-status.md') ? 'PASS' : 'WARN', fs.existsSync('docs/app-map/_generated/doc-status.md') ? '' : 'chưa sinh — chạy `ai-simple doc-status` (cổng đọc cần file này)');
  } else add('docs/app-map', 'WARN', 'chưa có — chạy `ai-simple init`');

  // Lớp BUILD (NT15, nội hoá 2026-08-14): hook có gate build discipline chưa + CLAUDE.md có 7 điều chưa
  if (fs.existsSync('.githooks/pre-commit')) {
    const hookBody = fs.readFileSync('.githooks/pre-commit', 'utf8');
    add('hook gate NT15 (1f build discipline)', hookBody.includes('1f-') || hookBody.includes('BUILD_CHECKS') ? 'PASS' : 'WARN',
      hookBody.includes('1f-') || hookBody.includes('BUILD_CHECKS') ? '' : 'hook bản cũ chưa có gate nợ-marker/lane/state — `ai-simple update` (giữ CONFIG)');
  }
  if (fs.existsSync('CLAUDE.md')) {
    const cm = fs.readFileSync('CLAUDE.md', 'utf8');
    add('CLAUDE.md có Quy tắc viết code (NT15)', /nguyên tắc 15|Leo thang trước khi viết/i.test(cm) ? 'PASS' : 'WARN',
      /nguyên tắc 15|Leo thang trước khi viết/i.test(cm) ? '' : 'block 7 điều NT15 chưa có — chép từ templates/CLAUDE.md.template mục "Quy tắc viết code"');
  }

  // Lớp DESIGN (hội đồng 2026-08-13): doctor trước đây 0/10 check chạm lớp design —
  // cổng design tắt hay bật không ai biết. 3 check, guarded để repo không-UI im lặng.
  const uiSignals = fs.readdirSync('.').some((f) => f.startsWith('tailwind.config.'))
    || fs.existsSync('src/app/globals.css') || fs.existsSync('app/globals.css');
  const dvPath = path.join('.claude', 'skills', 'ui-design-logic', 'design-verify.sh');
  let dvExists = false; try { dvExists = fs.statSync(dvPath).isFile(); } catch { /* junction chưa có */ }
  if (uiSignals || dvExists) {
    add('skill ui-design-logic (junction .claude/skills)', dvExists ? 'PASS' : 'WARN',
      dvExists ? '' : 'repo có dấu hiệu UI mà skill chưa cài — `ai-simple init` tạo junction (design-verify + hook 1d2 đang tắt)');
    if (dvExists) {
      const r = sh([dvPath, '--self-test']);
      add('design-verify --self-test', r.status === 0 ? 'PASS' : 'FAIL', r.status === 0 ? '' : (r.stdout + r.stderr).split('\n').find((l) => l.includes('FAIL')) || 'xem output');
    }
    if (uiSignals && fs.existsSync('docs/app-map')) {
      const hasDesignSpec = fs.readdirSync('docs/app-map').some((f) => /design-spec/i.test(f)) || fs.existsSync('DESIGN-SPEC.md');
      add('design-spec tồn tại', hasDesignSpec ? 'PASS' : 'WARN',
        hasDesignSpec ? '' : 'repo có UI (tailwind/globals.css) mà chưa có design-spec trong app-map — pipeline ui-design-logic bước 1 chưa chạy');
    }
  }

  // NT13 — claims registry (guarded: chỉ khi tồn tại, repo không parallel thì im lặng)
  const common = git(['rev-parse', '--git-common-dir']);
  if (common.status === 0) {
    const cdir = path.join(path.resolve(process.cwd(), common.stdout), 'ai-simple', 'claims');
    if (fs.existsSync(cdir)) {
      const cfiles = fs.readdirSync(cdir).filter((f) => f.endsWith('.json') && !f.includes('.tmp-'));
      let stale = 0, orphan = 0;
      for (const f of cfiles) {
        try {
          const c = JSON.parse(fs.readFileSync(path.join(cdir, f), 'utf8'));
          if (c.type === 'run-lease') continue;
          if (c.lease_until_epoch && Date.now() / 1000 > c.lease_until_epoch) stale++;
          if (c.branch && git(['rev-parse', '--verify', '--quiet', c.branch]).status !== 0) orphan++;
        } catch { orphan++; } // file tay/hỏng cũng là orphan — WARN, không crash
      }
      add(`claims registry: ${cfiles.length} claim (NT13)`, stale + orphan === 0 ? 'PASS' : 'WARN',
        [stale ? `${stale} STALE — \`ai-simple parallel recover\` (không silent takeover)` : '',
         orphan ? `${orphan} orphan/hỏng (branch không còn hoặc JSON tay) — \`ai-simple parallel release\`` : ''].filter(Boolean).join('; '));
      // Journal mồ côi (m4): crash sau release-claim nhưng trước dọn journal
      const jdir = path.join(path.resolve(process.cwd(), common.stdout), 'ai-simple', 'journal');
      if (fs.existsSync(jdir)) {
        const orphanJ = fs.readdirSync(jdir).filter((f) => f.endsWith('.json') && !fs.existsSync(path.join(cdir, f.replace(/^merging-/, ''))));
        if (orphanJ.length) add(`journal mồ côi: ${orphanJ.length}`, 'WARN', `claim tương ứng đã release — xóa được: ${orphanJ.join(', ')}`);
      }
    }
  }

  // v1.29.0 — đội hình: project đã dùng agent (có docs/agent-memory) mà thiếu vai → WARN, không FAIL.
  const companyD = require('../lib/company.js');
  if (fs.existsSync('docs/agent-memory') && companyD.companyInstalled()) {
    // v1.33.0 — công ty: vai lõi ở cấp người dùng, chuyên biệt theo biên chế. Thiếu = WARN; bản chép lõi cũ trong repo = WARN gợi ý (giữ nếu cần chia sẻ).
    const userAg = path.join(process.env.AI_SIMPLE_CLAUDE_HOME || path.join(os.homedir(), '.claude'), 'agents');
    const want = companyD.projectRoles(process.cwd());
    const missing = companyD.LOI.filter((r) => !fs.existsSync(path.join(userAg, `${r}.md`)) && !fs.existsSync(path.join('.claude', 'agents', `${r}.md`))).concat(want.filter((r) => !fs.existsSync(path.join('.claude', 'agents', `${r}.md`))));
    add('đội hình agent (công ty + biên chế dự án)', missing.length ? 'WARN' : 'PASS', missing.length ? `thiếu: ${missing.join(', ')} — \`ai-simple company install\` (lõi) / \`ai-simple update\` (biên chế)` : '');
    const dup = companyD.LOI.filter((r) => fs.existsSync(path.join('.claude', 'agents', `${r}.md`)));
    if (dup.length) add('bản chép vai lõi trong repo', 'WARN', `${dup.length} vai lõi có bản chép trong .claude/agents (đè bản công ty): giữ nếu người clone không có công ty cần dùng; không thì xoá để nhận bản công ty mới`);
    const m = companyD.measure(process.cwd());
    add('mô tả agent mỗi phiên nạp', 'PASS', `${m.nThuc} agent, ${m.thuc} byte (đủ đội kiểu v1.32: ${m.truoc} byte) — \`ai-simple team bien-che\``);
  } else if (fs.existsSync('docs/agent-memory')) {
    const missing = ROSTER.filter((r) => !fs.existsSync(path.join('.claude', 'agents', `${r}.md`)));
    add(`đội hình agent (${ROSTER.length - missing.length}/${ROSTER.length} vai)`, missing.length ? 'WARN' : 'PASS', missing.length ? `thiếu: ${missing.join(', ')} — chạy \`ai-simple init\` (file đã có được giữ nguyên) hoặc \`ai-simple company install\`` : '');
  }
  if (fs.existsSync('.claude/agents')) { // v1.33.0 — hồ sơ nhân sự 6 mục: project chỉ WARN (agent tự viết không bị chặn)
    const hs = path.join(PKG_ROOT, 'lib', 'ho-so-nhan-su.js');
    if (fs.existsSync(hs)) { const bad = require(hs).soat(require(hs).projFiles(process.cwd())); add('hồ sơ nhân sự agent (6 mục)', bad.length ? 'WARN' : 'PASS', bad.length ? `${bad.length} agent thiếu mục (vd ${path.basename(bad[0].file)}: ${bad[0].thieu.join(', ')}) — \`ai-simple update\` cho vai của ai-simple; vai tự viết thì bổ sung tay` : ''); }
  }
  { const kc = require('../lib/company.js').khoiChungCheck(process.cwd()); if (kc.length) add('khối dùng chung (hợp đồng nhiều app)', 'WARN', kc.join('; ') + ' — đọc docs/contracts/<khối>.contract.md rồi nâng gói client'); else if (fs.existsSync('.ai-simple/khoi-chung.json')) add('khối dùng chung (hợp đồng nhiều app)', 'PASS', 'đúng phiên bản công ty'); }
  if (fs.existsSync('.claude')) { const h = require('../lib/team.js').teamHookHealth(process.cwd()); add('log đội tự động (hook Task|Agent → docs/team/runs.jsonl)', h.status, h.note); }
  for (const c of require('../lib/khach.js').doctorChecks(process.cwd())) add(c.name, c.status, c.note); // v1.38 lớp khách (im lặng khi máy chưa cài công ty)
  for (const c of specOnDiskChecks(process.cwd())) add(c.name, c.status, c.note);

  let fail = 0;
  for (const c of checks) {
    console.log(`  ${c.status.padEnd(5)} ${c.name}${c.note ? ' — ' + c.note : ''}`);
    if (c.status === 'FAIL') fail++;
  }
  console.log(`\n${fail === 0 ? 'OK: setup lành mạnh.' : `FAIL: ${fail} mục hỏng — sửa theo ghi chú trên.`}`);
  process.exit(fail === 0 ? 0 : 1);
}

function cmdUpdate(args) {
  if (!inGitRepo()) { console.error('FAIL: không phải git repo.'); process.exit(1); }
  console.log(`ai-simple v${PKG.version} — update (giữ nguyên CONFIG người dùng)\n`);
  // Đọc dấu version TRƯỚC khi ghi đè — để cuối lệnh in đúng delta CHANGELOG (v-cũ → v-mới]
  const oldVersion = readVersionMarker('.githooks/pre-commit') || readVersionMarker('scripts/doc-health-report.sh');
  const PRESERVE = {
    '.githooks/pre-commit': ['MIGRATIONS_PATTERN=', 'DB_DOC_PATTERN=', 'CLAUDE_MD_CHAR_BUDGET=', 'SELF_TEST_MIGRATION_SAMPLE=', 'SELF_TEST_DOC_SAMPLE='],
    'scripts/doc-health-report.sh': ['MIGRATIONS_DIR=', 'DOC_LAG_MAX_DAYS='],
  };
  const SRC = { '.githooks/pre-commit': 'pre-commit.hook.template', 'scripts/doc-health-report.sh': 'doc-health-report.sh.template' };
  // v1.19.0 (audit độc lập 2026-08-16, B2) — COMMAND md cũng phải được refresh: chúng là văn bản
  // LOAD-BEARING (/audit chấm theo bảng nguyên tắc trong chính nó). Trước đây `update` chỉ refresh 2 file
  // và `copyTemplate` SKIP khi file tồn tại ⇒ mọi project init trước v1.18.0 giữ "14 nguyên tắc" VĨNH VIỄN,
  // /audit chấm thiếu hẳn NT15 mà không lệnh nào sửa được. Không có CONFIG người dùng trong các file này,
  // nhưng vẫn backup .bak trước khi ghi (user có thể đã sửa tay).
  const CMD_SRC = { '.claude/commands/audit.md': 'audit.command.md.template', '.claude/commands/fl.md': 'fl.command.md.template', '.claude/commands/learn.md': 'learn.command.md.template', '.claude/commands/giao.md': 'giao.command.md.template' };

  // v1.25.0 — GỘP 3 CHIỀU thay vì ghi đè (xem mergeManaged). Hook/report luôn quản; command chỉ khi project
  // đang dùng; workflow khi đã có hoặc --workflow.
  const managed = [];
  for (const [dest, keys] of Object.entries(PRESERVE)) managed.push({ dest, tpl: SRC[dest], keys });
  for (const [dest, tpl] of Object.entries(CMD_SRC)) if (fs.existsSync(dest)) managed.push({ dest, tpl, keys: [] });
  if (fs.existsSync('.github/workflows/doc-health.yml') || args.workflow) managed.push({ dest: '.github/workflows/doc-health.yml', tpl: 'doc-health.workflow.yml.template', keys: [] });
  // v1.29.0 — file agent của đội hình: chỉ vai project ĐÃ cài (vai chưa cài là việc của `init`, doctor nhắc).
  // v1.33.0 — vai ĐÃ có trong repo: vẫn nâng (KHÔNG xoá bản chép cũ — doctor chỉ gợi ý). Công ty đã cài: thêm vai
  // chuyên biệt có trong biên chế mà repo chưa có. Chưa có công ty: như v1.32 (vai chưa cài là việc của `init`).
  const companyU = require('../lib/company.js');
  const wantU = companyU.companyInstalled() && !args.local ? new Set(companyU.projectRoles(process.cwd())) : new Set();
  if (companyU.companyInstalled() && !args.local && !companyU.readBienChe(process.cwd())) { companyU.writeBienChe(process.cwd(), companyU.suggest(process.cwd()).vai); console.log('  NEW   .ai-simple/bien-che.json — biên chế đề xuất (vai lõi ở cấp người dùng; sửa: `ai-simple team bien-che them|bo <vai>`)'); }
  for (const r of ROSTER) { const dest = `.claude/agents/${r}.md`; if (fs.existsSync(dest) || wantU.has(r)) managed.push({ dest, tpl: `${r}.agent.md.template`, keys: [] }); }
  // v1.40 — .bak thừa do các bản update cũ để lại (giống hệt tệp đang cài ngoài dòng version): chỉ BÁO; xoá khi có --don-bak (không tự xoá).
  const bakThua = redundantBaks(managed.map((m) => m.dest));
  let held = false;
  for (const m of managed) {
    const r = mergeManaged(m.dest, stampVersion(fs.readFileSync(TPL(m.tpl), 'utf8')), { keys: m.keys, tplRel: `templates/${m.tpl}`, oldVersion, force: !!args.force });
    if (r.state === 'CONFLICT' || r.state === 'HELD') held = true;
    const tag = { CONFLICT: 'CONFL', HELD: 'HELD ', FORCED: 'FORCE' }[r.state] || 'OK   ';
    console.log(`  ${tag} ${m.dest} → v${PKG.version}: ${r.note}`);
  }
  if (bakThua.length) {
    if (args['don-bak']) { for (const b of bakThua) fs.rmSync(b, { force: true }); console.log(`\n  OK    đã xoá ${bakThua.length} tệp .bak thừa (giống hệt tệp đang cài ngoài dòng version) theo --don-bak`); }
    else console.log(`\n  INFO  ${bakThua.length} tệp .bak thừa do bản update cũ để lại (giống hệt tệp đang cài ngoài dòng version; không chứa gì đáng giữ) — xoá bằng \`ai-simple update --don-bak\` (từ v1.40 update không còn để lại .bak khi chưa sửa tay)`);
  }
  if (held) console.log(`
  ⚠ Có file CHƯA nâng (HELD/CONFL) — xử lý theo hướng dẫn trên. Nhớ commit thư mục ${BASE_DIR}/ (bản gốc để lần sau gộp được).`);
  else console.log(`
  Nhớ commit thư mục ${BASE_DIR}/ cùng các file trên (bản gốc để lần update sau gộp 3 chiều).`);

  // Wave 3 — junction-migration trong update (năng lực MỚI; SRC map cũ chỉ refresh 2 file):
  // thay junction/skill giữa lúc session Claude Code đang mở → skill load dở trạng thái trung gian.
  // Cổng consent: flag --i-closed-sessions do user gõ (vết trong lịch sử lệnh). Heuristic mtime chỉ là
  // THÔNG-TIN-THAM-KHẢO in ra, KHÔNG chặn (mtime đổi vì nhiều lý do — vừa BLOCK oan vừa an-toàn-giả).
  const skillsSrcU = path.join(PKG_ROOT, 'skills');
  if (fs.existsSync(skillsSrcU) && fs.existsSync('.claude')) {
    const needs = [];
    for (const s of fs.readdirSync(skillsSrcU)) {
      const src = path.join(skillsSrcU, s);
      if (!fs.statSync(src).isDirectory()) continue;
      const dst = path.join('.claude', 'skills', s);
      let st = null; try { st = fs.lstatSync(dst); } catch { /* chưa có */ }
      if (st && st.isSymbolicLink()) retargetStaleJunction(src, dst, s); // v1.40: bỏ bước `ln -sfn` tay của ADR 0026 (chỉ đổi đích liên kết cũ, không cần --i-closed-sessions)
      if (!st || !st.isSymbolicLink()) needs.push(s);
    }
    if (needs.length) {
      let mt = '(không đọc được)';
      try { mt = fs.statSync('.claude').mtime.toISOString(); } catch { /* tham khảo */ }
      console.log(`\nJunction skill cần tạo/thay: ${needs.join(', ')} (mtime .claude gần nhất: ${mt} — nếu có session Claude Code đang mở trên repo này, đóng trước)`);
      if (!args['i-closed-sessions']) {
        console.log('  SKIP  phần junction — chạy lại: ai-simple update --i-closed-sessions (kèm --replace-stale-skills nếu muốn thay thư mục copy stale)');
      } else {
        fs.mkdirSync(path.join('.claude', 'skills'), { recursive: true });
        for (const s of needs) installSkillJunction(path.join(skillsSrcU, s), path.join('.claude', 'skills', s), s, { replaceStale: !!args['replace-stale-skills'] });
        warnTrackedSkillPaths();
        console.log('  → Restart session Claude Code để skill nạp bản mới.');
      }
    }
  }
  if (fs.existsSync('.claude')) for (const m of require('../lib/team.js').installTeamHook(process.cwd(), path.join(PKG_ROOT, 'lib', 'team.js'))) console.log(`  ${m.status.padEnd(5)} ${m.msg}`);
  khachHint();
  ensureUserLayer();
  console.log('\nSelf-test:');
  let failed = false;
  for (const t of runSelfTests()) { console.log(`  ${t.ok ? 'PASS ' : 'FAIL '} ${t.name}`); if (!t.ok) { failed = true; console.log(t.out.split('\n').map((l) => '        ' + l).join('\n')); } }
  if (failed) console.log('\nFAIL: rollback bằng file .bak nếu cần (mv .bak về tên cũ).');

  // "Release notes + việc cần làm lại" (phần OS có mà update mù version thiếu):
  // in các mục CHANGELOG trong khoảng (bản-cũ → bản-mới] kèm checklist RE-APPLY.
  const clPath = path.join(PKG_ROOT, 'CHANGELOG.md');
  if (!failed && oldVersion && semverCmp(oldVersion, PKG.version) < 0 && fs.existsSync(clPath)) {
    const delta = parseChangelogDelta(fs.readFileSync(clPath, 'utf8'), oldVersion, PKG.version);
    if (delta.length) {
      console.log(`\nĐổi gì từ v${oldVersion} → v${PKG.version} (chi tiết: CHANGELOG.md trong package):`);
      const todos = [];
      for (const d of delta) {
        console.log(`  • ${d.title}`);
        for (const r of d.reapply) todos.push(`v${d.version}: ${r}`);
      }
      if (todos.length) {
        console.log('\nRE-APPLY — việc project này cần làm lại sau update:');
        for (const t of todos) console.log(`  [ ] ${t}`);
      } else console.log('\nRE-APPLY: không có — update xong là xong, không phải rà lại gì.');
    }
  }
  process.exit(failed || held ? 1 : 0);
}

function passthrough(scriptArgs) {
  if (!fs.existsSync('scripts/doc-health-report.sh')) { console.error('FAIL: thiếu scripts/doc-health-report.sh — chạy `ai-simple init` trước.'); process.exit(1); }
  const r = sh(['scripts/doc-health-report.sh', ...scriptArgs]);
  process.stdout.write(r.stdout); process.stderr.write(r.stderr);
  process.exit(r.status);
}

// Wave 2b: chạy nhiều self-test ĐỒNG THỜI (process độc lập, spawn-bound trên Windows) rồi in
// THEO THỨ TỰ CỐ ĐỊNH → wall-clock giảm, output vẫn ổn định/so-diff-được.
function shAsync(scriptAndArgs, opts = {}) {
  return new Promise((resolve) => {
    const shPath = findSh();
    if (!shPath) return resolve({ status: 127, stdout: '', stderr: 'khong tim thay sh' });
    const p = spawn(shPath, scriptAndArgs, { cwd: opts.cwd || process.cwd() });
    let out = '', err = '';
    p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { err += d; });
    p.on('close', (code) => resolve({ status: code === null ? 1 : code, stdout: out, stderr: err }));
    p.on('error', (e) => resolve({ status: 1, stdout: '', stderr: String(e) }));
  });
}
function nodeAsync(args, opts = {}) {
  return new Promise((resolve) => {
    const p = spawn(process.execPath, args, { cwd: opts.cwd || process.cwd() });
    let out = '', err = '';
    p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { err += d; });
    p.on('close', (code) => resolve({ status: code === null ? 1 : code, stdout: out, stderr: err }));
    p.on('error', (e) => resolve({ status: 1, stdout: '', stderr: String(e) }));
  });
}

async function cmdSelfTest(args = {}) { // dùng cho `npm test` của chính package: chạy self-test template + skill-verifier
  const T0 = Date.now();
  let failed = false;
  const MUT = path.join(PKG_ROOT, 'scripts', 'mutation-suite.sh');
  // v1.18.0 (audit 2026-08-16) — HAI TẦNG: `--fast` cho vòng lặp sửa-chạy của PR thường (bỏ 2 job
  // nặng nhất: hook self-test ~56s và mutation full ~30s, cả hai đều spawn hàng chục git subprocess);
  // full (mặc định, dùng cho pre-push/CI) chạy tất cả. Job nặng đánh dấu slow:true để một chỗ quyết định.
  // v1.19.0 (audit độc lập, M5) — GUARD: `--fast` bỏ hook self-test (~21 fixture, artifact an toàn
  // nhất của sản phẩm). Nếu chính hook template/bản cài đang dirty hoặc staged thì fast KHÔNG được
  // bỏ nó — đúng lúc cần lưới nhất lại là lúc lưới bị tắt.
  let FAST = !!args.fast;
  if (FAST) {
    const ch = spawnSync('git', ['status', '--porcelain', '--', 'templates/pre-commit.hook.template', '.githooks/pre-commit'], { encoding: 'utf8', cwd: PKG_ROOT });
    if ((ch.stdout || '').trim()) {
      FAST = false;
      console.log('INFO --fast bị VÔ HIỆU: hook template/bản cài đang thay đổi → chạy đủ lưới hook (guard M5)');
    }
  }
  const jobs = [
    ['template hook --self-test', () => shAsync([TPL('pre-commit.hook.template'), '--self-test'], { cwd: PKG_ROOT }), null, true],
    ['template report --self-test', () => shAsync([TPL('doc-health-report.sh.template'), '--self-test'], { cwd: PKG_ROOT })],
    ['template pretooluse-guard --self-test', () => shAsync([TPL('pretooluse-git-guard.sh'), '--self-test'], { cwd: PKG_ROOT })],
    ['script metadata-words --self-test', () => nodeAsync([path.join(PKG_ROOT, 'scripts', 'metadata-words.js'), '--self-test'], { cwd: PKG_ROOT }), path.join(PKG_ROOT, 'scripts', 'metadata-words.js')],
    ['script perf-budget --self-test', () => nodeAsync([path.join(PKG_ROOT, 'scripts', 'perf-budget.js'), '--self-test'], { cwd: PKG_ROOT }), path.join(PKG_ROOT, 'scripts', 'perf-budget.js')],
    ['script perf-budget (hook <=20s o quy mo 20 doc/80 path)', () => nodeAsync([path.join(PKG_ROOT, 'scripts', 'perf-budget.js')], { cwd: PKG_ROOT }), path.join(PKG_ROOT, 'scripts', 'perf-budget.js'), true],
    ['script eval-runner --self-test (schema evals + tách dữ liệu blind)', () => nodeAsync([path.join(PKG_ROOT, 'scripts', 'eval-runner.js'), '--self-test'], { cwd: PKG_ROOT }), path.join(PKG_ROOT, 'scripts', 'eval-runner.js')],
    ['script mutation-suite --self-test', () => shAsync([MUT, '--self-test'], { cwd: PKG_ROOT }), MUT],
    ['lib team --self-test (sổ điều phối: tiến độ + KPI từng vai)', () => nodeAsync([path.join(PKG_ROOT, 'lib', 'team.js'), '--self-test'], { cwd: PKG_ROOT })],
    ['lib office --self-test (văn phòng trực quan: HTML + SSE + demo không ghi sổ)', () => nodeAsync([path.join(PKG_ROOT, 'lib', 'office.js'), '--self-test'], { cwd: PKG_ROOT })],
    ['lib feature --self-test (hồ sơ tính năng + vòng hội tụ)', () => nodeAsync([path.join(PKG_ROOT, 'lib', 'feature.js'), '--self-test'], { cwd: PKG_ROOT })],
    ['lib ty-le --self-test (con số thiết kế: tỷ lệ, công thái học, phong thuỷ)', () => nodeAsync([path.join(PKG_ROOT, 'lib', 'ty-le.js'), '--self-test'], { cwd: PKG_ROOT })],
    ['lib flow-map --self-test (bản đồ luồng bấm được)', () => nodeAsync([path.join(PKG_ROOT, 'lib', 'flow-map.js'), '--self-test'], { cwd: PKG_ROOT })],
    ['lib seed-scan --self-test (quét lịch sử git tìm ứng viên nạp bộ nhớ)', () => nodeAsync([path.join(PKG_ROOT, 'lib', 'seed-scan.js'), '--self-test'], { cwd: PKG_ROOT })],
    ['lib lan-ban --self-test (sổ repo tiêu thụ, nhắc bản mới trong hook, lan bản an toàn)', () => nodeAsync([path.join(PKG_ROOT, 'lib', 'lan-ban.js'), '--self-test'], { cwd: PKG_ROOT })],
    ['lib ui-fingerprint --self-test', () => nodeAsync([path.join(PKG_ROOT, 'lib', 'ui-fingerprint.js'), '--self-test'], { cwd: PKG_ROOT })],
    ['lib ho-so-nhan-su --self-test (hồ sơ nhân sự 6 mục, chống oan agent tự viết)', () => nodeAsync([path.join(PKG_ROOT, 'lib', 'ho-so-nhan-su.js'), '--self-test'], { cwd: PKG_ROOT })],
    ['lib ho-so-nhan-su (mọi template vai đủ 6 mục — FAIL ở repo nguồn)', () => nodeAsync([path.join(PKG_ROOT, 'lib', 'ho-so-nhan-su.js')], { cwd: PKG_ROOT })],
    ['lib khach --self-test (lớp khách hàng: một repo một khách, soát bộ nhớ công ty, chuyển giao có duyệt, hook phát hiện, C9 tối giản)', () => nodeAsync([path.join(PKG_ROOT, 'lib', 'khach.js'), '--self-test'], { cwd: PKG_ROOT })],
    ['lib company --self-test (công ty/dự án: cài vai, biên chế, quyết định hai cấp, văn phòng tổng)', () => nodeAsync([path.join(PKG_ROOT, 'lib', 'company.js'), '--self-test'], { cwd: PKG_ROOT })],
    ['script mutation-suite (full: 0 false-pass/0 false-block)', () => shAsync([MUT], { cwd: PKG_ROOT }), MUT, true],
    // v1.41.0 — giám sát xưởng (PM giao >= 2 agent nền): script bash, không thuộc mẫu *-verify/*-lane nên nối tay; dữ liệu giả trong --self-test
    ['skill ai-simple-product-dev giam-sat-xuong.sh --self-test (đứng im, lặp, trùng file, quá tải, tốn token — dữ liệu giả)', () => shAsync(['-c', 'command -v bash >/dev/null 2>&1 || { echo "INFO không có bash, bỏ qua"; exit 0; }; exec bash "$0" --self-test', path.join(PKG_ROOT, 'skills', 'ai-simple-product-dev', 'giam-sat-xuong.sh')], { cwd: PKG_ROOT })],
  ];
  // Skill-verifier fixtures (G1 bộ chấm điểm — self-test hợp nhất): MỌI skills/*/*-verify.sh có
  // --self-test phải chạy trong `npm test`, không suite mồ côi (trước đây chỉ security-verify được nối,
  // 3 cái kia PASS nhưng ngoài gate -> rot lúc nào không biết). Auto-discover, không hardcode tên.
  const skillsDir = path.join(PKG_ROOT, 'skills');
  const verifiers = fs.existsSync(skillsDir)
    ? fs.readdirSync(skillsDir)
        .map((s) => {
          const dir = path.join(skillsDir, s);
          if (!fs.statSync(dir).isDirectory()) return null;
          // -verify.sh (cổng spec) + -lane.sh (classifier — hội đồng 2026-08-13): mọi script
          // có --self-test trong skill đều vào gate, không script nào rot ngoài tầm nhìn
          const vfs = fs.readdirSync(dir).filter((f) => /-(verify|lane)\.sh$/.test(f));
          return vfs.length ? vfs.map((vf) => ({ skill: s, file: path.join(dir, vf) })) : null;
        })
        .filter(Boolean)
        .flat()
        .sort((a, b) => a.skill.localeCompare(b.skill) || a.file.localeCompare(b.file))
    : [];
  for (const { skill, file } of verifiers)
    jobs.push([`skill ${skill} ${path.basename(file)} --self-test`, () => shAsync([file, '--self-test'], { cwd: PKG_ROOT })]);
  // Chạy ĐỒNG THỜI, in theo thứ tự khai báo (ổn định như bản tuần tự).
  // Job trỏ vào scripts/ chỉ tồn tại ở REPO NGUỒN (package.json files[] không ship scripts/ — đo bằng
  // npm pack: self-test từ tarball từng báo FAIL GIẢ 3 dòng "Cannot find module"). SKIP có báo, không FAIL.
  const results = await Promise.all(jobs.map(([, run, needs, slow]) => {
    if (FAST && slow) return Promise.resolve({ skipFast: true });
    if (needs && !fs.existsSync(needs)) return Promise.resolve({ skip: true });
    return run();
  }));
  jobs.forEach(([label], i) => {
    const r = results[i];
    if (r.skipFast) { console.log(`SKIP ${label} — tier --fast (job nặng, chạy đủ ở npm test / pre-push / CI)`); return; }
    if (r.skip) { console.log(`SKIP ${label} — chỉ có trong repo nguồn (scripts/ không nằm trong tarball)`); return; }
    console.log(`${r.status === 0 ? 'PASS' : 'FAIL'} ${label}`);
    if (r.status !== 0) { failed = true; console.log(r.stdout + r.stderr); }
  });
  // Identity: guard blacklist số-cũ (2 đời regex) đã GỠ ở Wave 2a — thay bằng identity-manifest
  // enforcer WHITELIST bên dưới (đếm thực-tế + so manifest; bắt MỌI số lệch, không chỉ số cũ đã biết;
  // ca FAIL bắt buộc "14 composable principles" nằm trong fixture ranh giới của enforcer).
  // LIVE = surface tuyên bố hiện hành. v1.18.0: THÊM template ship xuống project tiêu thụ — audit
  // template từng ghi "14 nguyên tắc" và lọt guard vì scope cũ chỉ có docs của repo nguồn (audit 2026-08-16).
  // v1.21.0 (audit 2026-08-18) — HẾT WHITELIST TAY: quét MỌI file .md/.md.template SẼ ĐI THEO
  // TARBALL (nguồn = package.json "files" — đúng thứ consumer nhận) + README/CLAUDE.md/scoring.md
  // của repo nguồn. Whitelist cũ bỏ sót surface ĐANG SHIP: `docs/adr/001` ghi "Hiện hành: 14 nguyên
  // tắc" nằm trong tarball ⇒ consumer npm đọc số sai mà không gate nào canh.
  // MIỄN TRỪ phải TƯỜNG MINH bằng marker `identity-exempt` trong 30 dòng đầu — không miễn theo thư
  // mục, vì "ADR là lịch sử" từng bị chính dòng tự nhận "Hiện hành" lợi dụng.
  const pkgFiles = JSON.parse(fs.readFileSync(path.join(PKG_ROOT, 'package.json'), 'utf8')).files || [];
  const walkMd = (rel, acc) => {
    const abs = path.join(PKG_ROOT, rel);
    if (!fs.existsSync(abs)) return acc;
    if (fs.statSync(abs).isFile()) { if (/\.md(\.template)?$/.test(rel)) acc.push(rel); return acc; }
    for (const e of fs.readdirSync(abs)) walkMd(rel.replace(/\\/g, '/') + '/' + e, acc);
    return acc;
  };
  const LIVE = [...new Set([...pkgFiles, 'README.md', 'CLAUDE.md', 'docs/scoring.md'].flatMap((f) => walkMd(f, [])))]
    .filter((f) => f !== 'CHANGELOG.md')   // nhật ký phát hành: số cũ là DỮ KIỆN lịch sử
    .filter((f) => !/identity-exempt/.test(fs.readFileSync(path.join(PKG_ROOT, f), 'utf8').split('\n').slice(0, 30).join('\n')));
  // skills-yaml (v1.21.0): agents/openai.yaml là metadata packaging cho runtime khác — nếu không có
  // gate, nó sẽ lệch SKILL.md ngay lần sửa description đầu tiên (đúng lớp drift repo này hay mắc).
  // Luật: mỗi skill phải có file; name khớp thư mục; description là TIỀN TỐ của description trong
  // SKILL.md (cho phép bản yaml ngắn hơn, cấm bản yaml nói khác).
  {
    let yOk = true;
    for (const s of fs.readdirSync(path.join(PKG_ROOT, 'skills')).filter((d) => fs.statSync(path.join(PKG_ROOT, 'skills', d)).isDirectory())) {
      const yp = path.join(PKG_ROOT, 'skills', s, 'agents', 'openai.yaml');
      if (!fs.existsSync(yp)) { failed = true; yOk = false; console.log(`FAIL skills-yaml: skills/${s}/agents/openai.yaml không tồn tại`); continue; }
      const y = fs.readFileSync(yp, 'utf8');
      const nm = (y.match(/^name:\s*(\S+)/m) || [])[1];
      const dsc = (y.match(/^description:\s*"([\s\S]*?)"\s*$/m) || [])[1];
      if (nm !== s) { failed = true; yOk = false; console.log(`FAIL skills-yaml: ${s}: name='${nm}' ≠ tên thư mục`); }
      const skillDesc = ((fs.readFileSync(path.join(PKG_ROOT, 'skills', s, 'SKILL.md'), 'utf8').match(/^description:\s*(.*)$/m) || [])[1] || '').replace(/^"|"$/g, '');
      if (!dsc || !skillDesc.startsWith(dsc.slice(0, Math.min(40, dsc.length)))) {
        failed = true; yOk = false;
        console.log(`FAIL skills-yaml: ${s}: description trong openai.yaml LỆCH SKILL.md (phải là tiền tố; sửa SKILL.md thì sync yaml cùng commit)`);
      }
    }
    if (yOk) console.log('PASS skills-yaml (5/5 skill có agents/openai.yaml, name + description khớp SKILL.md)');
  }
  // Cross-cut mktemp fail-fast (v1.11.0 — Lỗ an toàn số 1): tập quét ĐỘNG git ls-files '*.sh' '*.sh.template'
  // + template hook. Dòng chứa $(mktemp thiếu CẢ '|| exit' LẪN '|| return' cùng dòng → FAIL
  // (mktemp fail mà chạy tiếp = self-test ghi ~40 commit lạ + đổi branch NGAY TRONG repo thật — đã repro).
  let mkOk = true;
  const noGuard = (line) => line.includes('$(mktemp') && !/\|\|\s*exit/.test(line) && !/\|\|\s*return/.test(line);
  const lsr = spawnSync('git', ['ls-files', '*.sh', '*.sh.template'], { encoding: 'utf8', cwd: PKG_ROOT });
  const mkFiles = new Set((lsr.stdout || '').split('\n').map(s => s.trim()).filter(Boolean));
  mkFiles.add('templates/pre-commit.hook.template');
  for (const f of mkFiles) {
    const p = path.join(PKG_ROOT, f);
    if (!fs.existsSync(p)) continue;
    fs.readFileSync(p, 'utf8').split('\n').forEach((line, i) => {
      if (noGuard(line)) { failed = true; mkOk = false; console.log(`FAIL mktemp-guard: ${f}:${i + 1} có $(mktemp thiếu '|| exit'/'|| return' cùng dòng`); }
    });
  }
  // Fixture chống-oan của chính assertion + ca FAIL bắt buộc
  for (const l of ['T=$(mktemp -d) || exit 1', 'T=$(mktemp -d) && cd "$T" || exit 1', 'X=$(mktemp) || return 1'])
    if (noGuard(l)) { failed = true; mkOk = false; console.log('FAIL mktemp-guard-fixture: dòng guard hợp lệ bị bắt oan'); }
  if (!noGuard('T=$(mktemp -d); RC=0')) { failed = true; mkOk = false; console.log('FAIL mktemp-guard-fixture: dòng thiếu guard không bị bắt'); }
  if (mkOk) console.log('PASS mktemp-guard (tập quét động .sh/.sh.template: mọi $(mktemp có fail-fast cùng dòng; fixture chống-oan xanh)');
  // Identity manifest enforcer (Wave 2a — thay guard blacklist số-cũ bằng WHITELIST đếm-thực-tế):
  // (1) manifest vs THỰC TẾ: đếm file methodology/NN-*.md == principles; đếm skill (4 con + root) == skills.
  // (2) manifest vs DOCS SỐNG: mọi biến-thể "N nguyên tắc/principles/lớp/layers/N-skill" phải khớp số manifest.
  //     Ranh giới chống-oan (đo 2026-08-15): cụm subset hợp lệ dùng số nhỏ ("1 nguyên tắc", "3 lớp") →
  //     chỉ bắt N≥10 cho principles-VN, N≥4 cho layers; English + N-skill bắt mọi N lệch.
  {
    let idmOk = true;
    const MF = JSON.parse(fs.readFileSync(path.join(PKG_ROOT, 'system-manifest.json'), 'utf8'));
    const nPrin = fs.readdirSync(path.join(PKG_ROOT, 'methodology')).filter(f => /^\d{2}-.*\.md$/.test(f)).length;
    // Wave 3: foundation skill đã vào skills/ai-simple-product-dev/ — đếm = số thư mục skills/ (không +1 root nữa)
    const nSkills = fs.readdirSync(path.join(PKG_ROOT, 'skills')).filter(s => fs.statSync(path.join(PKG_ROOT, 'skills', s)).isDirectory()).length;
    if (nPrin !== MF.principles) { failed = true; idmOk = false; console.log(`FAIL identity-manifest: methodology/ có ${nPrin} nguyên tắc ≠ manifest ${MF.principles}`); }
    if (nSkills !== MF.skills) { failed = true; idmOk = false; console.log(`FAIL identity-manifest: đếm được ${nSkills} thư mục skill ≠ manifest ${MF.skills}`); }
    const idmScan = (text, rel, sink) => {
      const bad = sink || [];
      for (const m of text.matchAll(/(\d+)(?: \w+)? principles/gi)) if (+m[1] !== MF.principles) bad.push(m[0]);
      for (const m of text.matchAll(/(\d+) nguyên tắc/g)) if (+m[1] >= 10 && +m[1] !== MF.principles) bad.push(m[0]);
      for (const m of text.matchAll(/(\d+) (?:lớp|layers)/gi)) if (+m[1] >= 4 && +m[1] !== MF.layers) bad.push(m[0]);
      for (const m of text.matchAll(/(\d+)-skill/gi)) if (+m[1] !== MF.skills) bad.push(m[0]);
      // v1.18.0 (audit 2026-08-16) — DRIFT NGỮ NGHĨA dạng RANGE: bảng profile ghi "01–14" trong khi
      // manifest là 15; identity guard cũ chỉ đếm dạng "N nguyên tắc" nên không bắt được. Range
      // 01–NN chỉ có một nghĩa trong hệ này: liệt kê nguyên tắc từ 01 tới NN.
      // m6 (audit độc lập): SIẾT — chỉ dải zero-padded "01–NN" mới là cách hệ này liệt kê nguyên tắc.
      // Dải thường ("mục 1–20", "Wave 1-12", "chương 1–14") KHÔNG còn bị bắt oan.
      for (const m of text.matchAll(/\b01\s*[–-]\s*(\d{1,2})\b/g)) if (+m[1] >= 10 && +m[1] !== MF.principles) bad.push(m[0]);
      if (sink) return;   // chế độ fixture: chỉ thu thập vào sink, không phán/không in
      for (const b of bad) { failed = true; idmOk = false; console.log(`FAIL identity-manifest: '${b}' trong ${rel} lệch manifest (${MF.principles} nguyên tắc / ${MF.layers} lớp / ${MF.skills}-skill)`); }
    };
    for (const f of LIVE) {
      const p = path.join(PKG_ROOT, f);
      if (fs.existsSync(p)) idmScan(fs.readFileSync(p, 'utf8'), f);
    }
    // Fixture ranh giới (chạy trên chuỗi tổng hợp, không đụng file thật):
    const mustCatch = ['14 nguyên tắc', '14 composable principles', '16 principles', '5 lớp', '4 layers', '4-skill', '6-skill',
      '01–14', '01-14', 'bật 01–12'];
    const mustPass = ['15 nguyên tắc', '15 core principles', '6 lớp', '6 layers', '5-skill', '1 nguyên tắc', '3 lớp',
      '01–15', '01-15', 'mục 1-3', 'bước 1–2',
      // m6 (audit độc lập): dải THƯỜNG không được bắt oan — chỉ dải zero-padded 01–NN mới là cách hệ liệt kê nguyên tắc
      'mục 1–20', 'Wave 1-12', 'chương 1–14', 'SKU 1-14 đã bán', '2026-08-14', 'dòng 1-100'];
    // m7 (audit độc lập 2026-08-16): fixture chấm CHÍNH hàm production, không phải bản copy-paste —
    // sửa idmScan mà quên bản sao thì 21 fixture vẫn xanh trong khi production đã hỏng (cùng lớp lỗi
    // với "fixture ghép chuỗi LF nên không bao giờ chạm CRLF").
    const hits = (str) => { const found = []; idmScan(str, null, found); return found.length; };
    for (const s of mustCatch) if (hits(s) === 0) { failed = true; idmOk = false; console.log(`FAIL identity-manifest-fixture: '${s}' phải bị bắt mà lọt`); }
    for (const s of mustPass) if (hits(s) !== 0) { failed = true; idmOk = false; console.log(`FAIL identity-manifest-fixture: '${s}' bị bắt oan`); }
    if (idmOk) console.log(`PASS identity-manifest (thực-tế ${nPrin} nguyên tắc/${nSkills} skill khớp manifest; whitelist docs sống + fixture ranh giới xanh)`);
  }
  // Fixture junction collision-fix (Wave 3 — temp, không đụng repo): idempotent + stale-dir + bak-exists
  {
    let jOk = true;
    const os = require('os');
    const jt = fs.mkdtempSync(path.join(os.tmpdir(), 'ais-junc-'));
    const jsrc = path.join(jt, 'srcskill'); fs.mkdirSync(jsrc);
    fs.writeFileSync(path.join(jsrc, 'SKILL.md'), '---\nname: x\ndescription: ban moi\n---\n', 'utf8');
    const silent = () => {};
    const jd1 = path.join(jt, 'dst');
    const r1 = installSkillJunction(jsrc, jd1, 'x', { log: silent });
    const r2 = installSkillJunction(jsrc, jd1, 'x', { log: silent });
    if (!(r1 === 'created' && r2 === 'ok')) { failed = true; jOk = false; console.log(`FAIL junction-fixture: created→no-op, ra (${r1}/${r2})`); }
    const jd2 = path.join(jt, 'dst2'); fs.mkdirSync(jd2);
    fs.writeFileSync(path.join(jd2, 'SKILL.md'), '---\ndescription: ban stale\n---\n', 'utf8');
    const r3 = installSkillJunction(jsrc, jd2, 'y', { log: silent });
    const stillDir = fs.lstatSync(jd2).isDirectory() && !fs.lstatSync(jd2).isSymbolicLink();
    if (!(r3 === 'stale-kept' && stillDir)) { failed = true; jOk = false; console.log(`FAIL junction-fixture: stale-dir không flag phải GIỮ NGUYÊN (${r3})`); }
    const r4 = installSkillJunction(jsrc, jd2, 'y', { replaceStale: true, log: silent });
    if (!(r4 === 'created' && fs.lstatSync(jd2).isSymbolicLink() && fs.existsSync(jd2 + '.bak'))) { failed = true; jOk = false; console.log(`FAIL junction-fixture: replace-stale phải backup .bak + thay junction (${r4})`); }
    fs.rmSync(jd2, { force: true }); fs.mkdirSync(jd2);
    const r5 = installSkillJunction(jsrc, jd2, 'y', { replaceStale: true, log: silent });
    if (r5 !== 'bak-exists') { failed = true; jOk = false; console.log(`FAIL junction-fixture: .bak sẵn có phải DỪNG không bak-đè (${r5})`); }
    {
      // v1.40: liên kết cũ trỏ vào …/ai-simple-framework-for-coding/skills/<s> → đổi đích sang nguồn; liên kết trỏ chỗ khác/đã đúng → giữ
      const oldSk = path.join(jt, 'ai-simple-framework-for-coding', 'skills', 'z'); fs.mkdirSync(oldSk, { recursive: true });
      const lk1 = path.join(jt, 'lk1'); fs.symlinkSync(oldSk, lk1, 'dir');
      const other = path.join(jt, 'tu-dat'); fs.mkdirSync(other); const lk2 = path.join(jt, 'lk2'); fs.symlinkSync(other, lk2, 'dir');
      const lk3 = path.join(jt, 'lk3'); fs.symlinkSync(jsrc, lk3, 'dir');
      const rr = [retargetStaleJunction(jsrc, lk1, 'z', silent), retargetStaleJunction(jsrc, lk2, 'z', silent), retargetStaleJunction(jsrc, lk3, 'z', silent), installSkillJunction(jsrc, lk1, 'z', { log: silent })];
      const okRt = rr[0] === 'retargeted' && fs.realpathSync(lk1) === fs.realpathSync(jsrc) && fs.existsSync(oldSk) && rr[1] === null && fs.readlinkSync(lk2) === other && rr[2] === null && rr[3] === 'ok';
      if (!okRt) { failed = true; jOk = false; console.log(`FAIL junction-fixture: đổi đích liên kết cũ (${rr.join('/')})`); }
    }
    fs.rmSync(jt, { recursive: true, force: true });
    if (jOk) console.log('PASS junction-fixture (idempotent; stale-dir giữ nguyên khi thiếu flag; replace backup .bak; không bak-đè)');
  }
  // Fixture kho nhớ cấp user (v1.28.0 — temp, KHÔNG đụng ~ thật): tạo thư mục + git local + liên kết; chạy lại no-op;
  // chống-oan: liên kết sẵn có không bị thay, đường tồn tại mà không phải liên kết thì giữ nguyên.
  {
    let uOk = true;
    const ut = fs.mkdtempSync(path.join(os.tmpdir(), 'ais-user-'));
    const home = path.join(ut, 'home'); const link = path.join(ut, 'proj', '.claude', 'ai-simple-user');
    const silent = () => {};
    const u1 = ensureUserHome({ home, link, log: silent });
    const u2 = ensureUserHome({ home, link, log: silent });
    const shape = fs.existsSync(path.join(home, 'agent-memory')) && fs.existsSync(path.join(home, 'learning'))
      && fs.existsSync(path.join(link, 'agent-memory'));
    if (!(u1 === 'created' && u2 === 'ok' && shape)) { failed = true; uOk = false; console.log(`FAIL user-memory-fixture: tạo → no-op + đủ thư mục qua liên kết (${u1}/${u2}/${shape})`); }
    const gitOk = spawnSync('git', ['--version']).status === 0;
    if (gitOk && !fs.existsSync(path.join(home, '.git'))) { failed = true; uOk = false; console.log('FAIL user-memory-fixture: kho nhớ cấp user phải có git local'); }
    const odd = path.join(ut, 'proj2', '.claude', 'ai-simple-user'); fs.mkdirSync(odd, { recursive: true });
    const u3 = ensureUserHome({ home, link: odd, log: silent });
    if (!(u3 === 'odd' && !fs.lstatSync(odd).isSymbolicLink())) { failed = true; uOk = false; console.log(`FAIL user-memory-fixture: thư mục thật sẵn có phải GIỮ NGUYÊN (${u3})`); }
    fs.rmSync(ut, { recursive: true, force: true });
    if (uOk) console.log('PASS user-memory-fixture (tạo kho + git local + liên kết; idempotent; không đè thư mục thật)');
  }
  // v1.29.0 — đồng bộ kho nhớ cấp user qua remote của user (YELLOW): máy A đẩy, máy B (hoặc phiên cloud) lấy về;
  // lệch thì DỪNG, không tự gộp; không remote thì không làm gì ra ngoài.
  if (spawnSync('git', ['--version']).status === 0) {
    const st = fs.mkdtempSync(path.join(os.tmpdir(), 'ais-usync-'));
    const bare = path.join(st, 'remote.git'), A = path.join(st, 'A'), B = path.join(st, 'B');
    const g = (cwd, ...args) => spawnSync('git', ['-C', cwd, '-c', 'user.email=t@t.t', '-c', 'user.name=t', ...args], { encoding: 'utf8' });
    spawnSync('git', ['init', '-q', '--bare', bare]);
    const silent = () => {};
    ensureUserHome({ home: A, link: path.join(st, 'pa', '.claude', 'ai-simple-user'), log: silent });
    const noRemote = userSync(A);
    fs.writeFileSync(path.join(A, 'agent-memory', 'ui-expert.md'), '# ui-expert\n- [M-001] Bang admin day dac | scope: user | evidence: event:e1 | last_verified: 2026-12-04 | bo khi: user doi y\n');
    const dirty = userSync(A);
    g(A, 'add', '-A'); g(A, 'commit', '-qm', 'ui-expert: M-001'); g(A, 'remote', 'add', 'origin', bare);
    const pushA = userSync(A);
    const saveEnv = process.env.AI_SIMPLE_USER_REMOTE; process.env.AI_SIMPLE_USER_REMOTE = bare;
    ensureUserHome({ home: B, link: path.join(st, 'pb', '.claude', 'ai-simple-user'), log: silent });
    if (saveEnv === undefined) delete process.env.AI_SIMPLE_USER_REMOTE; else process.env.AI_SIMPLE_USER_REMOTE = saveEnv;
    const gotB = fs.existsSync(path.join(B, 'agent-memory', 'ui-expert.md'));
    // hai bên cùng sửa → lệch → phải dừng
    fs.appendFileSync(path.join(A, 'agent-memory', 'ui-expert.md'), '- [M-002] A | evidence: a | last_verified: 2026-12-04 | bo khi: b\n'); g(A, 'commit', '-qam', 'A');
    fs.appendFileSync(path.join(B, 'agent-memory', 'ui-expert.md'), '- [M-002] B | evidence: b | last_verified: 2026-12-04 | bo khi: c\n'); g(B, 'commit', '-qam', 'B');
    const pushA2 = userSync(A); const divB = userSync(B);
    const bKept = fs.readFileSync(path.join(B, 'agent-memory', 'ui-expert.md'), 'utf8').includes('[M-002] B');
    const us = [
      ['kho không remote → sync từ chối, không đẩy đi đâu (chống đẩy nhầm)', noRemote.code === 1 && /chưa có remote/.test(noRemote.out)],
      ['còn thay đổi chưa commit → sync từ chối', dirty.code === 1],
      ['máy A có remote → sync đẩy lên', pushA.code === 0],
      ['máy B đặt AI_SIMPLE_USER_REMOTE → init lấy được trí nhớ của A', gotB],
      ['hai bên cùng sửa → sync DỪNG, bản trên máy B còn nguyên (không tự gộp, không mất)', pushA2.code === 0 && divB.code === 1 && /LỆCH/.test(divB.out) && bKept],
      ['status đếm mục theo vai', /ui-expert: 2 mục/.test(userStatus(A).out) && /remote: có/.test(userStatus(A).out)],
    ];
    for (const [n, ok] of us) { if (!ok) failed = true; console.log(`${ok ? 'PASS' : 'FAIL'} user-sync: ${n}`); }
    fs.rmSync(st, { recursive: true, force: true });
  }
  // Cross-cut coverage guard: 4 skill anh em PHẢI nhắc security-logic (sơ đồ 5-skill / handoff) —
  // identity-numbers chỉ đếm số, guard này bắt "skill thiếu sơ đồ" (reviewer cuối trừ điểm đúng lỗ này).
  let xcutOk = true;
  for (const s of ['ba-flow-logic', 'ui-design-logic', 'ui-ux-triage']) {
    const p = path.join(PKG_ROOT, 'skills', s, 'SKILL.md');
    if (fs.existsSync(p) && !fs.readFileSync(p, 'utf8').includes('security-logic')) {
      failed = true; xcutOk = false;
      console.log(`FAIL cross-cut: skills/${s}/SKILL.md không nhắc security-logic — thiếu sơ đồ 5-skill/handoff (NT14)`);
    }
  }
  if (xcutOk) console.log('PASS cross-cut (cả 3 skill anh em khai security-logic cắt ngang)');

  // Vai = vỏ mỏng trỏ về lõi (ADR 004): đội vai KHÔNG được thành hệ luật thứ hai. Mẫu vai nào rơi dòng trỏ
  // skill nền, trỏ skill không tồn tại, hoặc (vai viết code) rơi "Quy tắc viết code" của CLAUDE.md → đỏ.
  {
    const skillNames = fs.readdirSync(path.join(PKG_ROOT, 'skills')).filter((d) => fs.existsSync(path.join(PKG_ROOT, 'skills', d, 'SKILL.md')));
    const ROUTER_ONLY = new Set(['context-router']); // chỉ chọn file cần đọc, không làm việc chuyên môn
    const CODE_ROLES = new Set(['coder', 'frontend-dev', 'mobile-dev', 'db-expert', 'optimizer']);
    const roleCoreErrors = (name, text) => {
      const errs = [];
      if (!ROUTER_ONLY.has(name) && !text.includes('ai-simple-product-dev')) errs.push('không trỏ skill nền ai-simple-product-dev');
      for (const m of text.matchAll(/skills\/([a-z0-9-]+)/g)) if (!skillNames.includes(m[1])) errs.push(`trỏ skills/${m[1]} không tồn tại`);
      if (CODE_ROLES.has(name) && !text.includes('Quy tắc viết code')) errs.push('vai viết code không trỏ mục "Quy tắc viết code" của CLAUDE.md');
      return [...new Set(errs)];
    };
    let roleOk = true;
    const tplDir = path.join(PKG_ROOT, 'templates');
    const ROLE_EXT = '.agent.md' + '.template'; // tách chuỗi: ship-gate coi chuỗi đuôi template là tên tệp
    const roleTpls = fs.readdirSync(tplDir).filter((f) => f.endsWith(ROLE_EXT));
    for (const f of roleTpls) {
      for (const e of roleCoreErrors(f.replace(ROLE_EXT, ''), fs.readFileSync(path.join(tplDir, f), 'utf8'))) {
        failed = true; roleOk = false; console.log(`FAIL vai-trỏ-lõi: templates/${f} ${e}`);
      }
    }
    // fixture: phải bắt / không bắt oan
    const fx = [
      ['bắt vai thiếu skill nền', roleCoreErrors('qa', 'đọc skills/ui-ux-triage/SKILL.md').length === 1],
      ['bắt skill không tồn tại', roleCoreErrors('qa', 'ai-simple-product-dev, skills/khong-co-that/SKILL.md').length === 1],
      ['bắt vai viết code rơi Quy tắc viết code', roleCoreErrors('coder', 'skills/ai-simple-product-dev').length === 1],
      ['không bắt oan vai định tuyến', roleCoreErrors('context-router', 'chỉ định tuyến file').length === 0],
      ['không bắt oan vai không viết code', roleCoreErrors('ba-expert', 'skills/ai-simple-product-dev + skills/ba-flow-logic').length === 0],
      ['không bắt oan vai viết code đủ dòng', roleCoreErrors('coder', 'skills/ai-simple-product-dev; mục "Quy tắc viết code" của CLAUDE.md').length === 0],
    ];
    for (const [n, ok] of fx) if (!ok) { failed = true; roleOk = false; console.log(`FAIL vai-trỏ-lõi-fixture: ${n}`); }
    if (roleOk) console.log(`PASS vai-trỏ-lõi (${roleTpls.length} mẫu vai đều trỏ skill nền + skill có thật; ${CODE_ROLES.size} vai viết code trỏ "Quy tắc viết code"; ${fx.length} fixture xanh)`);
  }

  // v1.25.0 — update GỘP 3 CHIỀU: tái hiện đúng ca dự án A (gate tự thêm bị update xoá) + các ca kề.
  {
    const mt = fs.mkdtempSync(path.join(os.tmpdir(), 'ais-upd-'));
    const cwd0 = process.cwd();
    const mu = [];
    const nonGit = path.join(mt, 'pkg'); fs.mkdirSync(nonGit); // root không phải git → reconstruct trả null
    try {
      process.chdir(mt);
      const v = (body, cfg = 'BUDGET=1') => `#!/bin/sh\n# ai-simple-version: 9.9.9\n${cfg}\n${body}\n`;
      const B = 'a\nb\nc\nd\ne\nf\ng\nh';
      const read = (f) => fs.readFileSync(f, 'utf8');
      // 1) ca dự án A: project THÊM gate riêng + upstream sửa chỗ khác → MERGED, giữ cả hai, giữ CONFIG
      fs.mkdirSync('h', { recursive: true });
      writeBase('h/x', v(B));
      fs.writeFileSync('h/x', v(B.replace('b', 'b\nGATE_RIENG_PROJECT'), 'BUDGET=777'));
      let r = mergeManaged('h/x', v(B.replace('g', 'g_UPSTREAM')), { keys: ['BUDGET='], root: nonGit });
      mu.push(['gộp: giữ gate project tự thêm + nhận sửa upstream + giữ CONFIG', r.state === 'MERGED' && /GATE_RIENG_PROJECT/.test(read('h/x')) && /g_UPSTREAM/.test(read('h/x')) && /BUDGET=777/.test(read('h/x'))]);
      mu.push(['gộp: bản gốc được cập nhật sang bản mới', /g_UPSTREAM/.test(read(path.join(BASE_DIR, 'h/x')))]);
      // 2) chưa sửa tay → thay thẳng
      writeBase('h/y', v(B)); fs.writeFileSync('h/y', v(B));
      r = mergeManaged('h/y', v(B + '\nNEW'), { root: nonGit });
      mu.push(['chưa sửa tay → OK thay bản mới', r.state === 'OK' && /NEW/.test(read('h/y'))]);
      mu.push(['chưa sửa tay → KHÔNG để .bak (bản cũ đã có ở .ai-simple/base)', !fs.existsSync('h/y.bak')]);
      // v1.40: chỉ khác dòng version → thay (nâng dấu) mà vẫn không .bak
      writeBase('h/v', v(B).replace('9.9.9', '9.9.8')); fs.writeFileSync('h/v', v(B).replace('9.9.9', '9.9.8'));
      r = mergeManaged('h/v', v(B), { root: nonGit });
      mu.push(['chỉ khác dòng version → nâng dấu, KHÔNG .bak', ['OK', 'SAME'].includes(r.state) && /9\.9\.9/.test(read('h/v')) && !fs.existsSync('h/v.bak')]);
      // .bak cũ thừa (giống hệt ngoài version) → báo; .bak có nội dung khác (sửa tay) → KHÔNG báo (chống xoá oan)
      fs.writeFileSync('h/v.bak', v(B).replace('9.9.9', '9.9.7')); fs.writeFileSync('h/y.bak', 'SUA_TAY_CUA_USER\n');
      const rb2 = redundantBaks(['h/v', 'h/y', 'h/khong-co']);
      mu.push(['.bak thừa (chỉ khác version) được nhận; .bak có nội dung user + tệp không tồn tại thì không', rb2.length === 1 && rb2[0] === 'h/v.bak']);
      // 3) xung đột (cùng dòng) → KHÔNG ghi, để .ai-simple-merge
      writeBase('h/z', v(B)); fs.writeFileSync('h/z', v(B.replace('d', 'd_PROJECT')));
      r = mergeManaged('h/z', v(B.replace('d', 'd_UPSTREAM')), { root: nonGit });
      mu.push(['xung đột → CONFLICT, file đang cài GIỮ NGUYÊN', r.state === 'CONFLICT' && /d_PROJECT/.test(read('h/z')) && !/d_UPSTREAM/.test(read('h/z')) && fs.existsSync('h/z.ai-simple-merge')]);
      fs.appendFileSync('h/z.ai-simple-merge', 'DANG_SUA_DO\n');
      r = mergeManaged('h/z', v(B.replace('d', 'd_UPSTREAM')), { root: nonGit });
      mu.push(['chạy lại khi CHƯA giải → vẫn CONFLICT, không chốt gốc oan, không đè file đang sửa dở', r.state === 'CONFLICT' && fs.existsSync(path.join(BASE_DIR, 'h/z.pending')) && /DANG_SUA_DO/.test(read('h/z.ai-simple-merge'))]);
      fs.writeFileSync('h/z.ai-simple-merge', v(B.replace('d', 'd_PROJECT_DA_GIAI'))); fs.renameSync('h/z.ai-simple-merge', 'h/z');
      r = mergeManaged('h/z', v(B.replace('d', 'd_UPSTREAM')), { root: nonGit });
      mu.push(['giải xong (mv .ai-simple-merge) + chạy lại → hết xung đột, giữ bản đã giải', ['MERGED', 'SAME'].includes(r.state) && /d_PROJECT_DA_GIAI/.test(read('h/z')) && !fs.existsSync(path.join(BASE_DIR, 'h/z.pending'))]);
      // 4) thiếu bản gốc, không dựng lại được → HELD, không ghi đè (đây chính là bug cũ)
      fs.writeFileSync('h/w', v(B.replace('b', 'b\nGATE_RIENG')));
      r = mergeManaged('h/w', v(B + '\nNEW'), { tplRel: 'templates/x', oldVersion: '9.9.9', root: nonGit });
      mu.push(['thiếu bản gốc → HELD, KHÔNG xoá gate riêng', r.state === 'HELD' && /GATE_RIENG/.test(read('h/w')) && fs.existsSync('h/w.ai-simple-new')]);
      // 5) --force khi thiếu bản gốc → hành vi cũ (ghi đè + .bak)
      r = mergeManaged('h/w', v(B + '\nNEW'), { force: true, root: nonGit });
      mu.push(['--force → ghi đè + .bak (đường thoát có chủ đích)', r.state === 'FORCED' && /NEW/.test(read('h/w')) && /GATE_RIENG/.test(read('h/w.bak'))]);
      // 6) chống-oan: bản cài CRLF trùng nội dung bản mới → SAME, không đụng file
      fs.writeFileSync('h/c', v(B).replace(/\n/g, '\r\n'));
      r = mergeManaged('h/c', v(B), { root: nonGit });
      mu.push(['CRLF trùng nội dung → SAME (không báo khác oan)', r.state === 'SAME' && !fs.existsSync('h/c.bak')]);
      // 7) file chưa có → cài mới + lưu bản gốc
      r = mergeManaged('h/n', v(B), { root: nonGit });
      mu.push(['file chưa có → NEW + có bản gốc', r.state === 'NEW' && fs.existsSync(path.join(BASE_DIR, 'h/n'))]);
      // 8) quyền file: .md 644 không bị nâng thành 755 khi gộp (git sẽ báo đổi mode oan)
      fs.writeFileSync('h/m.md', 'LOCAL\na\nb\nc\nd\n'); fs.chmodSync('h/m.md', 0o644); writeBase('h/m.md', 'a\nb\nc\nd\n');
      r = mergeManaged('h/m.md', 'a\nb\nc\nd\nUP\n', { root: nonGit });
      mu.push(['gộp giữ quyền file cũ (.md 644 không thành 755)', r.state === 'MERGED' && (process.platform === 'win32' || (fs.statSync('h/m.md').mode & 0o111) === 0)]);
    } catch (e) { mu.push([`update-merge ném lỗi: ${e.message}`, false]); }
    finally { process.chdir(cwd0); fs.rmSync(mt, { recursive: true, force: true }); }
    // 8) dựng bản gốc từ lịch sử git — chỉ chạy được ở repo nguồn (tarball không có .git → INFO, không FAIL)
    const rb = reconstructBase('templates/pre-commit.hook.template', '1.23.0');
    if (rb === null && git(['rev-parse', '--show-toplevel'], { cwd: PKG_ROOT }).status !== 0) console.log('INFO update-merge: package không nằm trong git → bỏ qua ca dựng bản gốc từ lịch sử');
    else if (rb !== null) mu.push(['dựng bản gốc v1.23.0 từ lịch sử git package', /ai-simple-version: 1\.23\.0/.test(rb) && !/1\.24 — ky tu bidi/.test(rb)]);
    else {
      // lịch sử đã làm sạch (v1.38.0 gộp còn 1 commit) → không còn v1.23.0; thử với bản của HEAD để vẫn soi được đường dựng
      let headV = null; try { headV = JSON.parse(git(['show', 'HEAD:./package.json'], { cwd: PKG_ROOT }).stdout).version; } catch { /* chưa có commit */ }
      if (!headV) console.log('INFO update-merge: package chưa có trong commit nào (vừa chép vào repo) → bỏ qua ca dựng bản gốc từ lịch sử');
      else {
        const rh = reconstructBase('templates/pre-commit.hook.template', headV);
        console.log('INFO update-merge: lịch sử git không còn v1.23.0 (đã làm sạch) → thử dựng bản gốc của HEAD v' + headV);
        mu.push([`dựng bản gốc v${headV} (HEAD) từ lịch sử git package`, !!rh && rh.includes(`ai-simple-version: ${headV}`)]);
      }
    }
    for (const [n, ok] of mu) { if (!ok) failed = true; console.log(`${ok ? 'PASS' : 'FAIL'} update-merge: ${n}`); }
  }

  // v1.27.0 — doctor soi spec trên đĩa (YELLOW): 3 fixture, quan trọng nhất là KHÔNG BAO GIỜ ra FAIL.
  {
    const mk = (files) => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ais-spec-')); fs.mkdirSync(path.join(d, 'docs', 'app-map'), { recursive: true }); for (const [n, c] of Object.entries(files)) fs.writeFileSync(path.join(d, 'docs', 'app-map', n), c); return d; };
    const FM = '# x\n> Load khi: t\ncovers: src/x\nlast_verified: 2026-01-01\nttl_days: 90\n';
    const good = FM + '## 10. Acceptance\n### AC-1 a · Test: e2e\n- **Given** x\n- **When** y\n- **Then** z\n- **Assert** count(x)==0\n';
    const d0 = mk({}), d1 = mk({ '08-ba-spec-a.md': FM + '## 1. JTBD\nchua co AC\n', '09-ba-spec-b.md': good }), d2 = mk({ '08-ba-spec-a.md': good });
    const c0 = specOnDiskChecks(d0), c1 = specOnDiskChecks(d1), c2 = specOnDiskChecks(d2);
    const st = [
      ['repo không có spec → không dòng nào (im lặng)', c0.length === 0],
      ['ba-spec 0 AC trên đĩa → WARN nêu đúng 1/2 file, KHÔNG FAIL', c1.length === 1 && c1[0].status === 'WARN' && /^1 file/.test(c1[0].note) && c1[0].note.includes('08-ba-spec-a.md') && c1[0].name.includes('2 file')],
      ['spec hợp lệ → PASS, không WARN (chống-oan)', c2.length === 1 && c2[0].status === 'PASS'],
      ['không ca nào sinh trạng thái FAIL (doctor không đỏ vì spec cũ)', [...c0, ...c1, ...c2].every((c) => c.status !== 'FAIL')],
    ];
    for (const [n, ok] of st) { if (!ok) failed = true; console.log(`${ok ? 'PASS' : 'FAIL'} doctor-spec: ${n}`); }
    for (const d of [d0, d1, d2]) fs.rmSync(d, { recursive: true, force: true });
  }

  // Update-channel fixtures (YELLOW — đổi hành vi doctor/update): fixture chống-oan là bắt buộc,
  // ca quan trọng nhất: OFFLINE KHÔNG ĐƯỢC THROW/FAIL (bài học design-verify BLOCK oan dogfood).
  const envSave = process.env.AI_SIMPLE_NO_UPDATE_CHECK;
  delete process.env.AI_SIMPLE_NO_UPDATE_CHECK;
  const ut = [];
  ut.push(['semver: 1.10.0 > 1.9.0 (so số, không so chuỗi)', semverCmp('1.10.0', '1.9.0') > 0]);
  ut.push(['semver: bằng nhau → 0', semverCmp('1.9.0', '1.9.0') === 0]);
  const sampleCl = ['# Changelog', '', '## v1.10.0 — 2026-08-14 (kênh update)', '- x',
    '- **RE-APPLY**: chạy lại design-verify trên spec hiện có', '',
    '## v1.9.0 — 2026-08-14 (NT15)', '- y', '', '## v1.8.0 — 2026-08-13 (design)', '- z', ''].join('\n');
  const d1 = parseChangelogDelta(sampleCl, '1.8.0', '1.10.0');
  ut.push(['changelog delta (1.8.0→1.10.0] = 2 mục, mới nhất trước', d1.length === 2 && d1[0].version === '1.10.0' && d1[1].version === '1.9.0']);
  ut.push(['changelog RE-APPLY trích đúng dòng', d1[0].reapply.length === 1 && d1[0].reapply[0].includes('design-verify') && d1[1].reapply.length === 0]);
  // v1.17.1 — ca CRLF: bug thật bắt trên dữ liệu sống (CHANGELOG.md working tree Windows là CRLF;
  // `.` trong JS không khớp `\r` → RE-APPLY chết im lặng). Fixture LF-thuần ở trên KHÔNG chạm ca này.
  const d1crlf = parseChangelogDelta(sampleCl.replace(/\n/g, '\r\n'), '1.8.0', '1.10.0');
  ut.push(['changelog CRLF (Windows) vẫn trích được RE-APPLY — chống chết-im-lặng',
    d1crlf.length === 2 && d1crlf[0].reapply.length === 1 && d1crlf[0].reapply[0].includes('design-verify')]);
  // Ca dữ liệu SỐNG: CHANGELOG thật của package phải trích được ≥1 RE-APPLY trong 5 version gần nhất —
  // fixture tổng hợp không thay được việc kiểm chính file sẽ đi theo release.
  {
    const realTxt = fs.readFileSync(path.join(PKG_ROOT, 'CHANGELOG.md'), 'utf8');
    const vs = [...realTxt.matchAll(/^## v([0-9][\w.\-]*)/gm)].map((m) => m[1]);
    const from = vs[Math.min(5, vs.length - 1)];
    const dReal = parseChangelogDelta(realTxt, from, vs[0]);
    ut.push([`changelog THẬT (v${from}→v${vs[0]}) trích được RE-APPLY`, dReal.reduce((s, x) => s + x.reapply.length, 0) > 0]);
  }
  ut.push(['changelog delta rỗng khi đã mới nhất', parseChangelogDelta(sampleCl, '1.10.0', '1.10.0').length === 0]);
  const offline = await checkLatestVersion({ fetchFn: () => Promise.reject(new Error('offline')), cachePath: null });
  ut.push(['update-check OFFLINE → null, không throw (chống FAIL oan doctor)', offline === null]);
  let netCalls = 0;
  // Fake mạng-treo phải tôn trọng abort signal (như fetch thật) — đây chính là đường timeout được test
  const hang = (url, opts) => new Promise((_, rej) => opts.signal.addEventListener('abort', () => rej(new Error('aborted'))));
  const slow = await checkLatestVersion({ fetchFn: hang, cachePath: null, timeoutMs: 100 });
  ut.push(['update-check TIMEOUT (mạng treo) → null qua abort, không treo doctor', slow === null]);
  const tmpCache = path.join(require('os').tmpdir(), `ai-simple-selftest-${process.pid}.json`);
  fs.writeFileSync(tmpCache, JSON.stringify({ checked_epoch: Math.floor(Date.now() / 1000), latest: '9.9.9', source: 'npm', npm: '9.9.9', github: null }), 'utf8');
  netCalls = 0;
  const cached = await checkLatestVersion({ fetchFn: () => { netCalls++; return Promise.reject(new Error('x')); }, cachePath: tmpCache });
  ut.push(['update-check cache tươi (≤7 ngày) → dùng cache, 0 lần gọi mạng', !!cached && cached.latest === '9.9.9' && cached.cached === true && netCalls === 0]);
  const mkRes = (v) => Promise.resolve({ ok: true, json: () => Promise.resolve({ version: v }) });
  const gh = await checkLatestVersion({ fetchFn: (url) => mkRes(url.includes('github') ? '2.1.0' : '2.0.0'), cachePath: null });
  ut.push(['update-check GitHub mới hơn npm → source github + lệnh đường github', !!gh && gh.latest === '2.1.0' && gh.source === 'github' && updateCommandFor(gh).includes('github:Long-Forfun')]);
  const npmUp = await checkLatestVersion({ fetchFn: () => mkRes('2.0.0'), cachePath: null });
  ut.push(['update-check npm đủ mới → lệnh đường npm ngắn', !!npmUp && updateCommandFor(npmUp) === 'npx ai-simple@latest update']);
  process.env.AI_SIMPLE_NO_UPDATE_CHECK = '1';
  ut.push(['AI_SIMPLE_NO_UPDATE_CHECK=1 → tắt hẳn, trả null', (await checkLatestVersion({ fetchFn: () => mkRes('9.9.9'), cachePath: null })) === null]);
  if (envSave === undefined) delete process.env.AI_SIMPLE_NO_UPDATE_CHECK; else process.env.AI_SIMPLE_NO_UPDATE_CHECK = envSave;
  try { fs.unlinkSync(tmpCache); } catch { /* dọn best-effort */ }
  for (const [name, ok] of ut) { console.log(`${ok ? 'PASS' : 'FAIL'} update-channel: ${name}`); if (!ok) failed = true; }
  // CHANGELOG.md thật phải parse được (format drift thì kênh RE-APPLY chết im lặng).
  // Check LIÊN TỤC minor-version, không chỉ mục đầu — bug thật đã bắt: edit nuốt heading ## v1.9.0
  // làm body v1.9.0 merge im lặng vào mục trên, RE-APPLY gắn nhầm version.
  const realCl = fs.readFileSync(path.join(PKG_ROOT, 'CHANGELOG.md'), 'utf8');
  const realDelta = parseChangelogDelta(realCl, '0.0.0', PKG.version);
  const versions = realDelta.map((d) => d.version);
  const minors = versions.filter((v) => v.endsWith('.0') || true).map((v) => v.split('.').slice(0, 2).join('.'));
  const missing = [];
  for (let mi = 1; mi <= parseInt(PKG.version.split('.')[1], 10); mi++) if (!minors.includes(`1.${mi}`)) missing.push(`1.${mi}`);
  const clOk = realDelta.length > 0 && realDelta[0].version === PKG.version && missing.length === 0;
  console.log(`${clOk ? 'PASS' : 'FAIL'} update-channel: CHANGELOG.md thật — ${realDelta.length} mục, đầu = v${versions[0]}, minor liên tục${missing.length ? ` (THIẾU heading v${missing.join(', v')} — nuốt heading?)` : ''}`);
  if (!clOk) failed = true;

  // v1.23.0 — NGÂN SÁCH TỔNG cho tier nhanh (audit ngoài: chỉ perf-budget có trần, vòng lặp sửa-chạy thì
  // không). Trần 90s cho `--fast` (đo 43s trên Windows lúc chốt v1.20, để dư 2× cho máy CI chậm). Vượt →
  // WARN mặc định (thời gian phụ thuộc máy, WARN là WARN); AI_SIMPLE_PERF_STRICT=1 (CI) → FAIL thật.
  // Full tier không đặt trần ở đây: đã có perf-budget.js đo đúng thứ chậm (hook trên repo quy mô thật).
  const elapsed = Math.round((Date.now() - T0) / 1000);
  const FAST_BUDGET_S = 90;
  if (FAST) {
    const over = elapsed > FAST_BUDGET_S;
    const strict = process.env.AI_SIMPLE_PERF_STRICT === '1';
    console.log(`${over ? (strict ? 'FAIL' : 'WARN') : 'PASS'} fast-budget: test:fast ${elapsed}s / trần ${FAST_BUDGET_S}s${over && !strict ? ' (đặt AI_SIMPLE_PERF_STRICT=1 để FAIL)' : ''}`);
    if (over && strict) failed = true;
  } else console.log(`INFO tổng thời gian npm test: ${elapsed}s (full tier — trần nằm ở perf-budget.js)`);

  process.exit(failed ? 1 : 0);
}

// ---------- arg parsing & dispatch ----------
function parse(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      if (i + 1 < argv.length && !argv[i + 1].startsWith('--') && ['stack', 'profile'].includes(key)) args[key] = argv[++i];
      else args[key] = true;
    } else args._.push(a);
  }
  return args;
}

const HELP = `ai-simple v${PKG.version} — lớp máy của phương pháp ai-simple-product-dev
(não — /fl, /audit, verify-on-use — sống trong Claude Code skill cùng repo)

Usage:
  npx ai-simple init [--stack supabase|prisma|custom] [--profile tiny|core|full|scale|contracts|ops|optimization|parallel|security] [--force] [--no-workflow] [--local]
      Cài hook + doc-health + templates + workflow, set hooksPath, chạy self-test.
      --profile tiny: chỉ CLAUDE.md + risk tier (project < 10 file); repo nhỏ được tự gợi ý.
      Các profile ngoài tiny: bộ file cài giống core — khác biệt là nguyên tắc nào BẬT (SKILL.md §Bước 0).
  npx ai-simple feature new "<tên>" | feature status [mã] | feature kiem-ban <bản xin duyệt .html>
      Hồ sơ một tính năng ở docs/features/NNN-ten/: trỏ tới bản giao việc, ba-spec, luồng, design-spec, thiết kế, việc,
      nghiệm thu; con-thieu.md là vòng hội tụ do verifier ghi. status cho biết trạm nào có, còn thiếu gì, đã hội tụ chưa.
  npx ai-simple ty-le <chu|khoang|chia|dong|cham|menh> [...]
      Con số thiết kế: thang chữ, thang khoảng cách, chia khung theo tỷ lệ (cả tỷ lệ vàng), độ rộng cột chữ, vùng chạm,
      mệnh ngũ hành theo năm → màu hợp/tránh (tham khảo văn hoá). Đối chiếu luật dễ dùng trước khi đưa số.
  npx ai-simple flow-map <flows.json> [-o out.html]
      Bản đồ luồng bấm được: mọi màn, mọi nút, mọi luồng trên một trang; bấm nút sang màn tiếp theo; mỗi màn nối về
      NV + AC. Máy bắt nút trỏ màn không có, màn không ai tới được, luồng đứt, thiếu nút chính, thiếu trạng thái.
  npx ai-simple seed-scan <repo>... [--owner "tên chủ dự án"] [--max N] [--docs] [--json]
      Quét lịch sử git tìm ứng viên nạp bộ nhớ cho đội hình (revert, lần chủ dự án bắt sửa, lần "chốt"). Chỉ đọc.
  npx ai-simple user <status|sync>
      Kho nhớ cấp user (gu của bạn theo từng vai, dùng chung mọi repo). Đặt AI_SIMPLE_USER_REMOTE = repo riêng tư của bạn
      để máy khác và phiên cloud lấy về; sync = pull --ff-only rồi push, lệch thì dừng chứ không tự gộp.
  npx ai-simple team <log|done|status|kpi|check|chot|quyet-dinh|bao-cao|trinh|truc-ban|office|report|khach|hoc-len>
      Sổ điều phối của đội hình agent: tiến độ từng việc, KPI từng vai (lượt giao, đạt lần đầu, chưa đạt, bị chặn,
      user sửa, TB phút). Sổ ở docs/team/runs.jsonl trong git; hook Claude Code (init/update ghép vào .claude/settings.json)
      ghi tự động mỗi lần giao/nhận việc. check [--strict] = cổng quy trình; office [--port 4777] [--open] [--demo] =
      văn phòng trực quan realtime; report [-o file.html] = trang tĩnh để gửi người khác. v1.32.0: bao-cao [--tinh-nang NNN]
      [--phien X] = khuôn báo cáo cho chủ; trinh --tinh-nang NNN|--nhom X = một trang trình chọn phương án; truc-ban = Bản tin sáng.
      v1.33.0: chot --cong-ty "<điều>" = quyết định cấp công ty (QC); chot "<điều>" --ngoai-le QC-xxx = dự án đi ngược;
      bien-che [them|bo <vai>] = vai dự án dùng (.ai-simple/bien-che.json) + số byte mô tả agent mỗi phiên nạp.
      v1.38.0: khach [<mã>] = khai repo thuộc MỘT khách (sổ lượt tự gắn khach, check FAIL khi lệch; repo đã có khách thì từ chối);
      khach chuyen <mã> --tu <cũ> --duyet <tệp> = chuyển giao (cần tệp duyệt, từ chối trong phiên agent); khach kiem-train <tệp>
      = loại dòng train thiếu khach / của khách ngoài; hoc-len <vai> <M-NNN> = đưa bài học lên bộ nhớ công ty sau khi soát tên khách.
  npx ai-simple company <install [--dry-run]|status>
      ai-simple = công ty, mỗi repo = dự án có PM (ADR 005). install: vai LÕI vào ~/.claude/agents, vai chuyên biệt vào
      ~/.ai-simple-user/agents, /giao vào ~/.claude/commands, khối định tuyến PM vào ~/.claude/CLAUDE.md. Không đè file đã sửa (.new).
      Sau đó init/update ở repo chỉ chép vai chuyên biệt có trong biên chế; --local = chép đủ đội như v1.32 (cho người clone).
  npx ai-simple office --all [--repos a,b | --root <thư mục>] [--demo] [-o file.html]
      Văn phòng tổng: mỗi dự án một phòng (đang chạy/kẹt, việc tuần, đạt lần đầu, PM tự sửa), KPI gộp theo vai, cảnh báo lật. Chỉ đọc.
  npx ai-simple lan-ban [--chay] [--phat-hanh]
      v1.40.0: liệt kê repo tiêu thụ (sổ ~/.ai-simple-user/repos.json do init/update ghi) + bản đang dùng + lệch bao nhiêu so với bản xưởng mới nhất.
      --chay = chạy update cho repo lệch có tệp ai-simple sạch (repo bẩn chỉ báo; không commit, không push). --phat-hanh = bước ra bản
      của xưởng: ghi version + đường xưởng vào cong-ty.json rồi in bảng. Hook UserPromptSubmit tự nhắc 1 dòng/phiên khi repo lệch.
  npx ai-simple ui-fingerprint [thư-mục] [--json]
      Đo "vẻ AI" của code giao diện trên cả repo (họ màu, gradient, bo góc, bóng, emoji...) so với luật
      ui-design-logic. Báo cáo — luôn exit 0, không chặn commit.
  npx ai-simple parallel <plan|claim|extend|renew|status|ready|merge|recover|release|self-test>
      Nguyên tắc 13 — chia lot MECE, claim atomic có lease, worktree per lot, merge queue.
  npx ai-simple doctor
      Khám setup: hooksPath, version drift, self-tests, budget CLAUDE.md, covers coverage.
      + báo bản mới (npm + GitHub, cache 7 ngày, offline bỏ qua im lặng; tắt: AI_SIMPLE_NO_UPDATE_CHECK=1).
  npx ai-simple update [--workflow]
      Nâng hook + report lên bản CLI này, GIỮ NGUYÊN config người dùng (backup .bak);
      xong in changelog (bản-cũ → bản-mới] + checklist RE-APPLY việc cần làm lại.
  npx ai-simple doc-status
      Regenerate docs/app-map/_generated/doc-status.md (+ marker DOC-STATUS trong doc).
  npx ai-simple doc-health [--ci]
      Report doc-lag/ORPHANED/symbol chết/broken ref; --ci exit 1 để fail PR.
  npx ai-simple self-test
      Chạy self-test của hook + doc-health template (chính là \`npm test\`).
  npx ai-simple version | help

Sau khi init, hệ chạy theo SỰ KIỆN — không có lệnh nào phải nhớ:
commit → hook chặn sai; PR → CI fail nếu doc-lag; AI đọc doc → cổng đọc bắt verify.`;

const args = parse(process.argv.slice(2));
const cmd = args._[0] || 'help';
switch (cmd) {
  case 'parallel': require('../lib/parallel.js').main(process.argv.slice(3)); break;
  case 'init': cmdInit(args); break;
  case 'doctor': cmdDoctor(); break;
  case 'lan-ban': require('../lib/lan-ban.js').main(process.argv.slice(3)); break;
  case 'ui-fingerprint': require('../lib/ui-fingerprint.js').main(process.argv.slice(3)); break;
  case 'team': require('../lib/team.js').main(process.argv.slice(3)); break;
  case 'company': require('../lib/company.js').main(process.argv.slice(3)); break;
  case 'office': if (process.argv.includes('--all')) require('../lib/company.js').main(['office', ...process.argv.slice(3).filter((a) => a !== '--all')]); else require('../lib/team.js').main(['office', ...process.argv.slice(3)]); break;
  case 'user': cmdUser(process.argv[3]); break;
  case 'feature': require('../lib/feature.js').main(process.argv.slice(3)); break;
  case 'ty-le': require('../lib/ty-le.js').main(process.argv.slice(3)); break;
  case 'flow-map': require('../lib/flow-map.js').main(process.argv.slice(3)); break;
  case 'seed-scan': require('../lib/seed-scan.js').main(process.argv.slice(3)); break;
  case 'update': cmdUpdate(args); break;
  case 'doc-status': passthrough(['--status']); break;
  case 'doc-health': passthrough(args.ci ? ['--ci'] : []); break;
  case 'self-test': cmdSelfTest(args); break;
  case 'version': case '--version': case '-v': console.log(PKG.version); break;
  default: console.log(HELP);
}
