#!/usr/bin/env node
/**
 * team — sổ điều phối của đội hình agent: tiến độ từng việc + KPI từng vai (v1.29.0).
 *
 * Vì sao tồn tại: agent chính là người điều phối, nhưng trước bản này nó không có sổ. Không ai trả
 * lời được "việc X đang ở trạm nào", "vai nào hay phải làm lại", "vai nào không bao giờ được gọi".
 * Số duy nhất trước đây là số lần user sửa từng vai (agent-memory-verify.sh --stats).
 *
 * Sổ là file JSONL trong repo (docs/team/runs.jsonl) — nằm trong git để mọi máy, mọi tài khoản,
 * mọi phiên cloud thấy cùng một sổ. Chỉ thêm dòng, không sửa dòng cũ. Zero-dependency.
 *
 * Dùng (agent chính gọi, mỗi lần giao việc và mỗi lần nhận kết quả):
 *   ai-simple team log --task <mã> --agent <vai> --result giao|dat|chua-dat|chan [--note "..."]
 *   ai-simple team done --task <mã>          đóng việc (user đã duyệt)
 *   ai-simple team status                    bảng tiến độ các việc đang mở
 *   ai-simple team kpi [--since YYYY-MM-DD]  bảng KPI từng vai
 *   ai-simple team check [--strict]          cổng quy trình (WARN; --strict mới exit 1)
 *   ai-simple team chot "<điều>" [--tinh-nang NNN] [--thay QD-xxx]   sổ quyết định docs/team/quyet-dinh.md
 *   ai-simple team quyet-dinh [--tinh-nang NNN]                     QD còn hiệu lực
 *   node lib/team.js hook prompt             UserPromptSubmit: ghi docs/team/lenh.jsonl + nhắc khi lệnh có thể lật QD
 *   ai-simple team office | report           văn phòng trực quan (lib/office.js)
 *   node lib/team.js hook <pre|post>         Claude Code hook (PreToolUse/PostToolUse matcher "Task|Agent")
 *   node lib/team.js --self-test
 *
 * v1.31.0 — log TỰ ĐỘNG: hook ghi dòng {ts, kind:"bat-dau"|"xong", vai, viec, phien, ms, ket_qua?, tinh_nang?}.
 * Dòng cũ {at, task, agent, result} vẫn đọc được — mọi báo cáo đi qua norm(). File này được `init`/`update`
 * chép NGUYÊN VẸN vào .claude/hooks/ai-simple-team.js của project (không phụ thuộc CLI nằm ở đâu trên máy),
 * nên chỉ được require module lõi của Node; lib/feature.js chỉ nạp lười trong `check`.
 *
 * Luật 3 vòng (ý tưởng AG-orchestrator, viết lại): một vai nhận "chua-dat" lần thứ ba cho cùng một
 * việc thì `status` gắn cờ BÁO USER — agent chính dừng giao lại, đưa cho user quyết.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const RESULTS = ['giao', 'dat', 'chua-dat', 'chan'];
const MAX_REWORK = 3;

function ledgerPath(root) { return path.join(root, 'docs', 'team', 'runs.jsonl'); }
function eventsPath(root) { return path.join(root, 'docs', 'learning', 'events.jsonl'); }

function readLedger(root) {
  const p = ledgerPath(root);
  if (!fs.existsSync(p)) return [];
  const rows = [];
  for (const line of fs.readFileSync(p, 'utf8').split(/\r?\n/)) {
    if (!line.trim()) continue;
    try { rows.push(JSON.parse(line)); } catch { /* dòng hỏng (sửa tay) — bỏ qua, không làm sập báo cáo */ }
  }
  return rows;
}

// Vai hợp lệ = file agent đã cài, hoặc bên thuê ngoài "outsource:<bên>", hoặc "main" (agent chính tự làm).
function knownAgents(root) {
  const dir = path.join(root, '.claude', 'agents');
  const set = new Set(['main']);
  if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir)) if (f.endsWith('.md')) set.add(f.slice(0, -3));
  return set;
}

// Một dạng chung cho cả dòng ghi tay (cũ) lẫn dòng hook (mới). result 'tra' = vai trả kết quả mà không rõ đạt/chưa.
function norm(r) {
  if (r && r.kind) {
    const feature = /^F-\d{3}$/.test(r.tinh_nang || '') ? r.tinh_nang : '';
    const task = feature || (r.phien ? 'phien-' + String(r.phien).slice(0, 8) : 'khong-ro');
    const result = r.kind === 'bat-dau' ? 'giao' : (['dat', 'chua-dat', 'chan'].includes(r.ket_qua) ? r.ket_qua : 'tra');
    return { at: r.ts, task, agent: r.vai || 'khong-ro', result, note: r.viec || '', ms: r.ms, feature, auto: true };
  }
  return Object.assign({}, r, { feature: /^F-\d{3}$/.test((r && r.task) || '') ? r.task : '' });
}
function readRows(root) { return readLedger(root).map(norm); }

function append(root, row) {
  const p = ledgerPath(root);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.appendFileSync(p, JSON.stringify(row) + '\n');
}

function cmdLog(root, o, now) {
  if (!o.task || !o.agent || !o.result) return { code: 2, out: 'thiếu --task / --agent / --result' };
  if (!RESULTS.includes(o.result)) return { code: 2, out: `--result phải là một trong: ${RESULTS.join(' | ')}` };
  if (!/^[A-Za-z0-9._-]{1,60}$/.test(o.task)) return { code: 2, out: '--task chỉ gồm chữ, số, dấu . _ - (tối đa 60 ký tự)' };
  const known = knownAgents(root);
  if (!known.has(o.agent) && !/^outsource:[A-Za-z0-9._-]+$/.test(o.agent)) {
    return { code: 2, out: `không có vai "${o.agent}" trong .claude/agents — vai hợp lệ: ${[...known].sort().join(', ')}, hoặc outsource:<bên>` };
  }
  const row = { at: now, task: o.task, agent: o.agent, result: o.result };
  if (o.note) row.note = String(o.note).replace(/[\r\n]+/g, ' ').slice(0, 300);
  append(root, row);
  const fails = readRows(root).filter((r) => r.task === o.task && r.agent === o.agent && r.result === 'chua-dat').length;
  const warn = o.result === 'chua-dat' && fails >= MAX_REWORK ? `\n  BÁO USER: ${o.agent} chưa đạt ${fails} lần ở việc ${o.task} — dừng giao lại, đưa user quyết` : '';
  return { code: 0, out: `đã ghi: ${o.task} · ${o.agent} · ${o.result}${warn}` };
}

