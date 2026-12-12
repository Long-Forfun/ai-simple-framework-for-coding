#!/usr/bin/env node
/**
 * office — văn phòng trực quan của đội agent (v1.31.0). Zero-dependency, chỉ http/fs của Node.
 *
 * Vì sao: sổ docs/team/runs.jsonl (hook ghi tự động, xem lib/team.js) trả lời được "ai đang làm gì",
 * nhưng đọc JSONL thì không ai đọc. Trang này vẽ đội 41 vai thành mặt bằng văn phòng: bàn nào đang làm,
 * hồ sơ đang chuyển từ bàn nào sang bàn nào, KPI từng người, tính năng nào đã hội tụ.
 *
 * Dùng:
 *   ai-simple team office [--port 4777] [--open] [--demo]   server cục bộ (chỉ 127.0.0.1) + SSE /events
 *   ai-simple team report [-o team-report.html]             trang tĩnh nhúng dữ liệu, không SSE — để gửi người khác
 *   node lib/office.js --self-test
 *
 * --demo phát sự kiện GIẢ LẬP một tính năng đi hết dây chuyền; dữ liệu demo KHÔNG ghi vào runs.jsonl.
 * Trang tự chứa: không CDN, font hệ thống, token màu ở :root + dark mode, tôn trọng prefers-reduced-motion.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const http = require('http');

const DEPTS = [
  { id: 'dieu-hanh', name: 'Điều hành', members: ['giam-doc', 'owner-proxy', 'architect'] },
  { id: 'nghiep-vu', name: 'Nghiệp vụ & Thiết kế', members: ['ba-expert', 'srd-expert', 'ui-expert', 'prototype-planner', 'proportion-expert', 'voice-config-expert', 'data-analyst'] },
  { id: 'ky-thuat', name: 'Kỹ thuật', members: ['coder', 'frontend-dev', 'mobile-dev', 'db-expert', 'optimizer', 'module-packager', 'reverse-engineer'] },
  { id: 'chat-luong', name: 'Chất lượng', members: ['qa', 'compat-qa', 'verifier', 'arch-critic'] },
  { id: 'van-hanh', name: 'Vận hành & Khách hàng', members: ['devops', 'sre-monitor', 'patch-keeper', 'cskh', 'email-officer'] },
  { id: 'an-ninh', name: 'An ninh & Tuân thủ', members: ['security-expert', 'privacy-officer', 'payment-officer'] },
  { id: 'tai-lieu', name: 'Tài liệu & Truyền thông', members: ['doc-writer', 'video-producer', 'mkt-video'] },
  { id: 'ui-ux', name: 'Làm lại UI/UX (4 pha)', members: ['ux-researcher', 'workflow-architect', 'dx-engineer', 'ux-architect', 'ui-designer', 'frontend-developer', 'evidence-collector', 'accessibility-auditor', 'ui-finish-gate-reviewer'] },
  { id: 'doi-ngoai', name: 'Đối ngoại', members: ['vendor-manager'] },
];
const NAMES = {
  'owner-proxy': 'Đại diện chủ', architect: 'Kiến trúc sư', 'arch-critic': 'Phản biện KT', 'ba-expert': 'Phân tích NV', 'srd-expert': 'Đặc tả KT',
  'ui-expert': 'Thiết kế UI', 'prototype-planner': 'Dựng luồng', 'proportion-expert': 'Tỷ lệ', coder: 'Lập trình',
  'frontend-dev': 'Giao diện', 'mobile-dev': 'Di động', 'db-expert': 'Dữ liệu', optimizer: 'Tối ưu', 'voice-config-expert': 'Cấu hình bằng lời', 'email-officer': 'Email', 'module-packager': 'Đóng gói', 'reverse-engineer': 'Dịch ngược', qa: 'Kiểm thử',
  'compat-qa': 'Tương thích', verifier: 'Nghiệm thu', 'security-expert': 'An ninh', 'patch-keeper': 'Vá thư viện',
  devops: 'Vận hành', 'doc-writer': 'Tài liệu', 'video-producer': 'Video HD', 'mkt-video': 'Video QC', 'vendor-manager': 'Thuê ngoài',
  'ux-researcher': 'Nghiên cứu ND', 'workflow-architect': 'Kiến trúc flow', 'dx-engineer': 'Lần dùng đầu', 'ux-architect': 'Kiến trúc UX', 'ui-designer': 'Thiết kế comp', 'frontend-developer': 'Dựng giao diện', 'evidence-collector': 'Thu bằng chứng', 'accessibility-auditor': 'Truy cập', 'ui-finish-gate-reviewer': 'Cổng giao diện',
  'giam-doc': 'PM dự án', 'sre-monitor': 'Trực hệ thống', cskh: 'Trực khách', 'data-analyst': 'Phân tích số', 'privacy-officer': 'Dữ liệu cá nhân', 'payment-officer': 'Thanh toán',
};
// giam-doc = PHIÊN CHÍNH (subagent không gọi được subagent), không có file agent — bàn sáng khi chủ vừa ra lệnh.
const DIRECTOR = 'giam-doc';

function ledgerPath(root) { return path.join(root, 'docs', 'team', 'runs.jsonl'); }

function readJsonl(p) {
  if (!fs.existsSync(p)) return [];
  const out = [];
  for (const l of fs.readFileSync(p, 'utf8').split(/\r?\n/)) { if (!l.trim()) continue; try { out.push(JSON.parse(l)); } catch { /* dòng hỏng */ } }
  return out;
}
function features(root) {
  try { return require(path.join(__dirname, 'feature.js')).status(root).rows.map((f) => ({ id: f.id, task: f.task, verdict: f.verdict, open: f.open, converged: f.converged })); } catch { return []; }
}
function userFixes(root) {
  const by = {};
  for (const e of readJsonl(path.join(root, 'docs', 'learning', 'events.jsonl'))) if (e.agent && e.agent !== '-') by[e.agent] = (by[e.agent] || 0) + 1;
  return by;
}
// Lệnh của chủ: 6 lệnh gần nhất + QD (đọc qua lib/team.js — một nơi hiểu định dạng quyet-dinh.md)
function chu(root) {
  let qd = []; try { qd = require(path.join(__dirname, 'team.js')).readQD(root).map((q) => ({ id: q.id, text: q.text, ngay: q.ngay, hieuLuc: q.hieuLuc })); } catch { /* */ }
  const lenh = readJsonl(path.join(root, 'docs', 'team', 'lenh.jsonl')).slice(-6).map((r) => ({ ts: r.ts, text: String(r.text || '').slice(0, 160), lat: r.lat || '' }));
  return { lenh, qd };
}
// Trực ban + khách: đọc qua lib/team.js (một nơi hiểu khuôn file trực ban / hộp thư)
function trucKhach(root) {
  try { const t = require(path.join(__dirname, 'team.js')); return { truc: t.readTrucBan(root), khach: t.readHopThu(root) }; } catch { return { truc: null, khach: null }; }
}
function snapshot(root) {
  return Object.assign({ project: path.basename(path.resolve(root)), rows: readJsonl(ledgerPath(root)).filter((r) => r.kind !== 'pm-tu-sua'), pmTuSua: readJsonl(ledgerPath(root)).filter((r) => r.kind === 'pm-tu-sua' && !r.trong_luot_giao).length, features: features(root), fixes: userFixes(root), chu: chu(root) }, trucKhach(root));
}
function demoChu(now) {
  const at = (m) => new Date(now - m * 60000).toISOString();
  return { lenh: [{ ts: at(30), text: 'làm tính năng dùng thử gói cao cấp, 7 ngày', lat: '' }, { ts: at(12), text: 'nút chính màu xanh dương như cũ nhé', lat: '' }, { ts: at(2), text: 'thôi, dùng thử 14 ngày đi', lat: 'QD-007' }],
    qd: [{ id: 'QD-006', text: 'Nút chính màu xanh dương', ngay: '2026-12-01', hieuLuc: true }, { id: 'QD-007', text: 'Dùng thử 7 ngày, không cần thẻ', ngay: '2026-12-05', hieuLuc: true }, { id: 'QD-003', text: 'Bảng giá ẩn với khách', ngay: '2026-11-20', hieuLuc: false }] };
}

