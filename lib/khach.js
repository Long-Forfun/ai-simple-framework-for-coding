#!/usr/bin/env node
/**
 * khach — lớp KHÁCH HÀNG giữa công ty và dự án (v1.38.0, ADR 0025 phía công ty AI). Mỗi repo thuộc ĐÚNG MỘT khách; phạm vi do
 * máy suy ra từ nơi chạy (`.ai-simple/bien-che.json › khach`), không do lời của agent hay người.
 *
 *   ai-simple team khach                          xem khách của repo này + hồ sơ máy
 *   ai-simple team khach <mã>                     khai repo này thuộc khách <mã> (C8: từ chối nếu repo đã thuộc khách khác)
 *   ai-simple team khach chuyen <mã> --tu <cũ> --duyet <tệp>   chuyển giao: bắt buộc tệp duyệt; từ chối trong phiên agent (S10)
 *   ai-simple team khach kiem-train <events.jsonl> [--phuc-vu f.json | --cho-phep a] [--loc out.jsonl]   C9 tối giản
 *   ai-simple team hoc-len <vai> <M-NNN> [--dry-run]   đưa bài học từ bộ nhớ dự án lên tầng công ty sau khi soát tên khách (S5)
 *   node lib/khach.js quet                        quét tầng công ty (agent-memory/, logic/) tìm chữ nhận diện khách (S6)
 *   node lib/khach.js --self-test
 *
 * Dữ liệu máy (ngoài mọi repo): ~/.ai-simple-user/{chan-bam.json, khach/<mã>/repo.json}.
 *   chan-bam.json: danh sách chặn ở dạng BĂM sha256 từng cụm chữ (chuẩn hoá: bỏ dấu, chữ thường, tách theo chữ-số) + `mien` (cụm
 *   được miễn: tên chủ công ty, tên công ty AI). Bản rõ của chữ nhận diện KHÔNG nằm ở máy này (ADR 0025 F-10).
 *   repo.json: {"v":1,"repos":[{"remote":"host/org/repo","path":"/abs"}]} — `team khach <mã>` ghi dòng của repo này.
 *
 * PHẠM VI v1.38 (phản biện kiến trúc ADR 0025): lớp chặn THẬT là user hệ điều hành / sandbox / proxy — ngoài ai-simple. Ở đây
 * BLOCK chỉ cho C8 (một repo một khách), C7 (sổ lệch), C3 (hoc-len / quet), S10 (chuyển giao), C9 tối giản (kiem-train).
 * Hook rào đường dẫn (C2) và hook ra ngoài (C5) chỉ PHÁT HIỆN: ghi docs/team/rao.jsonl, `team check` WARN, KHÔNG chặn lượt nào.
 * File này đứng một mình (không phụ thuộc company.js/team.js) vì hook Claude Code chép nó vào .claude/hooks/. Zero dependency.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const MA_RE = /^[a-z0-9][a-z0-9-]{0,39}$/;
const userHome = () => process.env.AI_SIMPLE_USER_HOME || path.join(os.homedir(), '.ai-simple-user');
const khachDir = () => path.join(userHome(), 'khach');
const bcPath = (root) => path.join(root, '.ai-simple', 'bien-che.json');
const ledgerPath = (root) => path.join(root, 'docs', 'team', 'runs.jsonl');
const raoPath = (root) => path.join(root, 'docs', 'team', 'rao.jsonl');
function readJson(p) { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return null; } }
function readJsonl(p) { try { return fs.readFileSync(p, 'utf8').split(/\r?\n/).filter((l) => l.trim()).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean); } catch { return []; } }
function realLoose(p) { // realpath của đoạn tồn tại dài nhất + phần còn lại (đường dẫn chưa tồn tại vẫn so được)
  let cur = path.resolve(p); const rest = [];
  for (let i = 0; i < 64; i++) {
    try { const r = fs.realpathSync(cur); return rest.length ? path.join(r, ...rest.reverse()) : r; } catch { /* lùi một cấp */ }
    const up = path.dirname(cur); if (up === cur) break; rest.push(path.basename(cur)); cur = up;
  }
  return path.resolve(p);
}
const agentSession = (env = process.env) => !!(env.CLAUDECODE || env.CLAUDE_CODE_ENTRYPOINT || env.CLAUDE_CODE_SESSION_ID); // phiên Claude Code (agent) — chủ gõ ở terminal thường thì không có

// ── khách của repo ──────────────────────────────────────────────────────────────────────────────────
function khachOf(root) { const j = readJson(bcPath(root)); return j && typeof j.khach === 'string' && MA_RE.test(j.khach) ? j.khach : ''; }
function setKhach(root, ma) { // giữ MỌI khoá khác của bien-che.json (vai, tran…)
  const cu = readJson(bcPath(root)); const o = cu && typeof cu === 'object' && !Array.isArray(cu) ? cu : {};
  if (ma) o.khach = ma; else delete o.khach;
  fs.mkdirSync(path.dirname(bcPath(root)), { recursive: true });
  fs.writeFileSync(bcPath(root), JSON.stringify(o, null, 2) + '\n');
}
// Khoá nhận diện repo cho C8 (ADR 0025 A7): URL `origin` chuẩn hoá (bỏ giao thức, user@, cổng, .git, chữ thường); không có remote → realpath.
function normRemote(u) {
  let s = String(u || '').trim(); if (!s) return '';
  s = s.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '').replace(/^[^@/]+@/, '').replace(/^([^/:]+):\d+\//, '$1/').replace(/^([^/:]+):/, '$1/');
  return s.replace(/\/+$/, '').replace(/\.git$/i, '').replace(/\/+$/, '').toLowerCase();
}
function gitOrigin(dir) {
  try { return normRemote(execFileSync('git', ['-C', dir, 'config', '--get', 'remote.origin.url'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 5000 })); } catch { return ''; }
}
function repoIdentity(root) { const real = realLoose(root); const remote = gitOrigin(real); return { real, remote, key: remote ? 'remote:' + remote : 'path:' + real }; }
function registry() { // [{ma, repos:[{remote,path}]}] — mọi khách máy này biết
  const out = []; let names = [];
  try { names = fs.readdirSync(khachDir(), { withFileTypes: true }).filter((d) => d.isDirectory() && MA_RE.test(d.name)).map((d) => d.name).sort(); } catch { return out; }
  for (const ma of names) {
    const rj = readJson(path.join(khachDir(), ma, 'repo.json'));
    const repos = rj && Array.isArray(rj.repos) ? rj.repos.filter((r) => r && typeof r === 'object').map((r) => ({ remote: normRemote(r.remote), path: typeof r.path === 'string' && r.path ? realLoose(r.path) : '' })) : [];
    out.push({ ma, repos });
  }
  return out;
}
const hasRepo = (k, id) => k.repos.some((r) => (r.remote && id.remote && r.remote === id.remote) || (r.path && r.path === id.real));
const ownersOf = (id, reg = registry()) => reg.filter((k) => hasRepo(k, id)).map((k) => k.ma);
const sameRepoEntry = (r, id) => r && ((r.remote && id.remote && normRemote(r.remote) === id.remote) || (r.path && realLoose(r.path) === id.real));
function writeRepoJson(ma, mut) {
  const p = path.join(khachDir(), ma, 'repo.json'); const j = readJson(p); const repos = j && Array.isArray(j.repos) ? j.repos : [];
  fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, JSON.stringify({ v: 1, repos: mut(repos) }, null, 2) + '\n');
}
const addRepo = (ma, id) => writeRepoJson(ma, (repos) => (repos.some((r) => sameRepoEntry(r, id)) ? repos : repos.concat([id.remote ? { remote: id.remote, path: id.real } : { path: id.real }])));
const dropRepo = (ma, id) => { if (fs.existsSync(path.join(khachDir(), ma, 'repo.json'))) writeRepoJson(ma, (repos) => repos.filter((r) => !sameRepoEntry(r, id))); };