function cmdDone(root, o, now) {
  if (!o.task) return { code: 2, out: 'thiếu --task' };
  if (!readRows(root).some((r) => r.task === o.task)) return { code: 2, out: `chưa có việc "${o.task}" trong sổ` };
  append(root, { at: now, task: o.task, agent: 'main', result: 'xong' });
  return { code: 0, out: `đã đóng việc ${o.task}` };
}

function tasks(rows) {
  const by = new Map();
  for (const r of rows) { if (!by.has(r.task)) by.set(r.task, []); by.get(r.task).push(r); }
  return by;
}

function status(root) {
  const by = tasks(readRows(root));
  const L = ['── team status (việc đang mở)'];
  let open = 0;
  for (const [task, rs] of by) {
    if (rs.some((r) => r.result === 'xong')) continue;
    open++;
    const last = rs[rs.length - 1];
    const fails = {};
    for (const r of rs) if (r.result === 'chua-dat') fails[r.agent] = (fails[r.agent] || 0) + 1;
    const stuck = Object.entries(fails).filter(([, n]) => n >= MAX_REWORK).map(([a, n]) => `${a} ×${n}`);
    const path_ = [...new Set(rs.filter((r) => r.result === 'dat').map((r) => r.agent))].join(' → ') || '—';
    const state = { giao: 'đang làm', dat: 'vừa đạt, chờ giao trạm kế', 'chua-dat': 'chưa đạt, chờ làm lại', chan: 'BỊ CHẶN', tra: 'vừa trả kết quả' }[last.result];
    L.push(`  ${task}: trạm hiện tại ${last.agent} (${state}) · đã qua: ${path_} · bắt đầu ${String(rs[0].at).slice(0, 10)}`
      + (stuck.length ? ` · BÁO USER: ${stuck.join(', ')} chưa đạt ≥ ${MAX_REWORK} lần` : '')
      + (last.result === 'chan' && last.note ? ` · lý do: ${last.note}` : ''));
  }
  if (!open) L.push('  (không có việc nào đang mở)');
  return L.join('\n');
}

function kpi(root, since) {
  const rows = readRows(root).filter((r) => !since || String(r.at) >= since);
  const A = {};
  const get = (a) => (A[a] = A[a] || { giao: 0, dat: 0, chuaDat: 0, chan: 0, pairs: new Map(), userSua: 0, ms: 0, nms: 0 });
  for (const r of rows) {
    if (r.result === 'xong') continue;
    const a = get(r.agent);
    if (typeof r.ms === 'number' && r.ms >= 0) { a.ms += r.ms; a.nms++; }
    if (r.result === 'giao') a.giao++;
    else if (r.result === 'dat') a.dat++;
    else if (r.result === 'chua-dat') a.chuaDat++;
    else if (r.result === 'chan') a.chan++;
    // kết quả ĐẦU TIÊN (đạt / chưa đạt) của vai ở mỗi việc → tỉ lệ đạt lần đầu
    if ((r.result === 'dat' || r.result === 'chua-dat') && !a.pairs.has(r.task)) a.pairs.set(r.task, r.result);
  }
  // số lần user sửa từng vai — đọc từ sổ /learn (cùng nguồn với agent-memory-verify.sh --stats)
  const ep = eventsPath(root);
  if (fs.existsSync(ep)) {
    for (const line of fs.readFileSync(ep, 'utf8').split(/\r?\n/)) {
      if (!line.trim()) continue;
      let e; try { e = JSON.parse(line); } catch { continue; }
      if (!e.agent || e.agent === '-') continue;
      if (since && String(e.at || '') < since) continue;
      get(e.agent).userSua++;
    }
  }
  const L = [`── team kpi${since ? ' (từ ' + since + ')' : ''}`,
    '  | Vai | Lượt giao | Đạt lần đầu | Chưa đạt | Bị chặn | User sửa | TB phút |', '  |---|---|---|---|---|---|---|'];
  const names = Object.keys(A).sort();
  for (const n of names) {
    const a = A[n]; const total = a.pairs.size; const first = [...a.pairs.values()].filter((v) => v === 'dat').length;
    L.push(`  | ${n} | ${a.giao} | ${total ? `${first}/${total} (${Math.round(100 * first / total)}%)` : '—'} | ${a.chuaDat} | ${a.chan} | ${a.userSua} | ${a.nms ? (a.ms / a.nms / 60000).toFixed(1) : '—'} |`);
  }
  if (!names.length) L.push('  (sổ chưa có dòng nào)');
  const idle = [...knownAgents(root)].filter((n) => n !== 'main' && !A[n]).sort();
  if (names.length && idle.length) L.push(`  Vai chưa được gọi lần nào trong kỳ: ${idle.join(', ')}`);
  L.push('  Đọc số: "đạt lần đầu" thấp + "user sửa" cao ở một vai → soát bộ nhớ và skill của vai đó (vòng tối ưu 3, do architect làm).');
  return L.join('\n');
}