// ── Demo: một tính năng đi hết dây chuyền (có một vòng làm lại ở qa) + ít lịch sử cho KPI không trống.
// Phần tử là MẢNG = các lượt chạy song song (thi đua). Phần tử thứ tư = trường thêm cho dòng sổ.
const DEMO_CHAIN = [
  ['owner-proxy', 'Bản giao việc: dùng thử gói cao cấp', 'dat'],
  ['ba-expert', 'ba-spec + AC dùng thử', 'dat'],
  ['prototype-planner', 'Luồng bấm được 4 màn', 'dat'],
  [['ui-expert', '[thi-dua T1 p1] màn dùng thử: thẻ', 'tra', { nhom: 'T1', phuong_an: 'p1' }],
    ['proportion-expert', '[thi-dua T1 p2] màn dùng thử: bảng', 'tra', { nhom: 'T1', phuong_an: 'p2' }],
    ['prototype-planner', '[thi-dua T1 p3] màn dùng thử: bước', 'tra', { nhom: 'T1', phuong_an: 'p3' }]],
  ['verifier', '[cham T1] chấm 3 phương án màn', 'dat', { nhom: 'T1', chon: 'p1' }],
  ['ui-expert', 'design-spec màn dùng thử (PA1)', 'dat'],
  ['frontend-dev', 'Dựng màn dùng thử', 'dat'],
  ['qa', 'Kiểm AC-01..AC-09', 'chua-dat'],
  ['frontend-dev', 'Sửa nhánh mất sóng', 'dat'],
  ['qa', 'Kiểm lại AC-08', 'dat'],
  ['verifier', 'Nghiệm thu F-101', 'dat'],
];
const DEMO_TRUC = { ngay: '2026-12-05', he: [{ ten: 'Web', den: 'xanh', ghi: '' }, { ten: 'API', den: 'xanh', ghi: '' }, { ten: 'DB', den: 'vàng', ghi: 'dung lượng 82%, tăng 22% từ hôm qua' }, { ten: 'Tiến trình nền', den: 'xanh', ghi: '' }, { ten: 'Đăng nhập', den: 'xanh', ghi: '' }], suCo: [] };
const DEMO_KHACH = { moi: 7, top: ['Bản đồ trắng khi mất sóng (4 người)', 'Muốn xuất báo cáo ra Excel (2)', 'Hỏi cách đổi mật khẩu (1)'] };
function demoHistory(now) {
  const H = []; const at = (minAgo) => new Date(now - minAgo * 60000).toISOString();
  const job = (vai, viec, kq, startAgo, dur, tinh) => {
    H.push({ ts: at(startAgo), kind: 'bat-dau', vai, viec, phien: 'demo-cu', tinh_nang: tinh });
    H.push({ ts: at(startAgo - dur), kind: 'xong', vai, viec, phien: 'demo-cu', ms: dur * 60000, ket_qua: kq, tinh_nang: tinh });
  };
  job('owner-proxy', 'Bản giao việc: xuất báo cáo', 'dat', 3000, 6, 'F-100'); job('ba-expert', 'ba-spec xuất báo cáo', 'dat', 2990, 18, 'F-100');
  job('srd-expert', 'Thiết kế kỹ thuật xuất file', 'dat', 2960, 22, 'F-100'); job('coder', 'API xuất báo cáo', 'chua-dat', 2930, 35, 'F-100');
  job('coder', 'Sửa phân trang khi xuất', 'dat', 2880, 14, 'F-100'); job('db-expert', 'Index bảng báo cáo', 'dat', 2860, 9, 'F-100');
  job('qa', 'Kiểm xuất báo cáo', 'dat', 2840, 12, 'F-100'); job('verifier', 'Nghiệm thu F-100', 'dat', 2820, 7, 'F-100');
  job('patch-keeper', 'Quét lỗ hổng thư viện', 'chan', 400, 4, ''); job('security-expert', 'Soát token phiên', 'dat', 380, 11, '');
  job('doc-writer', 'Hướng dẫn xuất báo cáo', 'dat', 240, 16, 'F-100'); job('coder', 'Sửa nhãn nút lưu', 'dat', 90, 5, '');
  return H;
}
function demoFeatures(done) {
  return [{ id: '100-xuat-bao-cao', task: 'F-100', verdict: 'dat', open: 0, converged: true },
    { id: '101-dung-thu-goi-cao-cap', task: 'F-101', verdict: done ? 'dat' : 'chua-co', open: done ? 0 : 2, converged: done }];
}
function demoTimeline(stepMs) {
  const ev = []; let t = 600;
  const gap = Math.round(Math.min(150, stepMs / 4)); // lệch nhỏ giữa các phương án song song để thấy từng tập hồ sơ
  for (const step of DEMO_CHAIN) {
    const group = Array.isArray(step[0]) ? step : [step];
    group.forEach(([vai, viec, , x], i) => { const r = Object.assign({ kind: 'bat-dau', vai, viec, phien: 'demo', tinh_nang: 'F-101' }, x || {}); delete r.chon; ev.push({ at: t + i * gap, row: r }); });
    t += stepMs + (group.length - 1) * gap;
    group.forEach(([vai, viec, kq, x], i) => ev.push({ at: t + i * gap, row: Object.assign({ kind: 'xong', vai, viec, phien: 'demo', tinh_nang: 'F-101', ms: stepMs }, kq === 'tra' ? {} : { ket_qua: kq }, x || {}) }));
    t += Math.round(stepMs * 0.25) + (group.length - 1) * gap;
  }
  ev.push({ at: t, features: true });
  return ev;
}

