#!/usr/bin/env node
/**
 * ty-le — máy tính con số thiết kế: thang chữ, thang khoảng cách, chia khung theo tỷ lệ (kể cả tỷ lệ vàng),
 * độ dài dòng chữ, vùng chạm, và lớp phong thuỷ tham khảo (mệnh ngũ hành theo năm → màu) (v1.29.0).
 *
 * Vì sao là máy chứ không để agent tính nhẩm: con số thiết kế phải lặp lại được và kiểm được — cùng đầu vào phải
 * ra cùng thang, và mọi thang đều được đối chiếu với luật dễ dùng (cỡ chữ tối thiểu, số cỡ mỗi màn, lưới 4/8,
 * vùng chạm 44/48) trước khi đưa ra.
 *
 * Ranh giới nói thẳng: công thái học (vùng chạm, độ dài dòng, tương phản, thang cỡ) có cơ sở đo được. Phong thuỷ
 * là lớp VĂN HOÁ / thương hiệu, không có bằng chứng làm giao diện dễ dùng hơn: nó chỉ được chọn TRONG phạm vi luật
 * dễ dùng cho phép, không bao giờ thắng chúng. Tỷ lệ vàng 1,618 là một lựa chọn thẩm mỹ, thường quá dốc cho thang
 * chữ của app (máy cảnh báo khi vậy).
 *
 * Dùng:
 *   ai-simple ty-le chu   --goc 15 [--ti-le 1.25|vang|bon|nam] [--so 4] [--san 14]
 *   ai-simple ty-le khoang [--goc 4]
 *   ai-simple ty-le chia  --rong 1440 [--ti-le vang] [--le 24]
 *   ai-simple ty-le dong  --co 15
 *   ai-simple ty-le cham  --cao 40 [--loai nguoi-dung|ngoai-troi|may-tinh]
 *   ai-simple ty-le menh  --nam 1990
 *   node lib/ty-le.js --self-test
 */
'use strict';

const PHI = (1 + Math.sqrt(5)) / 2;
const RATIOS = { vang: PHI, bon: 4 / 3, nam: 3 / 2, ba: 6 / 5, tu: 5 / 4 };
const ratioOf = (v) => (RATIOS[v] || Number(v) || 1.25);

// Luật dễ dùng mặc định — trùng bộ nhớ logic thẩm mỹ của user (nut-va-chu, thiet-bi); dự án đặt khác thì truyền vào.
const RULES = { minText: 14, maxSizes: 4, grid: 4, tap: { 'nguoi-dung': 44, 'ngoai-troi': 48, 'may-tinh': 44 } };

function typeScale(base, ratio, steps, minText = RULES.minText) {
  const r = ratioOf(ratio); const sizes = [];
  for (let i = -1; i < steps - 1; i++) sizes.push(Math.round(base * Math.pow(r, i)));
  const uniq = [...new Set(sizes)].sort((a, b) => a - b);
  const notes = [];
  if (uniq[0] < minText) notes.push(`cỡ ${uniq[0]}px dưới sàn ${minText}px — bỏ bậc nhỏ nhất hoặc tăng cỡ gốc`);
  if (uniq.length > RULES.maxSizes) notes.push(`${uniq.length} cỡ chữ — luật là tối đa ${RULES.maxSizes} cỡ mỗi màn`);
  if (r > 1.5) notes.push(`tỷ lệ ${r.toFixed(3)} dốc: bậc lớn nhất ${uniq[uniq.length - 1]}px — hợp trang giới thiệu, thường quá to cho màn app; app nên 1,2–1,25`);
  return { ratio: +r.toFixed(3), sizes: uniq, lineHeights: uniq.map((s) => Math.round(s * (s >= 20 ? 1.25 : 1.5) / 2) * 2), notes };
}

function spacing(base = RULES.grid) {
  return [1, 2, 3, 4, 6, 8, 12, 16].map((k) => base * k);
}