// ── v1.31.0 — LOG TỰ ĐỘNG qua hook Claude Code ─────────────────────────────────────────────────────────
// Hook KHÔNG BAO GIỜ được làm hỏng phiên: mọi lỗi nuốt (ghi stderr), luôn exit 0, không mạng, chỉ đọc đuôi sổ.
const TAIL_BYTES = 256 * 1024;
function readTail(root) {
  const p = ledgerPath(root);
  if (!fs.existsSync(p)) return [];
  const size = fs.statSync(p).size; const start = Math.max(0, size - TAIL_BYTES);
  const fd = fs.openSync(p, 'r'); const buf = Buffer.alloc(size - start);
  try { fs.readSync(fd, buf, 0, buf.length, start); } finally { fs.closeSync(fd); }
  const lines = buf.toString('utf8').split(/\r?\n/); if (start > 0) lines.shift(); // dòng đầu có thể bị cắt giữa
  const out = []; for (const l of lines) { if (!l.trim()) continue; try { out.push(JSON.parse(l)); } catch { /* dòng hỏng */ } }
  return out;
}
function responseText(resp) {
  if (resp == null) return '';
  if (typeof resp === 'string') return resp;
  if (Array.isArray(resp)) return resp.map(responseText).join('\n');
  if (typeof resp === 'object') {
    if (typeof resp.text === 'string') return resp.text;
    if (resp.content !== undefined) return responseText(resp.content);
    if (typeof resp.result === 'string') return resp.result;
    try { return JSON.stringify(resp); } catch { return ''; }
  }
  return String(resp);
}
// Kết quả chỉ ghi khi phản hồi NÓI RÕ; không rõ thì để trống (đoán sai làm méo KPI hơn là thiếu số).
function verdictOf(text) {
  const t = String(text).slice(0, 200000);
  if (/Kết luận:\s*\**\s*CHƯA ĐẠT/i.test(t)) return 'chua-dat';
  if (/Kết luận:\s*\**\s*ĐẠT/i.test(t)) return 'dat';
  if (/(^|[^\p{L}])(BLOCK|BLOCKED|BỊ CHẶN)([^\p{L}]|$)/u.test(t)) return 'chan';
  return '';
}
function featureOf(text) {
  const t = String(text || '');
  const m = t.match(/docs[\\/]features[\\/](\d{3})-/) || t.match(/(?:^|[^A-Za-z0-9])F-(\d{3})(?![0-9])/);
  return m ? `F-${m[1]}` : '';
}
function hookEvent(root, phase, data, nowMs) {
  const ti = (data && data.tool_input) || {};
  const vai = String(ti.subagent_type || ti.agent_type || 'general-purpose').slice(0, 60);
  const viec = String(ti.description || '').replace(/[\r\n]+/g, ' ').slice(0, 120); // KHÔNG ghi prompt — có thể chứa bí mật
  const phien = String((data && data.session_id) || '').slice(0, 64);
  const goi = String((data && data.tool_use_id) || '').slice(0, 80);
  const tinh = featureOf(ti.description) || featureOf(ti.prompt);
  const row = { ts: new Date(nowMs).toISOString(), kind: phase === 'pre' ? 'bat-dau' : 'xong', vai, viec, phien };
  if (goi) row.goi = goi;
  if (phase === 'post') {
    const open = readTail(root).filter((r) => r.kind === 'bat-dau' && (goi ? r.goi === goi : r.phien === phien && r.vai === vai && r.viec === viec));
    const start = open[open.length - 1];
    if (start) { const t0 = Date.parse(start.ts); if (!isNaN(t0)) row.ms = Math.max(0, nowMs - t0); }
    const v = verdictOf(responseText(data && data.tool_response));
    if (v) row.ket_qua = v;
    if (!tinh && start && start.tinh_nang) row.tinh_nang = start.tinh_nang;
  }
  if (tinh) row.tinh_nang = tinh;
  append(root, row);
  return row;
}
function runHook(phase, input, env) {
  try {
    if (phase !== 'pre' && phase !== 'post' && phase !== 'prompt') return null; // SubagentStop / pha lạ: bỏ qua êm
    if (!input || !input.trim()) return null;
    const data = JSON.parse(input);
    if (phase === 'prompt') return promptEvent((env && env.CLAUDE_PROJECT_DIR) || data.cwd || process.cwd(), data, Date.now());
    const tn = data.tool_name;
    if (tn && tn !== 'Task' && tn !== 'Agent') return null;
    const root = (env && env.CLAUDE_PROJECT_DIR) || data.cwd || process.cwd();
    return hookEvent(root, phase, data, Date.now());
  } catch (e) { try { process.stderr.write(`ai-simple team hook: bỏ qua (${e && e.message})\n`); } catch { /* */ } return null; }
}

