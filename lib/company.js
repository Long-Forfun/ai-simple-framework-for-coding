#!/usr/bin/env node
/**
 * company — ai-simple là CÔNG TY, mỗi repo là một DỰ ÁN có PM (v1.33.0, ADR 005).
 *
 *   ai-simple company install [--dry-run]        cài vai LÕI vào ~/.claude/agents (Claude Code thấy ở mọi repo),
 *                                                vai chuyên biệt vào kho công ty ~/.ai-simple-user/agents,
 *                                                /giao vào ~/.claude/commands, và sổ ~/.ai-simple-user/
 *   ai-simple company status                     công ty đã cài chưa, bản nào, vai nào ở đâu
 *   ai-simple team bien-che [them|bo <vai>]      biên chế vai của dự án (.ai-simple/bien-che.json) + số byte mô tả agent
 *   ai-simple office --all [--repos a,b | --root <dir>] [--demo] [-o file.html]
 *                                                văn phòng tổng: mỗi dự án một phòng + KPI gộp theo vai + cảnh báo lật. CHỈ ĐỌC.
 *   node lib/company.js --self-test
 *
 * Vì sao tách LÕI / CHUYÊN BIỆT: Claude Code nạp `description` của MỌI agent nhìn thấy (repo + ~/.claude/agents)
 * vào mỗi phiên. Cài cả 41 vai cấp người dùng = mọi repo (kể cả repo không dùng ai-simple) gánh thêm mô tả.
 * Vai chuyên biệt chỉ vào .claude/agents của repo nào có nó trong biên chế. Zero dependency.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const os = require('os');

const PKG_ROOT = path.join(__dirname, '..');
// LÕI = vai một tính năng thường đi qua ở hầu hết dự án (dây chuyền BA → bản mẫu → giao diện → code → kiểm → nghiệm thu,
// cộng bảo mật và kiến trúc). Lý do từng vai: docs/adr/005-cong-ty-du-an.md.
const LOI = ['owner-proxy', 'ba-expert', 'prototype-planner', 'ui-expert', 'frontend-dev', 'coder', 'qa', 'verifier', 'security-expert', 'architect'];

const claudeHome = () => process.env.AI_SIMPLE_CLAUDE_HOME || path.join(os.homedir(), '.claude');
const userHome = () => process.env.AI_SIMPLE_USER_HOME || path.join(os.homedir(), '.ai-simple-user');
const pkgVersion = () => JSON.parse(fs.readFileSync(path.join(PKG_ROOT, 'package.json'), 'utf8')).version;
const stamp = (c, v) => c.replace(/(ai-simple-version:\s*)[0-9][0-9a-zA-Z.\-]*/, `$1${v}`);
const normEol = (s) => s.replace(/\r\n/g, '\n');
function roster(pkgRoot = PKG_ROOT) {
  return fs.readdirSync(path.join(pkgRoot, 'templates')).filter((f) => f.endsWith('.agent.md.template'))
    .map((f) => f.replace('.agent.md.template', '')).filter((v) => v !== 'context-router').sort();
}

