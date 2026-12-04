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
 *   node lib/team.js --self-test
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
  const fails = readLedger(root).filter((r) => r.task === o.task && r.agent === o.agent && r.result === 'chua-dat').length;
  const warn = o.result === 'chua-dat' && fails >= MAX_REWORK ? `\n  BÁO USER: ${o.agent} chưa đạt ${fails} lần ở việc ${o.task} — dừng giao lại, đưa user quyết` : '';
  return { code: 0, out: `đã ghi: ${o.task} · ${o.agent} · ${o.result}${warn}` };
}

function cmdDone(root, o, now) {
  if (!o.task) return { code: 2, out: 'thiếu --task' };
  if (!readLedger(root).some((r) => r.task === o.task)) return { code: 2, out: `chưa có việc "${o.task}" trong sổ` };
  append(root, { at: now, task: o.task, agent: 'main', result: 'xong' });
  return { code: 0, out: `đã đóng việc ${o.task}` };
}

function tasks(rows) {
  const by = new Map();
  for (const r of rows) { if (!by.has(r.task)) by.set(r.task, []); by.get(r.task).push(r); }
  return by;
}

function status(root) {
  const by = tasks(readLedger(root));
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
    const state = { giao: 'đang làm', dat: 'vừa đạt, chờ giao trạm kế', 'chua-dat': 'chưa đạt, chờ làm lại', chan: 'BỊ CHẶN' }[last.result];
    L.push(`  ${task}: trạm hiện tại ${last.agent} (${state}) · đã qua: ${path_} · bắt đầu ${String(rs[0].at).slice(0, 10)}`
      + (stuck.length ? ` · BÁO USER: ${stuck.join(', ')} chưa đạt ≥ ${MAX_REWORK} lần` : '')
      + (last.result === 'chan' && last.note ? ` · lý do: ${last.note}` : ''));
  }
  if (!open) L.push('  (không có việc nào đang mở)');
  return L.join('\n');
}

function kpi(root, since) {
  const rows = readLedger(root).filter((r) => !since || String(r.at) >= since);
  const A = {};
  const get = (a) => (A[a] = A[a] || { giao: 0, dat: 0, chuaDat: 0, chan: 0, pairs: new Map(), userSua: 0 });
  for (const r of rows) {
    if (r.result === 'xong') continue;
    const a = get(r.agent);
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
    '  | Vai | Lượt giao | Đạt lần đầu | Chưa đạt | Bị chặn | User sửa |', '  |---|---|---|---|---|---|'];
  const names = Object.keys(A).sort();
  for (const n of names) {
    const a = A[n]; const total = a.pairs.size; const first = [...a.pairs.values()].filter((v) => v === 'dat').length;
    L.push(`  | ${n} | ${a.giao} | ${total ? `${first}/${total} (${Math.round(100 * first / total)}%)` : '—'} | ${a.chuaDat} | ${a.chan} | ${a.userSua} |`);
  }
  if (!names.length) L.push('  (sổ chưa có dòng nào)');
  const idle = [...knownAgents(root)].filter((n) => n !== 'main' && !A[n]).sort();
  if (names.length && idle.length) L.push(`  Vai chưa được gọi lần nào trong kỳ: ${idle.join(', ')}`);
  L.push('  Đọc số: "đạt lần đầu" thấp + "user sửa" cao ở một vai → soát bộ nhớ và skill của vai đó (vòng tối ưu 3, do architect làm).');
  return L.join('\n');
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
  fs.rmSync(d, { recursive: true, force: true });
  console.log(rc ? 'team self-test: CÓ FAIL' : 'team self-test: ALL PASS');
  process.exit(rc);
}

function main(argv) {
  if (argv.includes('--self-test')) return selfTest();
  const o = parse(argv); const cmd = o._[0]; const root = process.cwd(); const now = new Date().toISOString();
  let r;
  if (cmd === 'log') r = cmdLog(root, o, now);
  else if (cmd === 'done') r = cmdDone(root, o, now);
  else if (cmd === 'status') r = { code: 0, out: status(root) };
  else if (cmd === 'kpi') r = { code: 0, out: kpi(root, typeof o.since === 'string' ? o.since : '') };
  else r = { code: 2, out: 'dùng: ai-simple team <log|done|status|kpi> — xem đầu file lib/team.js' };
  console.log(r.out);
  process.exit(r.code);
}

module.exports = { main, cmdLog, cmdDone, status, kpi };
if (require.main === module) main(process.argv.slice(2));