// ── Ghép khối hooks vào .claude/settings.json của project (giữ hook có sẵn, không trùng, file hỏng thì không đụng)
const HOOK_SCRIPT = '.claude/hooks/ai-simple-team.js';
const hookCmd = (phase) => `node "$CLAUDE_PROJECT_DIR/${HOOK_SCRIPT}" hook ${phase}`;
const HOOK_EVENTS = { PreToolUse: 'pre', PostToolUse: 'post', UserPromptSubmit: 'prompt' };
function mergeSettingsText(text) {
  let s = {};
  if (text && text.trim()) {
    try { s = JSON.parse(text); } catch (e) { return { state: 'broken', note: `settings.json không phải JSON hợp lệ (${e.message}) — không đụng` }; }
    if (!s || typeof s !== 'object' || Array.isArray(s)) return { state: 'broken', note: 'settings.json không phải object — không đụng' };
  }
  if (s.hooks !== undefined && (typeof s.hooks !== 'object' || Array.isArray(s.hooks) || s.hooks === null)) return { state: 'broken', note: '"hooks" không phải object — không đụng' };
  s.hooks = s.hooks || {};
  let added = 0;
  for (const [ev, phase] of Object.entries(HOOK_EVENTS)) {
    if (s.hooks[ev] !== undefined && !Array.isArray(s.hooks[ev])) return { state: 'broken', note: `hooks.${ev} không phải mảng — không đụng` };
    const arr = s.hooks[ev] = s.hooks[ev] || [];
    const has = arr.some((e) => e && Array.isArray(e.hooks) && e.hooks.some((h) => h && typeof h.command === 'string' && h.command.includes('ai-simple-team.js') && h.command.includes(`hook ${phase}`)));
    if (!has) { arr.push(Object.assign(phase === 'prompt' ? {} : { matcher: 'Task|Agent' }, { hooks: [{ type: 'command', command: hookCmd(phase), timeout: 10 }] })); added++; }
  }
  return { state: added ? 'added' : 'present', text: JSON.stringify(s, null, 2) + '\n', note: added ? `ghép ${added} hook log đội` : 'đã có hook log đội' };
}
function installTeamHook(root, srcFile) {
  const out = [];
  try {
    const dst = path.join(root, HOOK_SCRIPT);
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.writeFileSync(dst, fs.readFileSync(srcFile, 'utf8'));
    out.push({ status: 'OK', msg: `${HOOK_SCRIPT} (bản chép lib/team.js — hook log đội)` });
    const sp = path.join(root, '.claude', 'settings.json');
    const r = mergeSettingsText(fs.existsSync(sp) ? fs.readFileSync(sp, 'utf8') : '');
    if (r.state === 'broken') out.push({ status: 'WARN', msg: `.claude/settings.json: ${r.note}; tự thêm PreToolUse/PostToolUse matcher "Task|Agent" → ${hookCmd('pre')} | ${hookCmd('post')}` });
    else { if (r.state === 'added') fs.writeFileSync(sp, r.text); out.push({ status: 'OK', msg: `.claude/settings.json: ${r.note}` }); }
  } catch (e) { out.push({ status: 'WARN', msg: `không cài được hook log đội: ${e.message}` }); }
  return out;
}
function teamHookHealth(root) {
  const sp = path.join(root, '.claude', 'settings.json');
  if (!fs.existsSync(path.join(root, HOOK_SCRIPT))) return { status: 'WARN', note: `thiếu ${HOOK_SCRIPT} — chạy \`ai-simple update\`` };
  if (!fs.existsSync(sp)) return { status: 'WARN', note: 'chưa có .claude/settings.json — chạy `ai-simple update`' };
  const r = mergeSettingsText(fs.readFileSync(sp, 'utf8'));
  if (r.state === 'broken') return { status: 'WARN', note: r.note };
  return r.state === 'present' ? { status: 'PASS', note: '' } : { status: 'WARN', note: 'settings.json chưa đủ hook PreToolUse/PostToolUse "Task|Agent" + UserPromptSubmit — chạy `ai-simple update`' };
}