// ── Server
function serve(opts) {
  const root = opts.root; const demo = !!opts.demo; const stepMs = opts.stepMs || 2600;
  const clients = new Set();
  const send = (res, ev, obj) => { try { res.write((ev ? `event: ${ev}\n` : '') + `data: ${JSON.stringify(obj)}\n\n`); } catch { /* client đã đóng */ } };
  // theo dõi đuôi sổ: fs.watch báo nhanh, poll 1s là lưới khi watch không chạy (mạng, Docker, vài FS Windows)
  const lp = ledgerPath(root); let offset = fs.existsSync(lp) ? fs.statSync(lp).size : 0; let carry = '';
  const pump = () => {
    if (demo) return;
    let size = 0; try { size = fs.statSync(lp).size; } catch { return; }
    if (size < offset) { offset = 0; carry = ''; } // sổ bị cắt/viết lại
    if (size === offset) return;
    const fd = fs.openSync(lp, 'r'); const buf = Buffer.alloc(size - offset);
    try { fs.readSync(fd, buf, 0, buf.length, offset); } finally { fs.closeSync(fd); }
    offset = size;
    const parts = (carry + buf.toString('utf8')).split(/\r?\n/); carry = parts.pop();
    let any = false;
    for (const l of parts) { if (!l.trim()) continue; let row; try { row = JSON.parse(l); } catch { continue; } if (row && row.kind === 'pm-tu-sua') continue; any = true; for (const c of clients) send(c, '', { row }); }
    if (any) { const f = features(root); for (const c of clients) send(c, 'features', f); }
  };
  let watcher = null;
  if (!demo) { try { fs.mkdirSync(path.dirname(lp), { recursive: true }); watcher = fs.watch(path.dirname(lp), () => { pump(); pumpChu(); }); } catch { watcher = null; } }
  const sig = () => ['lenh.jsonl', 'quyet-dinh.md'].map((f) => { try { const st = fs.statSync(path.join(root, 'docs', 'team', f)); return st.size + ':' + st.mtimeMs; } catch { return '-'; } }).join('|');
  let lastSig = demo ? '' : sig();
  const pumpChu = () => { const now = sig(); if (now === lastSig) return; lastSig = now; const c = chu(root); for (const cl of clients) send(cl, 'chu', c); };
  const poll = demo ? null : setInterval(() => { pump(); pumpChu(); }, 1000);
  const server = http.createServer((req, res) => {
    const url = (req.url || '/').split('?')[0];
    if (url === '/events') {
      res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
      res.write('retry: 2000\n\n');
      clients.add(res);
      const timers = [];
      if (demo) {
        const t0 = Date.now();
        for (const e of demoTimeline(stepMs)) timers.push(setTimeout(() => {
          if (e.features) send(res, 'features', demoFeatures(true));
          else send(res, '', { row: Object.assign({ ts: new Date(t0 + e.at).toISOString() }, e.row) });
        }, e.at));
      }
      const ka = setInterval(() => { try { res.write(': ka\n\n'); } catch { /* */ } }, 15000);
      req.on('close', () => { clients.delete(res); clearInterval(ka); timers.forEach(clearTimeout); });
      return;
    }
    if (url === '/' || url === '/index.html') {
      const data = demo ? { project: 'demo', rows: demoHistory(Date.now()), features: demoFeatures(false), fixes: { coder: 2, 'ui-expert': 1 }, chu: demoChu(Date.now()), truc: DEMO_TRUC, khach: DEMO_KHACH } : snapshot(root);
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(page(data, { mode: demo ? 'demo' : 'live' }));
      return;
    }
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('không có');
  });
  server.on('close', () => { if (watcher) watcher.close(); if (poll) clearInterval(poll); for (const c of clients) { try { c.end(); } catch { /* */ } } });
  return server;
}

function openBrowser(url) {
  const { spawn } = require('child_process');
  const [cmd, args] = process.platform === 'darwin' ? ['open', [url]] : process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]] : ['xdg-open', [url]];
  try { const p = spawn(cmd, args, { stdio: 'ignore', detached: true }); p.on('error', () => {}); p.unref(); } catch { /* không mở được thì in URL là đủ */ }
}

// ── Trang (một file tự chứa). Dữ liệu nhúng dưới dạng JSON, '<' được thoát để không đóng thẻ script.
function page(data, { mode }) {
  const payload = JSON.stringify({ data, mode, depts: DEPTS, names: NAMES, director: DIRECTOR, builtAt: new Date().toISOString() }).replace(/</g, '\\u003c');
  return HTML.replace('/*__PAYLOAD__*/null', payload);
}

