#!/usr/bin/env node
'use strict';
/**
 * ai-simple lan-ban — sổ các repo tiêu thụ + lan bản mới của xưởng tới chúng (v1.40.0).
 *
 *   node lib/lan-ban.js                 liệt kê repo đã đăng ký (bản đang dùng, lệch bao nhiêu so với bản xưởng mới nhất)
 *   node lib/lan-ban.js --chay          chạy `update` lần lượt cho repo LỆCH có working tree sạch ở các tệp ai-simple; repo bẩn chỉ báo
 *   node lib/lan-ban.js --quet <thư-mục>  quét repo (sâu ≤ 2 cấp) có dấu ai-simple-version rồi ghi vào sổ — để mồi sổ cho repo cũ chưa tự ghi được
 *   node lib/lan-ban.js --phat-hanh     bước ra bản của xưởng: ghi version + đường xưởng vào ~/.ai-simple-user/cong-ty.json rồi in bảng
 *   node lib/lan-ban.js --self-test
 *
 * Sổ `~/.ai-simple-user/repos.json` do `init`/`update` ghi (khoá repo như khoá khách v1.38: URL origin chuẩn hoá, lùi realpath).
 * Không commit, không push thay repo nào. Gốc: 12/12/2026 mười repo tụt 1.1–1.38 mà không ai biết (xưởng không có sổ repo tiêu thụ).
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const T = require('./team.js'); // latestLocal, repoVersion, semverCmp dùng chung với hook (một nguồn sự thật cho "bản mới nhất")
const PKG_ROOT = path.join(__dirname, '..');

const userHome = () => process.env.AI_SIMPLE_USER_HOME || path.join(os.homedir(), '.ai-simple-user');
const reposPath = (home = userHome()) => path.join(home, 'repos.json');
function readRepos(home = userHome()) { try { const j = JSON.parse(fs.readFileSync(reposPath(home), 'utf8')); return Array.isArray(j.repos) ? j.repos.filter((r) => r && typeof r.key === 'string' && typeof r.path === 'string') : []; } catch { return []; } }
function repoKeyOf(root) { return require('./khach.js').repoIdentity(root); }

// Ghi đường dẫn repo vào sổ (upsert theo khoá). Mọi lỗi nuốt: ghi sổ không bao giờ làm hỏng init/update.
function register(root, { home = userHome() } = {}) {
  try {
    // Repo NGUỒN/phát hành của chính ai-simple (package.json name = "ai-simple") không phải repo tiêu thụ: nó nhận bản qua rsync, không qua `update`.
    try { if (JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).name === 'ai-simple') return false; } catch { /* không có package.json → repo tiêu thụ bình thường */ }
    const id = repoKeyOf(root);
    const repos = readRepos(home).filter((r) => r.key !== id.key);
    repos.push({ key: id.key, path: id.real, remote: id.remote || '', ghi_luc: new Date().toISOString() });
    repos.sort((a, b) => a.path.localeCompare(b.path));
    fs.mkdirSync(home, { recursive: true });
    fs.writeFileSync(reposPath(home), JSON.stringify({ repos }, null, 2) + '\n');
    return true;
  } catch { return false; }
}