// ── v1.31.0 — CỔNG QUY TRÌNH (WARN mặc định; --strict mới exit 1). Chỉ soi việc GẮN tính năng (F-NNN):
// sửa nhỏ không hồ sơ thì không có luật dây chuyền nào để vi phạm (chống-oan).
const UI_BUILDERS = ['frontend-dev', 'mobile-dev'];
function check(root) {
  const rows = readRows(root);
  let feats = [];
  try { feats = require(path.join(__dirname, 'feature.js')).status(root).rows || []; } catch { /* không có feature.js (bản chép hook) → bỏ các luật cần hồ sơ */ }
  const fById = new Map(feats.map((f) => [f.task, f]));
  const warns = [];
  const byTask = tasks(rows);
  for (const [task, rs] of byTask) {
    const f = fById.get(task);
    if (f) {
      for (const who of UI_BUILDERS) if (rs.some((r) => r.agent === who && r.result === 'giao') && !f.steps['design-spec'])
        warns.push(`${task}: giao ${who} khi hồ sơ ${f.id} chưa liên kết design-spec (ui-expert phải đi trước)`);
      const iCoder = rs.findIndex((r) => r.agent === 'coder' && r.result === 'giao');
      const iBa = rs.findIndex((r) => r.agent === 'ba-expert');
      if (iCoder >= 0 && !f.steps['ba-spec'] && (iBa < 0 || iBa > iCoder)) warns.push(`${task}: giao coder trước ba-expert cho tính năng mới (chưa có ba-spec)`);
    }
    const seq = {};
    for (const r of rs) {
      if (!['dat', 'chua-dat', 'chan'].includes(r.result)) continue;
      seq[r.agent] = r.result === 'chua-dat' ? (seq[r.agent] || 0) + 1 : 0;
      if (seq[r.agent] === MAX_REWORK && !rs.some((x) => /BÁO USER/i.test(x.note || ''))) warns.push(`${task}: ${r.agent} chưa đạt ${MAX_REWORK} lượt liên tiếp mà sổ không có dòng "BÁO USER"`);
    }
  }
  for (const f of feats) if (f.verdict === 'dat' && !rows.some((r) => r.task === f.task && r.agent === 'verifier'))
    warns.push(`${f.task || f.id}: nghiệm thu ghi ĐẠT nhưng sổ không có lượt verifier nào`);
  return warns;
}
// ── v1.31.0 phần 5 — SỔ LỆNH CỦA CHỦ + CHỐNG LỆNH LẬT ─────────────────────────────────────────────────
// lenh.jsonl: mỗi câu user gõ (cắt 500, che secret). quyet-dinh.md: điều đã chốt, có dòng thay thế.
function lenhPath(root) { return path.join(root, 'docs', 'team', 'lenh.jsonl'); }
function qdPath(root) { return path.join(root, 'docs', 'team', 'quyet-dinh.md'); }
// Che thứ trông như bí mật TRƯỚC khi ghi vào git. Thà che nhầm một chuỗi dài còn hơn lộ khoá.
function maskSecrets(t) {
  return String(t)
    .replace(/((?:mật khẩu|mat khau|password|passwd|pwd|pass|token|secret|api[_ -]?key|key|khoá|khóa)\s*[:=là]*\s*)(\S{4,})/gi, '$1***')
    .replace(/\b(sk|pk|rk|ghp|gho|ghs|github_pat|xox[abp]|glpat)[-_][A-Za-z0-9_-]{8,}/g, '***')
    .replace(/\bAKIA[0-9A-Z]{12,}\b/g, '***')
    .replace(/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]*/g, '***')
    .replace(/\b[A-Za-z0-9+/_-]{32,}={0,2}/g, '***');
}
// So khớp trên chữ CÓ DẤU: bỏ dấu làm "dùng" trùng "đừng", "thẻ" trùng "thế" — đúng chỗ ta cần phân biệt.
const low = (s) => String(s).normalize('NFC').toLowerCase().replace(/ủy/g, 'uỷ');
const STOP = new Set('và là của cho với này kia đó thì mà để được bị ở tại trong ngoài trên dưới khi nếu vì nên hay hoặc các những một hai ba mọi tất cả nhé nha à ạ ơi đi rồi đã đang sẽ vẫn còn lại cũng chỉ rất quá làm có tôi mình bạn anh em chị nó họ gì nào sao thế vậy đây giúp cần phải muốn xem dùng nhớ cái việc'.split(' '));
const REVERSE = ['quay lại', 'đổi lại', 'như cũ', 'thôi'];            // đảo ngược: luôn coi là lật
const NEGATE = ['bỏ', 'không', 'đừng', 'cấm', 'huỷ', 'gỡ', 'khỏi'];    // phủ định: lật khi QD không phủ định
const hasWord = (t, w) => new RegExp(`(^|[^\\p{L}\\p{N}])${w.replace(/ /g, '\\s+')}([^\\p{L}\\p{N}]|$)`, 'u').test(t);
function keywords(s) {
  const ex = new Set([...REVERSE, ...NEGATE].flatMap((w) => w.split(' ')));
  return new Set((low(s).match(/[\p{L}\p{N}]+/gu) || []).filter((w) => w.length >= 2 && !STOP.has(w) && !ex.has(w)));
}
function readQD(root) {
  const p = qdPath(root); if (!fs.existsSync(p)) return [];
  const qs = [];
  for (const line of fs.readFileSync(p, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^- \[(QD-\d{3,})\]\s*(.*)$/); if (!m) continue;
    const parts = m[2].split('|').map((x) => x.trim()); const q = { id: m[1], text: parts[0] };
    for (const kv of parts.slice(1)) { const k = kv.match(/^(tinh_nang|ngay|nguon|thay_the):\s*(.*)$/); if (k) q[k[1]] = k[2].trim(); }
    qs.push(q);
  }
  const replaced = new Set(qs.map((q) => q.thay_the).filter((x) => /^QD-\d+$/.test(x || '')));
  for (const q of qs) q.hieuLuc = !replaced.has(q.id);
  return qs;
}
function findConflict(root, text) {
  const f = low(text);
  const rev = REVERSE.some((w) => hasWord(f, w)); const neg = NEGATE.some((w) => hasWord(f, w));
  if (!rev && !neg) return null;
  const kw = keywords(text); let best = null;
  for (const q of readQD(root).filter((x) => x.hieuLuc)) {
    const qk = keywords(q.text); const hit = [...kw].filter((w) => qk.has(w)).length;
    if (hit < 2) continue;
    const qNeg = NEGATE.some((w) => hasWord(low(q.text), w));
    if (!rev && qNeg) continue; // cùng chiều: QD đã là "không X", lệnh lại nói "bỏ X" → nhắc lại, không lật
    if (!best || hit > best.hit) best = { q, hit };
  }
  return best && best.q;
}
function guessFeatureForPrompt(root, text, phien) {
  const own = featureOf(text); if (own) return own;
  const tail = readJsonlTail(lenhPath(root)).concat(readTail(root));
  for (let i = tail.length - 1; i >= 0; i--) { const r = tail[i]; if (r.phien === phien && r.tinh_nang) return r.tinh_nang; }
  return '';
}
function readJsonlTail(p) {
  if (!fs.existsSync(p)) return [];
  const size = fs.statSync(p).size; const start = Math.max(0, size - TAIL_BYTES);
  const fd = fs.openSync(p, 'r'); const buf = Buffer.alloc(size - start);
  try { fs.readSync(fd, buf, 0, buf.length, start); } finally { fs.closeSync(fd); }
  const lines = buf.toString('utf8').split(/\r?\n/); if (start > 0) lines.shift();
  const out = []; for (const l of lines) { if (!l.trim()) continue; try { out.push(JSON.parse(l)); } catch { /* */ } }
  return out;
}
// Trả về dòng nhắc (in ra stdout = additionalContext cho AI) hoặc ''. Không chặn gì.
function promptEvent(root, data, nowMs) {
  const raw = String(data.prompt || '');
  if (!raw.trim()) return '';
  const phien = String(data.session_id || '').slice(0, 64);
  const row = { ts: new Date(nowMs).toISOString(), phien, text: maskSecrets(raw).slice(0, 500) };
  const tinh = guessFeatureForPrompt(root, raw, phien); if (tinh) row.tinh_nang = tinh;
  const q = findConflict(root, raw);
  if (q) row.lat = q.id;
  fs.mkdirSync(path.dirname(lenhPath(root)), { recursive: true });
  fs.appendFileSync(lenhPath(root), JSON.stringify(row) + '\n');
  return q ? `ai-simple: Lệnh này có thể ngược ${q.id} (ngày ${q.ngay || '?'}: ${q.text}). Hỏi lại chủ một câu: thay ${q.id} hay giữ? Thay thì ghi \`npx ai-simple team chot "<điều mới>" --thay ${q.id}\`.` : '';
}
function cmdChot(root, o, now) {
  const text = String(o._.slice(1).join(' ') || '').replace(/[\r\n|]+/g, ' ').trim();
  if (!text) return { code: 2, out: 'dùng: ai-simple team chot "<điều đã chốt>" [--tinh-nang NNN] [--thay QD-xxx]' };
  const qs = readQD(root);
  if (o.thay && !qs.some((q) => q.id === o.thay)) return { code: 2, out: `không có ${o.thay} trong ${path.relative(root, qdPath(root))}` };
  const n = qs.reduce((m, q) => Math.max(m, parseInt(q.id.slice(3), 10)), 0) + 1; const id = `QD-${String(n).padStart(3, '0')}`;
  const tn = o['tinh-nang'] && o['tinh-nang'] !== true ? `F-${String(o['tinh-nang']).replace(/^F-/, '').padStart(3, '0')}` : '-';
  const last = readJsonlTail(lenhPath(root)).pop();
  let line = `- [${id}] ${maskSecrets(text)} | tinh_nang: ${tn} | ngay: ${now.slice(0, 10)} | nguon: ${last ? 'lenh ' + last.ts : 'tay'}`;
  if (o.thay) line += ` | thay_the: ${o.thay}`;
  const p = qdPath(root); fs.mkdirSync(path.dirname(p), { recursive: true });
  if (!fs.existsSync(p)) fs.writeFileSync(p, '# Quyết định đã chốt\n\n<!-- ai-simple team chot ghi; dòng có thay_the làm dòng cũ hết hiệu lực. Không xoá dòng cũ. -->\n');
  fs.appendFileSync(p, line + '\n');
  return { code: 0, out: `đã chốt ${id}${o.thay ? ` (thay ${o.thay})` : ''}` };
}
function listQD(root, tn) {
  const f = tn && tn !== true ? `F-${String(tn).replace(/^F-/, '').padStart(3, '0')}` : '';
  const qs = readQD(root).filter((q) => q.hieuLuc && (!f || q.tinh_nang === f));
  return ['── quyết định còn hiệu lực' + (f ? ' · ' + f : '')].concat(qs.length ? qs.map((q) => `  ${q.id} ${q.text} (${q.ngay || '?'}${q.tinh_nang && q.tinh_nang !== '-' ? ' · ' + q.tinh_nang : ''})`) : ['  (chưa có)']).join('\n');
}