const HTML = String.raw`<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Văn phòng đội</title>
<style>
:root {
  --bg: #f4f3ef; --floor: #ebe9e3; --surface: #ffffff; --ink: #1d1f22; --muted: #686d74; --line: #d9d6ce;
  --accent: #2f5fd0; --accent-soft: #e5ecfb; --ok: #1f8a4c; --ok-soft: #e2f3e8; --warn: #b8620a; --warn-soft: #fbeedd;
  --bad: #c0392b; --bad-soft: #f9e3e0; --person: #9aa0a8; --desk: #dcd8cf;
  --font: system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  color-scheme: light;
}
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) {
  --bg: #15171a; --floor: #1b1e22; --surface: #23272c; --ink: #eceef0; --muted: #9aa1a9; --line: #343940;
  --accent: #7ea2ff; --accent-soft: #23324f; --ok: #5cc98a; --ok-soft: #1d3527; --warn: #f0a24f; --warn-soft: #3a2a17;
  --bad: #f07a6c; --bad-soft: #3d2220; --person: #6f767f; --desk: #343940; color-scheme: dark; } }
:root[data-theme="dark"] {
  --bg: #15171a; --floor: #1b1e22; --surface: #23272c; --ink: #eceef0; --muted: #9aa1a9; --line: #343940;
  --accent: #7ea2ff; --accent-soft: #23324f; --ok: #5cc98a; --ok-soft: #1d3527; --warn: #f0a24f; --warn-soft: #3a2a17;
  --bad: #f07a6c; --bad-soft: #3d2220; --person: #6f767f; --desk: #343940; color-scheme: dark; }
* { box-sizing: border-box; }
html, body { margin: 0; height: 100%; }
body { background: var(--bg); color: var(--ink); font: 14px/1.45 var(--font); }
button { font: inherit; color: inherit; }
:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.top { height: 56px; display: flex; align-items: center; gap: 12px; padding: 0 20px; border-bottom: 1px solid var(--line); }
.top h1 { font-size: 17px; font-weight: 600; margin: 0; }
.top .proj { color: var(--muted); }
.live { margin-left: auto; display: inline-flex; align-items: center; gap: 8px; color: var(--muted); font-size: 13px; }
.live i { width: 8px; height: 8px; border-radius: 50%; background: var(--muted); }
.live.on i { background: var(--ok); }
.wrap { display: grid; grid-template-columns: minmax(0, 1fr) 384px; height: calc(100% - 56px); }
.floor { padding: 16px 16px 16px 20px; overflow: auto; }
.plan { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; background: var(--floor); border: 1px solid var(--line); border-radius: 14px; padding: 12px; }
.room { background: color-mix(in srgb, var(--surface) 55%, var(--floor)); border: 1px solid var(--line); border-radius: 10px; padding: 10px 10px 12px; min-width: 0; }
.room h2 { margin: 0 0 8px; font-size: 12px; font-weight: 600; color: var(--muted); letter-spacing: .02em; text-transform: uppercase; }
.room.w2 { grid-column: span 2; }
.desks { display: grid; gap: 8px; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); }
.desk { position: relative; display: flex; flex-direction: column; align-items: center; gap: 2px; min-width: 0; min-height: 168px;
  background: var(--surface); border: 1px solid var(--line); border-radius: 10px; padding: 8px 6px 8px; cursor: pointer; text-align: center; }
.desk:hover { border-color: var(--muted); }
.desk[aria-pressed="true"] { border-color: var(--accent); }
.desk svg { width: 64px; height: 56px; display: block; }
.desk .nm { font-weight: 600; font-size: 13px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
.desk .id { font-size: 11px; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
.st { margin-top: 4px; font-size: 12px; border-radius: 6px; padding: 3px 6px; width: 100%; min-height: 52px; display: flex; flex-direction: column; justify-content: center; }
.st .l1 { font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.st .l2 { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; opacity: .9; line-height: 1.3; }
.st.idle { color: var(--muted); }
.st.work { background: var(--accent-soft); color: var(--accent); }
.st.dat { background: var(--ok-soft); color: var(--ok); }
.st.chua-dat { background: var(--warn-soft); color: var(--warn); }
.st.chan { background: var(--bad-soft); color: var(--bad); }
.st.tra { background: var(--floor); color: var(--ink); }
.desk .person { fill: var(--person); transition: fill .3s; }
.desk.work .person { fill: var(--accent); }
.desk .tbl { fill: var(--desk); }
.desk .scr { fill: var(--surface); stroke: var(--muted); stroke-width: 1.5; }
.desk.work .scr { stroke: var(--accent); }
.dot { position: absolute; top: 8px; right: 8px; width: 8px; height: 8px; border-radius: 50%; background: transparent; }
.desk.work .dot { background: var(--accent); }
.desk.dat .dot { background: var(--ok); } .desk.chua-dat .dot { background: var(--warn); } .desk.chan .dot { background: var(--bad); }
.side { border-left: 1px solid var(--line); overflow: auto; padding: 16px 20px 24px; position: relative; }
.side h3 { font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: .02em; color: var(--muted); margin: 18px 0 8px; }
.side h3:first-child { margin-top: 0; }
.kpis { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.kpi { background: var(--surface); border: 1px solid var(--line); border-radius: 8px; padding: 8px 10px; }
.kpi b { display: block; font-size: 20px; font-weight: 600; font-variant-numeric: tabular-nums; }
.kpi span { font-size: 12px; color: var(--muted); }
table { width: 100%; border-collapse: collapse; font-size: 12.5px; font-variant-numeric: tabular-nums; }
th { text-align: right; font-weight: 500; color: var(--muted); padding: 4px 4px; border-bottom: 1px solid var(--line); }
td { text-align: right; padding: 4px 4px; border-bottom: 1px solid var(--line); }
th:first-child, td:first-child { text-align: left; }
tr.rowbtn { cursor: pointer; } tr.rowbtn:hover td { background: var(--surface); }
.scroll { max-height: 214px; overflow: auto; }
.feed { list-style: none; margin: 0; padding: 0; font-size: 12.5px; }
.feed li { display: grid; grid-template-columns: 44px minmax(0, 1fr); gap: 8px; padding: 4px 0; border-bottom: 1px solid var(--line); }
.feed li .t { color: var(--muted); font-variant-numeric: tabular-nums; }
.feed li .x { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.tag { display: inline-block; font-size: 11px; font-weight: 600; border-radius: 4px; padding: 0 5px; }
.tag.dat { color: var(--ok); background: var(--ok-soft); } .tag.chua-dat { color: var(--warn); background: var(--warn-soft); }
.tag.chan { color: var(--bad); background: var(--bad-soft); } .tag.giao { color: var(--accent); background: var(--accent-soft); }
.tag.tra, .tag.chua-co { color: var(--muted); background: var(--floor); }
.feats { list-style: none; margin: 0; padding: 0; }
.feats li { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 5px 0; border-bottom: 1px solid var(--line); font-size: 13px; }
.feats li span:first-child { min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.empty { color: var(--muted); font-size: 13px; }
.lights { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(110px, 1fr)); gap: 6px; }
.lights li { display: flex; align-items: center; gap: 6px; font-size: 12.5px; background: var(--surface); border: 1px solid var(--line); border-radius: 6px; padding: 4px 8px; min-width: 0; }
.lights li span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.lights i { flex: none; width: 10px; height: 10px; border-radius: 50%; background: var(--muted); }
.lights .xanh i { background: var(--ok); } .lights .vang i { background: var(--warn); } .lights .do i { background: var(--bad); }
.note { font-size: 12.5px; color: var(--muted); margin: 6px 0 0; }
.desk.director { border-width: 2px; }
.chu-sum { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 6px; font-size: 12.5px; color: var(--muted); }
.lat { background: var(--warn-soft); color: var(--warn); border-radius: 6px; padding: 6px 8px; font-size: 12.5px; margin-bottom: 6px; }
.drawer { position: absolute; inset: 0; background: var(--bg); padding: 16px 20px 24px; overflow: auto; display: none; }
.drawer.open { display: block; }
.drawer .hd { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.drawer h2 { margin: 0; font-size: 17px; font-weight: 600; }
.close { border: 1px solid var(--line); background: var(--surface); border-radius: 8px; min-width: 44px; min-height: 44px; cursor: pointer; }
.drawer code { font-size: 12px; background: var(--surface); border: 1px solid var(--line); padding: 2px 6px; border-radius: 4px; word-break: break-all; }
.drawer p { margin: 4px 0; color: var(--muted); }
.folder { position: fixed; left: 0; top: 0; width: 30px; height: 24px; pointer-events: none; z-index: 10; }
.folder svg { width: 30px; height: 24px; display: block; filter: drop-shadow(0 2px 3px rgba(0,0,0,.18)); }
.folder .fb { fill: var(--accent); } .folder .ff { fill: var(--accent-soft); stroke: var(--accent); stroke-width: 1.5; }
.desk.arrive { animation: arrive .6s ease-out; }
@keyframes arrive { 0% { box-shadow: 0 0 0 0 var(--accent); } 100% { box-shadow: 0 0 0 8px transparent; } }
@media (prefers-reduced-motion: reduce) { .desk.arrive { animation: none; outline: 2px solid var(--accent); } .desk .person { transition: none; } }
@media (max-width: 1100px) {
  .wrap { grid-template-columns: 1fr; height: auto; }
  .side { border-left: 0; border-top: 1px solid var(--line); }
  .plan { grid-template-columns: 1fr; } .room.w2 { grid-column: auto; }
  .floor { padding: 16px; }
}
@media (max-width: 560px) { .desks { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; } .top { padding: 0 16px; } .side { padding: 16px; } }
</style>
</head>
<body>
<header class="top">
  <h1>Văn phòng đội</h1><span class="proj" id="proj"></span>
  <span class="live" id="live"><i></i><span id="livetxt"></span></span>
</header>
<div class="wrap">
  <main class="floor"><div class="plan" id="plan"></div></main>
  <aside class="side" id="side">
    <h3>Toàn công ty</h3>
    <div class="kpis" id="kpis"></div>
    <h3>Lệnh của chủ</h3>
    <div id="chu"></div>
    <h3>Trực ban hôm nay</h3>
    <div id="truc"></div>
    <h3>Khách hàng</h3>
    <div id="khach"></div>
    <h3>Từng nhân viên</h3>
    <div class="scroll"><table><thead><tr><th>Nhân viên</th><th>Lượt</th><th>Đạt lần đầu</th><th>TB phút</th><th>Chặn</th></tr></thead><tbody id="board"></tbody></table></div>
    <h3>Mới nhất</h3>
    <ul class="feed" id="feed"></ul>
    <h3>Tính năng</h3>
    <ul class="feats" id="feats"></ul>
    <section class="drawer" id="drawer" aria-live="polite"></section>
  </aside>
</div>
<script>
(function () {
  var P = /*__PAYLOAD__*/null;
  var NAMES = P.names, DEPTS = P.depts, MODE = P.mode, DIR = P.director, TRUC = P.data.truc || null, KHACH = P.data.khach || null;
  var rows = [], features = P.data.features || [], fixes = P.data.fixes || {}, CHU = P.data.chu || { lenh: [], qd: [] };
  var agents = {}, deskEl = {}, selected = null;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var qs = new URLSearchParams(location.search); if (qs.get('theme')) document.documentElement.setAttribute('data-theme', qs.get('theme'));
  var DEPT_OF = {}; DEPTS.forEach(function (d) { d.members.forEach(function (m) { DEPT_OF[m] = d.name; }); });
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function nm(v) { return NAMES[v] || v; }
  // cùng luật với norm() trong lib/team.js: đọc cả dòng ghi tay (cũ) lẫn dòng hook (mới)
  function norm(r) {
    if (r && r.kind) {
      var f = /^F-\d{3}$/.test(r.tinh_nang || '') ? r.tinh_nang : '';
      var res = r.kind === 'bat-dau' ? 'giao' : (['dat', 'chua-dat', 'chan'].indexOf(r.ket_qua) >= 0 ? r.ket_qua : 'tra');
      return { at: r.ts, task: f || (r.phien ? 'phien-' + String(r.phien).slice(0, 8) : 'khong-ro'), agent: r.vai || 'khong-ro', result: res, note: r.viec || '', ms: r.ms, feature: f, nhom: r.nhom || '', pa: r.phuong_an || '', chon: r.chon || '' };
    }
    return { at: r.at, task: r.task, agent: r.agent, result: r.result, note: r.note || '', ms: r.ms, feature: /^F-\d{3}$/.test(r.task || '') ? r.task : '' };
  }
  var LABEL = { giao: 'nhận việc', dat: 'đạt', 'chua-dat': 'chưa đạt', chan: 'bị chặn', tra: 'trả kết quả', xong: 'đóng việc' };
  function hhmm(at) { var d = new Date(at); return isNaN(d) ? '' : ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function short(ms) { var s = Math.max(0, Math.round(ms / 1000)); return s < 60 ? s + 's' : s < 3600 ? Math.round(s / 60) + ' ph' : Math.round(s / 3600) + ' giờ'; }
  function dur(ms) { var s = Math.max(0, Math.round(ms / 1000)); var m = Math.floor(s / 60); return m >= 60 ? Math.floor(m / 60) + ' giờ ' + (m % 60) + ' ph' : (m ? m + ' ph ' : '') + (s % 60) + ' giây'; }
  function ago(at) { var m = Math.round((Date.now() - Date.parse(at)) / 60000); return m < 1 ? 'vừa xong' : m < 60 ? m + ' phút trước' : m < 1440 ? Math.round(m / 60) + ' giờ trước' : Math.round(m / 1440) + ' ngày trước'; }

  var PERSON = '<svg viewBox="0 0 64 56" aria-hidden="true"><rect class="tbl" x="4" y="40" width="56" height="8" rx="2"/>' +
    '<rect class="scr" x="36" y="24" width="20" height="14" rx="2"/>' +
    '<circle class="person" cx="22" cy="16" r="7"/><path class="person" d="M9 40c0-8 6-13 13-13s13 5 13 13z"/></svg>';
  function buildPlan() {
    var plan = document.getElementById('plan'); var html = '';
    DEPTS.forEach(function (d) {
      var wide = d.members.length >= 4;
      html += '<section class="room' + (wide ? ' w2' : '') + '"><h2>' + esc(d.name) + '</h2><div class="desks" style="--n:' + Math.max(d.members.length, wide ? 5 : 3) + '">';
      d.members.forEach(function (m) {
        html += '<button class="desk' + (m === DIR ? ' director' : '') + '" type="button" data-vai="' + m + '" aria-pressed="false"><span class="dot"></span>' + PERSON +
          '<span class="nm">' + esc(nm(m)) + '</span><span class="id">' + esc(m) + '</span><span class="st idle"><span class="l1">rảnh</span><span class="l2"></span></span></button>';
      });
      html += '</div></section>';
    });
    plan.innerHTML = html;
    Array.prototype.forEach.call(plan.querySelectorAll('.desk'), function (el) {
      deskEl[el.getAttribute('data-vai')] = el;
      el.addEventListener('click', function () { openDrawer(el.getAttribute('data-vai')); });
    });
  }
  function applyRow(n) {
    var a = agents[n.agent] = agents[n.agent] || {};
    if (n.result === 'giao') { a.state = 'work'; a.since = n.at; a.viec = n.note; a.task = n.task; }
    else if (n.result !== 'xong') { a.state = n.result; a.since = n.at; a.viec = n.note || a.viec; a.ms = n.ms; }
  }
  function renderDesk(v) {
    var el = deskEl[v]; if (!el) return; var a = agents[v] || {}; var st = a.state || 'idle';
    var age = a.since ? Date.now() - Date.parse(a.since) : 0;
    if (st === 'work' && age > 12 * 3600e3) st = 'idle';          // việc treo quá lâu không có kết quả: coi như rảnh
    if (st !== 'work' && st !== 'idle' && age > 24 * 3600e3) st = 'idle';
    el.className = 'desk ' + st + (el.classList.contains('arrive') ? ' arrive' : '');
    var box = el.querySelector('.st'); box.className = 'st ' + st;
    var l1 = box.querySelector('.l1'), l2 = box.querySelector('.l2');
    if (st === 'idle') { l1.textContent = 'rảnh'; l2.textContent = ''; }
    else if (st === 'work') { l1.textContent = 'đang làm ' + short(age); l2.textContent = a.viec || ''; }
    else { l1.textContent = (st === 'dat' ? 'đạt' : st === 'chua-dat' ? 'chưa đạt' : st === 'chan' ? 'chặn' : 'vừa xong') + (a.ms ? ' · ' + short(a.ms) : ''); l2.textContent = a.viec || ''; }
    el.title = nm(v) + (a.viec ? ' — ' + a.viec : '');
  }
  // Bàn giám đốc: sáng (đang làm) khi chủ ra lệnh trong 15 phút gần nhất — giám đốc là phiên chính, không có dòng sổ riêng.
  function directorState() {
    var l = CHU.lenh[CHU.lenh.length - 1];
    if (l && Date.now() - Date.parse(l.ts) < 15 * 60e3) agents[DIR] = { state: 'work', since: l.ts, viec: 'Lệnh của chủ: ' + l.text };
    else if (agents[DIR] && agents[DIR].state === 'work') agents[DIR] = {};
  }
  function renderDesks() { directorState(); Object.keys(deskEl).forEach(renderDesk); }

  function stats() {
    var now = new Date(), day0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime(), wk0 = day0 - 6 * 86400e3;
    var S = { today: 0, week: 0, first: 0, firstN: 0, ms: 0, nms: 0, chan: 0, per: {} };
    var seen = {};
    rows.forEach(function (n) {
      var t = Date.parse(n.at); var p = S.per[n.agent] = S.per[n.agent] || { giao: 0, first: 0, firstN: 0, ms: 0, nms: 0, chan: 0 };
      if (n.result === 'giao') { p.giao++; if (t >= day0) S.today++; if (t >= wk0) S.week++; }
      if (typeof n.ms === 'number') { p.ms += n.ms; p.nms++; S.ms += n.ms; S.nms++; }
      if (n.result === 'chan') { p.chan++; S.chan++; }
      if ((n.result === 'dat' || n.result === 'chua-dat') && !seen[n.agent + '|' + n.task]) {
        seen[n.agent + '|' + n.task] = 1; p.firstN++; S.firstN++; if (n.result === 'dat') { p.first++; S.first++; }
      }
    });
    return S;
  }
  function pct(a, b) { return b ? Math.round(100 * a / b) + '%' : '—'; }
  function mins(ms, n) { return n ? (ms / n / 60000).toFixed(1) : '—'; }
  function renderSide() {
    var S = stats(); var fx = 0; Object.keys(fixes).forEach(function (k) { fx += fixes[k]; });
    var K = [[S.today, 'việc hôm nay'], [S.week, 'việc 7 ngày'], [pct(S.first, S.firstN), 'đạt lần đầu'], [mins(S.ms, S.nms), 'phút / việc'], [S.chan, 'bị chặn'], [fx, 'lần user sửa']];
    document.getElementById('kpis').innerHTML = K.map(function (k) { return '<div class="kpi"><b>' + esc(k[0]) + '</b><span>' + k[1] + '</span></div>'; }).join('');
    var names = Object.keys(S.per).filter(function (v) { return v !== 'main' && S.per[v].giao + S.per[v].firstN > 0; })
      .sort(function (a, b) { return S.per[b].giao - S.per[a].giao || a.localeCompare(b); });
    document.getElementById('board').innerHTML = names.length ? names.map(function (v) {
      var p = S.per[v]; return '<tr class="rowbtn" data-vai="' + esc(v) + '"><td>' + esc(nm(v)) + '</td><td>' + p.giao + '</td><td>' + pct(p.first, p.firstN) + '</td><td>' + mins(p.ms, p.nms) + '</td><td>' + p.chan + '</td></tr>';
    }).join('') : '<tr><td colspan="5" class="empty">Sổ chưa có lượt nào. Hook ghi tự động khi agent chính giao việc.</td></tr>';
    Array.prototype.forEach.call(document.querySelectorAll('#board tr.rowbtn'), function (tr) { tr.addEventListener('click', function () { openDrawer(tr.getAttribute('data-vai')); }); });
    var last = rows.slice(-6).reverse();
    document.getElementById('feed').innerHTML = last.length ? last.map(function (n) {
      return '<li><span class="t">' + hhmm(n.at) + '</span><span class="x"><b>' + esc(nm(n.agent)) + '</b> <span class="tag ' + n.result + '">' + (LABEL[n.result] || n.result) + '</span> ' + esc(n.note) + '</span></li>';
    }).join('') : '<li class="empty">Chưa có sự kiện.</li>';
    var qOn = CHU.qd.filter(function (q) { return q.hieuLuc; }).length, qOff = CHU.qd.length - qOn;
    var lats = CHU.lenh.filter(function (l) { return l.lat; });
    var qOf = function (id) { for (var i = 0; i < CHU.qd.length; i++) if (CHU.qd[i].id === id) return CHU.qd[i]; return null; };
    var lastL = CHU.lenh.slice(-2).reverse();
    document.getElementById('chu').innerHTML = '<div class="chu-sum"><span><b>' + qOn + '</b> quyết định hiệu lực</span><span>· ' + qOff + ' đã thay</span><span>· ' + CHU.lenh.length + ' lệnh gần đây</span></div>' +
      lats.slice(-1).map(function (l) { var q = qOf(l.lat); return '<div class="lat">Lệnh lúc ' + hhmm(l.ts) + ' có thể ngược <b>' + esc(l.lat) + '</b>' + (q ? ' (' + esc(q.text) + ')' : '') + ' — hỏi lại chủ.</div>'; }).join('') +
      '<ul class="feed">' + (lastL.length ? lastL.map(function (l) { return '<li><span class="t">' + hhmm(l.ts) + '</span><span class="x">' + esc(l.text) + '</span></li>'; }).join('') : '<li class="empty">Chưa có lệnh nào (hook UserPromptSubmit ghi tự động).</li>') + '</ul>';
    document.getElementById('feats').innerHTML = features.length ? features.map(function (f) {
      var tag = f.converged ? '<span class="tag dat">đã hội tụ</span>' : f.verdict === 'chua-dat' ? '<span class="tag chua-dat">chưa đạt · thiếu ' + f.open + '</span>' : '<span class="tag chua-co">đang làm' + (f.open ? ' · thiếu ' + f.open : '') + '</span>';
      return '<li><span>' + esc(f.task ? f.task + ' ' : '') + esc(f.id.replace(/^\d{3}-/, '')) + '</span>' + tag + '</li>';
    }).join('') : '<li class="empty">Chưa có hồ sơ tính năng (ai-simple feature new).</li>';
    var tr = document.getElementById('truc');
    if (!TRUC) tr.innerHTML = '<p class="empty">Chưa có sổ trực (sre-monitor ghi docs/ops/truc-ban/&lt;ngày&gt;.md).</p>';
    else {
      var cls = function (d) { return d === 'đỏ' ? 'do' : d === 'vàng' ? 'vang' : 'xanh'; };
      tr.innerHTML = '<ul class="lights">' + TRUC.he.map(function (h) { return '<li class="' + cls(h.den) + '" title="' + esc(h.ten + ': ' + h.den + (h.ghi ? ' — ' + h.ghi : '')) + '"><i></i><span>' + esc(h.ten) + '</span></li>'; }).join('') + '</ul>' +
        '<p class="note">Sổ ngày ' + esc(TRUC.ngay) + ' · ' + (TRUC.suCo.length ? '<b>' + TRUC.suCo.length + ' sự cố mở</b>' : 'không sự cố mở') +
        TRUC.he.filter(function (h) { return h.den !== 'xanh' && h.ghi; }).slice(0, 2).map(function (h) { return '<br>' + esc(h.ten) + ': ' + esc(h.ghi); }).join('') + '</p>';
    }
    var kh = document.getElementById('khach');
    kh.innerHTML = !KHACH ? '<p class="empty">Chưa có hộp thư (cskh ghi docs/khach-hang/hop-thu.md).</p>' :
      '<div class="chu-sum"><span><b>' + KHACH.moi + '</b> phản hồi mới</span></div><ul class="feed">' + (KHACH.top.length ? KHACH.top.map(function (x, i) { return '<li><span class="t">' + (i + 1) + '</span><span class="x">' + esc(x) + '</span></li>'; }).join('') : '<li class="empty">Không có vấn đề nổi bật.</li>') + '</ul>';
    if (selected) openDrawer(selected, true);
  }
  function openDrawer(v, keep) {
    selected = v; var S = stats(); var p = S.per[v] || { giao: 0, first: 0, firstN: 0, ms: 0, nms: 0, chan: 0 };
    Object.keys(deskEl).forEach(function (k) { deskEl[k].setAttribute('aria-pressed', k === v ? 'true' : 'false'); });
    var mine = rows.filter(function (n) { return n.agent === v; }).slice(-8).reverse();
    var d = document.getElementById('drawer');
    d.innerHTML = '<div class="hd"><div><h2>' + esc(nm(v)) + '</h2><p>' + esc(v) + ' · ' + esc(DEPT_OF[v] || 'ngoài đội hình') + '</p></div><button class="close" type="button" id="close" aria-label="Đóng">✕</button></div>' +
      '<h3>KPI</h3><div class="kpis"><div class="kpi"><b>' + p.giao + '</b><span>lượt giao</span></div><div class="kpi"><b>' + pct(p.first, p.firstN) + '</b><span>đạt lần đầu</span></div><div class="kpi"><b>' + mins(p.ms, p.nms) + '</b><span>phút / việc</span></div>' +
      '<div class="kpi"><b>' + p.chan + '</b><span>bị chặn</span></div><div class="kpi"><b>' + (fixes[v] || 0) + '</b><span>user sửa</span></div></div>' +
      '<h3>Việc gần đây</h3><ul class="feed">' + (mine.length ? mine.map(function (n) { return '<li><span class="t">' + hhmm(n.at) + '</span><span class="x"><span class="tag ' + n.result + '">' + (LABEL[n.result] || n.result) + '</span> ' + esc(n.note || n.task) + '</span></li>'; }).join('') : '<li class="empty">Chưa có lượt nào.</li>') + '</ul>' +
      '<h3>Bộ nhớ của vai</h3><p><code>docs/agent-memory/' + esc(v) + '.md</code></p><p><code>.claude/ai-simple-user/agent-memory/' + esc(v) + '.md</code></p>';
    d.classList.add('open');
    document.getElementById('close').addEventListener('click', function () { selected = null; d.classList.remove('open'); Object.keys(deskEl).forEach(function (k) { deskEl[k].setAttribute('aria-pressed', 'false'); }); });
    if (!keep) document.getElementById('close').focus();
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && selected) document.getElementById('close').click(); });

  var FOLDER = '<svg viewBox="0 0 30 24" aria-hidden="true"><path class="fb" d="M2 4h9l3 3h14v15H2z"/><path class="ff" d="M2 9h26v13H2z"/></svg>';
  function fly(from, to) {
    var a = deskEl[from], b = deskEl[to]; if (!a || !b) return;
    b.classList.remove('arrive'); void b.offsetWidth; b.classList.add('arrive');
    if (reduce) return;
    var ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
    var x0 = ra.left + ra.width / 2 - 15, y0 = ra.top + 30, x1 = rb.left + rb.width / 2 - 15, y1 = rb.top + 30;
    var f = document.createElement('div'); f.className = 'folder'; f.innerHTML = FOLDER; document.body.appendChild(f);
    var mx = (x0 + x1) / 2, my = Math.min(y0, y1) - 70;
    var anim = f.animate([
      { transform: 'translate(' + x0 + 'px,' + y0 + 'px) scale(.8)' },
      { transform: 'translate(' + mx + 'px,' + my + 'px) scale(1.15)', offset: .5 },
      { transform: 'translate(' + x1 + 'px,' + y1 + 'px) scale(.8)' }], { duration: 1600, easing: 'ease-in-out' });
    anim.onfinish = function () { f.remove(); };
  }
  function ingest(raw, live) {
    var n = norm(raw);
    if (live && n.result === 'giao') {
      if (n.nhom && !n.pa) { // người chấm: gom hồ sơ các phương án của nhóm về bàn mình
        var seenA = {}; rows.forEach(function (r) { if (r.nhom === n.nhom && r.pa && !seenA[r.agent] && r.agent !== n.agent) { seenA[r.agent] = 1; fly(r.agent, n.agent); } });
      } else if (n.nhom && n.pa) fly(DIR, n.agent); // thi đua: giám đốc phát cùng đề cho 2–3 bàn một lúc
      else {
        var found = false;
        for (var i = rows.length - 1; i >= 0; i--) { var r = rows[i]; if (r.task === n.task && r.agent !== n.agent && r.agent !== 'main') { fly(r.agent, n.agent); found = true; break; } if (r.task === n.task && r.agent === n.agent) { found = true; break; } }
        if (!found) fly(DIR, n.agent); // vai đầu tiên của lượt giao nhận hồ sơ từ giám đốc
      }
    }
    rows.push(n); applyRow(n);
  }

  buildPlan();
  (P.data.rows || []).forEach(function (r) { ingest(r, false); });
  document.getElementById('proj').textContent = P.data.project || '';
  renderDesks(); renderSide();
  setInterval(renderDesks, 1000);
  var live = document.getElementById('live'), lt = document.getElementById('livetxt');
  if (MODE === 'static') { lt.textContent = 'Bản tĩnh · xuất lúc ' + new Date(P.builtAt).toLocaleString('vi-VN'); }
  else if (window.EventSource) {
    lt.textContent = 'đang nối…';
    var es = new EventSource('/events');
    es.onopen = function () { live.classList.add('on'); lt.textContent = MODE === 'demo' ? 'Demo · dữ liệu giả lập, không ghi sổ' : 'Trực tiếp'; };
    es.onerror = function () { live.classList.remove('on'); lt.textContent = 'mất kết nối, đang thử lại…'; };
    es.onmessage = function (e) { try { var m = JSON.parse(e.data); if (m.row) { ingest(m.row, true); renderDesks(); renderSide(); } } catch (_) {} };
    es.addEventListener('chu', function (e) { try { CHU = JSON.parse(e.data); renderSide(); } catch (_) {} });
    es.addEventListener('features', function (e) { try { features = JSON.parse(e.data); renderSide(); } catch (_) {} });
  }
})();
</script>
</body>
</html>
`;