function split(width, ratio = 'vang', margin = 24) {
  const r = ratioOf(ratio); const inner = width - margin * 2;
  const big = Math.round((inner * r) / (1 + r) / RULES.grid) * RULES.grid; const small = inner - big;
  return { ratio: +r.toFixed(3), inner, main: big, side: small, percent: [+(100 * big / inner).toFixed(1), +(100 * small / inner).toFixed(1)] };
}

// Dòng đọc thoải mái 45–75 ký tự; ký tự Latin/Việt trung bình ≈ 0,5em.
function lineLength(size) {
  return { size, min: Math.round(45 * size * 0.5), ideal: Math.round(66 * size * 0.5), max: Math.round(75 * size * 0.5) };
}

function tap(height, kind = 'nguoi-dung') {
  const need = RULES.tap[kind] || 44;
  return { height, need, ok: height >= need, note: height >= need ? 'đủ' : `thiếu ${need - height}px — tăng chiều cao hoặc thêm vùng chạm vô hình ${need}px quanh nút` };
}

// Mệnh ngũ hành nạp âm theo năm âm lịch: (giá trị Can + giá trị Chi), > 5 thì trừ 5 → 1 Kim · 2 Thuỷ · 3 Hoả · 4 Thổ · 5 Mộc.
const CAN = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'];
const CHI = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
const CAN_V = [1, 1, 2, 2, 3, 3, 4, 4, 5, 5];
const CHI_V = [0, 0, 1, 1, 2, 2, 0, 0, 1, 1, 2, 2];
const HANH = { 1: 'Kim', 2: 'Thuỷ', 3: 'Hoả', 4: 'Thổ', 5: 'Mộc' };
const SINH = { Kim: 'Thuỷ', Thuỷ: 'Mộc', Mộc: 'Hoả', Hoả: 'Thổ', Thổ: 'Kim' }; // A sinh B
const KHAC = { Kim: 'Mộc', Mộc: 'Thổ', Thổ: 'Thuỷ', Thuỷ: 'Hoả', Hoả: 'Kim' }; // A khắc B
const MAU = { Kim: 'trắng, xám, bạc, ánh kim', Thuỷ: 'đen, xanh dương sẫm', Mộc: 'xanh lá', Hoả: 'đỏ, cam, hồng, tím', Thổ: 'vàng đất, nâu, be' };
function menh(year) {
  const can = (((year - 4) % 10) + 10) % 10; const chi = (((year - 4) % 12) + 12) % 12;
  let v = CAN_V[can] + CHI_V[chi]; if (v > 5) v -= 5;
  const h = HANH[v];
  const sinhRa = Object.keys(SINH).find((k) => SINH[k] === h); // hành sinh ra mệnh
  const khacMinh = Object.keys(KHAC).find((k) => KHAC[k] === h); // hành khắc mệnh
  return {
    nam: year, canChi: `${CAN[can]} ${CHI[chi]}`, menh: h,
    hop: [`${h} (bản mệnh): ${MAU[h]}`, `${sinhRa} (sinh ra mệnh): ${MAU[sinhRa]}`],
    tranh: [`${khacMinh} (khắc mệnh): ${MAU[khacMinh]}`],
    luuY: 'Tham khảo văn hoá, không phải luật dễ dùng: chọn sắc độ trong các màu hợp mà vẫn đạt tương phản chữ ≥ 4,5:1 và bảng màu của design-system; màu trạng thái (lỗi đỏ, đạt xanh) giữ nguyên nghĩa dù khắc mệnh.',
  };
}

function parse(argv) { const o = { _: [] }; for (let i = 0; i < argv.length; i++) { const a = argv[i]; if (a.startsWith('--')) { o[a.slice(2)] = argv[i + 1]; i++; } else o._.push(a); } return o; }