function parse(argv) {
  const o = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) { const k = a.slice(2); const v = argv[i + 1]; if (v === undefined || v.startsWith('--')) o[k] = true; else { o[k] = v; i++; } } else o._.push(a);
  }
  return o;
}

function selfTest() {
  const os = require('os');
  let rc = 0;
  const ok = (n, c) => { console.log(`${c ? 'PASS' : 'FAIL'}: ${n}`); if (!c) rc = 1; };
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'team-'));
  fs.mkdirSync(path.join(d, '.claude', 'agents'), { recursive: true });
  for (const a of ['coder', 'qa', 'verifier', 'ba-expert']) fs.writeFileSync(path.join(d, '.claude', 'agents', a + '.md'), '---\nname: ' + a + '\n---\n');
  const log = (task, agent, result, at, note) => cmdLog(d, { task, agent, result, note }, at);
  ok('sổ trống → status/kpi không throw, báo rỗng', /không có việc nào/.test(status(d)) && /chưa có dòng nào/.test(kpi(d)));
  ok('vai lạ bị từ chối, không ghi sổ', log('T1', 'ninja', 'giao', '2026-12-01T00:00:00Z').code === 2 && readLedger(d).length === 0);
  ok('result lạ bị từ chối', log('T1', 'coder', 'ok', '2026-12-01T00:00:00Z').code === 2);
  ok('bên thuê ngoài outsource:<bên> được nhận (chống-oan)', log('T9', 'outsource:data-analyst', 'giao', '2026-12-01T00:00:00Z').code === 0);
  log('T1', 'coder', 'giao', '2026-12-01T01:00:00Z'); log('T1', 'coder', 'chua-dat', '2026-12-01T02:00:00Z');
  log('T1', 'coder', 'chua-dat', '2026-12-01T03:00:00Z');
  const third = log('T1', 'coder', 'chua-dat', '2026-12-01T04:00:00Z');
  ok('chưa đạt lần thứ 3 → cờ BÁO USER (luật 3 vòng)', /BÁO USER/.test(third.out) && /BÁO USER: coder ×3/.test(status(d)));
  log('T2', 'coder', 'giao', '2026-12-02T01:00:00Z'); log('T2', 'coder', 'dat', '2026-12-02T02:00:00Z');
  log('T2', 'qa', 'dat', '2026-12-02T03:00:00Z'); log('T2', 'verifier', 'dat', '2026-12-02T04:00:00Z');
  ok('status: T2 hiện đường đã qua coder → qa → verifier', /T2: trạm hiện tại verifier .*đã qua: coder → qa → verifier/.test(status(d)));
  ok('done đóng việc → rời bảng đang mở', cmdDone(d, { task: 'T2' }, '2026-12-02T05:00:00Z').code === 0 && !/T2:/.test(status(d)));
  ok('done việc không tồn tại → từ chối', cmdDone(d, { task: 'KHONG-CO' }, '2026-12-02T05:00:00Z').code === 2);
  fs.mkdirSync(path.join(d, 'docs', 'learning'), { recursive: true });
  fs.writeFileSync(eventsPath(d), '{"at":"2026-12-02","agent":"coder"}\n{"at":"2026-12-02","agent":"-"}\nkhong phai json\n');
  const k = kpi(d);
  ok('kpi coder: 2 lượt giao · đạt lần đầu 1/2 (50%) · chưa đạt 3 · user sửa 1', /\| coder \| 2 \| 1\/2 \(50%\) \| 3 \| 0 \| 1 \|/.test(k));
  ok('kpi nêu vai chưa được gọi (ba-expert)', /chưa được gọi.*ba-expert/.test(k));
  ok('kpi --since lọc theo ngày', /\| coder \| 1 \| 1\/1 \(100%\)/.test(kpi(d, '2026-12-02')));
  fs.appendFileSync(ledgerPath(d), 'dong hong sua tay\n');
  ok('dòng hỏng trong sổ → bỏ qua, không sập (chống-oan)', /team kpi/.test(kpi(d)) && /team status/.test(status(d)));
  // v1.31.0 — hook pre/post ghép cặp + định dạng mới đọc chung với dòng cũ
  const env = { CLAUDE_PROJECT_DIR: d };
  const pre = { session_id: 'sess-abc12345', tool_name: 'Agent', tool_use_id: 'tu1', tool_input: { subagent_type: 'ui-expert', description: 'Thiết kế màn F-007 '.repeat(20), prompt: 'đọc docs/features/007-thu/README.md, khoá bí mật sk-xyz' } };
  ok('hook pre ghi bat-dau, cắt description ≤120, không ghi prompt', (() => { const r = runHook('pre', JSON.stringify(pre), env); return r && r.kind === 'bat-dau' && r.viec.length <= 120 && r.tinh_nang === 'F-007' && !fs.readFileSync(ledgerPath(d), 'utf8').includes('sk-xyz'); })());
  const post = Object.assign({}, pre, { tool_response: { content: [{ type: 'text', text: 'xong.\n## Kết luận: CHƯA ĐẠT' }] } });
  const pr = runHook('post', JSON.stringify(post), env);
  ok('hook post ghép cặp: có ms, ket_qua chua-dat, tinh_nang', pr && pr.kind === 'xong' && typeof pr.ms === 'number' && pr.ket_qua === 'chua-dat' && pr.tinh_nang === 'F-007');
  ok('hook post không rõ kết quả → để trống ket_qua (không đoán)', !('ket_qua' in runHook('post', JSON.stringify(Object.assign({}, pre, { tool_use_id: 'tu9', tool_response: 'đã sửa xong, không chặn gì' })), env)));
  ok('verdictOf: ĐẠT / BLOCK / chữ "chặn" thường không tính', verdictOf('Kết luận: ĐẠT') === 'dat' && verdictOf('hook BLOCK commit') === 'chan' && verdictOf('cổng này không chặn') === '');
  const before = fs.readFileSync(ledgerPath(d), 'utf8');
  ok('hook: JSON hỏng / tool khác / pha lạ → null, không ghi, không throw', runHook('pre', '{hong', env) === null && runHook('pre', JSON.stringify({ tool_name: 'Bash' }), env) === null && runHook('stop', '{}', env) === null && fs.readFileSync(ledgerPath(d), 'utf8') === before);
  ok('kpi + status đọc chung dòng cũ và dòng hook (ui-expert có TB phút)', /\| ui-expert \| 1 \| 0\/1 \(0%\) \| 1 \| 0 \| 0 \| \d+\.\d \|/.test(kpi(d)) && /F-007: trạm hiện tại ui-expert/.test(status(d)));
  // ghép settings.json
  const m0 = mergeSettingsText(JSON.stringify({ permissions: { allow: ['Bash(ls)'] }, hooks: { PreToolUse: [{ matcher: 'Bash', hooks: [{ type: 'command', command: 'sh .claude/pretooluse-git-guard.sh' }] }] } }));
  const j0 = JSON.parse(m0.text);
  ok('merge settings: giữ hook + quyền có sẵn, thêm Pre/Post/UserPromptSubmit', m0.state === 'added' && j0.permissions.allow[0] === 'Bash(ls)' && j0.hooks.PreToolUse.length === 2 && j0.hooks.PreToolUse[0].matcher === 'Bash' && j0.hooks.PostToolUse.length === 1 && j0.hooks.UserPromptSubmit.length === 1 && !j0.hooks.UserPromptSubmit[0].matcher);
  ok('merge settings lần hai: không trùng lặp', mergeSettingsText(m0.text).state === 'present');
  ok('merge settings: file hỏng / hooks sai kiểu → broken, không ghi', mergeSettingsText('{ "hooks": ').state === 'broken' && mergeSettingsText('{"hooks":[]}').state === 'broken' && mergeSettingsText('{"hooks":{"PreToolUse":{}}}').state === 'broken');
  ok('merge settings: file trống → tạo mới', mergeSettingsText('').state === 'added');
  fs.rmSync(d, { recursive: true, force: true });
  // cổng quy trình
  const c = fs.mkdtempSync(path.join(os.tmpdir(), 'teamchk-'));
  const fe = require(path.join(__dirname, 'feature.js'));
  fe.create(c, 'Có giao diện', '2026-12-05'); fe.create(c, 'Đã nghiệm thu', '2026-12-05');
  const W = (o) => append(c, o);
  W({ at: '2026-12-05T01:00:00Z', task: 'fix-nho', agent: 'coder', result: 'giao' }); W({ at: '2026-12-05T01:10:00Z', task: 'fix-nho', agent: 'frontend-dev', result: 'giao' });
  W({ at: '2026-12-05T01:20:00Z', task: 'fix-nho', agent: 'coder', result: 'dat' });
  ok('chống-oan: fix nhỏ không tính năng → không cảnh báo', check(c).length === 0);
  fs.writeFileSync(path.join(c, 'docs', 'features', '002-da-nghiem-thu', '06-nghiem-thu.md'), '## Kết luận: ĐẠT\n');
  W({ ts: '2026-12-05T02:00:00Z', kind: 'bat-dau', vai: 'coder', viec: 'code F-001', phien: 's1', tinh_nang: 'F-001' });
  W({ ts: '2026-12-05T02:05:00Z', kind: 'bat-dau', vai: 'frontend-dev', viec: 'màn F-001', phien: 's1', tinh_nang: 'F-001' });
  for (let i = 0; i < 3; i++) W({ ts: '2026-12-05T03:0' + i + ':00Z', kind: 'xong', vai: 'frontend-dev', viec: 'màn F-001', phien: 's1', tinh_nang: 'F-001', ket_qua: 'chua-dat' });
  const w = check(c).join('\n');
  ok('check: frontend-dev không design-spec · coder trước ba-expert · 3 chưa đạt không BÁO USER · ĐẠT không verifier', /frontend-dev khi hồ sơ 001/.test(w) && /coder trước ba-expert/.test(w) && /3 lượt liên tiếp/.test(w) && /F-002: nghiệm thu ghi ĐẠT/.test(w));
  W({ at: '2026-12-05T04:00:00Z', task: 'F-001', agent: 'main', result: 'giao', note: 'BÁO USER: frontend-dev kẹt' });
  ok('có dòng BÁO USER → hết cảnh báo 3 vòng', !/3 lượt liên tiếp/.test(check(c).join('\n')));
  // phần 5 — sổ lệnh + chống lệnh lật
  const envc = { CLAUDE_PROJECT_DIR: c };
  ok('chot: thêm QD-001, QD-002; --thay QD lạ bị từ chối', cmdChot(c, { _: ['chot', 'Dùng màu xanh dương cho nút chính'], 'tinh-nang': '1' }, '2026-12-05T05:00:00Z').code === 0
    && cmdChot(c, { _: ['chot', 'Không dùng bóng đổ trang trí ở thẻ'] }, '2026-12-05T05:01:00Z').code === 0 && cmdChot(c, { _: ['chot', 'x'], thay: 'QD-999' }, '2026-12-05T05:02:00Z').code === 2);
  const P = (t) => runHook('prompt', JSON.stringify({ session_id: 's9', prompt: t }), envc);
  ok('lật: "thôi, đổi lại nút chính màu đỏ" → nhắc QD-001', /ngược QD-001/.test(P('thôi, đổi lại nút chính màu đỏ đi')));
  ok('lật: "quay lại dùng bóng đổ ở thẻ" → nhắc QD-002', /ngược QD-002/.test(P('quay lại dùng bóng đổ ở thẻ')));
  ok('chống-oan: lệnh không liên quan có "không" → không nhắc', P('không cần viết test cho file cấu hình') === '');
  ok('chống-oan: nhắc lại cùng chiều → không nhắc', P('nhớ dùng màu xanh dương cho nút chính nhé') === '' && P('bỏ bóng đổ trang trí ở thẻ nhé') === '');
  P('mật khẩu: Hunter2xyz token=abcd1234efgh sk-ant-api03-AAAAAAAAAAAAAAAAAAAA');
  const lenh = fs.readFileSync(lenhPath(c), 'utf8');
  ok('che secret trong lenh.jsonl (mật khẩu, token, khoá sk-)', !/Hunter2xyz|abcd1234efgh|sk-ant/.test(lenh) && /\*\*\*/.test(lenh));
  ok('lệnh gắn tính năng: câu đầu nhắc F-001 thì câu sau cùng phiên kế thừa', (() => { P('làm tiếp F-001'); P('sửa nhãn nút'); const l = fs.readFileSync(lenhPath(c), 'utf8').trim().split('\n').map((x) => JSON.parse(x)); return l[l.length - 1].tinh_nang === 'F-001'; })());
  cmdChot(c, { _: ['chot', 'Dùng màu đỏ cho nút chính'], thay: 'QD-001' }, '2026-12-05T06:00:00Z');
  ok('--thay làm QD cũ hết hiệu lực; quyet-dinh chỉ liệt kê còn hiệu lực', !/QD-001/.test(listQD(c)) && /QD-003/.test(listQD(c)) && !P('thôi đổi lại nút chính màu xanh dương').includes('QD-001'));
  // hook thật qua tiến trình con: exit 0 kể cả stdin hỏng, nhanh
  const { spawnSync } = require('child_process');
  const t0 = Date.now(); const hp = spawnSync(process.execPath, [__filename, 'hook', 'post'], { input: 'khong-phai-json', env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: c }), encoding: 'utf8' });
  ok(`hook qua CLI: stdin hỏng vẫn exit 0 (${Date.now() - t0}ms, gồm khởi động node)`, hp.status === 0);
  fs.rmSync(c, { recursive: true, force: true });
  console.log(rc ? 'team self-test: CÓ FAIL' : 'team self-test: ALL PASS');
  process.exit(rc);
}

