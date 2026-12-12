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
 *   ai-simple team chot --cong-ty "<điều>" [--thay QC-xxx]          quyết định CẤP CÔNG TY ~/.ai-simple-user/quyet-dinh-cong-ty.md (v1.33.0)
 *   ai-simple team chot "<điều>" --ngoai-le QC-xxx                  dự án đi ngược luật công ty (không sửa luật chung)
 *   ai-simple team quyet-dinh [--tinh-nang NNN]                     QC + QD còn hiệu lực
 *   ai-simple team bien-che [them|bo <vai>]                         biên chế vai của dự án (.ai-simple/bien-che.json, lib/company.js)
 *   ai-simple team khach [<mã> | chuyen <mã> --tu <cũ> --duyet <tệp> | kiem-train <tệp>]   khách của repo (v1.38.0, lib/khach.js): mỗi dòng sổ tự mang `khach`; `check` FAIL khi lệch (C7)
 *   ai-simple team hoc-len <vai> <M-NNN>                            đưa bài học lên bộ nhớ công ty sau khi soát tên khách (C3)
 *   node lib/team.js hook rao                PreToolUse (chỉ khi repo đã khai khách): PHÁT HIỆN chạm khách khác / đưa dữ liệu ra ngoài → docs/team/rao.jsonl, KHÔNG chặn
 *   node lib/team.js hook prompt             UserPromptSubmit: ghi docs/team/lenh.jsonl + nhắc khi lệnh có thể lật QD + nhắc soát an ninh khi có link git chưa vào sổ (WARN)
 *   ai-simple team bao-cao [--tinh-nang NNN] [--phien X]  khuôn báo cáo cho chủ (v1.32.0)
 *   ai-simple team trinh --tinh-nang NNN | --nhom X       một trang trình chủ chọn phương án (v1.32.0)
 *   ai-simple team truc-ban                              Bản tin sáng từ sổ trực + hộp thư khách (v1.32.0)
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
  // v1.33.0 — vai cấp CÔNG TY ở ~/.claude/agents (Claude Code thấy ở mọi repo) cũng là vai hợp lệ
  const userDir = path.join(process.env.AI_SIMPLE_CLAUDE_HOME || path.join(require('os').homedir(), '.claude'), 'agents');
  for (const d of [dir, userDir]) { try { for (const f of fs.readdirSync(d)) if (f.endsWith('.md')) set.add(f.slice(0, -3)); } catch { /* không có thư mục */ } }
  return set;
}

// Một dạng chung cho cả dòng ghi tay (cũ) lẫn dòng hook (mới). result 'tra' = vai trả kết quả mà không rõ đạt/chưa.
function norm(r) {
  if (r && r.kind) {
    const feature = /^F-\d{3}$/.test(r.tinh_nang || '') ? r.tinh_nang : '';
    const task = feature || (r.phien ? 'phien-' + String(r.phien).slice(0, 8) : 'khong-ro');
    const result = r.kind === 'bat-dau' ? 'giao' : (['dat', 'chua-dat', 'chan'].includes(r.ket_qua) ? r.ket_qua : 'tra');
    return { at: r.ts, task, agent: r.vai || 'khong-ro', result, note: r.viec || '', ms: r.ms, feature, auto: true, nhom: r.nhom || '', phuong_an: r.phuong_an || '', chon: r.chon || '', khach: r.khach || '' };
  }
  return Object.assign({}, r, { feature: /^F-\d{3}$/.test((r && r.task) || '') ? r.task : '', khach: (r && r.khach) || '' });
}
function readRows(root) { return readLedger(root).filter((r) => !r || (r.kind !== 'pm-tu-sua' && r.kind !== 'chuyen-khach')).map(norm); }
// v1.33.0 — dòng "PM tự sửa" (phiên chính sửa file ngoài docs/) đứng riêng, không phải lượt giao.
function pmEdits(root) { return readLedger(root).filter((r) => r && r.kind === 'pm-tu-sua'); }

// v1.38 (ADR 0025, S2) — khách lấy từ .ai-simple/bien-che.json, KHÔNG nhận từ người gọi: mọi dòng ghi qua đây tự mang khách của repo.
// Dòng cũ không có `khach` đọc là "chưa xếp" (không bao giờ bị coi là lệch). Bản hook chép vào project đọc lại cùng một tệp, không cần khach.js.
function khachOfRoot(root) {
  try { const j = JSON.parse(fs.readFileSync(path.join(root, '.ai-simple', 'bien-che.json'), 'utf8')); return j && typeof j.khach === 'string' && /^[a-z0-9][a-z0-9-]{0,39}$/.test(j.khach) ? j.khach : ''; } catch { return ''; }
}
// khach.js nằm cạnh (lib/khach.js) hoặc được chép cạnh hook (.claude/hooks/ai-simple-khach.js); thiếu thì các luật khách im lặng.
function loadKhach() {
  for (const n of ['./khach.js', './ai-simple-khach.js']) { try { return require(n); } catch (e) { if (!e || e.code !== 'MODULE_NOT_FOUND') throw e; } }
  return null;
}
function append(root, row) {
  const k = khachOfRoot(root); if (k) row.khach = k; else delete row.khach;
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
  for (const [k, f] of [['nhom', 'nhom'], ['phuong-an', 'phuong_an'], ['chon', 'chon']]) if (typeof o[k] === 'string') {
    if (k !== 'nhom' && !/^p[1-3]$/.test(o[k])) return { code: 2, out: `--${k} phải là p1 | p2 | p3` };
    if (k === 'nhom' && !/^[A-Za-z0-9._-]{1,30}$/.test(o[k])) return { code: 2, out: '--nhom chỉ gồm chữ, số, . _ -' };
    row[f] = o[k];
  }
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
  const dc = duocChon(rows);
  if (Object.keys(dc).length) L.push(`  Được chọn trong thi đua: ${Object.entries(dc).sort((a, b) => b[1] - a[1]).map(([a, n]) => `${a} ${n}`).join(', ')}`);
  const pm = pmEdits(root).filter((r) => !r.trong_luot_giao && (!since || String(r.ts) >= since));
  const giaoN = rows.filter((r) => r.result === 'giao').length;
  if (pm.length || giaoN) L.push(`  PM tự làm: ${new Set(pm.map((r) => r.file)).size} file phiên chính sửa trực tiếp (ngoài docs/) · ${giaoN} lượt giao cho đội`);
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
  const td = thiDuaOf(ti.description) || thiDuaOf(ti.prompt);
  if (td) Object.assign(row, td);
  const cham = nhomCham(ti.description) || nhomCham(ti.prompt);
  if (cham) row.nhom = cham;
  const mt = mucTieuOf(ti.prompt) || mucTieuOf(ti.description);
  if (mt) row.muc_tieu = mt;
  const tran = tranOf(root, vai);
  if (phase === 'pre') {
    if (tinh && !cham) { // v1.34 KHOÁ VIỆC: cùng tính năng + cùng vai đang mở ở phiên KHÁC → ghi cờ, không chặn
      const open = new Map();
      for (const r of readTail(root)) { if (r.tinh_nang !== tinh || r.vai !== vai || r.nhom) continue; const k = r.goi || r.phien + '|' + r.viec; if (r.kind === 'bat-dau') open.set(k, r); else if (r.kind === 'xong') open.delete(k); }
      const other = [...open.values()].find((r) => r.phien && r.phien !== phien);
      if (other) row.trung_phien = other.phien;
    }
    if (tran.luot_ngay > 0) { // v1.34 TRẦN LƯỢT/NGÀY theo vai
      const day = row.ts.slice(0, 10);
      const n = readTail(root).filter((r) => r.kind === 'bat-dau' && r.vai === vai && String(r.ts).slice(0, 10) === day).length;
      if (n >= tran.luot_ngay) row.vuot_tran = `luot>${tran.luot_ngay}`;
    }
  }
  if (phase === 'post') {
    const open = readTail(root).filter((r) => r.kind === 'bat-dau' && (goi ? r.goi === goi : r.phien === phien && r.vai === vai && r.viec === viec));
    const start = open[open.length - 1];
    if (start) { const t0 = Date.parse(start.ts); if (!isNaN(t0)) row.ms = Math.max(0, nowMs - t0); }
    const v = verdictOf(responseText(data && data.tool_response));
    if (v) row.ket_qua = v;
    const ch = row.nhom ? chonOf(responseText(data && data.tool_response)) : '';
    if (ch) row.chon = ch;
    if (!tinh && start && start.tinh_nang) row.tinh_nang = start.tinh_nang;
    if (!row.muc_tieu && start && start.muc_tieu) row.muc_tieu = start.muc_tieu;
    if (tran.phut_luot > 0 && row.ms > tran.phut_luot * 60000) row.vuot_tran = `phut>${tran.phut_luot}`;
  }
  if (tinh) row.tinh_nang = tinh;
  append(root, row);
  return row;
}
// v1.34 (ý tưởng PC, viết lại) — MỤC TIÊU đi kèm việc: dòng "Mục tiêu: …" trong prompt giao việc (che secret, ≤160).
function mucTieuOf(text) {
  const m = String(text || '').match(/(?:^|\n)\s*(?:\*\*)?M[ụu]c ti[êe]u(?:\*\*)?\s*[:：]\s*(.+)/i);
  return m ? maskSecrets(m[1].replace(/\*\*/g, '').trim()).slice(0, 160) : '';
}
// v1.34 — TRẦN theo vai trong .ai-simple/bien-che.json: {"tran": {"<vai>"|"*": {"luot_ngay": N, "phut_luot": M}}}.
// Đo được bằng hook: số lượt và thời gian; KHÔNG đo token (hook không nhận số token). Vượt = ghi cờ, không chặn.
function tranOf(root, vai) {
  try {
    const j = JSON.parse(fs.readFileSync(path.join(root, '.ai-simple', 'bien-che.json'), 'utf8'));
    const t = (j && j.tran) || {}; const v = Object.assign({}, t['*'] || {}, t[vai] || {});
    return { luot_ngay: Number(v.luot_ngay) || 0, phut_luot: Number(v.phut_luot) || 0 };
  } catch { return { luot_ngay: 0, phut_luot: 0 }; }
}
function runHook(phase, input, env) {
  try {
    if (!['pre', 'post', 'prompt', 'pm'].includes(phase)) return null; // SubagentStop / pha lạ: bỏ qua êm
    if (!input || !input.trim()) return null;
    const data = JSON.parse(input);
    if (phase === 'prompt') return promptEvent((env && env.CLAUDE_PROJECT_DIR) || data.cwd || process.cwd(), data, Date.now());
    if (phase === 'pm') return pmEvent((env && env.CLAUDE_PROJECT_DIR) || data.cwd || process.cwd(), data, Date.now());
    const tn = data.tool_name;
    if (tn && tn !== 'Task' && tn !== 'Agent') return null;
    const root = (env && env.CLAUDE_PROJECT_DIR) || data.cwd || process.cwd();
    return hookEvent(root, phase, data, Date.now());
  } catch (e) { try { process.stderr.write(`ai-simple team hook: bỏ qua (${e && e.message})\n`); } catch { /* */ } return null; }
}