// Số bản phát hành nằm giữa bản repo và bản mới nhất (đếm mục `## vX.Y.Z` trong CHANGELOG của xưởng); không có CHANGELOG → chênh số minor.
function releasesBetween(cur, latest, xuong) {
  try {
    const t = fs.readFileSync(path.join(xuong, 'CHANGELOG.md'), 'utf8');
    const vs = [...t.matchAll(/^## v(\d+\.\d+\.\d+)/gm)].map((m) => m[1]);
    return vs.filter((v) => T.semverCmp(v, cur) > 0 && T.semverCmp(v, latest) <= 0).length;
  } catch {
    const a = cur.split('.').map(Number); const b = latest.split('.').map(Number);
    return (b[0] - a[0]) * 1000 + (b[1] - a[1]);
  }
}

function rows({ home = userHome(), latest = T.latestLocal(home) } = {}) {
  return readRepos(home).map((r) => {
    const exists = fs.existsSync(r.path);
    const ver = exists ? T.repoVersion(r.path) : null;
    let state; let cach = 0;
    if (!exists) state = 'mat-duong-dan';
    else if (!ver) state = 'chua-cai';
    else if (!latest) state = 'khong-biet-ban-moi';
    else if (T.semverCmp(latest.version, ver) > 0) { state = 'cu'; cach = Math.max(1, releasesBetween(ver, latest.version, latest.xuong || PKG_ROOT)); }
    else state = 'moi';
    return { path: r.path, ver, state, cach };
  });
}

// Tệp ai-simple trong repo mà `update` có thể ghi; `.bak` bỏ ra (rác của bản update cũ không làm repo thành "bẩn").
const MANAGED = ['.githooks', 'scripts/doc-health-report.sh', '.claude/commands', '.claude/agents', '.claude/hooks', '.claude/settings.json', '.ai-simple', 'docs/_templates', '.github/workflows/doc-health.yml', 'docs/agent-memory/README.md', 'docs/app-map/README.md'];
function dirtyManaged(repo) {
  const r = spawnSync('git', ['-C', repo, 'status', '--porcelain', '--', ...MANAGED, ':(exclude)*.bak'], { encoding: 'utf8' });
  if (r.status !== 0) return null; // không phải git / lỗi → coi như không chắc, không chạy
  return r.stdout.split('\n').filter(Boolean);
}

// Mồi sổ: repo cũ (bản < 1.40) chưa có lệnh tự ghi sổ. Quét thư mục con ≤ 2 cấp, repo nào có dấu `ai-simple-version` + là git thì ghi. Chỉ đọc repo.
function quet(root, { home = userHome(), depth = 2 } = {}) {
  const found = [];
  const walk = (dir, d) => {
    let ents = []; try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    if (fs.existsSync(path.join(dir, '.git')) && T.repoVersion(dir)) { found.push(dir); return; }
    if (d >= depth) return;
    for (const e of ents) if (e.isDirectory() && !e.name.startsWith('.') && e.name !== 'node_modules' && !e.isSymbolicLink()) walk(path.join(dir, e.name), d + 1);
  };
  walk(path.resolve(root), 0);
  return found.filter((d) => register(d, { home }));
}

function table(rs, latest) {
  const L = [latest ? `xưởng mới nhất: v${latest.version}${latest.xuong ? ` (${latest.xuong})` : ''}` : 'chưa biết bản mới nhất của xưởng — chạy `ai-simple lan-ban --phat-hanh` ở xưởng (hoặc `company install`)'];
  if (!rs.length) { L.push('  (sổ repo trống — `ai-simple init`/`update` ở từng repo sẽ tự ghi vào ' + reposPath() + ')'); return L.join('\n'); }
  const w = Math.max(...rs.map((r) => r.path.length));
  for (const r of rs) {
    const note = { moi: 'đã mới nhất', cu: `lệch ${r.cach} bản → \`update\``, 'chua-cai': 'chưa có dấu ai-simple-version (chưa cài?)', 'mat-duong-dan': 'không còn đường dẫn này', 'khong-biet-ban-moi': '(chưa biết bản mới nhất)' }[r.state];
    L.push(`  ${r.path.padEnd(w)}  ${(r.ver ? 'v' + r.ver : '—').padEnd(9)} ${note}`);
  }
  const cu = rs.filter((r) => r.state === 'cu').length;
  L.push(cu ? `${cu}/${rs.length} repo cần nâng — \`ai-simple lan-ban --chay\` (repo sạch tự nâng, repo bẩn chỉ báo; không commit, không push)` : `${rs.length} repo, không repo nào lệch`);
  return L.join('\n');
}

// --chay: update lần lượt cho repo lệch + sạch. `runUpdate` tiêm được để self-test không chạy update thật.
function chay(rs, latest, { runUpdate = null, log = console.log } = {}) {
  const bin = path.join(latest && latest.xuong ? latest.xuong : PKG_ROOT, 'bin', 'ai-simple.js');
  const run = runUpdate || ((repo) => spawnSync(process.execPath, [bin, 'update'], { cwd: repo, encoding: 'utf8' }));
  const out = [];
  for (const r of rs.filter((x) => x.state === 'cu')) {
    const d = dirtyManaged(r.path);
    if (d === null) { log(`  BỎ   ${r.path} — không đọc được git status, không chạy`); out.push({ path: r.path, kq: 'bo-khong-doc-duoc' }); continue; }
    if (d.length) { log(`  BẨN  ${r.path} — ${d.length} tệp ai-simple đang sửa dở (${d.slice(0, 3).map((l) => l.slice(3)).join(', ')}${d.length > 3 ? '…' : ''}); không chạy, báo anh`); out.push({ path: r.path, kq: 'ban' }); continue; }
    const res = run(r.path);
    log(`  ${res.status === 0 ? 'OK  ' : 'LỖI '} ${r.path} — update thoát ${res.status}${res.status === 0 ? '' : ' (xem lại bằng tay trong repo đó)'}; chưa commit — anh duyệt diff rồi commit`);
    out.push({ path: r.path, kq: res.status === 0 ? 'ok' : 'loi' });
  }
  return out;
}

// --phat-hanh: chỉ cập nhật `version` + `xuong` trong cong-ty.json (giữ mọi khoá khác). Chưa cài công ty → không tự tạo (sẽ làm companyInstalled() đúng mà không có vai nào).
function phatHanh({ home = userHome(), pkgRoot = PKG_ROOT } = {}) {
  const f = path.join(home, 'cong-ty.json'); let j;
  try { j = JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return { code: 1, out: 'công ty chưa cài trên máy này — chạy `ai-simple company install` một lần trước' }; }
  const v = JSON.parse(fs.readFileSync(path.join(pkgRoot, 'package.json'), 'utf8')).version;
  fs.writeFileSync(f, JSON.stringify({ ...j, version: v, xuong: path.resolve(pkgRoot) }, null, 2) + '\n');
  return { code: 0, out: `cong-ty.json: version ${j.version || '—'} → ${v}, xuong = ${path.resolve(pkgRoot)}` };
}

function main(argv) {
  if (argv.includes('--self-test')) return process.exit(selfTest());
  const qi = argv.indexOf('--quet');
  if (qi >= 0) { const dir = argv[qi + 1]; if (!dir || dir.startsWith('--')) { console.log('dùng: lan-ban --quet <thư-mục>'); return process.exit(2); } const n = quet(dir); console.log(`quét ${dir}: ghi ${n.length} repo có dấu ai-simple vào sổ`); }
  if (argv.includes('--phat-hanh')) { const r = phatHanh(); console.log(r.out); if (r.code) return process.exit(r.code); }
  const latest = T.latestLocal(); const rs = rows({ latest });
  console.log(table(rs, latest));
  if (argv.includes('--chay')) {
    if (!latest) { console.log('không chạy: chưa biết bản mới nhất'); return process.exit(1); }
    const o = chay(rs, latest); console.log(`xong: ${o.filter((x) => x.kq === 'ok').length} nâng, ${o.filter((x) => x.kq === 'ban').length} bẩn (báo), ${o.filter((x) => x.kq === 'loi' || x.kq === 'bo-khong-doc-duoc').length} lỗi`);
    return process.exit(o.some((x) => x.kq === 'loi') ? 1 : 0);
  }
  process.exit(0);
}

function selfTest() {
  let fail = 0; const ok = (n, c) => { console.log(`${c ? 'PASS' : 'FAIL'}: ${n}`); if (!c) fail++; };
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lan-ban-'));
  const g = (cwd, ...a) => spawnSync('git', ['-C', cwd, ...a], { encoding: 'utf8' });
  const mk = (name, ver, remote) => {
    const d = path.join(tmp, name); fs.mkdirSync(path.join(d, '.githooks'), { recursive: true }); g(d, 'init', '-q');
    if (remote) g(d, 'remote', 'add', 'origin', remote);
    if (ver) fs.writeFileSync(path.join(d, '.githooks', 'pre-commit'), `#!/bin/sh\n# ai-simple-version: ${ver}\n`);
    g(d, 'add', '-A'); g(d, '-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '--allow-empty', '-m', 'init');
    return fs.realpathSync(d);
  };
  const home = path.join(tmp, 'home'); fs.mkdirSync(home);
  const xu = path.join(tmp, 'xuong'); fs.mkdirSync(xu);
  fs.writeFileSync(path.join(xu, 'package.json'), JSON.stringify({ version: '1.40.0' }));
  fs.writeFileSync(path.join(xu, 'CHANGELOG.md'), '# C\n\n## v1.40.0 — x\n\n## v1.39.0 — x\n\n## v1.38.0 — x\n\n## v1.37.0 — x\n');
  const A = mk('a', '1.38.0', 'git@github.com:Org/a.git'); const B = mk('b', '1.40.0', null); const C = mk('c', null, null);
  const D = mk('d', '1.37.0', null);
  try {
    // ── latestLocal
    ok('chưa có cong-ty.json → latestLocal null (im lặng, không throw)', T.latestLocal(home) === null);
    fs.writeFileSync(path.join(home, 'cong-ty.json'), JSON.stringify({ version: '1.39.0', loi: ['x'] }));
    ok('cong-ty.json chỉ có version → dùng số đó', T.latestLocal(home).version === '1.39.0');
    fs.writeFileSync(path.join(home, 'cong-ty.json'), JSON.stringify({ version: '1.39.0', xuong: xu }));
    ok('xưởng khai trong cong-ty.json mới hơn → lấy số của package.json xưởng', T.latestLocal(home).version === '1.40.0' && T.latestLocal(home).xuong === xu);
    fs.writeFileSync(path.join(home, 'cong-ty.json'), JSON.stringify({ version: '1.39.0', xuong: path.join(tmp, 'da-doi-cho') }));
    ok('CHỐNG OAN: xưởng đã dời/không đọc được → lùi về số trong cong-ty.json, không throw', T.latestLocal(home).version === '1.39.0');
    fs.writeFileSync(path.join(home, 'cong-ty.json'), '{hỏng');
    ok('CHỐNG OAN: cong-ty.json hỏng → null', T.latestLocal(home) === null);
    fs.writeFileSync(path.join(home, 'cong-ty.json'), JSON.stringify({ version: '1.40.0', xuong: xu }));
    // ── repoVersion
    ok('repoVersion đọc dấu từ hook pre-commit', T.repoVersion(A) === '1.38.0');
    ok('CHỐNG OAN: repo chưa cài / thiếu dấu → null', T.repoVersion(C) === null && T.repoVersion(path.join(tmp, 'khong-co')) === null);
    // ── nhắc trong hook
    const m1 = T.nhacBanMoi(A, 'phien-1', home);
    ok('lệch → MỘT dòng nêu bản xưởng, bản repo, lệnh update, RE-APPLY', /^ai-simple: xưởng đã lên v1\.40\.0, repo này đang v1\.38\.0/.test(m1) && m1.includes('update') && m1.includes('RE-APPLY') && !m1.includes('\n'));
    ok('lượt sau cùng phiên → im lặng (tối đa 1 lần/phiên)', T.nhacBanMoi(A, 'phien-1', home) === '');
    ok('phiên khác → nhắc lại', T.nhacBanMoi(A, 'phien-2', home).startsWith('ai-simple:'));
    ok('CHỐNG OAN: repo khớp bản xưởng → im lặng', T.nhacBanMoi(B, 'phien-3', home) === '');
    ok('CHỐNG OAN: repo mới hơn xưởng → im lặng', (() => { const E = mk('e', '1.41.0', null); return T.nhacBanMoi(E, 'phien-3', home) === ''; })());
    ok('CHỐNG OAN: repo chưa cài (không dấu) → im lặng', T.nhacBanMoi(C, 'phien-4', home) === '');
    ok('CHỐNG OAN: không có session_id → im lặng (không có khoá "một lần")', T.nhacBanMoi(A, '', home) === '');
    ok('CHỐNG OAN: không đọc được xưởng/cong-ty.json → im lặng', T.nhacBanMoi(A, 'phien-5', path.join(tmp, 'khong-co-home')) === '');
    fs.writeFileSync(path.join(home, 'da-nhac-ban-moi.json'), '{hỏng');
    ok('CHỐNG OAN: sổ "đã nhắc" hỏng → vẫn chạy, nhắc được', T.nhacBanMoi(A, 'phien-6', home).startsWith('ai-simple:'));
    let ms = Infinity; for (let k = 0; k < 5; k++) { const t0 = process.hrtime.bigint(); for (let i = 0; i < 10; i++) T.nhacBanMoi(A, `phien-t${k}-${i}`, home); ms = Math.min(ms, Number(process.hrtime.bigint() - t0) / 1e6 / 10); } // lấy lô nhanh nhất: máy đang chạy self-test song song không làm đo oan
    ok(`mỗi lượt < 50 ms (đo ${ms.toFixed(2)} ms)`, ms < 50);
    // đường nóng thật: hook prompt qua promptEvent in dòng nhắc
    const envOld = process.env.AI_SIMPLE_USER_HOME; process.env.AI_SIMPLE_USER_HOME = home;
    let ev = ''; try { ev = T.runHook('prompt', JSON.stringify({ prompt: 'xin chào', session_id: 'phien-hook', cwd: A }), { CLAUDE_PROJECT_DIR: A }); } finally { if (envOld === undefined) delete process.env.AI_SIMPLE_USER_HOME; else process.env.AI_SIMPLE_USER_HOME = envOld; }
    ok('hook prompt thật (runHook): có dòng nhắc bản mới trong ngữ cảnh thêm cho AI', typeof ev === 'string' && /xưởng đã lên v1\.40\.0, repo này đang v1\.38\.0/.test(ev));
    // ── sổ repo
    ok('register ghi repo vào sổ', register(A, { home }) && register(B, { home }) && register(C, { home }) && register(D, { home }) && readRepos(home).length === 4);
    register(A, { home }); ok('register chạy lại → không nhân đôi (khoá = origin chuẩn hoá)', readRepos(home).length === 4);
    ok('repo có origin khoá theo remote, không origin khoá theo đường dẫn', readRepos(home).find((r) => r.path === A).key === 'remote:github.com/org/a' && readRepos(home).find((r) => r.path === B).key.startsWith('path:'));
    ok('CHỐNG OAN: register ở nơi không ghi được → false, không throw', register(A, { home: '/dev/null/khong' }) === false);
    fs.writeFileSync(path.join(tmp, 'xoa-me'), 'x'); const gone = mk('gone', '1.30.0', null); register(gone, { home }); fs.rmSync(gone, { recursive: true, force: true });
    const rs = rows({ home, latest: T.latestLocal(home) });
    const st = (p) => rs.find((r) => r.path === p);
    ok('lan-ban liệt kê: lệch đếm đúng số bản (1.38→1.40 = 2; 1.37→1.40 = 3)', st(A).state === 'cu' && st(A).cach === 2 && st(D).cach === 3);
    ok('lan-ban: repo đã mới / chưa cài / mất đường dẫn phân loại đúng', st(B).state === 'moi' && st(C).state === 'chua-cai' && st(gone).state === 'mat-duong-dan');
    ok('CHỐNG OAN: sổ trống/không có → bảng không throw', table(rows({ home: path.join(tmp, 'rong'), latest: null }), null).includes('sổ repo trống'));
    const srcRepo = mk('nguon-ai-simple', '1.40.0', null); fs.writeFileSync(path.join(srcRepo, 'package.json'), '{"name":"ai-simple","version":"1.40.0"}');
    ok('CHỐNG OAN: repo nguồn/phát hành ai-simple (package.json name = ai-simple) không vào sổ repo tiêu thụ', register(srcRepo, { home }) === false && !readRepos(home).some((r) => r.path === srcRepo));
    const appRepo = mk('app-khac', '1.38.0', null); fs.writeFileSync(path.join(appRepo, 'package.json'), '{"name":"app-khac"}');
    ok('repo tiêu thụ có package.json tên khác vẫn vào sổ', register(appRepo, { home }) === true);
    // ── quét mồi sổ
    const qroot = path.join(tmp, 'quet'); fs.mkdirSync(path.join(qroot, 'nhom'), { recursive: true });
    const q1 = mk('quet/r1', '1.23.0', null); const q2 = mk('quet/nhom/r2', '1.1.0', null); const q3 = mk('quet/r3', null, null);
    fs.mkdirSync(path.join(qroot, 'a', 'b', 'c', 'sau'), { recursive: true });
    const qh = path.join(tmp, 'home-quet'); fs.mkdirSync(qh);
    const qn = quet(qroot, { home: qh }).map((d) => fs.realpathSync(d));
    ok('quet: ghi repo có dấu (cả ở cấp 2), bỏ repo không dấu và thư mục sâu > 2', qn.length === 2 && qn.includes(q1) && qn.includes(q2) && !qn.includes(q3));
    ok('CHỐNG OAN: quet thư mục không có → [] không throw', quet(path.join(tmp, 'khong-co'), { home: qh }).length === 0);
    // ── --chay: sạch chạy, bẩn chỉ báo
    fs.appendFileSync(path.join(D, '.githooks', 'pre-commit'), '# sua dang do\n');
    fs.writeFileSync(path.join(A, '.githooks', 'pre-commit.bak'), 'rac');
    const ran = []; const logs = [];
    const o = chay(rs, T.latestLocal(home), { runUpdate: (repo) => { ran.push(repo); return { status: 0 }; }, log: (l) => logs.push(l) });
    ok('--chay: repo lệch + sạch (chỉ có .bak lạ) được update; repo bẩn KHÔNG chạy, chỉ báo', ran.length === 1 && ran[0] === A && o.find((x) => x.path === D).kq === 'ban' && logs.some((l) => l.includes('BẨN')));
    ok('--chay không đụng repo mới / chưa cài / mất đường dẫn', !ran.includes(B) && !ran.includes(C) && !ran.includes(gone));
    ok('--chay không commit (HEAD không đổi)', g(A, 'log', '--oneline').stdout.trim().split('\n').length === 1);
    // ── phat-hanh
    const r1 = phatHanh({ home: path.join(tmp, 'khong-co-home'), pkgRoot: xu });
    ok('phat-hanh khi công ty chưa cài → từ chối, không tự tạo cong-ty.json', r1.code === 1 && !fs.existsSync(path.join(tmp, 'khong-co-home', 'cong-ty.json')));
    fs.writeFileSync(path.join(home, 'cong-ty.json'), JSON.stringify({ version: '1.39.0', loi: ['a'], cai_luc: 'x' }));
    const r2 = phatHanh({ home, pkgRoot: xu }); const cj = JSON.parse(fs.readFileSync(path.join(home, 'cong-ty.json'), 'utf8'));
    ok('phat-hanh: cập nhật version + xuong, GIỮ khoá khác', r2.code === 0 && cj.version === '1.40.0' && cj.xuong === xu && cj.loi[0] === 'a' && cj.cai_luc === 'x');
  } catch (e) { ok(`lan-ban self-test ném lỗi: ${e.stack}`, false); }
  finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  console.log(fail ? `lan-ban self-test: ${fail} FAIL` : 'lan-ban self-test: ALL PASS');
  return fail ? 1 : 0;
}

module.exports = { main, register, rows, table, chay, phatHanh, readRepos, reposPath, dirtyManaged };
if (require.main === module) main(process.argv.slice(2));