function main(argv) {
  if (argv.includes('--self-test')) return selfTest();
  if (argv[0] === 'hook') { // đường nóng: không parse gì thêm, luôn exit 0
    let input = '';
    try { if (!process.stdin.isTTY) input = fs.readFileSync(0, 'utf8'); } catch { /* không có stdin */ }
    const r = runHook(argv[1], input, process.env);
    if (typeof r === 'string' && r) process.stdout.write(r + '\n'); // UserPromptSubmit: stdout = ngữ cảnh thêm cho AI
    process.exit(0);
  }
  const o = parse(argv); const cmd = o._[0]; const root = process.cwd(); const now = new Date().toISOString();
  if (cmd === 'office' || cmd === 'report') return require(path.join(__dirname, 'office.js')).main(argv);
  let r;
  if (cmd === 'log') r = cmdLog(root, o, now);
  else if (cmd === 'done') r = cmdDone(root, o, now);
  else if (cmd === 'status') r = { code: 0, out: status(root) };
  else if (cmd === 'kpi') r = { code: 0, out: kpi(root, typeof o.since === 'string' ? o.since : '') };
  else if (cmd === 'check') {
    const w = check(root);
    r = { code: w.length && o.strict ? 1 : 0, out: ['── team check (cổng quy trình' + (o.strict ? ', --strict' : ', WARN') + ')'].concat(w.length ? w.map((x) => '  WARN ' + x) : ['  PASS không thấy vi phạm dây chuyền']).join('\n') };
  } else if (cmd === 'chot') r = cmdChot(root, o, now);
  else if (cmd === 'quyet-dinh') r = { code: 0, out: listQD(root, o['tinh-nang']) };
  else r = { code: 2, out: 'dùng: ai-simple team <log|done|status|kpi|check|chot|quyet-dinh|office|report> — xem đầu file lib/team.js' };
  console.log(r.out);
  process.exit(r.code);
}

module.exports = { main, readQD, maskSecrets, findConflict, lenhPath, qdPath, cmdChot, cmdLog, cmdDone, status, kpi, check, norm, readRows, runHook, mergeSettingsText, installTeamHook, teamHookHealth, verdictOf, featureOf, ledgerPath, eventsPath, knownAgents };
if (require.main === module) main(process.argv.slice(2));