// v1.33.0 — ĐO KỶ LUẬT PM: PostToolUse "Edit|Write|MultiEdit". Hook chạy trong subagent mang agent_id/agent_type
// → bỏ qua (đó là lính làm). Không có hai trường đó (bản Claude Code cũ) thì ghép với lượt Task đang mở cùng phiên:
// đang có lượt mở → ghi kèm trong_luot_giao:true (không chắc là PM), không tính vào "PM tự làm". Không chặn gì.
function pmEvent(root, data, nowMs) {
  if (data.agent_id || data.agent_type) return null;
  const ti = data.tool_input || {}; let f = String(ti.file_path || ti.path || ''); if (!f) return null;
  if (path.isAbsolute(f)) f = path.relative(root, f);
  f = f.split(path.sep).join('/');
  if (!f || f.startsWith('..') || /^(docs|\.claude|\.ai-simple)\//.test(f) || /\.md$/i.test(f)) return null;
  const phien = String(data.session_id || '').slice(0, 64);
  const tail = readTail(root).filter((r) => r.phien === phien && r.kind && r.kind !== 'pm-tu-sua');
  const started = new Map(); for (const r of tail) { const k = r.goi || r.vai + '|' + r.viec; if (r.kind === 'bat-dau') started.set(k, 1); else started.delete(k); }
  const row = { ts: new Date(nowMs).toISOString(), kind: 'pm-tu-sua', file: f.slice(0, 200), phien };
  if (started.size) row.trong_luot_giao = true;
  const tn = guessFeatureForPrompt(root, '', phien); if (tn) row.tinh_nang = tn;
  append(root, row);
  return row;
}
// v1.33.0 — GỢI Ý ĐỊNH TUYẾN: một dòng, từ khoá, không mạng. Không in cho câu ngắn / câu hỏi (LOGIC) — chống ồn.
const DINH_TUYEN = [
  [/\b(migration|rls|schema|index)\b|cơ sở dữ liệu|bảng dữ liệu|truy vấn/, 'db-expert (thiết kế: srd-expert)'],
  [/bảo mật|lỗ hổng|\bsecret\b|phân quyền|xác thực|\bauth\b/, 'security-expert'],
  [/deploy|phát hành|triển khai|\bci\b|máy chủ/, 'devops'],
  [/(làm lại|thiết kế lại|đại tu|redesign).{0,30}(giao diện|toàn bộ|\bui\b|\bux\b)|(giao diện|\bui\b|\bux\b).{0,30}(làm lại|thiết kế lại|đại tu)/, 'đội làm lại UI/UX 4 pha (vai chuyên biệt — bật bằng team bien-che them): ux-researcher → workflow-architect → ux-architect → ui-designer → prototype-planner (flow-map sạch, bắt buộc) → frontend-developer → evidence-collector + accessibility-auditor → ui-finish-gate-reviewer → verifier'],
  [/sửa lỗi|\bfix\b|\bbug\b|bị lỗi|không chạy|không ăn|hỏng/, 'ui-ux-triage (lỗi màn hình) hoặc coder (lỗi logic), rồi verifier'],
  [/tính năng mới|thêm tính năng|\bfeature\b|làm chức năng|chức năng mới/, 'owner-proxy → ba-expert → prototype-planner → ui-expert → frontend-dev/coder → verifier'],
  [/giao diện|màn hình|\bmàn\b|\bui\b|\bux\b|đẹp|bố cục|nút/, 'ui-expert rồi frontend-dev'],
  [/chậm|tối ưu|hiệu năng|dọn code|refactor/, 'optimizer'],
  [/\btest\b|kiểm thử/, 'qa'],
  [/tài liệu|hướng dẫn sử dụng|\bhdsd\b/, 'doc-writer'],
  [/đóng gói|nhân bản|bóc (tách )?lõi|khách (khác|mới|thứ hai)|white.?label/, 'module-packager (kiểm kê) → architect (ranh giới) → module-packager (7 bước) → verifier'],
  [/e-?mail|hộp thư|thư đến|gửi thư/, 'email-officer (nhận, soạn nháp, chờ duyệt) → chủ duyệt → email-officer gửi'],
  [/giọng nói|bằng lời|nói (để|là) (cấu hình|cài|đổi)|voice/, 'voice-config-expert (danh mục, bảng khớp, thẻ xác nhận) → ui-expert + coder → verifier'],
  [/dịch ngược|reverse.?engineer|\brea\b|không có mã nguồn|(app|game|web) (đó|kia|người ta) (làm|chạy) (thế|như) nào/, 'reverse-engineer (cổng quyền, đặc tả sạch) → coder dựng lại từ đặc tả → verifier đối chiếu ca thử'],
  [/kiến trúc|\badr\b|tổng thể|nhiều repo|nhiều hệ/, 'architect → arch-critic (phản biện độc lập) → trình chủ'],
  [/video/, 'video-producer / mkt-video'],
  [/thanh toán|hoá đơn|hóa đơn|hoàn tiền|bảng giá|\bvietqr\b|\biap\b|mua trong app|thương mại điện tử|\btmđt\b|đối soát/, 'payment-officer'],
];
const LOGIC_RE = /(tại sao|vì sao|có nên|nên không|kiểm tra giúp|là gì|như thế nào|thế nào|\?\s*$)/;
function goiYGiao(text) {
  const t = low(text).trim();
  if (!t || t.startsWith('/') || LOGIC_RE.test(t) || (t.match(/[\p{L}\p{N}]+/gu) || []).length < 4) return '';
  for (const [re, ai] of DINH_TUYEN) if (re.test(t)) return `ai-simple: Gợi ý giao: ${ai} (bảng /giao). Việc 1 file/vài dòng thì PM tự làm.`;
  return '';
}
// ── Ghép khối hooks vào .claude/settings.json của project (giữ hook có sẵn, không trùng, file hỏng thì không đụng)
const HOOK_SCRIPT = '.claude/hooks/ai-simple-team.js';
const hookCmd = (phase) => `node "$CLAUDE_PROJECT_DIR/${HOOK_SCRIPT}" hook ${phase}`;
const HOOK_EVENTS = [['PreToolUse', 'pre', 'Task|Agent'], ['PostToolUse', 'post', 'Task|Agent'], ['UserPromptSubmit', 'prompt', null], ['PostToolUse', 'pm', 'Edit|Write|MultiEdit']];
// v1.38 — hook PHÁT HIỆN chạm khách khác / đưa dữ liệu ra ngoài (không chặn); chỉ ghép khi repo đã khai `khach`.
const RAO_EVENT = ['PreToolUse', 'rao', 'Read|Grep|Glob|Edit|Write|MultiEdit|NotebookEdit|Bash'];
function mergeSettingsText(text, opts) {
  let s = {};
  if (text && text.trim()) {
    try { s = JSON.parse(text); } catch (e) { return { state: 'broken', note: `settings.json không phải JSON hợp lệ (${e.message}) — không đụng` }; }
    if (!s || typeof s !== 'object' || Array.isArray(s)) return { state: 'broken', note: 'settings.json không phải object — không đụng' };
  }
  if (s.hooks !== undefined && (typeof s.hooks !== 'object' || Array.isArray(s.hooks) || s.hooks === null)) return { state: 'broken', note: '"hooks" không phải object — không đụng' };
  s.hooks = s.hooks || {};
  let added = 0;
  for (const [ev, phase, matcher] of (opts && opts.rao ? HOOK_EVENTS.concat([RAO_EVENT]) : HOOK_EVENTS)) {
    if (s.hooks[ev] !== undefined && !Array.isArray(s.hooks[ev])) return { state: 'broken', note: `hooks.${ev} không phải mảng — không đụng` };
    const arr = s.hooks[ev] = s.hooks[ev] || [];
    const has = arr.some((e) => e && Array.isArray(e.hooks) && e.hooks.some((h) => h && typeof h.command === 'string' && h.command.includes('ai-simple-team.js') && h.command.includes(`hook ${phase}`)));
    if (!has) { arr.push(Object.assign(matcher ? { matcher } : {}, { hooks: [{ type: 'command', command: hookCmd(phase), timeout: 10 }] })); added++; }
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
    const ks = path.join(path.dirname(srcFile), 'khach.js'); // v1.38: luật khách (hook phát hiện) cần khach.js cạnh hook
    if (fs.existsSync(ks)) { fs.writeFileSync(path.join(path.dirname(dst), 'ai-simple-khach.js'), fs.readFileSync(ks, 'utf8')); out.push({ status: 'OK', msg: '.claude/hooks/ai-simple-khach.js (bản chép lib/khach.js)' }); }
    const sp = path.join(root, '.claude', 'settings.json');
    const r = mergeSettingsText(fs.existsSync(sp) ? fs.readFileSync(sp, 'utf8') : '', { rao: !!khachOfRoot(root) });
    if (r.state === 'broken') out.push({ status: 'WARN', msg: `.claude/settings.json: ${r.note}; tự thêm PreToolUse/PostToolUse matcher "Task|Agent" → ${hookCmd('pre')} | ${hookCmd('post')}` });
    else { if (r.state === 'added') fs.writeFileSync(sp, r.text); out.push({ status: 'OK', msg: `.claude/settings.json: ${r.note}` }); }
  } catch (e) { out.push({ status: 'WARN', msg: `không cài được hook log đội: ${e.message}` }); }
  return out;
}
function teamHookHealth(root) {
  const sp = path.join(root, '.claude', 'settings.json');
  if (!fs.existsSync(path.join(root, HOOK_SCRIPT))) return { status: 'WARN', note: `thiếu ${HOOK_SCRIPT} — chạy \`ai-simple update\`` };
  if (!fs.existsSync(sp)) return { status: 'WARN', note: 'chưa có .claude/settings.json — chạy `ai-simple update`' };
  const r = mergeSettingsText(fs.readFileSync(sp, 'utf8'), { rao: !!khachOfRoot(root) });
  if (r.state === 'broken') return { status: 'WARN', note: r.note };
  return r.state === 'present' ? { status: 'PASS', note: '' } : { status: 'WARN', note: 'settings.json chưa đủ hook PreToolUse/PostToolUse "Task|Agent" + UserPromptSubmit — chạy `ai-simple update`' };
}

// ── v1.31.0 — CỔNG QUY TRÌNH (WARN mặc định; --strict mới exit 1). Chỉ soi việc GẮN tính năng (F-NNN):
// sửa nhỏ không hồ sơ thì không có luật dây chuyền nào để vi phạm (chống-oan).
const UI_BUILDERS = ['frontend-dev', 'mobile-dev'];
// Các chỗ flow-map chưa sạch trong file luồng (JSON): lỗi cứng + cảnh báo nút chưa đi đâu / màn không ai tới / luồng đứt. null = không kiểm được (không có flow-map.js cạnh hook, file không phải JSON) → im lặng.
function flowMapSach(root, rel) {
  try {
    const fm = require(path.join(__dirname, 'flow-map.js'));
    const model = JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8')); const r = fm.check(model);
    return r.errors.concat(r.warns.filter((w) => /chưa đi đâu|không có nút nào|không phải màn|không ai tới/.test(w)));
  } catch { return null; }
}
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
      // v1.40.0 — trạm dừng hợp lệ: hồ sơ có giao diện thì chủ duyệt bản xin duyệt HTML trước khi dựng (ui-design-logic/references/15)
      for (const who of UI_BUILDERS) if (f.ui && !(f.steps || {})['chu-duyet'] && rs.some((r) => r.agent === who && r.result === 'giao'))
        warns.push(`${task}: giao ${who} khi chủ chưa duyệt bản xin duyệt (thiếu 02c-chu-duyet.md "Kết luận: DUYỆT") — trạm dừng hợp lệ, không bỏ qua bằng giả định`);
      // v1.40.0 — BƯỚC BẮT BUỘC giữa pha 2 (design-spec) và pha 3 (dựng): prototype-planner ra flows.json, `ai-simple flow-map` sạch
      // (không nút chưa đi đâu, không màn mồ côi, không luồng đứt). Chưa có thì WARN; có rồi mà còn lỗi cũng WARN. Chỉ WARN, không chặn.
      if (f.ui) {
        const rsT = rs.slice().sort((a, b) => String(a.at).localeCompare(String(b.at)));
        for (const who of UI_BUILDERS) {
          const iB = rsT.findIndex((r) => r.agent === who && r.result === 'giao'); if (iB < 0) continue;
          const iP = rsT.findIndex((r) => r.agent === 'prototype-planner');
          if (!f.steps.luong && (iP < 0 || iP > iB)) { warns.push(`${task}: giao ${who} khi chưa có lượt prototype-planner trước đó và hồ sơ ${f.id} chưa liên kết luồng bấm được (flows.json) — bắt buộc sau design-spec, trước dựng`); continue; }
          const sach = f.luongFile ? flowMapSach(root, f.luongFile) : null;
          if (sach && sach.length) warns.push(`${task}: giao ${who} khi flow-map của ${f.id} chưa sạch (${sach.length} chỗ, ví dụ: ${sach[0]}) — trả về prototype-planner, chưa dựng`);
        }
      }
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
  const PM_MAX = 3; const pmBy = {};
  for (const r of pmEdits(root)) if (r.tinh_nang && !r.trong_luot_giao) (pmBy[r.tinh_nang] = pmBy[r.tinh_nang] || new Set()).add(r.file);
  for (const [tn, files] of Object.entries(pmBy)) if (files.size > PM_MAX && !rows.some((r) => r.task === tn && r.result === 'giao'))
    warns.push(`${tn}: PM tự sửa ${files.size} file mã mà không giao vai nào — việc không tầm thường nên đi qua /giao`);
  const raw = readLedger(root).filter((r) => r && r.kind === 'bat-dau');
  const noGoal = raw.filter((r) => !r.muc_tieu && r.vai !== 'context-router' && r.vai !== 'Explore');
  if (raw.length && noGoal.length) warns.push(`${noGoal.length}/${raw.length} lượt giao không có dòng "Mục tiêu:" — vai nhận việc không biết vì sao làm (ví dụ: ${noGoal.slice(-1)[0].vai} "${noGoal.slice(-1)[0].viec}")`);
  for (const r of raw) if (r.trung_phien) warns.push(`${r.tinh_nang}: ${r.vai} được giao ở phiên ${String(r.phien).slice(0, 8)} khi phiên ${String(r.trung_phien).slice(0, 8)} còn đang làm cùng việc — hai phiên có thể giẫm nhau`);
  const vuot = {}; for (const r of readLedger(root)) if (r && r.vuot_tran) vuot[r.vai + ' ' + r.vuot_tran] = (vuot[r.vai + ' ' + r.vuot_tran] || 0) + 1;
  for (const [k, n] of Object.entries(vuot)) warns.push(`vượt trần biên chế: ${k} (${n} lượt) — sửa "tran" trong .ai-simple/bien-che.json hoặc xem vì sao vai này bị gọi nhiều/lâu`);
  for (const f of feats) if (f.verdict === 'dat' && !rows.some((r) => r.task === f.task && r.agent === 'verifier'))
    warns.push(`${f.task || f.id}: nghiệm thu ghi ĐẠT nhưng sổ không có lượt verifier nào`);
  const K = loadKhach(); if (K) warns.push(...K.raoWarns(root)); // v1.38: dấu vết hook phát hiện (chỉ WARN)
  return warns;
}
// v1.38 C7 — soát chéo sổ: dòng mang `khach` khác khách đã khai của repo → FAIL (khác WARN ở trên). Dòng cũ không có `khach` không bao giờ lệch.
function checkFail(root) { const K = loadKhach(); return K ? K.khachFails(root) : []; }
// ── v1.31.0 phần 5 — SỔ LỆNH CỦA CHỦ + CHỐNG LỆNH LẬT ─────────────────────────────────────────────────
// lenh.jsonl: mỗi câu user gõ (cắt 500, che secret). quyet-dinh.md: điều đã chốt, có dòng thay thế.
function lenhPath(root) { return path.join(root, 'docs', 'team', 'lenh.jsonl'); }
function qdPath(root) { return path.join(root, 'docs', 'team', 'quyet-dinh.md'); }
// v1.33.0 — quyết định HAI CẤP: công ty (QC, mọi dự án trên máy) ở kho người dùng; dự án (QD) trong repo.
// Dự án đi ngược QC thì ghi QD có `ngoai_le: QC-xxx` — không sửa luật chung.
function qcPath() { return path.join(process.env.AI_SIMPLE_USER_HOME || path.join(require('os').homedir(), '.ai-simple-user'), 'quyet-dinh-cong-ty.md'); }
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
function readQD(root) { return readSoQuyetDinh(qdPath(root), 'QD'); }
function readQC() { try { return readSoQuyetDinh(qcPath(), 'QC'); } catch { return []; } }
function readSoQuyetDinh(p, pre) {
  if (!fs.existsSync(p)) return [];
  const qs = [];
  for (const line of fs.readFileSync(p, 'utf8').split(/\r?\n/)) {
    const m = line.match(new RegExp(`^- \\[(${pre}-\\d{3,})\\]\\s*(.*)$`)); if (!m) continue;
    const parts = m[2].split('|').map((x) => x.trim()); const q = { id: m[1], text: parts[0] };
    for (const kv of parts.slice(1)) { const k = kv.match(/^(tinh_nang|ngay|nguon|thay_the|ngoai_le):\s*(.*)$/); if (k) q[k[1]] = k[2].trim(); }
    qs.push(q);
  }
  const replaced = new Set(qs.map((q) => q.thay_the).filter((x) => new RegExp(`^${pre}-\\d+$`).test(x || '')));
  for (const q of qs) q.hieuLuc = !replaced.has(q.id);
  return qs;
}
function findConflict(root, text) {
  const f = low(text);
  const rev = REVERSE.some((w) => hasWord(f, w)); const neg = NEGATE.some((w) => hasWord(f, w));
  if (!rev && !neg) return null;
  const kw = keywords(text); let best = null;
  const qd = readQD(root).filter((x) => x.hieuLuc);
  const ngoaiLe = new Set(qd.map((q) => q.ngoai_le).filter(Boolean)); // QC dự án đã xin ngoại lệ → QD của dự án thay nó
  for (const q of qd.concat(readQC().filter((x) => x.hieuLuc && !ngoaiLe.has(x.id)))) {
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
// v1.36.0 — luật chủ 2026-12-10: link git + "làm theo/cài/lấy" thì repo ngoài phải qua soát an ninh TRƯỚC (kể cả khi chủ yêu cầu).
// Chỉ NHẮC (WARN), không chặn. Sổ: docs/security/nguon-ngoai.md (bảng giữa <!-- so-nguon-ngoai:begin/end -->; cột 1 repo, cột 5 màu).
const REPO_URL_RE = /(?:github\.com|gitlab\.com|bitbucket\.org)[/:]([\w.-]+)\/([\w.-]+)/gi;
const DUNG_REPO = ['làm theo', 'cài', 'lấy', 'dùng', 'clone', 'install', 'nạp', 'nội hoá', 'áp dụng', 'học theo', 'chép', 'thử'];
function mauTrongSo(root, repo) {
  let txt = ''; try { txt = fs.readFileSync(path.join(root, 'docs', 'security', 'nguon-ngoai.md'), 'utf8'); } catch { return ''; }
  const m = txt.match(/so-nguon-ngoai:begin([\s\S]*?)so-nguon-ngoai:end/); if (!m) return '';
  let mau = '';
  for (const l of m[1].split(/\r?\n/)) {
    const c = l.split('|'); if (c.length < 7) continue;
    if (c[1].trim().split(/[\s(]/)[0].toLowerCase() !== repo) continue;
    mau = /ĐỎ/.test(c[5]) ? 'DO' : /XANH|VÀNG/.test(c[5]) ? 'OK' : mau;   // dòng cuối của repo thắng
  }
  return mau;
}
function nhacSoatNguon(root, text) {
  const t = low(text); if (!DUNG_REPO.some((w) => hasWord(t, w))) return '';
  const chua = new Set(), doRepo = new Set();
  for (const m of String(text).matchAll(REPO_URL_RE)) {
    const repo = (m[1] + '/' + m[2].replace(/\.git$/i, '')).replace(/\.+$/, '').toLowerCase();
    const mau = mauTrongSo(root, repo); if (mau === 'DO') doRepo.add(repo); else if (mau !== 'OK') chua.add(repo);
  }
  const out = [];
  if (doRepo.size) out.push(`ai-simple: ${[...doRepo].slice(0, 3).join(', ')} đã ĐỎ ở docs/security/nguon-ngoai.md — DỪNG, không cài/chạy/làm theo; báo chủ.`);
  if (chua.size) out.push(`ai-simple: Repo ngoài ${[...chua].slice(0, 3).join(', ')} chưa có dòng XANH/VÀNG ở docs/security/nguon-ngoai.md. Luật chủ 2026-12-10 (áp cả khi chủ yêu cầu): giao security-expert soát tĩnh trước, báo chủ XANH/VÀNG/ĐỎ + commit rồi mới làm; ĐỎ thì dừng. Chưa soát thì không cài, không chạy script của repo đó.`);
  return out.join('\n');
}
// ── v1.40 — NHẮC BẢN MỚI trong hook UserPromptSubmit ─────────────────────────────────────────────────────
// Gốc lỗi (đo 12/12/2026: 10 repo tụt 1.1–1.38 mà không ai biết): kênh báo bản mới chỉ nằm trong `doctor` (không ai tự chạy) và hỏi
// npm/GitHub (nguồn thật nay là xưởng cục bộ, ADR 0026). Nguồn "bản mới nhất" là TỆP CỤC BỘ — không gọi mạng trong hook.
const semverCmp = (a, b) => { const pa = String(a).split('.').map((n) => parseInt(n, 10) || 0); const pb = String(b).split('.').map((n) => parseInt(n, 10) || 0); for (let i = 0; i < 3; i++) if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0); return 0; };
const userHomeDir = () => process.env.AI_SIMPLE_USER_HOME || path.join(require('os').homedir(), '.ai-simple-user');
// Bản mới nhất máy này biết: số lớn hơn giữa `cong-ty.json › version` và package.json của xưởng khai ở `cong-ty.json › xuong`. Không đọc được → null.
function latestLocal(home = userHomeDir()) {
  try {
    const c = JSON.parse(fs.readFileSync(path.join(home, 'cong-ty.json'), 'utf8'));
    let best = typeof c.version === 'string' && /^\d+\.\d+\.\d+/.test(c.version) ? c.version : null; let xuong = null;
    if (typeof c.xuong === 'string' && c.xuong) {
      try { const v = JSON.parse(fs.readFileSync(path.join(c.xuong, 'package.json'), 'utf8')).version; xuong = c.xuong; if (typeof v === 'string' && /^\d+\.\d+\.\d+/.test(v) && (!best || semverCmp(v, best) > 0)) best = v; } catch { /* xưởng đã dời/đổi tên → bỏ qua, dùng số trong cong-ty.json */ }
    }
    return best ? { version: best, xuong } : null;
  } catch { return null; }
}
// Bản ai-simple đang cài ở repo = dấu `ai-simple-version` ở 5 dòng đầu hook pre-commit (hoặc doc-health-report). Chưa cài/thiếu dấu → null.
function repoVersion(root) {
  for (const f of ['.githooks/pre-commit', 'scripts/doc-health-report.sh']) {
    try { const m = fs.readFileSync(path.join(root, f), 'utf8').split('\n').slice(0, 5).join('\n').match(/ai-simple-version:\s*([0-9][0-9a-zA-Z.\-]*)/); if (m) return m[1]; } catch { /* thiếu tệp → thử tệp kế */ }
  }
  return null;
}
// Một dòng ngữ cảnh cho AI, tối đa MỘT lần mỗi phiên (sổ nhỏ ở ~/.ai-simple-user/da-nhac-ban-moi.json). Im lặng khi: khớp/repo mới hơn, repo chưa cài,
// không đọc được xưởng, không có session_id (không có khoá "một lần"), hoặc không ghi được sổ (thà im còn hơn nhắc mỗi lượt).
function nhacBanMoi(root, phien, home = userHomeDir()) {
  try {
    if (!phien) return '';
    const lat = latestLocal(home); if (!lat) return '';
    const cur = repoVersion(root); if (!cur || semverCmp(lat.version, cur) <= 0) return '';
    const sp = path.join(home, 'da-nhac-ban-moi.json'); let seen = {};
    try { seen = JSON.parse(fs.readFileSync(sp, 'utf8')); if (!seen || typeof seen !== 'object' || Array.isArray(seen)) seen = {}; } catch { /* chưa có sổ */ }
    const key = `${phien}|${lat.version}`; if (seen[key]) return '';
    seen[key] = Date.now();
    const keep = Object.entries(seen).sort((a, b) => b[1] - a[1]).slice(0, 40);
    try { fs.mkdirSync(home, { recursive: true }); fs.writeFileSync(sp, JSON.stringify(Object.fromEntries(keep))); } catch { return ''; }
    const cmd = lat.xuong && fs.existsSync(path.join(lat.xuong, 'bin', 'ai-simple.js')) ? `node "${path.join(lat.xuong, 'bin', 'ai-simple.js')}" update` : 'npx ai-simple update';
    return `ai-simple: xưởng đã lên v${lat.version}, repo này đang v${cur} — chạy \`${cmd}\` rồi làm mục RE-APPLY (in cuối lệnh) trước khi làm việc khác.`;
  } catch { return ''; }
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
  const gy = [goiYGiao(raw), nhacSoatNguon(root, raw), nhacBanMoi(root, phien)].filter(Boolean).join('\n'); const plus = (m) => [m, gy].filter(Boolean).join('\n');
  if (q && q.id.startsWith('QC-')) return plus( `ai-simple: Lệnh này có thể ngược LUẬT CÔNG TY ${q.id} (ngày ${q.ngay || '?'}: ${q.text}). Hỏi lại chủ một câu. Chỉ dự án này khác thì ghi \`npx ai-simple team chot "<điều>" --ngoai-le ${q.id}\` (không sửa luật chung); đổi cho mọi dự án thì \`team chot --cong-ty "<điều mới>" --thay ${q.id}\`.`);
  return plus(q ? `ai-simple: Lệnh này có thể ngược ${q.id} (ngày ${q.ngay || '?'}: ${q.text}). Hỏi lại chủ một câu: thay ${q.id} hay giữ? Thay thì ghi \`npx ai-simple team chot "<điều mới>" --thay ${q.id}\`.` : '');
}
function cmdChot(root, o, now) {
  const cty = !!o['cong-ty'];
  const text = String((cty && typeof o['cong-ty'] === 'string' ? [o['cong-ty']] : []).concat(o._.slice(1)).join(' ') || '').replace(/[\r\n|]+/g, ' ').trim();
  if (!text) return { code: 2, out: 'dùng: ai-simple team chot "<điều đã chốt>" [--tinh-nang NNN] [--thay QD-xxx] [--ngoai-le QC-xxx] | team chot --cong-ty "<điều>" [--thay QC-xxx]' };
  const pre = cty ? 'QC' : 'QD'; const file = cty ? qcPath() : qdPath(root);
  const qs = cty ? readQC() : readQD(root);
  if (o.thay && !qs.some((q) => q.id === o.thay)) return { code: 2, out: `không có ${o.thay} trong ${cty ? file : path.relative(root, file)}` };
  if (o['ngoai-le'] && (cty || !readQC().some((q) => q.id === o['ngoai-le']))) return { code: 2, out: cty ? '--ngoai-le chỉ dùng cho quyết định dự án' : `không có ${o['ngoai-le']} trong ${qcPath()}` };
  const n = qs.reduce((m, q) => Math.max(m, parseInt(q.id.slice(3), 10)), 0) + 1; const id = `${pre}-${String(n).padStart(3, '0')}`;
  const tn = o['tinh-nang'] && o['tinh-nang'] !== true ? `F-${String(o['tinh-nang']).replace(/^F-/, '').padStart(3, '0')}` : '-';
  const last = readJsonlTail(lenhPath(root)).pop();
  let line = `- [${id}] ${maskSecrets(text)} | tinh_nang: ${tn} | ngay: ${now.slice(0, 10)} | nguon: ${last ? 'lenh ' + last.ts : 'tay'}`;
  if (o.thay) line += ` | thay_the: ${o.thay}`;
  if (o['ngoai-le']) line += ` | ngoai_le: ${o['ngoai-le']}`;
  const p = file; fs.mkdirSync(path.dirname(p), { recursive: true });
  if (!fs.existsSync(p)) fs.writeFileSync(p, `# Quyết định đã chốt${cty ? ' — CẤP CÔNG TY (mọi dự án trên máy)' : ''}\n\n<!-- ai-simple team chot${cty ? ' --cong-ty' : ''} ghi; dòng có thay_the làm dòng cũ hết hiệu lực. Không xoá dòng cũ.${cty ? ' Dự án đi ngược ghi QD có ngoai_le: QC-xxx.' : ''} -->\n`);
  fs.appendFileSync(p, line + '\n');
  return { code: 0, out: `đã chốt ${id}${o.thay ? ` (thay ${o.thay})` : ''}` };
}
function listQD(root, tn) {
  const f = tn && tn !== true ? `F-${String(tn).replace(/^F-/, '').padStart(3, '0')}` : '';
  const qs = readQD(root).filter((q) => q.hieuLuc && (!f || q.tinh_nang === f));
  const ngoaiLe = new Map(qs.filter((q) => q.ngoai_le).map((q) => [q.ngoai_le, q.id]));
  const qc = readQC().filter((q) => q.hieuLuc);
  const L = ['── quyết định còn hiệu lực' + (f ? ' · ' + f : ''), '  Cấp công ty (QC, mọi dự án):'];
  L.push(...(qc.length ? qc.map((q) => `    ${q.id} ${q.text} (${q.ngay || '?'})${ngoaiLe.has(q.id) ? ` — dự án này ngoại lệ qua ${ngoaiLe.get(q.id)}` : ''}`) : ['    (chưa có)']));
  L.push('  Cấp dự án (QD):');
  L.push(...(qs.length ? qs.map((q) => `    ${q.id} ${q.text} (${q.ngay || '?'}${q.tinh_nang && q.tinh_nang !== '-' ? ' · ' + q.tinh_nang : ''}${q.ngoai_le ? ' · ngoại lệ ' + q.ngoai_le : ''})`) : ['    (chưa có)']));
  return L.join('\n');
}

// ── v1.32.0 — BÁO CÁO CHO CHỦ: khuôn cố định giám đốc (phiên chính) dán vào câu trả lời.
// Máy điền phần đếm được (ai làm, lượt, đạt lần đầu, nghiệm thu, việc còn thiếu, lệnh có thể lật QD);
// phần cần phán đoán (đã làm gì, lệnh kiểm nào) để chỗ <điền> — máy không bịa kết quả kiểm.
function baoCao(root, o) {
  const tn = o['tinh-nang'] && o['tinh-nang'] !== true ? `F-${String(o['tinh-nang']).replace(/^F-/, '').padStart(3, '0')}` : '';
  const ph = typeof o.phien === 'string' ? o.phien : '';
  const raw = readLedger(root).filter((r) => (!tn || r.tinh_nang === tn || r.task === tn) && (!ph || String(r.phien || '').startsWith(ph)));
  const rows = raw.map(norm).filter((r) => r.result !== 'xong');
  const A = new Map();
  for (const r of rows) {
    if (r.agent === 'main') continue;
    const a = A.get(r.agent) || { luot: 0, kq: [] }; A.set(r.agent, a);
    if (r.result === 'giao') a.luot++; else a.kq.push(r.result);
  }
  let f = null;
  if (tn) { try { f = (require(path.join(__dirname, 'feature.js')).status(root, tn).rows || [])[0] || null; } catch { /* bản chép hook không có feature.js */ } }
  const L = [`## Báo cáo cho anh${tn ? ' — ' + tn : ''}${ph ? ' · phiên ' + ph : ''}`, '', '**Đã làm**', '- <điền 1–3 dòng: việc đã xong, nói bằng lời của chủ>', ''];
  L.push('**Kết quả kiểm**', '- `<lệnh kiểm>` — <đạt / không đạt>');
  if (f) L.push(`- nghiệm thu (verifier): ${{ dat: 'ĐẠT', 'chua-dat': 'CHƯA ĐẠT', 'chua-co': 'chưa có' }[f.verdict]}${f.converged ? ' · đã hội tụ' : ''}`);
  L.push('', '**Ai đã làm**');
  if (!A.size) L.push('- (sổ chưa có lượt giao nào khớp bộ lọc)');
  else {
    L.push('| Vai | Lượt | Đạt lần đầu | Chưa đạt |', '|---|---|---|---|');
    for (const [a, v] of A) {
      const first = v.kq.find((x) => x !== 'tra');
      L.push(`| ${a} | ${v.luot} | ${first === 'dat' ? 'có' : first ? 'không' : '—'} | ${v.kq.filter((x) => x === 'chua-dat').length} |`);
    }
  }
  const q = [];
  if (f) {
    const dir = path.join(root, 'docs', 'features', f.id);
    const ct = fs.existsSync(path.join(dir, 'con-thieu.md')) ? fs.readFileSync(path.join(dir, 'con-thieu.md'), 'utf8') : '';
    for (const m of (ct.match(/^- \[ \] .+$/gm) || [])) q.push(m.slice(6, 160));
  }
  const stuck = [...A].filter(([, v]) => v.kq.filter((x) => x === 'chua-dat').length >= MAX_REWORK).map(([a]) => a);
  for (const a of stuck) q.unshift(`${a} chưa đạt ≥ ${MAX_REWORK} lượt — anh quyết: đổi cách làm, thu hẹp, hay dừng?`);
  const lat = readJsonlTail(lenhPath(root)).filter((r) => r.lat && (!tn || r.tinh_nang === tn) && (!ph || String(r.phien || '').startsWith(ph)));
  for (const r of lat.slice(-2)) q.unshift(`Lệnh "${String(r.text).slice(0, 60)}" có thể ngược ${r.lat} — thay hay giữ?`);
  L.push('', '**Còn thiếu / cần anh quyết** (tối đa 3)');
  L.push(...(q.length ? q.slice(0, 3).map((x) => '- ' + x) : ['- không']));
  L.push('', '**Link**', f ? `- hồ sơ: docs/features/${f.id}/` : '- hồ sơ: <không có hoặc điền>', '- PR: <điền nếu có>');
  return L.join('\n');
}

// ── v1.32.0 — THI ĐUA (best-of-N): giám đốc giao CÙNG đề cho 2–3 vai, ghi trong mô tả lượt giao
// "[thi-dua <nhom> p1]"; người chấm (không phải người làm) trả dòng "Chọn: p2". Hook bóc ra trường nhom/phuong_an/chon.
function thiDuaOf(text) {
  const m = String(text || '').match(/\[thi-dua\s+([A-Za-z0-9._-]{1,30})\s+(p[1-3])\]/i);
  return m ? { nhom: m[1], phuong_an: m[2].toLowerCase() } : null;
}
function chonOf(text) {
  const m = String(text || '').match(/(?:^|\n)\s*\**\s*Chọn:\s*\**\s*(p[1-3])\b/i);
  return m ? m[1].toLowerCase() : '';
}
function nhomCham(text) { const m = String(text || '').match(/\[cham\s+([A-Za-z0-9._-]{1,30})\]/i); return m ? m[1] : ''; }
// Đếm "được chọn": mỗi dòng có chon + nhom → vai đã làm phương án đó trong nhóm đó được +1.
function duocChon(rows) {
  const by = {};
  for (const c of rows.filter((r) => r.chon && r.nhom)) {
    const who = rows.find((r) => r.nhom === c.nhom && r.phuong_an === c.chon && r.agent !== c.agent);
    if (who) by[who.agent] = (by[who.agent] || 0) + 1;
  }
  return by;
}

// ── v1.32.0 — TRÌNH LÃNH ĐẠO: một trang ≤ ~12 dòng. Dữ liệu do người chấm ghi ở
// docs/features/<id>/trinh.json hoặc docs/team/trinh-<nhom>.json:
// {"can_quyet":"…","pa":[{"ten":"…","duoc":"…","mat":"…","chi_phi":"…","rui_ro":"…","diem":8.5}],"de_xuat":"p2","ly_do":"…","anh":["…png"]}
const O_MAX = 8;
function trinh(root, o) {
  const tn = o['tinh-nang'] && o['tinh-nang'] !== true ? String(o['tinh-nang']).replace(/^F-/, '').padStart(3, '0') : '';
  const nhom = typeof o.nhom === 'string' ? o.nhom : '';
  let file = '';
  if (tn) { const fd = path.join(root, 'docs', 'features'); const id = fs.existsSync(fd) ? fs.readdirSync(fd).find((x) => x.startsWith(tn + '-')) : ''; if (id) file = path.join('docs', 'features', id, 'trinh.json'); }
  else if (nhom) file = path.join('docs', 'team', `trinh-${nhom}.json`);
  if (!file) return { code: 2, out: 'dùng: ai-simple team trinh --tinh-nang NNN | --nhom X' };
  let d; try { d = JSON.parse(fs.readFileSync(path.join(root, file), 'utf8')); } catch { return { code: 2, out: `chưa có/hỏng ${file} — người chấm ghi theo khuôn ở đầu hàm trinh() (lib/team.js)` }; }
  const pa = Array.isArray(d.pa) ? d.pa.slice(0, 3) : [];
  if (pa.length < 2) return { code: 2, out: `${file}: cần 2–3 phương án trong "pa"` };
  const warns = [];
  const cell = (v, what) => {
    const w = String(v == null ? '—' : v).replace(/[|\r\n]+/g, ' ').trim().split(/\s+/);
    if (w.length > O_MAX) { warns.push(`ô "${what}" ${w.length} chữ > ${O_MAX}, đã cắt — viết lại ngắn`); return w.slice(0, O_MAX).join(' ') + '…'; }
    return w.join(' ');
  };
  const name = (p, i) => cell(p.ten || `PA${i + 1}`, `tên PA${i + 1}`);
  const L = [`Cần anh quyết: ${String(d.can_quyet || '<1 câu>').trim()}`, '',
    `| | ${pa.map((p, i) => `PA${i + 1} ${name(p, i)}`).join(' | ')} |`, `|---|${pa.map(() => '---').join('|')}|`];
  for (const [k, lab] of [['duoc', 'Được'], ['mat', 'Mất'], ['chi_phi', 'Chi phí/thời gian'], ['rui_ro', 'Rủi ro']]) L.push(`| ${lab} | ${pa.map((p, i) => cell(p[k], `${lab} PA${i + 1}`)).join(' | ')} |`);
  let de = d.de_xuat || '';
  if (!de && nhom) { const c = readRows(root).filter((r) => r.nhom === nhom && r.chon).pop(); if (c) de = c.chon; }
  const di = /^p([1-3])$/i.test(de) ? parseInt(de.slice(1), 10) - 1 : -1;
  L.push('', `Đề xuất: ${di >= 0 && pa[di] ? `PA${di + 1}` : '<PA?>'} — ${String(d.ly_do || '<lý do 1 câu>').trim()}. Điểm chấm: ${pa.map((p) => (typeof p.diem === 'number' ? p.diem : '?')).join(' / ')}.`);
  if (Array.isArray(d.anh) && d.anh.length) L.push(`Ảnh so sánh: ${d.anh.join(', ')}`);
  L.push(`Chi tiết: ${path.dirname(file).replace(/\\/g, '/')}/`, 'Anh trả lời "PA1/PA2/PA3" là đủ.');
  return { code: 0, out: L.join('\n') + (warns.length ? '\n\n' + warns.map((w) => 'CẢNH BÁO ' + w).join('\n') : ''), warns };
}

// ── v1.32.0 — TRỰC BAN: đọc sổ trực mới nhất (sre-monitor) + hộp thư khách (cskh) → Bản tin sáng ≤ 12 dòng.
// Không gọi mạng: chỉ đọc file các vai trực đã ghi. Thiếu file nào thì nói thiếu, không đoán.
const DEN = { xanh: 'xanh', 'vàng': 'vàng', vang: 'vàng', 'đỏ': 'đỏ', do: 'đỏ' };
function readTrucBan(root) {
  const dir = path.join(root, 'docs', 'ops', 'truc-ban');
  const f = fs.existsSync(dir) ? fs.readdirSync(dir).filter((x) => /^\d{4}-\d{2}-\d{2}\.md$/.test(x)).sort().pop() : '';
  if (!f) return null;
  const t = fs.readFileSync(path.join(dir, f), 'utf8');
  const he = [];
  for (const line of t.split(/\r?\n/)) {
    const c = line.split('|').map((x) => x.trim()); if (c.length < 4) continue;
    const den = DEN[low(c[2]).replace(/[^\p{L}]/gu, '')]; if (!den || !c[1] || /^hệ$/i.test(c[1])) continue;
    he.push({ ten: c[1], den, ghi: (c[5] || c[3] || '').slice(0, 60) });
  }
  const suCo = ((t.split(/^## Sự cố mở\s*$/m)[1] || '').split(/^## /m)[0].match(/^- .+$/gm) || []).filter((x) => !/^- (không|\(không)/i.test(x)).map((x) => x.slice(2, 100));
  return { ngay: f.slice(0, 10), he, suCo };
}
function readHopThu(root) {
  const p = path.join(root, 'docs', 'khach-hang', 'hop-thu.md');
  if (!fs.existsSync(p)) return null;
  const t = fs.readFileSync(p, 'utf8');
  const moi = parseInt((t.match(/Mới:\s*(\d+)/) || [])[1] || '0', 10);
  const top = ((t.split(/^## Top vấn đề\s*$/m)[1] || '').split(/^## /m)[0].match(/^(?:- |\d+\. ).+$/gm) || []).slice(0, 3).map((x) => x.replace(/^(?:- |\d+\. )/, '').slice(0, 90));
  return { moi, top };
}
function trucBan(root) {
  const tb = readTrucBan(root); const ht = readHopThu(root);
  const L = [`Bản tin sáng${tb ? ' ' + tb.ngay : ''}`];
  if (!tb) L.push('Hệ thống: chưa có sổ trực (giao sre-monitor ghi docs/ops/truc-ban/<ngày>.md)');
  else {
    const xau = tb.he.filter((h) => h.den !== 'xanh');
    const tong = tb.he.some((h) => h.den === 'đỏ') ? 'ĐỎ' : xau.length ? 'VÀNG' : 'XANH';
    L.push(`Hệ thống: ${tong} — ${tb.he.map((h) => `${h.ten} ${h.den}`).join(' · ') || 'sổ không có dòng đèn'}`);
    for (const h of xau.slice(0, 3)) L.push(`  ${h.den === 'đỏ' ? 'ĐỎ' : 'vàng'} ${h.ten}: ${h.ghi || '—'}`);
    if (tb.suCo.length) L.push(`Sự cố mở: ${tb.suCo.length} — ${tb.suCo[0]}`);
  }
  if (!ht) L.push('Khách: chưa có hộp thư (giao cskh ghi docs/khach-hang/hop-thu.md)');
  else { L.push(`Khách: ${ht.moi} phản hồi mới`); for (const x of ht.top) L.push(`  ${x}`); }
  L.push('Cần anh quyết: <điền hoặc "không">');
  return L.slice(0, 12).join('\n');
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
  if (!process.env.AI_SIMPLE_USER_HOME) process.env.AI_SIMPLE_USER_HOME = path.join(require('os').tmpdir(), 'team-khong-co-cong-ty-' + process.pid); // QC thật của máy không làm lệch fixture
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
  ok('merge settings: giữ hook + quyền có sẵn, thêm Pre/Post/UserPromptSubmit', m0.state === 'added' && j0.permissions.allow[0] === 'Bash(ls)' && j0.hooks.PreToolUse.length === 2 && j0.hooks.PreToolUse[0].matcher === 'Bash' && j0.hooks.PostToolUse.length === 2 && j0.hooks.UserPromptSubmit.length === 1 && !j0.hooks.UserPromptSubmit[0].matcher);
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
  ok('v1.40: giao frontend-dev khi hồ sơ có giao diện mà chủ chưa duyệt bản → WARN trạm duyệt', /F-001: giao frontend-dev khi chủ chưa duyệt bản xin duyệt/.test(check(c).join('\n')));
  fs.writeFileSync(path.join(c, 'docs', 'features', '001-co-giao-dien', '02c-chu-duyet.md'), '# Chủ duyệt\nKết luận: DUYỆT\n');
  ok('v1.40: chủ đã ghi DUYỆT → hết WARN trạm duyệt (chống-oan)', !/chủ chưa duyệt bản/.test(check(c).join('\n')));
  ok('v1.40: hồ sơ F-002 không giao vai dựng → không WARN trạm duyệt (chống-oan)', !/F-002: giao .* chủ chưa duyệt/.test(check(c).join('\n')));
  // v1.40 — bước prototype-planner + flow-map sạch giữa design-spec và dựng
  ok('v1.40: giao frontend-dev khi chưa có lượt prototype-planner và hồ sơ chưa nối luồng → WARN', /F-001: giao frontend-dev khi chưa có lượt prototype-planner/.test(check(c).join('\n')));
  ok('v1.40: hồ sơ F-002 (không giao vai dựng) và fix nhỏ không tính năng → không WARN bước này (chống-oan)', !/F-002: giao .* prototype-planner/.test(check(c).join('\n')) && !/fix-nho.*prototype-planner/.test(check(c).join('\n')));
  W({ at: '2026-12-05T02:03:00Z', task: 'F-001', agent: 'prototype-planner', result: 'giao' });
  ok('v1.40: có lượt prototype-planner TRƯỚC lượt dựng (kể cả ghi sổ sau) → hết WARN thiếu bước', !/chưa có lượt prototype-planner/.test(check(c).join('\n')));
  const flowsF = path.join(c, 'docs', 'features', '001-co-giao-dien', 'flows.json');
  fs.writeFileSync(flowsF, JSON.stringify({ start: 'a', screens: [{ id: 'a', goal: 'g', states: ['trống', 'đang tải', 'lỗi'], elements: [{ id: 'b', label: 'Chết', kind: 'button', primary: true }] }, { id: 'mo', goal: 'g', states: ['trống', 'đang tải', 'lỗi'], elements: [] }] }));
  const rdF = path.join(c, 'docs', 'features', '001-co-giao-dien', 'README.md'); const rdOld = fs.readFileSync(rdF, 'utf8');
  fs.writeFileSync(rdF, rdOld.replace(/^- luong:.*$/m, '- luong: docs/features/001-co-giao-dien/flows.json'));
  ok('v1.40: luồng đã nối nhưng flow-map còn nút chưa đi đâu / màn mồ côi → WARN "chưa sạch", trả prototype-planner', /F-001: giao frontend-dev khi flow-map của 001-co-giao-dien chưa sạch/.test(check(c).join('\n')));
  fs.writeFileSync(flowsF, JSON.stringify({ start: 'a', screens: [{ id: 'a', goal: 'g', states: ['trống', 'đang tải', 'lỗi'], elements: [{ id: 'b', label: 'Tới', kind: 'button', primary: true, to: 'h' }] }, { id: 'h', goal: 'g', states: ['trống', 'đang tải', 'lỗi'], elements: [{ id: 'c', label: 'Về', kind: 'button', primary: true, to: 'a' }] }], flows: [{ id: 'F1', steps: ['a', 'h'] }] }));
  ok('v1.40: flow-map sạch → hết WARN (chống-oan)', !/flow-map của .* chưa sạch/.test(check(c).join('\n')));
  fs.writeFileSync(flowsF, 'không phải JSON');
  ok('v1.40: file luồng không đọc được → im lặng, không throw (chống-oan)', !/chưa sạch/.test(check(c).join('\n')));
  // phần 5 — sổ lệnh + chống lệnh lật
  const envc = { CLAUDE_PROJECT_DIR: c };
  ok('chot: thêm QD-001, QD-002; --thay QD lạ bị từ chối', cmdChot(c, { _: ['chot', 'Dùng màu xanh dương cho nút chính'], 'tinh-nang': '1' }, '2026-12-05T05:00:00Z').code === 0
    && cmdChot(c, { _: ['chot', 'Không dùng bóng đổ trang trí ở thẻ'] }, '2026-12-05T05:01:00Z').code === 0 && cmdChot(c, { _: ['chot', 'x'], thay: 'QD-999' }, '2026-12-05T05:02:00Z').code === 2);
  const P = (t) => runHook('prompt', JSON.stringify({ session_id: 's9', prompt: t }), envc);
  ok('lật: "thôi, đổi lại nút chính màu đỏ" → nhắc QD-001', /ngược QD-001/.test(P('thôi, đổi lại nút chính màu đỏ đi')));
  ok('lật: "quay lại dùng bóng đổ ở thẻ" → nhắc QD-002', /ngược QD-002/.test(P('quay lại dùng bóng đổ ở thẻ')));
  ok('chống-oan: lệnh không liên quan có "không" → không nhắc', !/ngược/.test(P('không cần viết test cho file cấu hình')));
  ok('chống-oan: nhắc lại cùng chiều → không nhắc', !/ngược/.test(P('nhớ dùng màu xanh dương cho nút chính nhé')) && !/ngược/.test(P('bỏ bóng đổ trang trí ở thẻ nhé')));
  // v1.36.0 — soát an ninh repo ngoài: nhắc khi link git + động từ dùng; im khi đã XANH/VÀNG, hoặc không có động từ
  ok('soát nguồn ngoài: "cài https://github.com/foo/bar" mà sổ chưa có → nhắc', /foo\/bar chưa có dòng XANH\/VÀNG/.test(P('cài giúp anh https://github.com/foo/bar rồi dùng luôn')));
  fs.mkdirSync(path.join(c, 'docs', 'security'), { recursive: true });
  fs.writeFileSync(path.join(c, 'docs', 'security', 'nguon-ngoai.md'), '<!-- so-nguon-ngoai:begin -->\n| Repo | Mục đích | Commit | Ngày | Màu | Điều kiện | Báo cáo |\n|---|---|---|---|---|---|---|\n| foo/baz | cai | ' + 'a'.repeat(40) + ' | 2026-12-10 | VÀNG | tắt telemetry | r |\n| foo/xau | cai | ' + 'b'.repeat(40) + ' | 2026-12-10 | ĐỎ | — | r |\n<!-- so-nguon-ngoai:end -->\n');
  ok('chống-oan: repo đã VÀNG ở sổ (kể cả viết hoa tên, có .git) → không nhắc', !/chưa có dòng/.test(P('làm theo https://github.com/Foo/Baz.git nhé')));
  ok('chống-oan: link git không có động từ dùng (chỉ xem issue) → không nhắc', !/chưa có dòng|ĐỎ/.test(P('xem issue https://github.com/foo/bar/issues/3 giúp anh')));
  ok('repo ĐỎ ở sổ → nhắc DỪNG', /foo\/xau đã ĐỎ.*DỪNG/.test(P('cài https://github.com/foo/xau')));
  P('mật khẩu: Hunter2xyz token=abcd1234efgh sk-ant-api03-AAAAAAAAAAAAAAAAAAAA');
  const lenh = fs.readFileSync(lenhPath(c), 'utf8');
  ok('che secret trong lenh.jsonl (mật khẩu, token, khoá sk-)', !/Hunter2xyz|abcd1234efgh|sk-ant/.test(lenh) && /\*\*\*/.test(lenh));
  ok('lệnh gắn tính năng: câu đầu nhắc F-001 thì câu sau cùng phiên kế thừa', (() => { P('làm tiếp F-001'); P('sửa nhãn nút'); const l = fs.readFileSync(lenhPath(c), 'utf8').trim().split('\n').map((x) => JSON.parse(x)); return l[l.length - 1].tinh_nang === 'F-001'; })());
  cmdChot(c, { _: ['chot', 'Dùng màu đỏ cho nút chính'], thay: 'QD-001' }, '2026-12-05T06:00:00Z');
  ok('--thay làm QD cũ hết hiệu lực; quyet-dinh chỉ liệt kê còn hiệu lực', !/QD-001/.test(listQD(c)) && /QD-003/.test(listQD(c)) && !P('thôi đổi lại nút chính màu xanh dương').includes('QD-001'));
  // v1.33.0 — quyết định hai cấp (QC công ty ở kho người dùng giả)
  const uh = fs.mkdtempSync(path.join(require('os').tmpdir(), 'team-uh-')); const oldUH = process.env.AI_SIMPLE_USER_HOME; process.env.AI_SIMPLE_USER_HOME = uh;
  try {
    ok('chot --cong-ty: ghi QC-001 vào kho người dùng, không vào repo', cmdChot(c, { _: ['chot'], 'cong-ty': 'Không dùng font Be Vietnam Pro ở giao diện' }, '2026-12-05T06:10:00Z').code === 0 && fs.existsSync(path.join(uh, 'quyet-dinh-cong-ty.md')) && !/QC-001/.test(fs.readFileSync(qdPath(c), 'utf8')));
    ok('lật QC: "quay lại dùng font Be Vietnam Pro" → nhắc LUẬT CÔNG TY + cách xin ngoại lệ', /LUẬT CÔNG TY QC-001[\s\S]*--ngoai-le QC-001/.test(P('quay lại dùng font Be Vietnam Pro cho giao diện')));
    ok('--ngoai-le QC lạ bị từ chối', cmdChot(c, { _: ['chot', 'x'], 'ngoai-le': 'QC-999' }, '2026-12-05T06:11:00Z').code === 2);
    cmdChot(c, { _: ['chot', 'Dự án này dùng font Be Vietnam Pro theo nhận diện khách'], 'ngoai-le': 'QC-001' }, '2026-12-05T06:12:00Z');
    ok('dự án có QD ngoại lệ → QC không còn nhắc ở dự án này; quyet-dinh liệt kê hai cấp', !/QC-001/.test(P('quay lại dùng font Be Vietnam Pro cho giao diện')) && /Cấp công ty[\s\S]*QC-001[\s\S]*ngoại lệ qua QD-004[\s\S]*Cấp dự án[\s\S]*QD-004/.test(listQD(c)));
  } finally { if (oldUH === undefined) delete process.env.AI_SIMPLE_USER_HOME; else process.env.AI_SIMPLE_USER_HOME = oldUH; fs.rmSync(uh, { recursive: true, force: true }); }
  // v1.33.0 — gợi ý định tuyến + đo PM tự làm
  ok('gợi ý: "làm lại màn hình danh sách tàu cho đẹp hơn" → ui-expert rồi frontend-dev', /Gợi ý giao: ui-expert rồi frontend-dev/.test(goiYGiao('làm lại màn hình danh sách tàu cho đẹp hơn')));
  ok('gợi ý: "thêm migration bảng giá cá theo ngày" → db-expert', /db-expert/.test(goiYGiao('thêm migration bảng giá cá theo ngày')));
  ok('CHỐNG ỒN: câu hỏi / câu ngắn / lệnh slash → không gợi ý', goiYGiao('tại sao màn hình này chậm vậy') === '' && goiYGiao('màn này có nên đổi màu không?') === '' && goiYGiao('sửa nút') === '' && goiYGiao('/giao làm màn mới cho đẹp') === '');
  ok('hook prompt in gợi ý (additionalContext) cho câu lệnh thường', /Gợi ý giao/.test(P('sửa lỗi bấm nút lưu không ăn ở màn đơn hàng')));
  const E = (o) => runHook('pm', JSON.stringify(Object.assign({ session_id: 'sPM', tool_name: 'Edit' }, o)), envc);
  P('làm tiếp F-003 phần màn chi tiết'); // phiên sPM? gắn tính năng theo phiên
  runHook('prompt', JSON.stringify({ session_id: 'sPM', prompt: 'làm F-003 nhé' }), envc);
  E({ tool_input: { file_path: path.join(c, 'docs', 'x.md') } });
  E({ agent_id: 'a1', agent_type: 'coder', tool_input: { file_path: path.join(c, 'src', 'sub.ts') } });
  for (const f of ['a', 'b', 'c', 'd']) E({ tool_input: { file_path: path.join(c, 'src', f + '.ts') } });
  const pmr = pmEdits(c);
  ok('pm-tu-sua: ghi 4 file src của phiên chính; bỏ docs/ và lượt có agent_id (subagent)', pmr.length === 4 && pmr.every((r) => r.file.startsWith('src/') && r.tinh_nang === 'F-003'));
  ok('pm-tu-sua không lẫn vào lượt giao (status/kpi không có vai khong-ro)', !/khong-ro/.test(kpi(c)) && /PM tự làm: 4 file/.test(kpi(c)));
  ok('check: F-003 PM sửa >3 file mã không giao ai → WARN (không chặn)', check(c).some((w) => /F-003: PM tự sửa 4 file/.test(w)));
  ok('settings ghép thêm PostToolUse "Edit|Write|MultiEdit" → hook pm', /"Edit\|Write\|MultiEdit"[\s\S]*hook pm/.test(mergeSettingsText('').text));
  // hook thật qua tiến trình con: exit 0 kể cả stdin hỏng, nhanh
  const { spawnSync } = require('child_process');
  const t0 = Date.now(); const hp = spawnSync(process.execPath, [__filename, 'hook', 'post'], { input: 'khong-phai-json', env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: c }), encoding: 'utf8' });
  ok(`hook qua CLI: stdin hỏng vẫn exit 0 (${Date.now() - t0}ms, gồm khởi động node)`, hp.status === 0);
  // v1.32.0 — thi đua + trình
  for (const [i, v] of [['p1', 'ui-expert'], ['p2', 'frontend-dev'], ['p3', 'coder']].entries()) runHook('pre', JSON.stringify({ session_id: 'sT', tool_name: 'Agent', tool_use_id: 'td' + i, tool_input: { subagent_type: v[1], description: `[thi-dua T7 ${v[0]}] màn F-001` } }), envc);
  runHook('pre', JSON.stringify({ session_id: 'sT', tool_name: 'Agent', tool_use_id: 'ch1', tool_input: { subagent_type: 'verifier', description: '[cham T7] chấm F-001' } }), envc);
  const chr = runHook('post', JSON.stringify({ session_id: 'sT', tool_name: 'Agent', tool_use_id: 'ch1', tool_input: { subagent_type: 'verifier', description: '[cham T7] chấm F-001' }, tool_response: 'bảng điểm…\nChọn: p2\nKết luận: ĐẠT' }), envc);
  ok('hook thi đua: dòng giao mang nhom/phuong_an; người chấm ghi chon: p2', chr && chr.nhom === 'T7' && chr.chon === 'p2' && readLedger(c).some((x) => x.nhom === 'T7' && x.phuong_an === 'p3' && x.vai === 'coder'));
  ok('kpi: "được chọn" tính cho frontend-dev (p2), không tính người chấm', /Được chọn trong thi đua: frontend-dev 1/.test(kpi(c)) && !/verifier 1/.test(kpi(c).split('Được chọn')[1] || ''));
  ok('log tay: --chon lạ bị từ chối', cmdLog(c, { task: 'X', agent: 'verifier', result: 'dat', chon: 'p9' }, '2026-12-05T07:00:00Z').code === 2);
  ok('trinh: chưa có trinh.json → báo, không throw', trinh(c, { 'tinh-nang': '1' }).code === 2);
  const fid = fs.readdirSync(path.join(c, 'docs', 'features')).find((x) => x.startsWith('001-'));
  fs.writeFileSync(path.join(c, 'docs', 'features', fid, 'trinh.json'), JSON.stringify({ can_quyet: 'Chọn kiểu màn danh sách', pa: [{ ten: 'Thẻ', duoc: 'dễ đọc', mat: 'dài', chi_phi: '1 ngày', rui_ro: 'thấp', diem: 8.5 }, { ten: 'Bảng', duoc: 'xem được nhiều dòng cùng lúc trên màn hình to rất tiện', mat: 'chật trên điện thoại', chi_phi: '2 ngày', rui_ro: 'vừa', diem: 7 }], ly_do: 'hợp điện thoại' }));
  const tr = trinh(c, { 'tinh-nang': '1' });
  ok('trinh: đủ hàng Được/Mất/Chi phí/Rủi ro, 2 cột PA, điểm 8.5 / 7, ≤ 14 dòng thân', tr.code === 0 && ['| Được |', '| Mất |', '| Chi phí/thời gian |', '| Rủi ro |'].every((h) => tr.out.includes(h)) && /PA1 Thẻ \| PA2 Bảng/.test(tr.out) && /8\.5 \/ 7/.test(tr.out) && tr.out.split('\n\n')[0].length && tr.out.split('CẢNH BÁO')[0].trim().split('\n').length <= 14);
  ok('trinh: ô > 8 chữ bị cắt + CẢNH BÁO', tr.warns.length === 1 && /CẢNH BÁO ô "Được PA2"/.test(tr.out) && /trên màn…/.test(tr.out));
  fs.mkdirSync(path.join(c, 'docs', 'team'), { recursive: true });
  fs.writeFileSync(path.join(c, 'docs', 'team', 'trinh-T7.json'), JSON.stringify({ can_quyet: 'x', pa: [{ ten: 'A' }, { ten: 'B' }, { ten: 'C' }] }));
  ok('trinh --nhom: đề xuất lấy từ dòng chon của người chấm (PA2)', /Đề xuất: PA2/.test(trinh(c, { nhom: 'T7' }).out));
  // v1.32.0 — trực ban
  ok('truc-ban thiếu cả hai file → nói thiếu, không throw', /chưa có sổ trực/.test(trucBan(c)) && /chưa có hộp thư/.test(trucBan(c)));
  fs.mkdirSync(path.join(c, 'docs', 'ops', 'truc-ban'), { recursive: true }); fs.mkdirSync(path.join(c, 'docs', 'khach-hang'), { recursive: true });
  fs.writeFileSync(path.join(c, 'docs', 'ops', 'truc-ban', '2026-12-04.md'), '| Hệ | Đèn | Hôm nay | Hôm trước | Ghi chú |\n|---|---|---|---|---|\n| Web | xanh | 200 | 200 | |\n');
  fs.writeFileSync(path.join(c, 'docs', 'ops', 'truc-ban', '2026-12-05.md'), '# Trực ban\n| Hệ | Đèn | Hôm nay | Hôm trước | Ghi chú |\n|---|---|---|---|---|\n| Web | xanh | 200 | 200 | |\n| DB | vàng | 82% | 60% | dung lượng tăng nhanh |\n| Cron | đỏ | 0/3 | 3/3 | đồng bộ giá không chạy |\n\n## Sự cố mở\n- docs/ops/su-co/2026-12-05-cron.md — cron đồng bộ giá\n');
  fs.writeFileSync(path.join(c, 'docs', 'khach-hang', 'hop-thu.md'), '# Hộp thư\nMới: 7 · lỗi 3\n## Top vấn đề\n- Bản đồ trắng khi mất sóng (4 người)\n- Muốn xuất Excel (2)\n- Hỏi đổi mật khẩu (1)\n- thứ tư bị cắt\n## Đã chuyển\n- x\n');
  const tb = trucBan(c);
  ok('truc-ban: lấy sổ MỚI NHẤT, tổng ĐỎ, nêu DB vàng + Cron đỏ, sự cố mở 1', /2026-12-05/.test(tb) && /Hệ thống: ĐỎ/.test(tb) && /vàng DB: dung lượng/.test(tb) && /ĐỎ Cron/.test(tb) && /Sự cố mở: 1/.test(tb));
  ok('truc-ban: khách 7 mới, đúng top 3, ≤ 12 dòng', /Khách: 7 phản hồi mới/.test(tb) && /Bản đồ trắng/.test(tb) && !/thứ tư/.test(tb) && tb.split('\n').length <= 12);
  // v1.32.0 — báo cáo cho chủ
  const bc = baoCao(c, { 'tinh-nang': '1' });
  ok('bao-cao F-001: đủ 5 mục khuôn, bảng vai có frontend-dev 2 lượt chưa đạt 3', ['**Đã làm**', '**Kết quả kiểm**', '**Ai đã làm**', '**Còn thiếu / cần anh quyết**', '**Link**'].every((h) => bc.includes(h)) && /\| frontend-dev \| 2 \| không \| 3 \|/.test(bc));
  ok('bao-cao: kẹt ≥3 vòng thành câu hỏi cho chủ; câu hỏi ≤ 3; có link hồ sơ', /frontend-dev chưa đạt ≥ 3/.test(bc) && (bc.split('**Còn thiếu')[1].split('**Link**')[0].match(/^- /gm) || []).length <= 3 && /docs\/features\/001-/.test(bc));
  ok('bao-cao --phien lạ → báo sổ trống, không throw (chống-oan)', /chưa có lượt giao nào/.test(baoCao(c, { phien: 'khong-co' })));
  ok('bao-cao không bịa kết quả kiểm: để <điền>', /<lệnh kiểm>/.test(bc));
  // v1.34 — mục tiêu, khoá việc, trần
  const g = fs.mkdtempSync(path.join(require('os').tmpdir(), 'team34-'));
  ok('mucTieuOf: lấy dòng "Mục tiêu:", che secret, không có → rỗng', mucTieuOf('Việc: x\nMục tiêu: người dùng xem được giá khi mất sóng') === 'người dùng xem được giá khi mất sóng' && mucTieuOf('làm đi') === '' && !/sk-ant-[A-Za-z0-9]{20}/.test(mucTieuOf('Mục tiêu: key sk-ant-abcdefghijklmnopqrstuvwxyz')));
  const ev = (ph, sid, id, desc, prompt) => hookEvent(g, ph, { session_id: sid, tool_use_id: id, tool_input: { subagent_type: 'coder', description: desc, prompt } }, Date.parse('2026-12-06T08:00:00Z'));
  const a1 = ev('pre', 'S1', 'u1', 'F-007 sửa giá', 'Mục tiêu: giá đúng ngoài biển');
  ok('hook pre ghi muc_tieu', a1.muc_tieu === 'giá đúng ngoài biển');
  const a2 = ev('pre', 'S2', 'u2', 'F-007 sửa giá', 'làm tiếp');
  ok('khoá việc: phiên S2 nhận F-007/coder khi S1 còn mở → trung_phien=S1', a2.trung_phien === 'S1');
  ev('post', 'S1', 'u1', 'F-007 sửa giá', '');
  const a3 = ev('pre', 'S3', 'u3', 'F-007 sửa giá', 'Mục tiêu: y');
  ok('khoá việc chống-oan: S1 đã xong, S2 là phiên khác nhưng vẫn mở → chỉ cờ theo S2', a3.trung_phien === 'S2');
  const a4 = ev('pre', 'S2', 'u4', 'F-008 khác', 'Mục tiêu: z');
  ok('khoá việc chống-oan: tính năng khác → không cờ', !a4.trung_phien);
  fs.mkdirSync(path.join(g, '.ai-simple'), { recursive: true });
  fs.writeFileSync(path.join(g, '.ai-simple', 'bien-che.json'), JSON.stringify({ vai: ['coder'], tran: { coder: { luot_ngay: 4 } } }));
  const a5 = ev('pre', 'S9', 'u5', 'việc lẻ', 'Mục tiêu: w');
  ok('trần lượt/ngày: lượt thứ 5 của coder → vuot_tran', a5.vuot_tran === 'luot>4');
  ok('tranOf: không có file / vai không khai → 0 (chống-oan)', tranOf(c, 'coder').luot_ngay === 0 && tranOf(g, 'qa').luot_ngay === 0);
  const cw = check(g).join('\n');
  ok('check: WARN thiếu mục tiêu, WARN trùng phiên, WARN vượt trần', /không có dòng "Mục tiêu:"/.test(cw) && /hai phiên có thể giẫm nhau/.test(cw) && /vượt trần biên chế: coder luot>4/.test(cw));
  { // v1.38 S2 + C7 — sổ tự gắn khách; lệch → FAIL; repo chưa khai khách chạy như cũ
    const kd = fs.mkdtempSync(path.join(os.tmpdir(), 'team-khach-')); fs.mkdirSync(path.join(kd, '.claude', 'agents'), { recursive: true }); fs.writeFileSync(path.join(kd, '.claude', 'agents', 'coder.md'), '---\nname: coder\n---\n');
    const lg = (extra) => cmdLog(kd, Object.assign({ task: 'K1', agent: 'coder', result: 'giao' }, extra || {}), '2026-12-11T01:00:00Z');
    lg(); ok('S2 chống oan: repo chưa khai khách → dòng sổ KHÔNG có trường khach; check không FAIL', !('khach' in readLedger(kd)[0]) && checkFail(kd).length === 0 && readRows(kd)[0].khach === '');
    fs.mkdirSync(path.join(kd, '.ai-simple'), { recursive: true }); fs.writeFileSync(path.join(kd, '.ai-simple', 'bien-che.json'), JSON.stringify({ vai: ['coder'], khach: 'khach-a' }));
    lg({ khach: 'khach-b' }); const led = readLedger(kd);
    ok('S2: khai khách → mọi dòng ghi sau đó mang khach của bien-che, BỎ QUA cờ --khach truyền vào', led[1].khach === 'khach-a' && cmdDone(kd, { task: 'K1' }, '2026-12-11T02:00:00Z').code === 0 && readLedger(kd)[2].khach === 'khach-a');
    ok('S2: dòng cũ (không khach) nằm cạnh dòng mới → không FAIL (đọc là "chưa xếp")', checkFail(kd).length === 0);
    const hr = hookEvent(kd, 'pre', { tool_name: 'Task', tool_input: { subagent_type: 'coder', description: 'x' }, session_id: 's1' }, Date.parse('2026-12-11T03:00:00Z'));
    ok('S2: hook Task|Agent cũng gắn khach', hr.khach === 'khach-a');
    fs.appendFileSync(ledgerPath(kd), JSON.stringify({ ts: 't', kind: 'bat-dau', vai: 'coder', khach: 'khach-b' }) + '\n');
    ok('C7: dòng sổ mang khách KHÁC bien-che → checkFail có 1 lỗi', checkFail(kd).length === 1 && /C7/.test(checkFail(kd)[0]));
    const co = require('child_process').spawnSync(process.execPath, [__filename, 'check'], { cwd: kd, encoding: 'utf8' });
    ok('C7: `team check` in FAIL và exit 1 (không cần --strict)', co.status === 1 && /FAIL C7/.test(co.stdout));
    ok('C7 chống oan: sau dòng chuyen-khach, dòng cũ mang khách cũ không lệch và không tính là việc', (() => { fs.appendFileSync(ledgerPath(kd), JSON.stringify({ ts: 't2', kind: 'chuyen-khach', tu: 'khach-b', den: 'khach-a', khach: 'khach-a' }) + '\n'); return checkFail(kd).length === 0 && !readRows(kd).some((r) => r.agent === 'khong-ro'); })());
    const ms = mergeSettingsText('', { rao: true }); ok('S7: hook rao chỉ ghép khi opts.rao; có thì matcher công cụ đọc/ghi/Bash; ghép lần hai không trùng', /hook rao/.test(ms.text) && !/hook rao/.test(mergeSettingsText('').text) && mergeSettingsText(ms.text, { rao: true }).state === 'present' && /"Read\|Grep\|Glob\|Edit\|Write\|MultiEdit\|NotebookEdit\|Bash"/.test(ms.text));
    fs.rmSync(kd, { recursive: true, force: true });
  }
  fs.rmSync(g, { recursive: true, force: true });
  fs.rmSync(c, { recursive: true, force: true });
  console.log(rc ? 'team self-test: CÓ FAIL' : 'team self-test: ALL PASS');
  process.exit(rc);
}

function main(argv) {
  if (argv.includes('--self-test')) return selfTest();
  if (argv[0] === 'hook') { // đường nóng: không parse gì thêm, luôn exit 0
    let input = '';
    try { if (!process.stdin.isTTY) input = fs.readFileSync(0, 'utf8'); } catch { /* không có stdin */ }
    if (argv[1] === 'rao') { try { const K = loadKhach(); if (K) K.raoHook(input, process.env); } catch { /* phát hiện không bao giờ làm hỏng công cụ */ } process.exit(0); }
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
    const w = check(root); const f = checkFail(root);
    r = { code: f.length || (w.length && o.strict) ? 1 : 0, out: ['── team check (cổng quy trình' + (o.strict ? ', --strict' : ', WARN') + ')'].concat(f.map((x) => '  FAIL ' + x), w.length ? w.map((x) => '  WARN ' + x) : (f.length ? [] : ['  PASS không thấy vi phạm dây chuyền'])).join('\n') };
  } else if (cmd === 'chot') r = cmdChot(root, o, now);
  else if (cmd === 'trinh') { const t = trinh(root, o); r = { code: t.code, out: t.out }; }
  else if (cmd === 'truc-ban') r = { code: 0, out: trucBan(root) };
  else if (cmd === 'bao-cao') r = { code: 0, out: baoCao(root, o) };
  else if (cmd === 'quyet-dinh') r = { code: 0, out: listQD(root, o['tinh-nang']) };
  else if (cmd === 'bien-che') r = require(path.join(__dirname, 'company.js')).bienCheCmd(root, o._.slice(1)); // chỉ ở CLI, không ở bản hook chép vào project
  else if (cmd === 'khach' || cmd === 'hoc-len') { // v1.38 — lớp khách hàng (ADR 0025); chỉ ở CLI
    const K = loadKhach(); if (!K) r = { code: 2, out: 'thiếu lib/khach.js' };
    else {
      r = cmd === 'khach' ? K.cmdKhach(root, o._.slice(1), o) : K.cmdHocLen(root, o._.slice(1), o);
      if (r.code === 0 && r.hook && fs.existsSync(path.join(root, HOOK_SCRIPT))) for (const m of installTeamHook(root, path.join(__dirname, 'team.js'))) r.out += `\n  ${m.status.padEnd(5)} ${m.msg}`; // đã có hook log đội → ghép luôn hook phát hiện
    }
  }
  else r = { code: 2, out: 'dùng: ai-simple team <log|done|status|kpi|check|chot|quyet-dinh|bien-che|khach|hoc-len|bao-cao|trinh|truc-ban|office|report> — xem đầu file lib/team.js' };
  console.log(r.out);
  process.exit(r.code);
}

module.exports = { main, latestLocal, repoVersion, nhacBanMoi, semverCmp, mucTieuOf, tranOf, goiYGiao, pmEvent, pmEdits, readQC, qcPath, baoCao, trucBan, readTrucBan, readHopThu, trinh, thiDuaOf, chonOf, duocChon, readQD, maskSecrets, findConflict, lenhPath, qdPath, cmdChot, cmdLog, cmdDone, status, kpi, check, norm, readRows, runHook, mergeSettingsText, installTeamHook, teamHookHealth, verdictOf, featureOf, ledgerPath, eventsPath, knownAgents };
if (require.main === module) main(process.argv.slice(2));