// ── cài công ty ───────────────────────────────────────────────────────────────────────────────────
// Không đè sửa tay: bản gốc lần cài trước lưu ở ~/.ai-simple-user/base/<rel>. File đang có == bản gốc → thay;
// == bản mới → giữ; khác cả hai (người dùng đã sửa) hoặc không có bản gốc → ghi <file>.new và báo.
function placeFile(dest, content, baseFile, dryRun) {
  const next = normEol(content);
  const cur = fs.existsSync(dest) ? normEol(fs.readFileSync(dest, 'utf8')) : null;
  const base = fs.existsSync(baseFile) ? normEol(fs.readFileSync(baseFile, 'utf8')) : null;
  let state;
  if (cur === null) state = 'NEW';
  else if (cur === next) state = 'SAME';
  else if (base !== null && cur === base) state = 'OK';
  else state = 'HELD';
  if (dryRun) return state;
  const w = (p, c) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, c, 'utf8'); };
  if (state === 'HELD') { w(dest + '.new', next); return state; }
  if (state !== 'SAME') w(dest, next);
  w(baseFile, next);
  return state;
}
function install({ dryRun = false, log = console.log, pkgRoot = PKG_ROOT, version = pkgVersion() } = {}) {
  const ch = claudeHome(); const uh = userHome(); const res = [];
  const TAG = { NEW: 'NEW  ', SAME: 'SAME ', OK: 'OK   ', HELD: 'HELD ' };
  const put = (dest, tplName, rel) => {
    const st = placeFile(dest, stamp(fs.readFileSync(path.join(pkgRoot, 'templates', tplName), 'utf8'), version), path.join(uh, 'base', rel), dryRun);
    res.push({ dest, state: st });
    log(`  ${TAG[st]} ${dest}${st === 'HELD' ? ` — anh đã sửa tay, KHÔNG đè; bản mới: ${dest}.new (so rồi chép)` : ''}`);
  };
  log(`ai-simple v${version} — company install${dryRun ? ' (--dry-run: không ghi gì)' : ''}`);
  log(`  Vai LÕI → ${path.join(ch, 'agents')} (Claude Code thấy ở MỌI repo; repo có .claude/agents/<vai>.md cùng tên thì bản repo thắng)`);
  for (const r of roster(pkgRoot).filter((x) => LOI.includes(x))) put(path.join(ch, 'agents', `${r}.md`), `${r}.agent.md.template`, `claude/agents/${r}.md`);
  log(`  Vai CHUYÊN BIỆT → kho công ty ${path.join(uh, 'agents')} (vào repo chỉ khi có trong .ai-simple/bien-che.json)`);
  for (const r of roster(pkgRoot).filter((x) => !LOI.includes(x))) put(path.join(uh, 'agents', `${r}.md`), `${r}.agent.md.template`, `agents/${r}.md`);
  put(path.join(ch, 'commands', 'giao.md'), 'giao.command.md.template', 'claude/commands/giao.md');
  const cm = path.join(ch, 'CLAUDE.md'); const cur = fs.existsSync(cm) ? fs.readFileSync(cm, 'utf8') : '';
  const nx = mergeBlock(cur, companyBlock());
  log(`  ${cur === nx ? 'SAME ' : (dryRun ? 'sẽ ghi' : 'OK   ')} ${cm} — khối định tuyến PM (${Buffer.byteLength(companyBlock())} byte; phần anh tự viết ngoài khối giữ nguyên)`);
  if (!dryRun && cur !== nx) { fs.mkdirSync(ch, { recursive: true }); fs.writeFileSync(cm, nx); }
  if (!dryRun) {
    for (const d of ['agent-memory', 'logic', 'agents']) fs.mkdirSync(path.join(uh, d), { recursive: true });
    const qc = path.join(uh, 'quyet-dinh-cong-ty.md');
    if (!fs.existsSync(qc)) fs.writeFileSync(qc, '# Quyết định đã chốt — CẤP CÔNG TY (mọi dự án trên máy)\n\n<!-- ai-simple team chot --cong-ty ghi; dòng có thay_the làm dòng cũ hết hiệu lực. Không xoá dòng cũ. Dự án đi ngược ghi QD có ngoai_le: QC-xxx. -->\n');
    fs.writeFileSync(path.join(uh, 'cong-ty.json'), JSON.stringify({ version, xuong: path.resolve(pkgRoot), loi: LOI, cai_luc: new Date().toISOString() }, null, 2) + '\n');
  }
  log(`  ${dryRun ? 'sẽ có' : 'OK   '} ${uh}/{agent-memory,logic,agents,quyet-dinh-cong-ty.md,cong-ty.json}`);
  const held = res.filter((x) => x.state === 'HELD').length;
  log(held ? `\n  ${held} file anh đã sửa tay được GIỮ — xem các file .new.` : '\n  Xong. Mỗi repo: `npx ai-simple update` (chỉ cài phần dự án; vai chuyên biệt theo biên chế).');
  return { code: 0, res };
}
// v1.33.0 phần 4 — khối định tuyến trong ~/.claude/CLAUDE.md (Claude Code nạp ở MỌI repo). Chỉ thay TRONG khối đánh dấu.
const BLOCK_START = '<!-- ai-simple:company start -->'; const BLOCK_END = '<!-- ai-simple:company end -->';
function companyBlock() {
  return [BLOCK_START, '## ai-simple — anh là PM của dự án hiện tại',
    'Việc 1 file / vài dòng → tự làm. Việc không tầm thường → giao vai (Agent), không tự làm hết. Lối vào đầy đủ: `/giao <yêu cầu>`.',
    '| Loại việc | Giao |', '|---|---|',
    '| Yêu cầu ngắn/mơ hồ | owner-proxy |', '| Tính năng mới | ba-expert → prototype-planner → ui-expert → frontend-dev/coder |',
    '| Màn hình, đẹp/rối | ui-expert → frontend-dev |', '| Lỗi màn hình / lỗi logic | ui-expert (ui-ux-triage) / coder |', '| Làm lại toàn bộ giao diện (nhiều màn) | đội UI/UX 4 pha (vai chuyên biệt: bật bằng `team bien-che them`) |',
    '| Cấu trúc, ADR, dependency | architect |', '| Auth, quyền, secret | security-expert |', '| Test | qa |',
    '| Trước khi báo "xong" | verifier (bằng chứng chạy thật) |',
    '| Từ 2 agent nền chạy cùng lúc | bật giám sát xưởng: Monitor + `giam-sat-xuong.sh` (/giao bước 5) |',
    `Vai lõi (cấp người dùng): ${LOI.join(', ')}. Vai chuyên biệt (db-expert, devops, mobile-dev…) chỉ có ở repo khai trong \`.ai-simple/bien-che.json\`.`,
    'Mặc định một người làm; thi đua 2–3 vai tốn gấp 2–3 lần token — chỉ khi /giao nói đủ điều kiện.', BLOCK_END].join('\n');
}
function mergeBlock(text, block) {
  const t = text || ''; const a = t.indexOf(BLOCK_START); const b = t.indexOf(BLOCK_END);
  if (a >= 0 && b > a) return t.slice(0, a) + block + t.slice(b + BLOCK_END.length);
  return (t && !t.endsWith('\n') ? t + '\n' : t) + (t ? '\n' : '') + block + '\n';
}
function readCompany() { try { return JSON.parse(fs.readFileSync(path.join(userHome(), 'cong-ty.json'), 'utf8')); } catch { return null; } }
const companyInstalled = () => !!readCompany();