// ── lệnh `team khach` ───────────────────────────────────────────────────────────────────────────────
function cmdKhach(root, args, o = {}, io = {}) {
  const sub = args[0]; const id = repoIdentity(root); const reg = registry(); const cur = khachOf(root); const owners = ownersOf(id, reg);
  if (!sub) {
    const L = ['── khách của repo này (.ai-simple/bien-che.json › khach)',
      `  Khách khai: ${cur || '(CHƯA khai — lượt ghi "chưa xếp"; khai bằng `ai-simple team khach <mã>`)'}`,
      `  Hồ sơ máy (~/.ai-simple-user/khach): ${owners.length ? owners.join(', ') : '(repo chưa có trong hồ sơ khách nào)'} · máy biết ${reg.length} khách`];
    if (owners.length > 1) L.push(`  FAIL C8: repo có mặt ở ${owners.length} khách (${owners.join(', ')}) — một repo chỉ thuộc một khách`);
    else if (cur && owners.length === 1 && owners[0] !== cur) L.push(`  WARN: bien-che khai "${cur}" nhưng hồ sơ máy ghi repo ở "${owners[0]}"`);
    return { code: owners.length > 1 ? 1 : 0, out: L.join('\n') };
  }
  if (sub === 'chuyen') return chuyen(root, args.slice(1), o, io, { id, cur, owners });
  if (sub === 'kiem-train') return kiemTrain(root, args.slice(1), o);
  const ma = sub;
  if (!MA_RE.test(ma)) return { code: 2, out: `mã khách "${ma}" không hợp lệ — chữ thường, số, gạch ngang (ví dụ khach-a), tối đa 40 ký tự` };
  if (owners.length > 1) return { code: 2, out: `C8: repo này đang có mặt ở ${owners.length} khách (${owners.join(', ')}) — dọn tay repo.json cho còn một khách rồi khai lại` };
  const other = owners.find((m) => m !== ma);
  if (other) return { code: 2, out: `C8: repo này đã thuộc khách "${other}" trong hồ sơ máy — không khai cho khách khác. Chuyển giao hợp lệ: \`ai-simple team khach chuyen ${ma} --tu ${other} --duyet <tệp duyệt>\`` };
  if (cur && cur !== ma) return { code: 2, out: `C8: repo này đã khai khách "${cur}" — không đổi sang "${ma}" bằng lệnh khai. Chuyển giao hợp lệ: \`ai-simple team khach chuyen ${ma} --tu ${cur} --duyet <tệp duyệt>\`` };
  setKhach(root, ma); addRepo(ma, id);
  return { code: 0, out: `đã khai: repo này thuộc khách "${ma}" (khoá ${id.key})\n  chạy \`npx ai-simple update\` để ghép hook phát hiện (rào đường dẫn / ra ngoài) vào .claude/settings.json`, hook: true };
}
// S10 — tệp duyệt sinh từ lô B01: {"loai":"chuyen-khach","nguoi_duyet":"…","ma_luot":"…","tu":"…","den":"…"}.
// nợ: mới kiểm HÌNH DẠNG tệp (người duyệt, mã lượt, tu/den khớp) chứ chưa kiểm chữ ký — ai ghi được tệp thì giả được; nâng lên chữ ký/HMAC khoá ngoài tầm agent khi app B01 sinh tệp duyệt thật.
function docDuyet(file, tu, den) {
  if (typeof file !== 'string' || !file) return { ok: false, why: 'thiếu --duyet <tệp duyệt từ lô B01> (người duyệt, không phải tham số dòng lệnh)' };
  let raw; try { raw = fs.readFileSync(file); } catch { return { ok: false, why: `không đọc được tệp duyệt ${file}` }; }
  let j; try { j = JSON.parse(raw.toString('utf8')); } catch { return { ok: false, why: 'tệp duyệt không phải JSON' }; }
  if (!j || j.loai !== 'chuyen-khach') return { ok: false, why: 'tệp duyệt không phải loại "chuyen-khach"' };
  if (typeof j.nguoi_duyet !== 'string' || j.nguoi_duyet.trim().length < 2 || typeof j.ma_luot !== 'string' || !j.ma_luot.trim()) return { ok: false, why: 'tệp duyệt thiếu nguoi_duyet hoặc ma_luot' };
  if (j.tu !== tu || j.den !== den) return { ok: false, why: `tệp duyệt không khớp việc này (tu/den phải là ${tu} → ${den})` };
  return { ok: true, nguoi: j.nguoi_duyet.trim(), luot: j.ma_luot.trim(), sha: crypto.createHash('sha256').update(raw).digest('hex') };
}
function chuyen(root, args, o, io, { id, cur, owners }) {
  const den = args[0]; const tu = typeof o.tu === 'string' ? o.tu : ''; const env = io.env || process.env;
  if (agentSession(env)) return { code: 2, out: 'chuyển giao khách bị TỪ CHỐI trong phiên agent (Claude Code): việc này đổi phạm vi mọi lượt sau đó, chỉ người chạy ở terminal của mình, kèm tệp duyệt B01.' };
  if (!den || !MA_RE.test(den) || !MA_RE.test(tu)) return { code: 2, out: 'dùng: ai-simple team khach chuyen <mã-mới> --tu <mã-cũ> --duyet <tệp>' };
  const dangO = cur || owners[0] || '';
  if (!dangO) return { code: 2, out: 'repo này chưa thuộc khách nào — dùng `team khach <mã>` để khai, không cần chuyển giao' };
  if (dangO !== tu) return { code: 2, out: `--tu phải là khách hiện tại của repo ("${dangO}")` };
  if (den === tu) return { code: 2, out: 'khách mới trùng khách cũ' };
  const d = docDuyet(o.duyet, tu, den); if (!d.ok) return { code: 2, out: 'S10: ' + d.why };
  const ts = new Date().toISOString();
  dropRepo(tu, id); addRepo(den, id); setKhach(root, den);
  try { fs.mkdirSync(path.dirname(ledgerPath(root)), { recursive: true }); fs.appendFileSync(ledgerPath(root), JSON.stringify({ ts, kind: 'chuyen-khach', tu, den, khach: den }) + '\n'); } catch { /* sổ chuyển giao bên dưới vẫn ghi */ }
  fs.mkdirSync(khachDir(), { recursive: true });
  fs.appendFileSync(path.join(khachDir(), 'chuyen-giao.jsonl'), JSON.stringify({ ts, repo: id.key, tu, den, nguoi_duyet: d.nguoi, ma_luot: d.luot, tep_duyet_sha256: d.sha }) + '\n');
  return { code: 0, out: `đã chuyển repo từ "${tu}" sang "${den}" (duyệt: ${d.nguoi}, lượt ${d.luot}) và ghi sổ ${path.join(khachDir(), 'chuyen-giao.jsonl')}. Lượt cũ giữ khách cũ; \`team check\` không tính chúng là lệch.`, hook: true };
}

// ── C9 tối giản: dòng train thiếu `khach` hoặc của khách ngoài bị LOẠI ───────────────────────────────
// nợ: mới kiểm dataset từ phía ai-simple; bộ nạp dataset, script train, bộ định tuyến LoRA và canary nằm ở repo công ty AI — nối khi có khách ngoài thứ 2–3.
function kiemTrain(root, args, o) {
  const file = args[0]; if (!file) return { code: 2, out: 'dùng: ai-simple team khach kiem-train <events.jsonl> [--phuc-vu f.json | --cho-phep a] [--loc out.jsonl]' };
  let allow;
  if (typeof o['phuc-vu'] === 'string') {
    const pv = readJson(o['phuc-vu']); const a = pv && pv.khach_cho_phep;
    if (!Array.isArray(a) || !a.length || !a.every((x) => typeof x === 'string' && MA_RE.test(x))) return { code: 1, out: `FAIL C9: ${o['phuc-vu']} không khai khach_cho_phep[] (LoRA không khai khách được phép)` };
    if (a.length > 1) return { code: 1, out: `FAIL C9: khach_cho_phep có ${a.length} khách (${a.join(', ')}) — LoRA mặc định đúng MỘT khách; dùng chung chỉ được học từ noi-bo hoặc dữ liệu đã khử tên` };
    allow = a;
  } else if (typeof o['cho-phep'] === 'string') allow = o['cho-phep'].split(',').map((x) => x.trim()).filter(Boolean);
  else if (khachOf(root)) allow = [khachOf(root)];
  else return { code: 2, out: 'không biết khách được phép: truyền --phuc-vu <phuc-vu.json> hoặc --cho-phep <mã> (repo này cũng chưa khai khách)' };
  let text; try { text = fs.readFileSync(file, 'utf8'); } catch { return { code: 2, out: `không đọc được ${file}` }; }
  const kept = []; let thieu = 0; let ngoai = 0; let hong = 0;
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue; let r; try { r = JSON.parse(line); } catch { hong++; continue; }
    if (!r || typeof r.khach !== 'string' || !r.khach) thieu++; else if (!allow.includes(r.khach)) ngoai++; else kept.push(line);
  }
  const loai = thieu + ngoai + hong; const L = [`C9: ${kept.length} dòng giữ · loại ${loai} (thiếu khach: ${thieu}, khách ngoài danh sách: ${ngoai}, hỏng: ${hong}) · khách được phép: ${allow.join(', ')}`];
  if (typeof o.loc === 'string') { fs.writeFileSync(o.loc, kept.join('\n') + (kept.length ? '\n' : '')); L.push(`  đã ghi bản đã lọc: ${o.loc}`); return { code: 0, out: L.join('\n') }; }
  if (loai) L.push('  FAIL: dataset còn dòng phải loại — chạy lại với --loc <tệp ra> để lấy bản sạch'); return { code: loai ? 1 : 0, out: L.join('\n') };
}