function parse(argv) {
  const o = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-o') { o.o = argv[++i]; continue; }
    if (a.startsWith('--')) { const k = a.slice(2); const v = argv[i + 1]; if (v === undefined || v.startsWith('-')) o[k] = true; else { o[k] = v; i++; } } else o._.push(a);
  }
  return o;
}

function selfTest() {
  const os = require('os');
  let rc = 0; const ok = (n, c) => { console.log(`${c ? 'PASS' : 'FAIL'}: ${n}`); if (!c) rc = 1; };
  // đội hình trong văn phòng phải khớp đúng bộ template agent (không vai ma, không vai thiếu)
  const tdir = path.join(__dirname, '..', 'templates');
  if (fs.existsSync(tdir)) {
    const tpl = fs.readdirSync(tdir).filter((f) => f.endsWith('.agent.md.template')).map((f) => f.replace('.agent.md.template', '')).filter((v) => v !== 'context-router').sort(); // context-router là công cụ /fl, không phải nhân viên
    const off = DEPTS.flatMap((d) => d.members).filter((v) => v !== DIRECTOR).sort(); // giám đốc = phiên chính, không có file agent
    ok(`mặt bằng có đủ ${tpl.length} vai, khớp templates/*.agent.md.template`, JSON.stringify(tpl) === JSON.stringify(off) && off.every((v) => NAMES[v]));
  }
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'office-'));
  fs.mkdirSync(path.join(d, 'docs', 'team'), { recursive: true });
  fs.writeFileSync(ledgerPath(d), JSON.stringify({ at: '2026-12-01T00:00:00Z', task: 'T1', agent: 'coder', result: 'giao', note: '</script><b>x' }) + '\n');
  const html = page(snapshot(d), { mode: 'static' });
  ok('trang tĩnh: có title, không CDN, không Be Vietnam Pro, dữ liệu thoát "</script>"', /<title>Văn phòng đội<\/title>/.test(html) && !/https?:\/\/(?!www\.w3)/.test(html) && !/Be Vietnam/i.test(html) && !html.includes('"</script><b>x'));
  ok('token màu ở :root + dark mode', /:root \{[\s\S]*--accent/.test(html) && /prefers-color-scheme: dark/.test(html) && /prefers-reduced-motion/.test(html));
  const tl = demoTimeline(100);
  ok('giám đốc ngồi bàn đầu tiên của phòng Điều hành; có phòng Vận hành & Khách hàng đủ 5 vai', DEPTS[0].members[0] === DIRECTOR && NAMES[DIRECTOR] && JSON.stringify(DEPTS.find((x) => x.id === 'van-hanh').members) === JSON.stringify(['devops', 'sre-monitor', 'patch-keeper', 'cskh', 'email-officer']));
  const td = tl.filter((e) => e.row && e.row.kind === 'bat-dau' && e.row.phuong_an);
  ok('demo thi đua: 3 phương án phát cùng lúc (cách nhau < 1s), người chấm ghi chon', td.length === 3 && td[2].at - td[0].at < 1000 && tl.some((e) => e.row && e.row.kind === 'xong' && e.row.chon === 'p1' && e.row.vai === 'verifier'));
  ok('demo đi đủ dây chuyền owner-proxy → … → verifier, kết bằng cập nhật tính năng', tl[0].row.vai === 'owner-proxy' && tl[tl.length - 2].row.vai === 'verifier' && tl[tl.length - 1].features);
  const before = fs.readFileSync(ledgerPath(d), 'utf8');
  const srv = serve({ root: d });
  srv.listen(0, '127.0.0.1', () => {
    const port = srv.address().port;
    http.get({ host: '127.0.0.1', port, path: '/' }, (res) => {
      let body = ''; res.on('data', (c) => { body += c; }); res.on('end', () => {
        ok('GET / trả HTML 200', res.statusCode === 200 && /text\/html/.test(res.headers['content-type']) && body.includes('Văn phòng đội'));
        const req = http.get({ host: '127.0.0.1', port, path: '/events' }, (es) => {
          let buf = ''; let done = false;
          const finish = (good) => { if (done) return; done = true; ok('SSE /events nhận đúng 1 dòng mới của sổ', good); req.destroy(); srv.close(); demoCheck(); };
          es.on('data', (c) => { buf += c; if (/data: \{"row":\{[^\n]*"agent":"qa"/.test(buf)) finish(true); });
          setTimeout(() => fs.appendFileSync(ledgerPath(d), JSON.stringify({ at: '2026-12-01T01:00:00Z', task: 'T1', agent: 'qa', result: 'dat' }) + '\n'), 150);
          setTimeout(() => finish(false), 4000);
        });
      });
    });
  });
  function demoCheck() {
    const ds = serve({ root: d, demo: true, stepMs: 30 });
    ds.listen(0, '127.0.0.1', () => {
      const port = ds.address().port; let buf = '';
      const req = http.get({ host: '127.0.0.1', port, path: '/events' }, (es) => {
        es.on('data', (c) => { buf += c; });
        setTimeout(() => {
          req.destroy(); ds.close();
          ok('demo phát sự kiện qua SSE nhưng KHÔNG ghi vào runs.jsonl', /"vai":"verifier"/.test(buf) && /event: features/.test(buf) && fs.readFileSync(ledgerPath(d), 'utf8').split('\n').length === before.split('\n').length + 1);
          fs.rmSync(d, { recursive: true, force: true });
          console.log(rc ? 'office self-test: CÓ FAIL' : 'office self-test: ALL PASS');
          process.exit(rc);
        }, 1500);
      });
    });
  }
}

function main(argv) {
  if (argv.includes('--self-test')) return selfTest();
  const o = parse(argv); const cmd = o._[0]; const root = process.cwd();
  if (cmd === 'report') {
    const out = typeof o.o === 'string' ? o.o : 'team-report.html';
    fs.writeFileSync(out, page(snapshot(root), { mode: 'static' }));
    console.log(`đã xuất ${out} (trang tĩnh, nhúng dữ liệu — không cần server)`);
    return;
  }
  if (cmd !== 'office') { console.log('dùng: ai-simple team office [--port 4777] [--open] [--demo] | team report [-o file.html]'); process.exit(2); }
  const port = o.port && o.port !== true ? Number(o.port) : 4777;
  const srv = serve({ root, demo: !!o.demo, stepMs: o.step ? Number(o.step) : undefined });
  srv.on('error', (e) => { console.error(`FAIL: không mở được cổng ${port} (${e.code || e.message}) — thử --port khác`); process.exit(1); });
  srv.listen(port, '127.0.0.1', () => {
    const url = `http://127.0.0.1:${port}/`;
    console.log(`văn phòng đội: ${url}${o.demo ? '  (DEMO — dữ liệu giả lập, không ghi sổ)' : ''}  · Ctrl+C để dừng`);
    if (o.open) openBrowser(url);
  });
}

module.exports = { main, serve, page, DEPTS, NAMES };
if (require.main === module) main(process.argv.slice(2));