function selfTest() {
  let rc = 0; const ok = (n, c) => { console.log(`${c ? 'PASS' : 'FAIL'}: ${n}`); if (!c) rc = 1; };
  const app = typeScale(15, 1.25, 4);
  ok('thang chữ app 15 × 1,25, 4 bậc → 12/15/19/23 và cảnh báo bậc 12px dưới sàn 14', app.sizes.join() === '12,15,19,23' && app.notes.some((n) => /dưới sàn/.test(n)));
  const ok16 = typeScale(16, 1.2, 4);
  const ok18 = typeScale(18, 1.2, 4);
  ok('thang 18 × 1,2 (15/18/22/26) không bị cảnh báo nào (chống-oan)', ok18.sizes.join() === '15,18,22,26' && ok18.notes.length === 0);
  ok('thang 16 × 1,2 chỉ bị nhắc đúng một chỗ: bậc 13px dưới sàn', ok16.sizes.join() === '13,16,19,23' && ok16.notes.length === 1 && /13px/.test(ok16.notes[0]));
  const g = typeScale(16, 'vang', 4);
  ok('tỷ lệ vàng → cảnh báo dốc cho màn app', g.notes.some((n) => /dốc/.test(n)) && g.ratio === 1.618);
  ok('thang khoảng cách theo lưới 4', spacing().join() === '4,8,12,16,24,32,48,64');
  const s = split(1440, 'vang', 24);
  ok('chia 1440 theo tỷ lệ vàng → phần chính ≈ 61,8%, bội số của 4', s.main % 4 === 0 && Math.abs(s.percent[0] - 61.8) < 0.5 && s.main + s.side === s.inner);
  ok('dòng chữ 16px → rộng lý tưởng 528px (66 ký tự)', lineLength(16).ideal === 528);
  ok('vùng chạm 40px ngoài trời thiếu 8px; 48px đủ', !tap(40, 'ngoai-troi').ok && /thiếu 8px/.test(tap(40, 'ngoai-troi').note) && tap(48, 'ngoai-troi').ok);
  const cases = [[1984, 'Giáp Tý', 'Kim'], [1990, 'Canh Ngọ', 'Thổ'], [1986, 'Bính Dần', 'Hoả'], [1992, 'Nhâm Thân', 'Kim'], [1988, 'Mậu Thìn', 'Mộc'], [1996, 'Bính Tý', 'Thuỷ']];
  ok('mệnh nạp âm đúng 6 năm đối chiếu (1984 Hải Trung Kim … 1996 Giản Hạ Thuỷ)', cases.every(([y, cc, h]) => { const m = menh(y); return m.canChi === cc && m.menh === h; }));
  const m90 = menh(1990);
  ok('mệnh Thổ: hợp Thổ + Hoả, tránh Mộc; luôn kèm lưu ý "tham khảo văn hoá"', /^Thổ/.test(m90.hop[0]) && /^Hoả/.test(m90.hop[1]) && /^Mộc/.test(m90.tranh[0]) && /Tham khảo văn hoá/.test(m90.luuY));
  console.log(rc ? 'ty-le self-test: CÓ FAIL' : 'ty-le self-test: ALL PASS');
  process.exit(rc);
}

function main(argv) {
  if (argv.includes('--self-test')) return selfTest();
  const o = parse(argv); const cmd = o._[0]; let out;
  if (cmd === 'chu') out = typeScale(Number(o.goc) || 15, o['ti-le'] || 1.25, Number(o.so) || 4, Number(o.san) || RULES.minText);
  else if (cmd === 'khoang') out = { thang: spacing(Number(o.goc) || RULES.grid) };
  else if (cmd === 'chia') out = split(Number(o.rong) || 1440, o['ti-le'] || 'vang', o.le !== undefined ? Number(o.le) : 24);
  else if (cmd === 'dong') out = lineLength(Number(o.co) || 15);
  else if (cmd === 'cham') out = tap(Number(o.cao) || 44, o.loai || 'nguoi-dung');
  else if (cmd === 'menh') { if (!Number(o.nam)) { console.log('cần --nam <năm sinh/thành lập>'); process.exit(2); } out = menh(Number(o.nam)); }
  else { console.log('dùng: ai-simple ty-le <chu|khoang|chia|dong|cham|menh> — xem đầu file lib/ty-le.js'); process.exit(2); }
  console.log(JSON.stringify(out, null, 1));
  process.exit(0);
}

module.exports = { typeScale, spacing, split, lineLength, tap, menh, main };
if (require.main === module) main(process.argv.slice(2));