// ── danh sách chặn dạng BĂM + soát văn bản (S5, S6) ──────────────────────────────────────────────────
const bo = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
const tok = (s) => bo(s).match(/[a-z0-9]+/g) || [];
const chuan = (s) => tok(s).join(' ');
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
// Dựng nội dung chan-bam.json từ danh sách chữ nhận diện. nợ: S11 (lệnh đồng bộ công ty AI → ~/.ai-simple-user/chan-bam.json) chưa làm — khi có khách ngoài thứ 2–3
// thì thêm lệnh đọc nhan-dien.json từ repo công ty AI và gọi hàm này; hiện công ty AI tự ghi tệp theo đúng hình dạng này.
function bamDanhSach(words, mien = []) {
  const set = new Set(); let maxN = 1;
  for (const w of words) { const t = tok(w); const g = t.join(' '); if (g.replace(/ /g, '').length < 3) continue; set.add(sha(g)); maxN = Math.max(maxN, t.length); }
  return { v: 1, alg: 'sha256', max_n: maxN, h: [...set].sort(), mien: [...new Set(mien.map(chuan).filter(Boolean))] };
}
function tenRepoDacTrung(seg) { return seg.length >= 6 && (/[-_.0-9]/.test(seg) || seg.length >= 8); } // chỉ chặn tên repo đủ đặc trưng (chống chặn oan chữ thường như "web")
function blocklist(root) {
  const cb = readJson(path.join(userHome(), 'chan-bam.json')); const coBam = !!(cb && Array.isArray(cb.h));
  const hashes = new Set(coBam ? cb.h.filter((x) => typeof x === 'string') : []); const maxN0 = Math.min(Math.max(Number(cb && cb.max_n) || 1, 1), 12);
  const mien = (coBam && Array.isArray(cb.mien) ? cb.mien : []).map((x) => tok(x)).filter((t) => t.length);
  const plain = new Set(); const addPlain = (t) => { const g = chuan(t); if (g.replace(/ /g, '').length >= 3) plain.add(g); };
  for (const k of registry()) { if (k.ma !== 'noi-bo') addPlain(k.ma); for (const r of k.repos) if (r.remote) { addPlain(r.remote); const seg = r.remote.split('/').pop(); if (tenRepoDacTrung(seg)) addPlain(seg); } }
  if (root) { const id = repoIdentity(root); if (id.remote) { addPlain(id.remote); const seg = id.remote.split('/').pop(); if (tenRepoDacTrung(seg)) addPlain(seg); } const b = path.basename(id.real); if (tenRepoDacTrung(b)) addPlain(b); }
  const maxN = Math.min(12, Math.max(maxN0, ...[...plain].map((g) => g.split(' ').length)));
  return { hashes, plain, mien, maxN, coBam };
}
const RE_PATH = /(?:^|[\s"'`(=])(?:[A-Za-z]:[\\/][^\s"'`)]+|\/(?:home|Users|mnt|root|srv|opt|var|data|workspace)\/[^\s"'`)]+)/;
const RE_EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/;
const RE_PHONE = /(?<![A-Za-z0-9.])(?:\+?84|0)(?:[\s.-]?\d){9,10}(?![A-Za-z0-9])/;
const RE_SECRET = [
  /\b(?:sk|pk|rk|ghp|gho|ghs|github_pat|xox[abp]|glpat)[-_][A-Za-z0-9_-]{8,}/,
  /\bAKIA[0-9A-Z]{12,}\b/, /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]*/, /\bAIza[0-9A-Za-z_-]{30,}/,
  /(?:mật khẩu|mat khau|password|passwd|secret|api[_ -]?key|token)\s*[:=]\s*["']?[A-Za-z0-9_\-+/]{8,}/i,
];
function laChuoiBiMat(text) {
  if (RE_SECRET.some((r) => r.test(text))) return true;
  for (const m of text.match(/[A-Za-z0-9+/=]{32,}/g) || []) if (/\d/.test(m) && /[A-Za-z]/.test(m) && !/^[0-9a-f]{32,64}$/i.test(m)) return true; // khoá dài trộn chữ-số; sha git (hex) không tính
  return false;
}
function scanText(text, bl) {
  const out = []; const tk = tok(text); const cover = new Array(tk.length).fill(false);
  for (const m of bl.mien) for (let i = 0; i + m.length <= tk.length; i++) if (m.every((w, j) => tk[i + j] === w)) for (let j = 0; j < m.length; j++) cover[i + j] = true; // cụm miễn (tên chủ, tên công ty AI)
  const seen = new Set();
  for (let n = 1; n <= bl.maxN; n++) for (let i = 0; i + n <= tk.length; i++) {
    const g = tk.slice(i, i + n).join(' '); if (g.replace(/ /g, '').length < 3 || seen.has(g)) continue;
    const loai = bl.plain.has(g) ? 'repo' : bl.hashes.has(sha(g)) ? 'khach' : '';
    if (!loai) continue;
    if (cover.slice(i, i + n).every(Boolean)) continue;
    seen.add(g); out.push({ loai, term: g });
  }
  if (RE_PATH.test(text)) out.push({ loai: 'duong-dan' });
  if (RE_EMAIL.test(text)) out.push({ loai: 'email' });
  if (RE_PHONE.test(text)) out.push({ loai: 'dien-thoai' });
  if (laChuoiBiMat(text)) out.push({ loai: 'bi-mat' });
  return out;
}
const moTa = (f) => ({ khach: `chữ nhận diện của một khách ("${f.term}")`, repo: `tên repo ("${f.term}")`, 'duong-dan': 'đường dẫn tuyệt đối', email: 'địa chỉ email', 'dien-thoai': 'số điện thoại', 'bi-mat': 'chuỗi giống khoá bí mật' }[f.loai]);

// `team hoc-len <vai> <M-NNN>` — đường DUY NHẤT đi từ bộ nhớ dự án lên tầng công ty (C3). Evidence của mục gốc KHÔNG chép lên
// (nó trỏ tới repo); mục lên công ty mang evidence "hoc-len" + ngày. Máy chỉ bắt chữ đã biết: architect vẫn phải đọc câu.
function parseEntry(line) {
  const m = line.match(/^- \[(M-\d+)\] (.*)$/); if (!m) return null;
  const parts = m[2].split(' | '); const e = { id: m[1], claim: parts[0].trim(), f: {} };
  for (const p of parts.slice(1)) { const i = p.indexOf(':'); if (i > 0) e.f[p.slice(0, i).trim().replace('bo khi', 'bỏ khi')] = p.slice(i + 1).trim(); }
  return e;
}
function cmdHocLen(root, args, o = {}) {
  const [vai, id] = args;
  if (!vai || !/^[a-z][a-z0-9-]{1,40}$/.test(vai) || !id || !/^M-\d{1,4}$/.test(id)) return { code: 2, out: 'dùng: ai-simple team hoc-len <vai> <M-NNN> [--dry-run]' };
  const src = path.join(root, 'docs', 'agent-memory', vai + '.md');
  let text; try { text = fs.readFileSync(src, 'utf8'); } catch { return { code: 2, out: `không có bộ nhớ dự án của vai ${vai} (${path.relative(root, src)})` }; }
  const entry = text.split(/\r?\n/).map(parseEntry).find((e) => e && e.id === id);
  if (!entry) return { code: 2, out: `không thấy mục [${id}] trong ${path.relative(root, src)}` };
  const boKhi = entry.f['bỏ khi'] || ''; const scope = entry.f.scope && entry.f.scope !== 'project' ? entry.f.scope : 'cong-ty';
  const bl = blocklist(root);
  const found = scanText([entry.claim, scope, boKhi].join(' | '), bl);
  if (found.length) return { code: 2, out: [`CHẶN (C3): mục [${id}] của ${vai} không lên được tầng công ty — còn:`, ...found.map((f) => '  - ' + moTa(f)),
    'Viết lại thành luật chung ("khi gặp loại hệ thống X thì …"), không kể chuyện của một khách/repo, rồi sửa mục ở tầng dự án và chạy lại.'].join('\n') };
  if (!entry.claim || !boKhi) return { code: 2, out: `mục [${id}] thiếu khẳng định hoặc "bỏ khi" — sửa ở tầng dự án trước` };
  const dst = path.join(userHome(), 'agent-memory', vai + '.md'); let cur = ''; try { cur = fs.readFileSync(dst, 'utf8'); } catch { /* chưa có */ }
  if (cur.split(/\r?\n/).some((l) => { const e = parseEntry(l); return e && e.claim === entry.claim; })) return { code: 0, out: `tầng công ty đã có đúng câu này ở ${vai} — không thêm` };
  const have = cur.split(/\r?\n/).map(parseEntry).filter(Boolean);
  if (have.length >= 40) return { code: 2, out: `bộ nhớ công ty của ${vai} đã ${have.length} mục (trần 40) — gộp bớt trước` };
  const next = 'M-' + String(Math.max(0, ...have.map((e) => Number(e.id.slice(2)))) + 1).padStart(3, '0'); const today = new Date().toISOString().slice(0, 10);
  const line = `- [${next}] ${entry.claim} | scope: ${scope} | evidence: hoc-len đã khử tên ${today} | last_verified: ${today} | bỏ khi: ${boKhi}`;
  const note = bl.coBam ? '' : '\n  (máy chưa có ~/.ai-simple-user/chan-bam.json — mới soát đường dẫn/email/điện thoại/bí mật/tên repo, chưa có chữ nhận diện khách để chặn)';
  if (o['dry-run']) return { code: 0, out: `qua máy soát (--dry-run, chưa ghi): ${line}${note}` };
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.writeFileSync(dst, (cur ? cur.replace(/\n*$/, '\n') : `# ${vai}\n\n`) + line + '\n');
  return { code: 0, out: `đã lên tầng công ty: ${dst} [${next}]${note}\n  Việc kế (C3 — máy không bắt được chuyện nghiệp vụ không tên): architect đọc câu, nó phải là luật chung, không phải chuyện của một khách.\n  Commit kho local: git -C ${userHome()} add -A && git -C ${userHome()} commit -qm "${vai}: ${next} hoc-len"` };
}

// `quet` — S6. Chỉ chạy khi máy CÓ chan-bam.json (chống oan: máy chưa dùng lớp khách thì không đổi gì, bộ nhớ cũ không FAIL ngày đầu).
function quetCongTy() {
  const bl = blocklist(null);
  if (!bl.coBam) return { code: 0, out: 'PASS quet tầng công ty (máy chưa có ~/.ai-simple-user/chan-bam.json — chưa có chữ để đối chiếu)', fails: 0 };
  const L = []; let fails = 0; let n = 0;
  for (const d of ['agent-memory', 'logic']) {
    const dir = path.join(userHome(), d); let fl = []; try { fl = fs.readdirSync(dir).filter((f) => f.endsWith('.md') && f !== 'README.md').sort(); } catch { continue; }
    for (const f of fl) {
      n++; const nhe = d === 'agent-memory' && f === 'tu-rieng.md'; // từ viết tắt riêng của user: được phép nhắc khách, chỉ WARN
      let t = ''; try { t = fs.readFileSync(path.join(dir, f), 'utf8'); } catch { continue; }
      t.split(/\r?\n/).forEach((line, i) => {
        if (!line.trim()) return;
        for (const x of scanText(line, bl)) { if (nhe) L.push(`WARN ${d}/${f}:${i + 1} — ${moTa(x)} (tu-rieng.md là từ riêng của user: không chặn, nhưng mọi lượt đều đọc file này)`); else { L.push(`FAIL ${d}/${f}:${i + 1} — ${moTa(x)}: tầng công ty chỉ chứa luật chung đã khử tên (đưa lên bằng \`ai-simple team hoc-len\`)`); fails++; } }
      });
    }
  }
  L.push(fails ? `FAIL quet tầng công ty: ${fails} chỗ` : `PASS quet tầng công ty (${n} file, ${bl.hashes.size} cụm băm, ${bl.mien.length} cụm miễn)`);
  return { code: fails ? 1 : 0, out: L.join('\n'), fails };
}

// ── C7: soát chéo sổ lượt ─────────────────────────────────────────────────────────────────────────
// Dòng có `khach` khác khách đã khai → FAIL. Dòng trước lần chuyển giao gần nhất (`kind: chuyen-khach`) và dòng cũ không có `khach` được miễn.
function ledgerMismatch(root) {
  const ma = khachOf(root); if (!ma) return [];
  const rows = readJsonl(ledgerPath(root)); let from = 0; rows.forEach((r, i) => { if (r.kind === 'chuyen-khach') from = i + 1; });
  return rows.slice(from).filter((r) => r.kind !== 'chuyen-khach' && typeof r.khach === 'string' && r.khach && r.khach !== ma);
}
const khachFails = (root) => { const m = ledgerMismatch(root); return m.length ? [`C7: ${m.length} dòng sổ lượt mang khách khác khách của repo ("${khachOf(root)}") — ${path.relative(root, ledgerPath(root))} bị chép từ repo khác hoặc sửa tay`] : []; };

// ── S7 + S14: hook PHÁT HIỆN (không chặn) ─────────────────────────────────────────────────────────
// nợ: đây KHÔNG phải rào. ADR 0025 bản đầu muốn matcher `.*` mặc định từ chối + danh sách cho phép (repo + worktree, ~/.claude/projects/<repo>, /tmp/claude-*, nhánh mcp__.*)
// và proxy ra ngoài theo khách; phản biện kiến trúc kết luận lớp chặn thật là user hệ điều hành/sandbox/proxy (ngoài ai-simple). Nâng lên chặn khi có khách ngoài thứ 2–3
// VÀ đã đo xong việc hook PreToolUse có áp cho công cụ của subagent không (xem AI_SIMPLE_RAO_TRACE bên dưới) hoặc đo xong user hệ điều hành trên máy GPU.
// Phát hiện đường dẫn: chỉ bắt token đường dẫn NHÌN THẤY trong chuỗi lệnh Bash (không chạy shell, không giải biến $X; `cd` chỉ tính khi đứng ngay trước đường dẫn).
function nhanGoc(myRoot, myMa) {
  const roots = [{ root: realLoose(myRoot), ma: myMa }];
  for (const k of registry()) { for (const r of k.repos) if (r.path) roots.push({ root: r.path, ma: k.ma }); roots.push({ root: realLoose(path.join(khachDir(), k.ma)), ma: k.ma }); }
  return roots.sort((a, b) => b.root.length - a.root.length);
}
function chuHuuCuaDuongDan(p, roots) { const r = realLoose(p); for (const x of roots) if (r === x.root || r.startsWith(x.root + path.sep)) return x.ma; return null; }
function tachDuongDan(tool, ti) {
  const c = [];
  for (const k of ['file_path', 'notebook_path', 'path']) if (typeof ti[k] === 'string' && ti[k]) c.push(ti[k]);
  if (typeof ti.pattern === 'string' && /^(?:\/|~|[A-Za-z]:[\\/])/.test(ti.pattern)) c.push(ti.pattern);
  if (tool === 'Bash' && typeof ti.command === 'string') {
    let prevCd = false;
    for (const m of ti.command.matchAll(/"([^"]*)"|'([^']*)'|([^\s;|&<>()]+)/g)) {
      let t = m[1] !== undefined ? m[1] : m[2] !== undefined ? m[2] : m[3]; if (!t) continue;
      if (t === 'cd') { prevCd = true; continue; }
      t = t.replace(/^--?[A-Za-z0-9-]+=/, '');
      if (/:\/\//.test(t) || !/^(?:~|\.{1,2}(?:\/|$)|\/|[A-Za-z]:[\\/])|\//.test(t)) { prevCd = false; continue; }
      c.push(prevCd ? '\0cd:' + t : t); prevCd = false;
    }
  }
  return c;
}
function raChecks(command, root) { // S14 — lệnh đưa dữ liệu ra ngoài; '' = không thấy. URL cục bộ (localhost) không tính.
  const origin = gitOrigin(root); const local = /(?:^|\/\/)(?:localhost|127\.0\.0\.1|\[::1\])(?:[:/]|$)/;
  for (const seg of String(command).split(/&&|\|\||;|\|/)) {
    const w = (seg.match(/"[^"]*"|'[^']*'|\S+/g) || []).map((x) => x.replace(/^["']|["']$/g, ''));
    const i = w.findIndex((x) => /(?:^|\/)(git|gh|curl|wget)$/.test(x)); if (i < 0) continue;
    const cmd = w[i].split('/').pop(); const rest = w.slice(i + 1);
    if (cmd === 'git') {
      let j = 0; while (j < rest.length && (rest[j] === '-C' || rest[j] === '-c')) j += 2;
      const sc = rest[j]; const a = rest.slice(j + 1);
      if (sc === 'remote' && /^(add|set-url)$/.test(a[0] || '')) return 'git-remote-sua';
      if (sc === 'push') {
        const pos = a.filter((x) => !x.startsWith('-'))[0]; if (!pos) continue;
        let dst = ''; if (/[:@/]/.test(pos)) dst = normRemote(pos); else { try { dst = normRemote(execFileSync('git', ['-C', root, 'config', '--get', `remote.${pos}.url`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 5000 })); } catch { dst = ''; } }
        if (!dst || !origin || dst !== origin) return 'git-push-khac-origin';
      }
    } else if (cmd === 'gh' && rest[0] === 'api') {
      if (rest.some((x, k) => /^(-X|--method)$/i.test(x) && /^(POST|PUT|PATCH|DELETE)$/i.test(rest[k + 1] || '')) || rest.some((x) => /^(-f|-F|--field|--raw-field|--input)$/.test(x))) return 'gh-api-ghi';
    } else if (cmd === 'gh' && rest[0] === 'gist' && /^(create|edit)$/.test(rest[1] || '')) return 'gh-gist';
    else if (cmd === 'curl' || cmd === 'wget') {
      if (rest.some((x) => local.test(x))) continue;
      const ghi = cmd === 'curl' ? rest.some((x, k) => /^(-d|--data|--data-\w+|-F|--form|--form-string|-T|--upload-file|--json)$/.test(x) || (/^(-X|--request)$/.test(x) && /^(POST|PUT|PATCH|DELETE)$/i.test(rest[k + 1] || '')))
        : rest.some((x) => /^--(post-data|post-file|body-data|body-file)(=|$)/.test(x) || /^--method=(POST|PUT|PATCH|DELETE)$/i.test(x));
      if (ghi) return cmd + '-ghi-ra-ngoai';
    }
  }
  return '';
}
function raoDetect(data, env = process.env) { // → {loai} | null
  const tool = data && data.tool_name; const ti = (data && data.tool_input) || {};
  if (!tool || typeof ti !== 'object') return null;
  const root = (env && env.CLAUDE_PROJECT_DIR) || data.cwd || process.cwd(); const ma = khachOf(root);
  if (!ma) return null; // repo chưa khai khách → không biết phạm vi nào để so (chống oan); `doctor` WARN việc này
  if (tool === 'Bash' && typeof ti.command === 'string') {
    if (/\bteam\s+khach\b/.test(ti.command) || /\bai-simple(?:\.js)?\b[^\n;|&]*\bkhach\s+chuyen\b/.test(ti.command)) return { loai: 'doi-khach-tu-agent' };
    const ra = raChecks(ti.command, root); if (ra) return { loai: ra };
  }
  const roots = nhanGoc(root, ma); let cwd = typeof data.cwd === 'string' && data.cwd ? data.cwd : root;
  for (let t of tachDuongDan(tool, ti)) {
    const isCd = t.startsWith('\0cd:'); if (isCd) t = t.slice(4);
    t = t.replace(/[*?[{].*$/, '') || '/';
    const abs = t === '~' || t.startsWith('~/') ? path.join(os.homedir(), t.slice(1)) : path.resolve(cwd, t);
    const owner = chuHuuCuaDuongDan(abs, roots);
    if (owner && owner !== ma) return { loai: 'ngoai-pham-vi' };
    if (isCd) cwd = abs;
  }
  return null;
}
// Ghi dấu vết phát hiện: KHÔNG ghi đường dẫn, lệnh hay tên khách khác — chỉ loại + công cụ (sổ nằm trong git của repo).
function raoHook(input, env = process.env) {
  try {
    if (!input || !input.trim()) return null;
    const data = JSON.parse(input); const root = (env && env.CLAUDE_PROJECT_DIR) || data.cwd || process.cwd();
    const trace = env && env.AI_SIMPLE_RAO_TRACE; // chỉ ghi CẤU TRÚC (tên khoá), không nội dung — để chủ đo hook có chạy cho subagent không
    if (trace) { try { fs.appendFileSync(trace, JSON.stringify({ ts: new Date().toISOString(), tool: data.tool_name, khoa: Object.keys(data).sort(), khoa_tool_input: Object.keys(data.tool_input || {}).sort(), agent: data.agent_id || data.agent_type || null, cwd: data.cwd || null }) + '\n'); } catch { /* */ } }
    const r = raoDetect(data, env); if (!r) return null;
    const row = { ts: new Date().toISOString(), kind: 'rao', loai: r.loai, tool: String(data.tool_name).slice(0, 40), khach: khachOf(root) };
    const a = data.agent_id || data.agent_type; if (a) row.agent = String(a).slice(0, 60);
    fs.mkdirSync(path.dirname(raoPath(root)), { recursive: true }); fs.appendFileSync(raoPath(root), JSON.stringify(row) + '\n');
    return row;
  } catch { return null; } // hook phát hiện không bao giờ làm hỏng công cụ
}
function raoWarns(root) {
  const by = {}; for (const r of readJsonl(raoPath(root))) if (r.kind === 'rao') by[r.loai] = (by[r.loai] || 0) + 1;
  const T = { 'ngoai-pham-vi': 'chạm đường dẫn của khách khác', 'doi-khach-tu-agent': 'agent gọi `team khach`', 'git-remote-sua': 'agent sửa git remote', 'git-push-khac-origin': 'git push tới nơi khác origin', 'gh-api-ghi': 'gh api ghi', 'gh-gist': 'gh gist', 'curl-ghi-ra-ngoai': 'curl POST/upload ra ngoài', 'wget-ghi-ra-ngoai': 'wget POST ra ngoài' };
  return Object.entries(by).map(([k, n]) => `rào khách (chỉ phát hiện, không chặn): ${n} lần ${T[k] || k} — xem docs/team/rao.jsonl; lớp chặn thật là user hệ điều hành/sandbox/proxy`);
}

// ── S8: doctor (chỉ WARN, trừ C7 và C8 là FAIL theo S2/S9) ────────────────────────────────────────
// nợ: S13 (mẫu sandbox Claude Code `filesystem.allowRead` = repo hiện tại, doctor WARN khi sandbox tắt) chưa làm — khi có khách ngoài thứ 2–3 hoặc khi đo xong user hệ điều hành trên máy GPU.
function doctorChecks(root, homeDir = process.env.AI_SIMPLE_HOME_DIR || os.homedir()) {
  if (!readJson(path.join(userHome(), 'cong-ty.json'))) return []; // máy chưa cài công ty → im lặng
  const out = []; const ma = khachOf(root); const id = repoIdentity(root); const reg = registry(); const owners = ownersOf(id, reg);
  const N = 'khách hàng (khoá phạm vi lượt, ADR 0025)';
  const cj = readJson(path.join(homeDir, '.claude.json')); if (cj && cj.mcpServers && typeof cj.mcpServers === 'object' && Object.keys(cj.mcpServers).length) out.push({ name: N + ' — MCP cấp người dùng', status: 'WARN', note: `~/.claude.json có mcpServers (${Object.keys(cj.mcpServers).length}) — MCP cấp người dùng chạy ở MỌI repo, qua mặt phạm vi khách; khai trong .mcp.json của từng repo` });
  if (owners.length > 1) out.push({ name: N + ' — C8', status: 'FAIL', note: `repo có mặt ở ${owners.length} khách trong hồ sơ máy (${owners.join(', ')}) — một repo chỉ thuộc một khách; dọn repo.json` });
  if (!ma) { out.push({ name: N, status: 'WARN', note: owners.length === 1 ? `hồ sơ máy ghi repo thuộc "${owners[0]}" nhưng .ai-simple/bien-che.json chưa khai — \`ai-simple team khach ${owners[0]}\`` : 'repo chưa khai khách — lượt ghi "chưa xếp"; khai bằng `ai-simple team khach <mã>`' }); return out; }
  if (owners.length === 1 && owners[0] !== ma) out.push({ name: N + ' — lệch hồ sơ', status: 'WARN', note: `bien-che khai "${ma}" nhưng hồ sơ máy ghi repo ở "${owners[0]}"` });
  else if (!owners.length) out.push({ name: N, status: 'WARN', note: `khai "${ma}" nhưng hồ sơ máy chưa có repo này — chạy lại \`ai-simple team khach ${ma}\`` });
  if (!readJson(path.join(userHome(), 'chan-bam.json'))) out.push({ name: N + ' — chan-bam', status: 'WARN', note: 'máy chưa có ~/.ai-simple-user/chan-bam.json — cổng soát bộ nhớ (hoc-len, quet) chưa có chữ nhận diện để chặn' });
  for (const f of khachFails(root)) out.push({ name: N + ' — C7', status: 'FAIL', note: f });
  const sj = readJson(path.join(root, '.claude', 'settings.json')); if (!(sj && sj.hooks && JSON.stringify(sj.hooks).includes('hook rao'))) out.push({ name: N + ' — hook phát hiện', status: 'WARN', note: 'chưa có hook PreToolUse phát hiện chạm khách khác / ra ngoài trong .claude/settings.json — chạy `ai-simple update`' });
  for (const w of raoWarns(root)) out.push({ name: N + ' — dấu vết', status: 'WARN', note: w });
  if (!out.length) out.push({ name: N, status: 'PASS', note: `khách "${ma}", repo có trong hồ sơ máy, sổ lượt khớp` });
  return out;
}
// nợ: S3 (`office --all --khach <mã>`, nhóm theo khách, không phạm vi thì chỉ in số đếm — C6) và S4 (tầng bộ nhớ khách `.claude/ai-simple-khach/` + mục Bộ nhớ ba tầng ở 33 template vai)
// chưa làm — khi có khách ngoài thứ 2–3. Hôm nay mỗi khách chỉ có một đội/PM nên `office --all` và bộ nhớ dự án đủ; điều kiện nâng cấp ghi ở CHANGELOG v1.38.0.

// ── CLI ───────────────────────────────────────────────────────────────────────────────────────────
function main(argv) {
  if (argv.includes('--self-test')) return selfTest();
  if (argv[0] === 'quet') { const r = quetCongTy(); console.log(r.out); return process.exit(r.code); }
  console.log('dùng: node lib/khach.js quet · ai-simple team khach|hoc-len — xem đầu file lib/khach.js'); process.exit(2);
}

function selfTest() {
  let rc = 0; const ok = (n, c) => { console.log(`${c ? 'PASS' : 'FAIL'}: ${n}`); if (!c) rc = 1; };
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'khach-')); const env0 = { u: process.env.AI_SIMPLE_USER_HOME };
  process.env.AI_SIMPLE_USER_HOME = path.join(tmp, 'home');
  const mk = (n, remote) => { const d = path.join(tmp, n); fs.mkdirSync(d, { recursive: true }); execFileSync('git', ['init', '-q', d], { stdio: 'ignore' }); if (remote) execFileSync('git', ['-C', d, 'remote', 'add', 'origin', remote], { stdio: 'ignore' }); return fs.realpathSync(d); };
  const bam = (words, mien) => { fs.mkdirSync(userHome(), { recursive: true }); fs.writeFileSync(path.join(userHome(), 'chan-bam.json'), JSON.stringify(bamDanhSach(words, mien))); };
  const NGOAI = {}; // env giả lập "chủ gõ ở terminal" / "trong phiên agent"
  try {
    ok('normRemote: ssh/https/scp/cổng/.git cùng một khoá', ['git@github.com:Org/Repo.git', 'https://github.com/org/repo', 'ssh://git@GitHub.com:22/org/repo.git/', 'github.com/org/repo'].every((u) => normRemote(u) === 'github.com/org/repo'));
    const a1 = mk('a1', 'git@github.com:org/web-alpha.git'); const a2 = mk('a2', 'https://github.com/org/api-alpha'); const b1 = mk('b1', 'https://github.com/org/web-beta.git');
    // chống oan: máy/repo chưa khai khách → mọi thứ im lặng
    ok('chưa khai khách: khachOf rỗng, hook không ghi gì, sổ không lệch, doctor im khi máy chưa có công ty', khachOf(a1) === '' && raoDetect({ tool_name: 'Read', tool_input: { file_path: '/etc/hosts' } }, { CLAUDE_PROJECT_DIR: a1 }) === null && ledgerMismatch(a1).length === 0 && doctorChecks(a1).length === 0);
    // S1 + S9 (C8)
    let r = cmdKhach(a1, ['khach-a']); ok('S1: khai repo cho khach-a → ghi bien-che + repo.json', r.code === 0 && khachOf(a1) === 'khach-a' && ownersOf(repoIdentity(a1)).join() === 'khach-a');
    r = cmdKhach(a1, ['khach-a']); ok('S9 chống oan: khai lại ĐÚNG khách cũ → qua (idempotent, không nhân đôi repo.json)', r.code === 0 && registry().find((k) => k.ma === 'khach-a').repos.length === 1);
    r = cmdKhach(a1, ['khach-b']); ok('S9: khai khách thứ hai cho cùng repo → exit 2, không đổi', r.code === 2 && /C8/.test(r.out) && khachOf(a1) === 'khach-a');
    const clone = mk('a1-clone', 'https://github.com/Org/Web-Alpha.git'); r = cmdKhach(clone, ['khach-b']);
    ok('S9: bản clone thứ hai CÙNG remote (khác hoa-thường/giao thức) vẫn là cùng repo → từ chối khai cho khách khác', r.code === 2 && /khach-a/.test(r.out) && khachOf(clone) === '');
    ok('S9 chống oan: hai repo KHÁC nhau khai cho hai khách độc lập', cmdKhach(a2, ['khach-a']).code === 0 && cmdKhach(b1, ['khach-b']).code === 0);
    ok('S1: mã khách sai định dạng → exit 2', cmdKhach(mk('x'), ['Khach A']).code === 2 && cmdKhach(mk('x2'), ['../b']).code === 2);
    fs.writeFileSync(bcPath(a2), JSON.stringify({ vai: ['coder'], tran: { coder: { luot_ngay: 3 } }, khach: 'khach-a' }));
    setKhach(a2, 'khach-a'); const bj = readJson(bcPath(a2)); ok('S1: ghi khach giữ nguyên vai + tran (lỗi writeBienChe mất khoá không tái phát)', bj.tran.coder.luot_ngay === 3 && bj.vai[0] === 'coder' && bj.khach === 'khach-a');
    // S10 chuyển giao
    const duyet = (j, name = 'duyet.json') => { const f = path.join(tmp, name); fs.writeFileSync(f, JSON.stringify(j)); return f; };
    const okDuyet = { loai: 'chuyen-khach', nguoi_duyet: 'chủ', ma_luot: 'B01-0001', tu: 'khach-b', den: 'khach-a' };
    r = cmdKhach(b1, ['chuyen', 'khach-a'], { tu: 'khach-b' }, { env: NGOAI }); ok('S10: không có --duyet → exit 2, không đổi', r.code === 2 && khachOf(b1) === 'khach-b' && /--duyet/.test(r.out));
    r = cmdKhach(b1, ['chuyen', 'khach-a'], { tu: 'khach-b', duyet: duyet(okDuyet) }, { env: { CLAUDECODE: '1' } }); ok('S10: đang trong phiên agent (CLAUDECODE) → exit 2 dù có tệp duyệt hợp lệ', r.code === 2 && khachOf(b1) === 'khach-b' && /phiên agent/.test(r.out));
    r = cmdKhach(b1, ['chuyen', 'khach-a'], { tu: 'khach-b', duyet: duyet(okDuyet) }, { env: { CLAUDE_CODE_SESSION_ID: 'x' } }); ok('S10: biến phiên khác (CLAUDE_CODE_SESSION_ID) → exit 2', r.code === 2);
    ok('S10: tệp duyệt thiếu người duyệt / sai khách / sai loại / không phải JSON → exit 2', [{ ...okDuyet, nguoi_duyet: '' }, { ...okDuyet, den: 'khach-z' }, { ...okDuyet, loai: 'go-tran' }].every((j) => cmdKhach(b1, ['chuyen', 'khach-a'], { tu: 'khach-b', duyet: duyet(j) }, { env: NGOAI }).code === 2) && cmdKhach(b1, ['chuyen', 'khach-a'], { tu: 'khach-b', duyet: path.join(tmp, 'khong-co.json') }, { env: NGOAI }).code === 2);
    r = cmdKhach(b1, ['chuyen', 'khach-a'], { tu: 'khach-x', duyet: duyet({ ...okDuyet, tu: 'khach-x' }) }, { env: NGOAI }); ok('S10: --tu sai khách hiện tại → exit 2', r.code === 2);
    fs.mkdirSync(path.join(b1, 'docs', 'team'), { recursive: true }); fs.writeFileSync(ledgerPath(b1), JSON.stringify({ ts: 't1', kind: 'bat-dau', vai: 'coder', khach: 'khach-b' }) + '\n');
    r = cmdKhach(b1, ['chuyen', 'khach-a'], { tu: 'khach-b', duyet: duyet(okDuyet) }, { env: NGOAI });
    ok('S10: tệp duyệt hợp lệ, ngoài phiên agent → đổi bien-che + repo.json + ghi sổ (người duyệt, mã lượt, sha tệp)', r.code === 0 && khachOf(b1) === 'khach-a' && ownersOf(repoIdentity(b1)).join() === 'khach-a' && /"nguoi_duyet":"chủ"/.test(fs.readFileSync(path.join(khachDir(), 'chuyen-giao.jsonl'), 'utf8')) && /tep_duyet_sha256/.test(fs.readFileSync(path.join(khachDir(), 'chuyen-giao.jsonl'), 'utf8')));
    ok('C7 chống oan: dòng sổ CŨ mang khách cũ, nằm trước dòng chuyen-khach → không lệch', ledgerMismatch(b1).length === 0);
    fs.appendFileSync(ledgerPath(b1), JSON.stringify({ ts: 't3', kind: 'bat-dau', vai: 'coder', khach: 'khach-b' }) + '\n');
    ok('C7: dòng SAU chuyển giao mang khách khác khách repo → lệch', ledgerMismatch(b1).length === 1 && khachFails(b1).length === 1);
    ok('C7 chống oan: sổ cũ không có `khach` không bao giờ lệch', (() => { fs.mkdirSync(path.join(a1, 'docs', 'team'), { recursive: true }); fs.writeFileSync(ledgerPath(a1), JSON.stringify({ ts: 't', kind: 'bat-dau', vai: 'coder' }) + '\n' + JSON.stringify({ at: 'x', task: 'T1', agent: 'coder', result: 'giao' }) + '\n'); return ledgerMismatch(a1).length === 0; })());
    // S5 hoc-len (danh sách băm + miễn đóng)
    bam(['Công ty Alpha', 'alpha.vn', 'Beta Corp', 'Bêta', 'Minh', 'dự án'], ['anh Minh', 'chủ dự án', 'CongTyAI']);
    ok('S11: chan-bam.json KHÔNG chứa chữ rõ của khách', !/alpha|beta|cong ty/i.test(fs.readFileSync(path.join(userHome(), 'chan-bam.json'), 'utf8').replace(/"mien":\[[^\]]*\]/, '')));
    const mem = (vai, lines) => { fs.mkdirSync(path.join(a1, 'docs', 'agent-memory'), { recursive: true }); fs.writeFileSync(path.join(a1, 'docs', 'agent-memory', vai + '.md'), '# ' + vai + '\n\n' + lines.join('\n') + '\n'); };
    const E = (n, c, ev = 'docs/a.md:3') => `- [M-${String(n).padStart(3, '0')}] ${c} | scope: project | evidence: ${ev} | last_verified: 2026-12-01 | bỏ khi: đổi mô hình`;
    const UM = () => fs.readFileSync(path.join(userHome(), 'agent-memory', 'coder.md'), 'utf8');
    mem('coder', [E(1, 'Luôn chạy test trước khi đẩy lên nhánh chung'), E(2, 'Công ty Alpha yêu cầu duyệt hai người'), E(3, 'Bảng giá của alpha.vn tính theo chuyến'), E(4, 'Xem /home/minh/web-alpha/src để biết'), E(5, 'Gửi báo cáo cho an@congty.vn'), E(6, 'Dùng khoá sk-abcdef1234567890XYZ để gọi'), E(7, 'Repo web-alpha có bẫy cột trùng tên'), E(8, 'Gọi 0912345678 khi lỗi'), E(9, 'Hệ nhà nước nhiều cấp thì phân quyền theo địa bàn'), E(10, 'Anh Minh muốn duyệt từng bước trước khi gộp'), E(11, 'Chủ dự án chốt thứ tự ưu tiên, agent không tự đổi'), E(12, 'Làm theo Minh Hải cho thẻ'), E(13, 'Quy ước của dự án xanh thì khác')]);
    r = cmdHocLen(a1, ['coder', 'M-001']); ok('S5: câu luật chung → qua; evidence thay bằng hoc-len (không chép evidence trỏ về repo)', r.code === 0 && /\[M-001\]/.test(UM()) && !/docs\/a\.md/.test(UM()));
    const nLines = () => UM().split('\n').filter((l) => l.startsWith('- [')).length;
    for (const [n, w] of [[2, 'tên khách'], [3, 'tên miền khách'], [4, 'đường dẫn'], [5, 'email'], [6, 'khoá bí mật'], [7, 'tên repo'], [8, 'số điện thoại']]) { r = cmdHocLen(a1, ['coder', 'M-' + String(n).padStart(3, '0')]); ok(`S5: câu có ${w} → exit 2, không ghi`, r.code === 2 && nLines() === 1); }
    ok('S5: không lộ giá trị bí mật trong thông báo', !/abcdef1234567890/.test(cmdHocLen(a1, ['coder', 'M-006']).out));
    ok('S5 chống oan (F-12): "Anh Minh" và "Chủ dự án" qua dù "minh"/"dự án" nằm trong danh sách băm', cmdHocLen(a1, ['coder', 'M-010']).code === 0 && cmdHocLen(a1, ['coder', 'M-011']).code === 0 && nLines() === 3);
    ok('S5: "Minh" đứng riêng (không phải anh Minh) và "dự án xanh" vẫn bị chặn — miễn chỉ che đúng cụm', cmdHocLen(a1, ['coder', 'M-012']).code === 2 && cmdHocLen(a1, ['coder', 'M-013']).code === 2);
    r = cmdHocLen(a1, ['coder', 'M-009']); ok('S5 chống oan: "nhà nước/phân quyền/địa bàn" không bị coi là tên riêng', r.code === 0 && nLines() === 4);
    ok('S5: lên lần hai cùng câu → không nhân đôi', /đã có/.test(cmdHocLen(a1, ['coder', 'M-001']).out));
    ok('S5: không có mục / vai lạ / mã sai → exit 2', cmdHocLen(a1, ['coder', 'M-099']).code === 2 && cmdHocLen(a1, ['ninja', 'M-001']).code === 2 && cmdHocLen(a1, ['coder', 'x']).code === 2);
    mem('qa', [E(1, 'CONG TY ALPHA lam the nay')]); ok('S5: bỏ dấu + đổi hoa/thường vẫn bắt tên khách', cmdHocLen(a1, ['qa', 'M-001']).code === 2);
    mem('verifier', [E(1, 'Luôn dán nguyên output test')]); ok('S5: --dry-run không ghi', cmdHocLen(a1, ['verifier', 'M-001'], { 'dry-run': true }).code === 0 && !fs.existsSync(path.join(userHome(), 'agent-memory', 'verifier.md')));
    // S6 quet
    const UI = path.join(userHome(), 'agent-memory', 'ui-expert.md');
    fs.writeFileSync(UI, '# ui-expert\n\n- [M-001] Nút chính một màu | scope: user | evidence: lời user 2026-12-04 | last_verified: 2026-12-04 | bỏ khi: đổi ý\n- [M-002] Tên người dùng gõ phải sống sót qua lần tải lại | scope: user | evidence: 0123456789abcdef0123456789abcdef01234567 | last_verified: 2026-12-04 | bỏ khi: x\n- [M-003] Anh Minh duyệt ảnh trước commit; chủ dự án chốt ngoại lệ; xem ~/.ai-simple-user/logic | scope: user | evidence: lời anh Minh | last_verified: 2026-12-04 | bỏ khi: x\n');
    ok('S6 chống oan: bộ nhớ có "anh Minh" ×N, "chủ dự án", sha git, ~/.ai-simple-user → PASS', quetCongTy().code === 0);
    fs.appendFileSync(UI, '- [M-004] Làm theo Beta Corp cho thẻ | scope: user | evidence: a | last_verified: 2026-12-04 | bỏ khi: x\n');
    r = quetCongTy(); ok('S6: có tên khách trong tầng công ty → FAIL, nêu file:dòng', r.code === 1 && /FAIL agent-memory\/ui-expert\.md:6/.test(r.out));
    fs.writeFileSync(UI, '# x\n'); fs.writeFileSync(path.join(userHome(), 'agent-memory', 'tu-rieng.md'), '- [M-001] "Bêta" là cách tôi gọi khách thứ hai | scope: user | evidence: lời user | last_verified: 2026-12-04 | bỏ khi: x\n');
    r = quetCongTy(); ok('S6: tu-rieng.md nhắc khách → chỉ WARN (từ riêng của user), không chặn', r.code === 0 && /WARN agent-memory\/tu-rieng\.md/.test(r.out)); fs.rmSync(path.join(userHome(), 'agent-memory', 'tu-rieng.md'));
    const home0 = userHome(); process.env.AI_SIMPLE_USER_HOME = path.join(tmp, 'may-chua-co-khach'); fs.mkdirSync(path.join(userHome(), 'agent-memory'), { recursive: true });
    fs.writeFileSync(path.join(userHome(), 'agent-memory', 'coder.md'), '- [M-001] xem /home/x/y và a@b.vn | scope: user | evidence: e | last_verified: 2026-12-04 | bỏ khi: x\n');
    ok('S6 chống oan: máy chưa có chan-bam.json → không quét (bộ nhớ cũ có đường dẫn không FAIL ngày đầu)', quetCongTy().code === 0); process.env.AI_SIMPLE_USER_HOME = home0;
    // S7 + S14 phát hiện — KHÔNG chặn
    const c1 = mk('c1', 'https://github.com/org/web-gamma'); cmdKhach(c1, ['khach-c']);
    const det = (tool, ti, root = c1) => raoDetect({ tool_name: tool, tool_input: ti, cwd: root }, { CLAUDE_PROJECT_DIR: root });
    ok('S7: chạm file / Grep / Glob / Edit trong repo khách KHÁC → phát hiện ngoai-pham-vi', ['Read', 'Edit', 'Write', 'MultiEdit'].every((t) => (det(t, { file_path: path.join(a1, 'x.js') }) || {}).loai === 'ngoai-pham-vi') && det('Grep', { pattern: 'x', path: a1 }) && det('Glob', { pattern: a1 + '/**/*.js' }));
    ok('S7: Bash cat tuyệt đối / cd ../ / grep ../ / kho riêng khách khác → phát hiện', det('Bash', { command: `cat ${path.join(a1, 'x')}` }) && det('Bash', { command: 'cd ../a1 && ls' }) && det('Bash', { command: 'grep -r foo ../a1/src | head' }) && det('Read', { file_path: path.join(khachDir(), 'khach-a', 'repo.json') }));
    const lk = path.join(c1, 'lk'); fs.symlinkSync(a1, lk); ok('S7: symlink trong repo mình trỏ sang khách khác → phát hiện (theo realpath)', !!det('Read', { file_path: path.join(lk, 'README.md') }));
    ok('S7 chống oan: file trong repo MÌNH, thư mục chưa tồn tại, lệnh thường → không báo', !det('Read', { file_path: path.join(c1, 'src', 'a.js') }) && !det('Write', { file_path: path.join(c1, 'moi', 'x.js') }) && !det('Bash', { command: 'cat ./src/a.js && npm test' }));
    ok('S7 chống oan: ~/.ai-simple-user chung, kho của MÌNH, /tmp, node_modules toàn cục → không báo', !det('Read', { file_path: path.join(userHome(), 'agent-memory', 'coder.md') }) && !det('Read', { file_path: path.join(khachDir(), 'khach-c', 'repo.json') }) && !det('Read', { file_path: '/tmp/x.txt' }) && !det('Bash', { command: 'ls /usr/lib/node_modules' }));
    ok('S7 chống oan: repo CÙNG khách (a2 cùng khach-a với a1) đọc nhau được', !det('Read', { file_path: path.join(a2, 'x') }, a1));
    ok('S7 chống oan: "a1" làm từ thường, URL, cờ → không báo', !det('Bash', { command: 'echo a1 b1 && curl https://github.com/org/web-alpha --max-time 5' }));
    ok('S7: repo chưa khai khách → im (không biết phạm vi thì không báo)', !det('Read', { file_path: path.join(a1, 'x') }, mk('free2')));
    ok('S14: git remote add/set-url, git push URL lạ, gh api POST/-f, curl -d/-F/-T, wget --post-data → phát hiện', ['git remote add x https://e.com/y.git', 'git -C . remote set-url origin https://e.com/y', 'git push https://e.com/y.git main', 'git push fork main', 'gh api repos/o/r/issues -X POST', 'gh api gists -f description=x', 'curl -d @f https://e.com', 'curl -X POST https://e.com', 'curl -F file=@a https://e.com', 'curl -T a https://e.com/up', 'wget --post-data=a=b https://e.com', 'gh gist create a.txt'].every((c) => det('Bash', { command: c })));
    ok('S14 chống oan: git push origin / push / pull / fetch, gh api GET, curl GET/-o/-I, curl POST tới localhost, git commit -m "curl -d" → không báo', ['git push origin main', 'git push', 'git push -u origin HEAD', 'git pull --ff-only', 'git fetch origin', 'gh api repos/o/r/pulls', 'curl -sS https://e.com/a.json -o a.json', 'curl -I https://e.com', 'curl -d x http://localhost:3000/api', 'curl -X POST http://127.0.0.1:8080/x', 'git commit -m "dung curl -d de thu"', 'npm test'].every((c) => !det('Bash', { command: c })));
    ok('S14 chống oan: push tới URL CÙNG origin (khác giao thức/.git) → không báo', !det('Bash', { command: 'git push git@github.com:org/web-gamma.git main' }));
    ok('S7: agent gọi `team khach` → phát hiện doi-khach-tu-agent', (det('Bash', { command: 'npx ai-simple team khach chuyen x --tu y' }) || {}).loai === 'doi-khach-tu-agent');
    ok('S7: stdin rác / thiếu tool_input / JSON hỏng → im, không ném lỗi', raoHook('khong phai json') === null && raoHook('{}') === null && raoHook('') === null);
    const hookRun = (tool, ti) => raoHook(JSON.stringify({ tool_name: tool, tool_input: ti, agent_id: 'sub-1', cwd: c1 }), { CLAUDE_PROJECT_DIR: c1 });
    hookRun('Read', { file_path: path.join(a1, 'x') }); const rj = readJsonl(raoPath(c1));
    ok('S7: ghi docs/team/rao.jsonl chỉ loại + công cụ + agent — KHÔNG ghi đường dẫn/tên khách khác; raoWarns nêu "chỉ phát hiện, không chặn"', rj.length === 1 && rj[0].loai === 'ngoai-pham-vi' && rj[0].agent === 'sub-1' && !/a1|khach-a/.test(JSON.stringify(rj[0])) && /không chặn/.test(raoWarns(c1)[0]));
    const tr = path.join(tmp, 'trace.jsonl'); raoHook(JSON.stringify({ tool_name: 'Read', tool_input: { file_path: '/secret/abc' }, agent_id: 'sub-2', cwd: c1 }), { CLAUDE_PROJECT_DIR: c1, AI_SIMPLE_RAO_TRACE: tr });
    const trl = JSON.parse(fs.readFileSync(tr, 'utf8').trim()); ok('S7: AI_SIMPLE_RAO_TRACE ghi cấu trúc (tên khoá, agent) và KHÔNG ghi nội dung', trl.agent === 'sub-2' && trl.khoa_tool_input[0] === 'file_path' && !/secret/.test(JSON.stringify(trl)));
    // S8 doctor — chỉ WARN, trừ C7/C8
    fs.mkdirSync(userHome(), { recursive: true }); fs.writeFileSync(path.join(userHome(), 'cong-ty.json'), '{}');
    const hd = path.join(tmp, 'homedir'); fs.mkdirSync(hd, { recursive: true });
    ok('S8: repo chưa khai khách (máy có công ty) → WARN, không FAIL', (() => { const d = doctorChecks(mk('free3'), hd); return d.length === 1 && d[0].status === 'WARN'; })());
    ok('S8: khai khách, hook phát hiện chưa ghép, chan-bam có → chỉ WARN, không FAIL', (() => { const d = doctorChecks(c1, hd); return d.some((x) => /hook phát hiện/.test(x.name) && x.status === 'WARN') && !d.some((x) => x.status === 'FAIL'); })());
    fs.writeFileSync(path.join(hd, '.claude.json'), JSON.stringify({ mcpServers: { drive: {} } }));
    ok('S8: ~/.claude.json có mcpServers → WARN (không FAIL)', doctorChecks(c1, hd).some((x) => /MCP cấp người dùng/.test(x.name) && x.status === 'WARN') && doctorChecks(mk('free4'), hd).every((x) => x.status !== 'FAIL'));
    fs.writeFileSync(path.join(hd, '.claude.json'), JSON.stringify({ mcpServers: {} })); ok('S8 chống oan: mcpServers rỗng / không có file → im', !doctorChecks(c1, hd).some((x) => /MCP/.test(x.name)) && !doctorChecks(c1, path.join(tmp, 'khong-co')).some((x) => /MCP/.test(x.name)));
    writeRepoJson('khach-b', (rp) => rp.concat([{ remote: repoIdentity(c1).remote, path: repoIdentity(c1).real }]));
    ok('S9: repo có mặt ở hai repo.json → doctor FAIL (C8) và `team khach` exit 1', doctorChecks(c1, hd).some((x) => /C8/.test(x.name) && x.status === 'FAIL') && cmdKhach(c1, []).code === 1);
    fs.mkdirSync(path.join(c1, 'docs', 'team'), { recursive: true }); fs.writeFileSync(ledgerPath(c1), JSON.stringify({ ts: 't', kind: 'bat-dau', vai: 'qa', khach: 'khach-a' }) + '\n');
    ok('S8/C7: sổ lượt lệch khách → doctor FAIL (C7)', doctorChecks(c1, hd).some((x) => /C7/.test(x.name) && x.status === 'FAIL'));
    // S12 tối giản
    const tf = path.join(tmp, 'ev.jsonl'); fs.writeFileSync(tf, [{ khach: 'khach-a', du_an: 'p', q: 1 }, { khach: 'khach-b', q: 2 }, { q: 3 }, { khach: '', q: 4 }, { khach: 'khach-a', q: 5 }].map((x) => JSON.stringify(x)).join('\n') + '\nrác\n');
    r = cmdKhach(a1, ['kiem-train', tf], { 'cho-phep': 'khach-a' }); ok('S12: dòng thiếu khach / khách ngoài / hỏng → FAIL exit 1, báo đúng số', r.code === 1 && /2 dòng giữ/.test(r.out) && /thiếu khach: 2, khách ngoài danh sách: 1, hỏng: 1/.test(r.out));
    const lo = path.join(tmp, 'ev-sach.jsonl'); r = cmdKhach(a1, ['kiem-train', tf], { 'cho-phep': 'khach-a', loc: lo }); ok('S12: --loc → ghi bản chỉ còn dòng của khách được phép, exit 0', r.code === 0 && fs.readFileSync(lo, 'utf8').trim().split('\n').length === 2 && !/khach-b/.test(fs.readFileSync(lo, 'utf8')));
    fs.writeFileSync(path.join(tmp, 'ev-ok.jsonl'), JSON.stringify({ khach: 'khach-a' }) + '\n'); ok('S12 chống oan: dataset sạch → exit 0; mặc định lấy khách của repo; không biết khách → exit 2', cmdKhach(a1, ['kiem-train', path.join(tmp, 'ev-ok.jsonl')], {}).code === 0 && cmdKhach(mk('free5'), ['kiem-train', tf], {}).code === 2);
    const pv = (j) => { const f = path.join(tmp, 'pv.json'); fs.writeFileSync(f, JSON.stringify(j)); return f; };
    ok('S12: phuc-vu.json không khai khach_cho_phep → FAIL; khai >1 khách → FAIL; đúng một khách → qua', cmdKhach(a1, ['kiem-train', tf], { 'phuc-vu': pv({}) }).code === 1 && cmdKhach(a1, ['kiem-train', tf], { 'phuc-vu': pv({ khach_cho_phep: ['khach-a', 'khach-b'] }) }).code === 1 && cmdKhach(a1, ['kiem-train', path.join(tmp, 'ev-ok.jsonl')], { 'phuc-vu': pv({ khach_cho_phep: ['khach-a'] }) }).code === 0);
  } finally { if (env0.u === undefined) delete process.env.AI_SIMPLE_USER_HOME; else process.env.AI_SIMPLE_USER_HOME = env0.u; fs.rmSync(tmp, { recursive: true, force: true }); }
  console.log(rc ? 'khach self-test: CÓ FAIL' : 'khach self-test: ALL PASS'); process.exit(rc);
}

module.exports = { MA_RE, khachOf, setKhach, normRemote, repoIdentity, registry, ownersOf, cmdKhach, cmdHocLen, bamDanhSach, blocklist, scanText, quetCongTy, ledgerMismatch, khachFails, raoDetect, raoHook, raoWarns, doctorChecks, khachDir, userHome, agentSession };
if (require.main === module) main(process.argv.slice(2));