// ── biên chế dự án ────────────────────────────────────────────────────────────────────────────────
const bcPath = (root) => path.join(root, '.ai-simple', 'bien-che.json');
function readBienChe(root) { try { const j = JSON.parse(fs.readFileSync(bcPath(root), 'utf8')); return Array.isArray(j.vai) ? j.vai.filter((v) => typeof v === 'string') : null; } catch { return null; } }
function writeBienChe(root, vai) { fs.mkdirSync(path.dirname(bcPath(root)), { recursive: true }); let cu = {}; try { const j = JSON.parse(fs.readFileSync(bcPath(root), 'utf8')); if (j && typeof j === 'object' && !Array.isArray(j)) cu = j; } catch { /* chưa có file */ } fs.writeFileSync(bcPath(root), JSON.stringify({ ...cu, vai: [...new Set(vai)].sort() }, null, 2) + '\n'); } // giữ khoá khác (vd `tran`) — trước đây ghi đè mất
// Đề xuất theo DẤU VẾT trong repo — mỗi vai chuyên biệt kèm lý do để init in ra (người dùng sửa bằng `team bien-che`).
function suggest(root) {
  const has = (...ps) => ps.some((p) => fs.existsSync(path.join(root, p)));
  let pj = ''; try { pj = fs.readFileSync(path.join(root, 'package.json'), 'utf8'); } catch { /* */ }
  const migr = has('supabase/migrations', 'prisma/migrations', 'migrations', 'db/migrations');
  const deploy = has('.github/workflows', 'Dockerfile', 'deploy', 'vercel.json');
  const native = has('android', 'ios', 'capacitor.config.ts', 'capacitor.config.json') || /"react-native"|"@capacitor\/core"/.test(pj);
  const pay = has('docs/thanh-toan', 'docs/legal/tmdt') || /"stripe"|"@stripe\/|"payos"|"vnpay|"momo|"react-native-iap"|"@revenuecat\/|"cordova-plugin-purchase"|"expo-in-app-purchases"/.test(pj);
  const video = has('video', 'videos', 'remotion.config.ts') || /"remotion"|"@remotion\//.test(pj);
  const rules = [
    ['srd-expert', migr || has('src/app/api', 'api', 'openapi.yaml'), 'có DB/API'], ['db-expert', migr, 'có migration'],
    ['privacy-officer', migr, 'có DB (thường chứa dữ liệu người dùng)'], ['data-analyst', migr, 'có DB để hỏi số'],
    ['devops', deploy, 'có CI/deploy'], ['sre-monitor', has('deploy', 'Dockerfile', 'docs/ops'), 'tự vận hành máy chủ'],
    ['patch-keeper', has('package.json', 'requirements.txt', 'go.mod', 'Cargo.toml'), 'có dependency'],
    ['optimizer', true, 'mọi dự án có code'], ['doc-writer', has('docs'), 'có docs/'],
    ['mobile-dev', native, 'có app native'], ['compat-qa', native || has('public/manifest.json', 'public/manifest.webmanifest'), 'nhiều nền tảng / PWA'],
    ['video-producer', video, 'có dây chuyền video'], ['mkt-video', video, 'có dây chuyền video'],
    ['cskh', has('docs/khach-hang'), 'có hộp thư khách (docs/khach-hang)'], ['proportion-expert', has('docs/app-map/03-design-system.md', 'design-system'), 'có design-system'],
    ['payment-officer', pay, 'có thu tiền (cổng thanh toán / mua trong app / docs/thanh-toan)'],
    ['module-packager', has('docs/contracts'), 'có docs/contracts — sản phẩm có thể đóng gói cho nhiều khách'],
    ['email-officer', false, 'bật khi dự án có hộp thư cần trực (team bien-che them email-officer)'],
    ['voice-config-expert', has('voice-gateway', 'app/public/voice.js') || /"(vosk|sherpa-onnx|@picovoice\/|whisper)/.test(pj), 'có giọng nói — cấu hình bằng lời cần khớp và hiện lại'],
    ['reverse-engineer', false, 'bật khi cần hiểu tính năng của app không có mã nguồn (team bien-che them reverse-engineer)'],
    ['arch-critic', has('docs/adr', 'docs/decisions'), 'có ADR — việc lớn cần phản biện kiến trúc'],
    // v1.40 — đội làm lại UI/UX 4 pha: chỉ BẬT TAY khi PM mở đợt làm lại nhiều màn (team bien-che them <vai>); không đề xuất tự động vì dây chuyền lõi đã đủ cho việc từng màn.
    ['ux-researcher', false, 'bật khi mở đợt làm lại toàn bộ giao diện (team bien-che them ux-researcher; xem mục Đội làm lại UI/UX 4 pha trong vai)'],
    ['workflow-architect', false, 'bật khi mở đợt làm lại toàn bộ giao diện (team bien-che them workflow-architect; xem mục Đội làm lại UI/UX 4 pha trong vai)'],
    ['dx-engineer', false, 'bật khi mở đợt làm lại toàn bộ giao diện (team bien-che them dx-engineer; xem mục Đội làm lại UI/UX 4 pha trong vai)'],
    ['ux-architect', false, 'bật khi mở đợt làm lại toàn bộ giao diện (team bien-che them ux-architect; xem mục Đội làm lại UI/UX 4 pha trong vai)'],
    ['ui-designer', false, 'bật khi mở đợt làm lại toàn bộ giao diện (team bien-che them ui-designer; xem mục Đội làm lại UI/UX 4 pha trong vai)'],
    ['frontend-developer', false, 'bật khi mở đợt làm lại toàn bộ giao diện (team bien-che them frontend-developer; xem mục Đội làm lại UI/UX 4 pha trong vai)'],
    ['evidence-collector', false, 'bật khi mở đợt làm lại toàn bộ giao diện (team bien-che them evidence-collector; xem mục Đội làm lại UI/UX 4 pha trong vai)'],
    ['accessibility-auditor', false, 'bật khi mở đợt làm lại toàn bộ giao diện (team bien-che them accessibility-auditor; xem mục Đội làm lại UI/UX 4 pha trong vai)'],
    ['ui-finish-gate-reviewer', false, 'bật khi mở đợt làm lại toàn bộ giao diện (team bien-che them ui-finish-gate-reviewer; xem mục Đội làm lại UI/UX 4 pha trong vai)'],
    ['vendor-manager', false, 'cần thuê ngoài'],
  ];
  return { vai: LOI.concat(rules.filter((r) => r[1]).map((r) => r[0])), ly_do: rules.map(([v, on, why]) => ({ vai: v, on: !!on, why })) };
}
// Vai chuyên biệt cần CHÉP vào repo: --local hoặc chưa có công ty → đủ đội (hành vi v1.32); có công ty → biên chế trừ LÕI.
function projectRoles(root, { local = false, all = roster() } = {}) {
  if (local || !companyInstalled()) return all;
  const bc = readBienChe(root) || suggest(root).vai;
  const loi = (readCompany() || {}).loi || LOI;
  return all.filter((r) => bc.includes(r) && !loi.includes(r));
}

// ── đo byte mô tả agent một phiên sẽ nạp ────────────────────────────────────────────────────────────
function descBytes(text) { const m = String(text).match(/^description:\s*(.*)$/m); return m ? Buffer.byteLength(m[1], 'utf8') : 0; }
function dirDesc(dir) {
  const out = {}; try { for (const f of fs.readdirSync(dir)) if (f.endsWith('.md')) out[f.slice(0, -3)] = descBytes(fs.readFileSync(path.join(dir, f), 'utf8')); } catch { /* */ }
  return out;
}
function tplDesc(pkgRoot = PKG_ROOT) {
  const out = {}; for (const f of fs.readdirSync(path.join(pkgRoot, 'templates')).filter((x) => x.endsWith('.agent.md.template'))) out[f.replace('.agent.md.template', '')] = descBytes(fs.readFileSync(path.join(pkgRoot, 'templates', f), 'utf8'));
  return out;
}
// truoc = cách v1.32 (đủ 26 vai + router trong repo); sau = LÕI cấp người dùng + biên chế chuyên biệt + router.
function measure(root, pkgRoot = PKG_ROOT) {
  const t = tplDesc(pkgRoot); const sum = (ks) => ks.reduce((s, k) => s + (t[k] || 0), 0);
  const all = Object.keys(t);
  const bc = readBienChe(root) || suggest(root).vai;
  const sauVai = [...new Set(LOI.concat(bc.filter((v) => t[v] !== undefined), ['context-router']))];
  const thuc = Object.assign({}, dirDesc(path.join(claudeHome(), 'agents')), dirDesc(path.join(root, '.claude', 'agents')));
  return { truoc: sum(all), nTruoc: all.length, sau: sum(sauVai), nSau: sauVai.length, khongDungAi: sum(LOI), thuc: Object.values(thuc).reduce((a, b) => a + b, 0), nThuc: Object.keys(thuc).length };
}
function bienCheCmd(root, args) {
  const [sub, vai] = args; const all = roster();
  let bc = readBienChe(root);
  if (sub === 'them' || sub === 'bo') {
    if (!vai || !all.includes(vai)) return { code: 2, out: `vai không có: ${vai || '(trống)'} — vai hợp lệ: ${all.join(', ')}` };
    if (sub === 'bo' && LOI.includes(vai) && companyInstalled()) return { code: 2, out: `${vai} là vai LÕI cài cấp người dùng — có mặt ở mọi repo; bỏ khỏi biên chế không làm nó biến mất` };
    bc = bc || suggest(root).vai;
    bc = sub === 'them' ? bc.concat(vai) : bc.filter((v) => v !== vai);
    writeBienChe(root, bc);
    const note = sub === 'them' ? `chạy \`npx ai-simple update\` để chép ${vai} vào .claude/agents` : `.claude/agents/${vai}.md (nếu có) KHÔNG bị xoá tự động — xoá tay nếu muốn phiên không nạp nó`;
    return { code: 0, out: `đã ${sub === 'them' ? 'thêm' : 'bỏ'} ${vai} — ${note}\n` + bienCheCmd(root, []).out };
  }
  if (sub) return { code: 2, out: 'dùng: ai-simple team bien-che [them|bo <vai>]' };
  const s = suggest(root); const cur = bc || s.vai; const m = measure(root);
  const L = [`── biên chế dự án ${bc ? '(.ai-simple/bien-che.json)' : '(CHƯA có file — đang là đề xuất theo dấu vết repo)'}`,
    `  Lõi (cấp người dùng, mọi repo): ${LOI.join(', ')}`,
    `  Chuyên biệt của dự án: ${cur.filter((v) => !LOI.includes(v)).join(', ') || '(không)'}`,
    `  Không trong biên chế: ${all.filter((v) => !cur.includes(v)).map((v) => { const r = s.ly_do.find((x) => x.vai === v); return r ? `${v} (thêm khi ${r.why})` : v; }).join(', ') || '(không)'}`,
    `  Mô tả agent mỗi phiên nạp: ${m.truoc} byte (${m.nTruoc} vai, kiểu v1.32) → ${m.sau} byte (${m.nSau} vai) · repo không dùng ai-simple: ${m.khongDungAi} byte (${LOI.length} vai lõi)`,
    `  Đang thấy thật trên máy này: ${m.nThuc} agent, ${m.thuc} byte mô tả`];
  if (!companyInstalled()) L.push('  Công ty CHƯA cài trên máy này → init/update chép đủ đội vào repo như v1.32. Cài: `npx ai-simple company install`.');
  return { code: 0, out: L.join('\n') };
}

// ── văn phòng tổng ──────────────────────────────────────────────────────────────────────────────────
function readJsonl(p) { const out = []; try { for (const l of fs.readFileSync(p, 'utf8').split(/\r?\n/)) { if (!l.trim()) continue; try { out.push(JSON.parse(l)); } catch { /* dòng hỏng */ } } } catch { /* không có */ } return out; }
function projectStats(name, rows, lenh, nowMs, pm = 0) {
  const tuan = new Date(nowMs - 7 * 864e5).toISOString();
  const by = new Map(); for (const r of rows) { if (!by.has(r.task)) by.set(r.task, []); by.get(r.task).push(r); }
  let chay = 0; let ket = 0; const pairs = new Map();
  for (const [task, rs] of by) {
    for (const r of rs) if ((r.result === 'dat' || r.result === 'chua-dat') && !pairs.has(task + '|' + r.agent)) pairs.set(task + '|' + r.agent, r.result);
    if (rs.some((r) => r.result === 'xong')) continue;
    const fails = {}; for (const r of rs) if (r.result === 'chua-dat') fails[r.agent] = (fails[r.agent] || 0) + 1;
    const last = rs[rs.length - 1];
    if (last.result === 'chan' || Object.values(fails).some((n) => n >= 3)) ket++; else if (last.result === 'giao') chay++;
  }
  const first = [...pairs.values()]; const dat = first.filter((v) => v === 'dat').length;
  return { name, pm, chay, ket, tuan: new Set(rows.filter((r) => String(r.at) >= tuan).map((r) => r.task)).size, datLanDau: first.length ? [dat, first.length] : null,
    lat: lenh.filter((l) => l.lat).slice(-5).map((l) => ({ ts: String(l.ts || '').slice(0, 16).replace('T', ' '), text: String(l.text || '').slice(0, 120), lat: l.lat })) };
}
function staff(projects) { // cùng vai qua mọi dự án
  const A = {};
  for (const p of projects) {
    const firsts = new Map();
    for (const r of p.rows) {
      const a = (A[r.agent] = A[r.agent] || { giao: 0, chuaDat: 0, dat: 0, tong: 0, duAn: new Set() });
      a.duAn.add(p.name);
      if (r.result === 'giao') a.giao++; if (r.result === 'chua-dat') a.chuaDat++;
      const k = r.task + '|' + r.agent;
      if ((r.result === 'dat' || r.result === 'chua-dat') && !firsts.has(k)) { firsts.set(k, 1); a.tong++; if (r.result === 'dat') a.dat++; }
    }
  }
  return Object.entries(A).filter(([n]) => n !== 'main').sort((a, b) => b[1].giao - a[1].giao || a[0].localeCompare(b[0]));
}
function findRepos(o) {
  if (o.repos) return String(o.repos).split(',').map((x) => path.resolve(x.trim())).filter(Boolean);
  const root = path.resolve(typeof o.root === 'string' ? o.root : path.join(process.cwd(), '..'));
  try { return fs.readdirSync(root).map((d) => path.join(root, d)).filter((d) => fs.existsSync(path.join(d, 'docs', 'team')) || fs.existsSync(path.join(d, '.ai-simple'))).sort(); } catch { return []; }
}
function demoProjects(nowMs) {
  const t = (h) => new Date(nowMs - h * 36e5).toISOString();
  const R = (h, task, agent, result) => ({ at: t(h), task, agent, result });
  return [
    { name: 'dự án A', rows: [R(50, 'F-012', 'ba-expert', 'giao'), R(49, 'F-012', 'ba-expert', 'dat'), R(30, 'F-012', 'frontend-dev', 'giao'), R(28, 'F-012', 'frontend-dev', 'dat'), R(27, 'F-012', 'verifier', 'dat'), R(26, 'F-012', 'main', 'xong'),
      R(5, 'F-014', 'coder', 'giao'), R(4, 'F-014', 'coder', 'chua-dat'), R(3, 'F-014', 'coder', 'chua-dat'), R(2, 'F-014', 'coder', 'chua-dat'), R(1, 'F-015', 'ui-expert', 'giao')],
      lenh: [{ ts: t(3), text: 'thôi, đổi lại dùng bóng đổ cho thẻ', lat: 'QD-002' }], pm: 2 },
    { name: 'dự án B', rows: [R(20, 'F-031', 'prototype-planner', 'giao'), R(19, 'F-031', 'prototype-planner', 'dat'), R(10, 'F-031', 'frontend-dev', 'giao'), R(9, 'F-031', 'frontend-dev', 'chua-dat'), R(6, 'F-031', 'frontend-dev', 'dat'), R(2, 'F-032', 'db-expert', 'giao')],
      lenh: [{ ts: t(8), text: 'quay lại dùng font Be Vietnam Pro', lat: 'QC-001' }] },
    { name: 'dự án C', rows: [R(100, 'F-101', 'coder', 'giao'), R(98, 'F-101', 'coder', 'dat'), R(97, 'F-101', 'verifier', 'dat'), R(96, 'F-101', 'main', 'xong'), R(4, 'F-102', 'security-expert', 'giao')], lenh: [] },
  ];
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pct = (x) => (x && x[1] ? `${x[0]}/${x[1]} (${Math.round(100 * x[0] / x[1])}%)` : '—');
function officeAllHtml(projects, nowMs, demo) {
  const stats = projects.map((p) => projectStats(p.name, p.rows, p.lenh, nowMs, p.pm || 0));
  const st = staff(projects);
  const lat = stats.flatMap((s) => s.lat.map((l) => Object.assign({ p: s.name }, l)));
  const room = (s) => `<article class="room${s.ket ? ' ket' : ''}"><h3>${esc(s.name)}</h3><dl>
<div><dt>Đang chạy</dt><dd>${s.chay}</dd></div><div><dt>Kẹt</dt><dd class="${s.ket ? 'bad' : ''}">${s.ket}</dd></div>
<div><dt>Việc tuần này</dt><dd>${s.tuan}</dd></div><div><dt>Đạt lần đầu</dt><dd>${pct(s.datLanDau)}</dd></div><div><dt>PM tự sửa</dt><dd>${s.pm} file</dd></div></dl>${s.lat.length ? `<p class="warn">${s.lat.length} lệnh có thể lật quyết định</p>` : ''}</article>`;
  return `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Văn phòng tổng</title>
<style>:root{--bg:#f6f7f9;--card:#fff;--ink:#1b1f24;--mute:#5b6470;--line:#dde1e6;--bad:#b42318;--warn:#8a5a00;--warnbg:#fff4d6;--ok:#1a7f37}
@media (prefers-color-scheme:dark){:root{--bg:#111418;--card:#1a1f25;--ink:#e8ebef;--mute:#9aa4b0;--line:#2c333b;--bad:#ff8a80;--warn:#ffd27a;--warnbg:#3a2f12;--ok:#6fd38a}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}
main{max-width:1200px;margin:0 auto;padding:24px 16px}h1{font-size:22px;font-weight:600;margin:0 0 4px}h2{font-size:16px;font-weight:600;margin:28px 0 10px}
.sub{color:var(--mute);margin:0}.rooms{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px}
.room{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:14px}.room.ket{border-color:var(--bad)}.room h3{margin:0 0 8px;font-size:16px;font-weight:600}
dl{display:grid;grid-template-columns:1fr 1fr;gap:6px 12px;margin:0}dt{color:var(--mute);font-size:13px}dd{margin:0;font-size:18px;font-variant-numeric:tabular-nums}.bad{color:var(--bad)}
.warn{margin:10px 0 0;padding:6px 8px;border-radius:6px;background:var(--warnbg);color:var(--warn);font-size:13px}
.tbl{overflow-x:auto;background:var(--card);border:1px solid var(--line);border-radius:10px}table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums}
th,td{padding:8px 12px;text-align:left;border-bottom:1px solid var(--line);white-space:nowrap}th{color:var(--mute);font-weight:500;font-size:13px}tr:last-child td{border-bottom:0}
ul.lat{list-style:none;padding:0;margin:0}ul.lat li{background:var(--card);border:1px solid var(--line);border-left:3px solid var(--warn);border-radius:8px;padding:8px 12px;margin-bottom:8px}
.badge{display:inline-block;padding:1px 8px;border-radius:99px;background:var(--warnbg);color:var(--warn);font-size:12px;margin-left:6px}</style></head><body><main>
<h1>Văn phòng tổng${demo ? '<span class="badge">Demo · dữ liệu giả lập</span>' : ''}</h1><p class="sub">${projects.length} dự án · ${st.length} vai đã làm việc · chỉ đọc sổ docs/team của từng repo</p>
<h2>Phòng dự án</h2><section class="rooms">${stats.map(room).join('') || '<p class="sub">Không tìm thấy repo nào có docs/team — dùng --repos hoặc --root.</p>'}</section>
<h2>Nhân viên toàn công ty</h2><div class="tbl"><table><thead><tr><th>Vai</th><th>Lượt giao</th><th>Đạt lần đầu</th><th>Chưa đạt</th><th>Dự án</th></tr></thead><tbody>
${st.map(([n, a]) => `<tr><td>${esc(n)}</td><td>${a.giao}</td><td>${pct([a.dat, a.tong])}</td><td class="${a.chuaDat >= 3 ? 'bad' : ''}">${a.chuaDat}</td><td>${esc([...a.duAn].join(', '))}</td></tr>`).join('') || '<tr><td colspan="5">Chưa có lượt giao nào.</td></tr>'}</tbody></table></div>
<h2>Cảnh báo lật quyết định</h2>${lat.length ? `<ul class="lat">${lat.map((l) => `<li><b>${esc(l.p)}</b> · ${esc(l.ts)} · có thể ngược <b>${esc(l.lat)}</b>: “${esc(l.text)}”</li>`).join('')}</ul>` : '<p class="sub">Không có lệnh nào ngược quyết định đã chốt.</p>'}
</main></body></html>`;
}
function officeAll(o, nowMs = Date.now()) {
  let projects;
  if (o.demo) projects = demoProjects(nowMs);
  else {
    const team = require(path.join(__dirname, 'team.js'));
    projects = findRepos(o).map((d) => ({ name: path.basename(d), rows: team.readRows(d), pm: new Set(team.pmEdits(d).filter((r) => !r.trong_luot_giao).map((r) => r.file)).size, lenh: readJsonl(path.join(d, 'docs', 'team', 'lenh.jsonl')) }));
  }
  return { html: officeAllHtml(projects, nowMs, !!o.demo), n: projects.length };
}

// ── CLI ───────────────────────────────────────────────────────────────────────────────────────────
function parse(argv) { const o = { _: [] }; for (let i = 0; i < argv.length; i++) { const a = argv[i]; if (a === '-o') { o.o = argv[++i]; continue; } if (a.startsWith('--')) { const k = a.slice(2); const v = argv[i + 1]; if (v === undefined || v.startsWith('-')) o[k] = true; else { o[k] = v; i++; } } else o._.push(a); } return o; }
function main(argv) {
  if (argv.includes('--self-test')) return process.exit(selfTest());
  const o = parse(argv); const cmd = o._[0];
  if (cmd === 'install') return process.exit(install({ dryRun: !!o['dry-run'] }).code);
  if (cmd === 'status') {
    const c = readCompany();
    console.log(c ? `công ty: v${c.version} (cài ${String(c.cai_luc).slice(0, 10)}) · lõi ở ${path.join(claudeHome(), 'agents')} · kho ${userHome()}` : 'công ty CHƯA cài trên máy này — `npx ai-simple company install`');
    return process.exit(0);
  }
  if (cmd === 'office') {
    const r = officeAll(o); const out = typeof o.o === 'string' ? o.o : path.join(os.tmpdir(), 'ai-simple-office-all.html');
    fs.writeFileSync(out, r.html); console.log(`văn phòng tổng: ${r.n} dự án → ${out}`); return process.exit(0);
  }
  console.log('dùng: ai-simple company <install [--dry-run]|status> · ai-simple office --all [--repos a,b|--root dir] [--demo] [-o file]'); process.exit(2);
}

function selfTest() {
  let fail = 0; const ok = (n, c) => { console.log(`${c ? 'PASS' : 'FAIL'}: ${n}`); if (!c) fail++; };
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'company-'));
  const env0 = { c: process.env.AI_SIMPLE_CLAUDE_HOME, u: process.env.AI_SIMPLE_USER_HOME };
  process.env.AI_SIMPLE_CLAUDE_HOME = path.join(tmp, 'home', '.claude'); process.env.AI_SIMPLE_USER_HOME = path.join(tmp, 'home', '.ai-simple-user');
  try {
    { const r0 = fs.mkdtempSync(path.join(tmp, 'kc-'));
      ok('khối chung: repo không khai → không WARN (chống-oan)', khoiChungCheck(r0).length === 0);
      fs.mkdirSync(path.join(r0, '.ai-simple')); fs.writeFileSync(path.join(r0, '.ai-simple', 'khoi-chung.json'), JSON.stringify({ billing: '1.2.0', auth: '2.0.0' }));
      fs.mkdirSync(userHome(), { recursive: true }); fs.writeFileSync(path.join(userHome(), 'khoi-chung.json'), JSON.stringify({ billing: '2.1.0', auth: '2.0.0' }));
      const w = khoiChungCheck(r0);
      ok('khối chung: billing tụt (khác bản chính) → WARN; auth bằng → im', w.length === 1 && /billing: repo dùng v1\.2\.0, công ty đã có v2\.1\.0 \(KHÁC/.test(w[0]));
      fs.writeFileSync(path.join(userHome(), 'khoi-chung.json'), JSON.stringify({ billing: '1.1.0', auth: '2.0.0' }));
      ok('khối chung: repo mới hơn công ty → không WARN', khoiChungCheck(r0).length === 0);
      fs.rmSync(path.join(tmp, 'home'), { recursive: true, force: true }); }
    const all = roster();
    const dry = install({ dryRun: true, log: () => {} });
    ok('--dry-run không ghi gì', dry.res.every((x) => x.state === 'NEW') && !fs.existsSync(path.join(tmp, 'home')));
    install({ log: () => {} });
    const lo = fs.readdirSync(path.join(claudeHome(), 'agents')).map((f) => f.slice(0, -3)).sort();
    ok(`lõi ${LOI.length} vai vào ~/.claude/agents, chuyên biệt ${all.length - LOI.length} vào kho công ty, /giao vào commands`, JSON.stringify(lo) === JSON.stringify([...LOI].sort())
      && fs.readdirSync(path.join(userHome(), 'agents')).length === all.length - LOI.length && fs.existsSync(path.join(claudeHome(), 'commands', 'giao.md')));
    ok('kho người dùng có agent-memory, logic, quyet-dinh-cong-ty.md, cong-ty.json', ['agent-memory', 'logic', 'quyet-dinh-cong-ty.md', 'cong-ty.json'].every((x) => fs.existsSync(path.join(userHome(), x))) && companyInstalled());
    const coder = path.join(claudeHome(), 'agents', 'coder.md');
    fs.appendFileSync(coder, '\n- Riêng tôi: luôn viết test trước.\n');
    const r2 = install({ log: () => {} });
    ok('cài lại: file người dùng đã sửa → GIỮ + ghi .new; file chưa sửa → SAME', r2.res.find((x) => x.dest === coder).state === 'HELD' && /Riêng tôi/.test(fs.readFileSync(coder, 'utf8')) && fs.existsSync(coder + '.new')
      && r2.res.filter((x) => x.dest !== coder).every((x) => x.state === 'SAME'));
    const cmd = path.join(claudeHome(), 'CLAUDE.md');
    fs.writeFileSync(cmd, '# Của tôi\n- Trả lời tiếng Việt.\n\n' + BLOCK_START + '\ncũ\n' + BLOCK_END + '\n\n- Dòng cuối của tôi.\n');
    install({ log: () => {} });
    const cmt = fs.readFileSync(cmd, 'utf8');
    ok('~/.claude/CLAUDE.md: chỉ thay trong khối, giữ nội dung người dùng; khối ≤ 1500 byte', /Trả lời tiếng Việt/.test(cmt) && /Dòng cuối của tôi/.test(cmt) && !/\ncũ\n/.test(cmt) && /anh là PM/.test(cmt) && cmt.split(BLOCK_START).length === 2 && Buffer.byteLength(companyBlock()) <= 1500);
    ok('khối định tuyến: chèn vào file trống / file không có khối', mergeBlock('', 'B') === 'B\n' && mergeBlock('x', 'B') === 'x\n\nB\n');
    // biên chế
    const repo = path.join(tmp, 'repo'); fs.mkdirSync(path.join(repo, 'supabase', 'migrations'), { recursive: true }); fs.writeFileSync(path.join(repo, 'package.json'), '{}');
    const s = suggest(repo).vai;
    ok('đề xuất: có migration → db-expert; không native → không mobile-dev; không video → không video-producer/mkt-video; không hộp thư → không cskh', s.includes('db-expert') && !s.includes('mobile-dev') && !s.includes('video-producer') && !s.includes('mkt-video') && !s.includes('cskh'));
    ok('projectRoles có công ty: chỉ vai chuyên biệt trong biên chế, KHÔNG có vai lõi', (() => { const p = projectRoles(repo); return p.includes('db-expert') && !p.some((r) => LOI.includes(r)) && !p.includes('mobile-dev'); })());
    ok('projectRoles --local: đủ đội như v1.32', projectRoles(repo, { local: true }).length === all.length);
    ok('team bien-che them mobile-dev → ghi file; bo coder (lõi) bị từ chối', bienCheCmd(repo, ['them', 'mobile-dev']).code === 0 && readBienChe(repo).includes('mobile-dev') && bienCheCmd(repo, ['bo', 'coder']).code === 2);
    { const f = bcPath(repo); const j = JSON.parse(fs.readFileSync(f, 'utf8')); j.tran = { coder: { luot_ngay: 3 } }; fs.writeFileSync(f, JSON.stringify(j)); bienCheCmd(repo, ['them', 'devops']); const k = JSON.parse(fs.readFileSync(f, 'utf8')); ok('team bien-che them GIỮ khoá tran (hồi quy: từng ghi đè mất trần theo vai)', k.tran && k.tran.coder.luot_ngay === 3 && k.vai.includes('devops')); }
    { const f = bcPath(repo); const j = JSON.parse(fs.readFileSync(f, 'utf8')); j.khach = 'khach-a'; fs.writeFileSync(f, JSON.stringify(j)); bienCheCmd(repo, ['them', 'qa']); bienCheCmd(repo, ['bo', 'devops']); const k = JSON.parse(fs.readFileSync(f, 'utf8')); ok('team bien-che them/bo GIỮ khoá khach và tran (v1.38, ADR 0025 S1)', k.khach === 'khach-a' && k.tran && k.tran.coder.luot_ngay === 3 && !k.vai.includes('devops')); }
    ok('team bien-che vai lạ → exit 2', bienCheCmd(repo, ['them', 'ke-toan']).code === 2);
    const m = measure(repo);
    ok(`đo byte mô tả: sau (${m.sau}) < trước (${m.truoc}); repo không dùng ai-simple chỉ gánh lõi (${m.khongDungAi})`, m.sau < m.truoc && m.khongDungAi < m.sau && /byte/.test(bienCheCmd(repo, []).out));
    fs.rmSync(path.join(userHome(), 'cong-ty.json'));
    ok('CHỐNG OAN: chưa có công ty → projectRoles đủ đội (project v1.32 không mất vai)', projectRoles(repo).length === all.length);
    // văn phòng tổng: 2 repo giả
    const mk = (n, rows, lenh) => { const d = path.join(tmp, 'repos', n, 'docs', 'team'); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, 'runs.jsonl'), rows.map((r) => JSON.stringify(r)).join('\n') + '\n'); if (lenh) fs.writeFileSync(path.join(d, 'lenh.jsonl'), JSON.stringify(lenh) + '\n'); };
    const now = Date.parse('2026-12-05T12:00:00Z');
    mk('du-an-a', [{ at: '2026-12-04T01:00:00Z', task: 'F-001', agent: 'coder', result: 'giao' }, { at: '2026-12-04T02:00:00Z', task: 'F-001', agent: 'coder', result: 'dat' }, { ts: '2026-12-05T01:00:00Z', kind: 'bat-dau', vai: 'qa', tinh_nang: 'F-002', phien: 'x' }], { ts: '2026-12-05T02:00:00Z', text: 'thôi đổi lại màu nút', lat: 'QD-001' });
    mk('du-an-b', [{ at: '2026-12-03T01:00:00Z', task: 'F-009', agent: 'coder', result: 'giao' }, ...[1, 2, 3].map((i) => ({ at: `2026-12-03T0${i + 1}:00:00Z`, task: 'F-009', agent: 'coder', result: 'chua-dat' }))]);
    const before = fs.readFileSync(path.join(tmp, 'repos', 'du-an-a', 'docs', 'team', 'runs.jsonl'), 'utf8');
    const h = officeAll({ root: path.join(tmp, 'repos') }, now).html;
    ok('office --all: mỗi dự án một phòng (du-an-a, du-an-b)', /<h3>du-an-a<\/h3>/.test(h) && /<h3>du-an-b<\/h3>/.test(h));
    ok('office --all: coder gộp qua 2 dự án (2 lượt giao, đạt lần đầu 1/2)', /<td>coder<\/td><td>2<\/td><td>1\/2 \(50%\)<\/td>/.test(h) && /du-an-a, du-an-b/.test(h));
    ok('office --all: du-an-b kẹt (coder chưa đạt 3 lần), du-an-a đang chạy 1 (qa)', /room ket"><h3>du-an-b/.test(h) && /<h3>du-an-a<\/h3><dl>\n<div><dt>Đang chạy<\/dt><dd>1<\/dd>/.test(h));
    ok('office --all: cảnh báo lật QD-001 từ lenh.jsonl', /du-an-a<\/b>.*QD-001/.test(h));
    ok('office --all CHỈ ĐỌC: sổ không đổi', fs.readFileSync(path.join(tmp, 'repos', 'du-an-a', 'docs', 'team', 'runs.jsonl'), 'utf8') === before);
    ok('office --all --repos a,b chọn đúng repo; repo không có sổ không làm sập', officeAll({ repos: [path.join(tmp, 'repos', 'du-an-a'), path.join(tmp, 'khong-co')].join(',') }, now).n === 2);
    ok('office --all --demo: 3 phòng, nhãn demo', (() => { const d = officeAll({ demo: true }, now); return d.n === 3 && /Demo · dữ liệu giả lập/.test(d.html); })());
  } finally {
    for (const [k, v] of [['AI_SIMPLE_CLAUDE_HOME', env0.c], ['AI_SIMPLE_USER_HOME', env0.u]]) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  console.log(fail ? `company self-test: ${fail} FAIL` : 'company self-test: ALL PASS');
  return fail ? 1 : 0;
}

// v1.34 — KHỐI DÙNG CHUNG nhiều app: công ty ghi phiên bản mới nhất, repo ghi bản đang dùng; tụt → WARN.
// Không có file nào → không nói gì (chống-oan: repo không dùng khối chung).
function readJson(p) { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return null; } }
function cmpVer(a, b) { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d; } return 0; }
function khoiChungCheck(root) {
  const repo = readJson(path.join(root, '.ai-simple', 'khoi-chung.json')); if (!repo || typeof repo !== 'object') return [];
  const ct = readJson(path.join(userHome(), 'khoi-chung.json')) || {};
  const out = [];
  for (const [k, v] of Object.entries(repo)) {
    if (typeof v !== 'string') continue;
    if (!ct[k]) { out.push(`${k}: repo khai v${v} nhưng công ty chưa ghi bản mới nhất (~/.ai-simple-user/khoi-chung.json)`); continue; }
    const c = cmpVer(v, ct[k]);
    if (c < 0) out.push(`${k}: repo dùng v${v}, công ty đã có v${ct[k]}${String(v).split('.')[0] !== String(ct[k]).split('.')[0] ? ' (KHÁC phiên bản chính — xem hợp đồng)' : ''}`);
  }
  return out;
}
module.exports = { LOI, khoiChungCheck, cmpVer, roster, install, readCompany, companyInstalled, readBienChe, writeBienChe, suggest, projectRoles, measure, bienCheCmd, officeAll, descBytes, main };
if (require.main === module) main(process.argv.slice(2));
