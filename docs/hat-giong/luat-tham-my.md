# Luật thẩm mỹ của bạn — bản nháp chờ duyệt

Đào từ design-system, design-spec, file nhãn, file điều hướng, token trong code và lời bạn trong commit của 9 repo (dự án A, dự án B, dự án C, dự án F, dự án G, dự án H, du-an-j, dự án I, dự án I).
Mỗi luật có con số khi nguồn có số, lấy từ ít nhất hai repo hoặc từ lời bạn áp cho mọi dự án. Luật áp khác nhau theo loại hệ được ghi rõ điều kiện. Bộ này thay phần thẩm mỹ, mật độ và cây điều hướng của bản logic trước.

## Nút và chữ (22 luật)

- [M-001] Khi thiết kế bất kỳ màn/khung nào thì đúng MỘT nút chính (sheet mở tính là một màn; thẻ cũng một nút chính), hai CTA ngang cấp là lỗi, vì "design của m đang quá kém" — học Facebook | scope: user | evidence: du-an-a docs/app-map/03-design-system.md:122; du-an-b docs/app-map/12-nguyen-tac-ui.md:27,32; du-an-h docs/app-map/14-lam-lai-ui-ux.md:57; du-an-j docs/app-map/10-design-system.md:181 + reports/ui-designer.md:32; du-an-c docs/ux/DESIGN.md:97; du-an-i docs/app-map/10-design-spec.md:905 | last_verified: 2026-12-05 | bỏ khi: chủ dự án cho phép hai CTA ngang cấp
- [M-002] Khi đặt vùng chạm thì app người dùng ≥44px (app ngoài trời/người 40–60 tuổi/trẻ em ≥48px), công cụ máy tính được nhìn 28–36px nhưng giữ vùng chạm 44px vô hình khi pointer:coarse, vì "nút đang to" nhưng vẫn phải bấm trúng | scope: user | evidence: du-an-b docs/app-map/03-design-system.md:254 (touch-expand 48); du-an-c docs/ux/DESIGN.md:145 (hit-44); du-an-h docs/app-map/14-lam-lai-ui-ux.md:50; du-an-g dự án G/Core/DesignSystem/Tokens.swift:108; du-an-j docs/app-map/10-design-system.md:118; du-an-i src/styles/globals.css:236 | last_verified: 2026-12-05 | bỏ khi: không
- [M-003] Khi đặt cao nút thường thì điện thoại 44–48px, máy tính 32–36px, nút trong ô lưới 28px; nút chính điện thoại 48–52px, vì chủ chê nút to thô và đã chốt số qua mockup | scope: user | evidence: du-an-b docs/app-map/03-design-system.md:234 (48/36); du-an-c docs/ux/DESIGN.md:145 (36/32/28); du-an-a docs/app-map/03-design-system.md:72,90 (52/44); du-an-h docs/app-map/14-lam-lai-ui-ux.md:395 (48); du-an-j docs/app-map/10-design-system.md:90 (52); du-an-i docs/app-map/10-design-spec.md:53 (32) | last_verified: 2026-12-05 | bỏ khi: chủ đổi thang nút
- [M-004] Khi nút chỉ có tác dụng giả/không ra gì hoặc người xem không có quyền thì ẨN (không disable), vì "click ko có tác dụng thì ẩn" | scope: user | evidence: du-an-a docs/app-map/03-design-system.md:393; du-an-b docs/app-map/03-design-system.md:720; du-an-f docs/app-map/11-design-spec.md:312 | last_verified: 2026-12-05 | bỏ khi: không
- [M-005] Khi nút dùng <5% phiên hoặc nhóm >3 nút thì gom vào ••• / "+" mở menu, vì "tỷ lệ dùng <5% thì bỏ hết đi, rối rắm" | scope: user | evidence: du-an-b git 921534b9; du-an-b docs/app-map/03-design-system.md:315; du-an-g docs/05-cham-diem-giao-dien.md:172; du-an-c docs/ux/DESIGN.md:113 (⋮) | last_verified: 2026-12-05 | bỏ khi: không
- [M-006] Khi có cặp Huỷ/Lưu trên điện thoại thì nằm NGANG chia đều, Huỷ trái · Lưu/xoá phải (không vừa thì dọc, chính ở trên); máy tính căn phải [Huỷ][Lưu] | scope: user | evidence: du-an-a docs/app-map/03-design-system.md:518,526; du-an-b docs/app-map/03-design-system.md:315 | last_verified: 2026-12-05 | bỏ khi: không
- [M-007] Khi có nút đóng × thì nhỏ ở góc trên-phải, không bao giờ cùng lúc × và Huỷ; form dùng Huỷ/Lưu, màn xem dùng × + vuốt, vì "nút × là cái nhỏ ở góc trên phải sát góc, bé xíu" | scope: user | evidence: du-an-a docs/app-map/03-design-system.md:522-537; du-an-c docs/ux/DESIGN.md:138 (nút quay lại tròn); du-an-b kế thừa du-an-b docs/app-map/03-design-system.md:315 | last_verified: 2026-12-05 | bỏ khi: không
- [M-008] Khi hành động phá huỷ thì không bao giờ một chạm: khôi phục được → toast Hoàn tác 6–10s; không → hộp thoại nói rõ mất gì, nút an toàn được focus trước, cấm confirm()/alert() | scope: user | evidence: du-an-b docs/app-map/12-nguyen-tac-ui.md:37 (6s); du-an-c docs/ux/DESIGN.md:83 (10s); du-an-a docs/app-map/03-design-system.md:167; du-an-j docs/app-map/10-design-system.md:136,174 | last_verified: 2026-12-05 | bỏ khi: không
- [M-009] Khi hai control kề nhau thì khe ≥8px và mỗi thao tác là một nút riêng | scope: user | evidence: du-an-a docs/app-map/03-design-system.md:530; du-an-b docs/app-map/03-design-system.md:315 (0.5rem); du-an-j docs/app-map/10-design-system.md:119; du-an-c docs/ux/DESIGN.md:63 | last_verified: 2026-12-05 | bỏ khi: không
- [M-010] Khi nút bị khoá mà lý do không hiển nhiên thì ghi lý do trên nút hoặc một dòng meta ngay dưới ("Thiếu N mầm"), không hạ opacity cả nút | scope: user | evidence: du-an-b docs/app-map/03-design-system.md:312; du-an-g docs/05-cham-diem-giao-dien.md:184; du-an-j docs/app-map/10-design-system.md:142 | last_verified: 2026-12-05 | bỏ khi: không
- [M-011] Khi icon quá quen (đóng, tìm, gửi, vị trí, phóng) thì không kèm chữ nhưng bắt buộc aria-label; nút chữ chỉ 1–2 chữ, vì "icon quá quen thuộc thì đừng có text" | scope: user | evidence: du-an-a docs/app-map/03-design-system.md:536,538; du-an-h docs/app-map/14-lam-lai-ui-ux.md:395; du-an-j docs/app-map/10-design-system.md:133 | last_verified: 2026-12-05 | bỏ khi: không
- [M-012] Khi đặt nhãn nút/tab/chip/dock thì ≤2 chữ (app một tiếng) hoặc trần grapheme theo khoá (nav 12, btn 20; tiếng khác ×1.4), một dòng, nút KHÔNG nở theo chữ, có test chặn, vì "tối đa chữ 1 nhãn là 2 chữ thôi" | scope: user | evidence: du-an-a docs/app-map/03-design-system.md:193-196 (labels.test.ts); du-an-b docs/app-map/03-design-system.md:461 (label-length.test.ts); du-an-b du-an-b docs/app-map/03-design-system.md:~300 §v2.1.2 | last_verified: 2026-12-05 | bỏ khi: chủ nới trần nhãn
- [M-013] Khi chữ thông tin dài thì không cắt "…" (tên, việc, sản phẩm): rút câu hoặc xuống tối đa 2 dòng; chỉ nhãn nút/chip một dòng mới được cắt | scope: user | evidence: du-an-a docs/app-map/03-design-system.md:542; du-an-j docs/app-map/10-design-system.md:75; du-an-g docs/05-cham-diem-giao-dien.md:32,158; du-an-c docs/ux/DESIGN.md:135 (tên ≤2 dòng) | last_verified: 2026-12-05 | bỏ khi: không
- [M-014] Khi đặt cỡ chữ thì thang nhỏ gọn: thân 15–16px (công cụ nội bộ/lưới 13–14px), phụ 13–14, tiêu đề 16–18, tiêu đề màn 20–24; không phóng chữ để sửa lỗi đọc, vì "chữ cho nhỏ đẹp chứ không phải cứ phóng to lên thô kệch" — từng đặt sàn 18px/56px "cho dân biển" rồi XOÁ | scope: user | evidence: du-an-a docs/app-map/03-design-system.md:13,72,80-85; du-an-b docs/app-map/03-design-system.md:47-62; du-an-c docs/ux/DESIGN.md:143; du-an-i src/styles/globals.css:149-155; admin du-an-g admin-web/src/styles.css:23 | last_verified: 2026-12-05 | bỏ khi: chủ đổi thang
- [M-015] Khi đặt sàn chữ thì không chữ mang thông tin <11–12px; cấm text-[9|10|11px] và text-xs trần, vì 59 chỗ 9–11px bị bắt | scope: user | evidence: du-an-b docs/app-map/03-design-system.md:64,101; du-an-h docs/app-map/14-lam-lai-ui-ux.md:51; du-an-j docs/app-map/10-design-system.md:72-74; du-an-f docs/app-map/11-design-spec.md:39 | last_verified: 2026-12-05 | bỏ khi: không
- [M-016] Khi đặt ô nhập trên web thì chữ ≥16px thực để iOS không phóng | scope: user | evidence: du-an-a docs/app-map/03-design-system.md:102; du-an-b docs/app-map/03-design-system.md:246; du-an-f docs/app-map/11-design-spec.md:300; du-an-j docs/app-map/10-design-system.md:96; du-an-g test-reports/triage/report-2026-11-05.md:57 | last_verified: 2026-12-05 | bỏ khi: iOS bỏ auto-zoom
- [M-017] Khi một màn dùng cỡ chữ thì ≤4 cỡ mỗi màn, ≤3 cỡ + 2 độ đậm mỗi khối, thang cỡ có tên, ngoài thang → hook WARN/BLOCK | scope: user | evidence: du-an-b docs/app-map/03-design-system.md:96; du-an-b docs/app-map/12-nguyen-tac-ui.md:31; du-an-a docs/app-map/03-design-system.md:301 (hook 1d); du-an-i src/styles/globals.css:168 | last_verified: 2026-12-05 | bỏ khi: không
- [M-018] Khi dùng chữ đậm thì ít: đậm chỉ tiêu đề, tên đối tượng, con số quan trọng; không độ đậm <400; tiêu đề 500–600 (không 700–800 ngoài số lớn) | scope: user | evidence: du-an-a docs/app-map/03-design-system.md:296; du-an-b docs/app-map/03-design-system.md:49,102; du-an-j docs/app-map/10-design-system.md:62-69 | last_verified: 2026-12-05 | bỏ khi: không
- [M-019] Khi cột số/đồng hồ thì tabular-nums, không font-mono riêng | scope: user | evidence: du-an-b docs/app-map/03-design-system.md:100; du-an-c docs/ux/DESIGN.md:64; du-an-j docs/app-map/10-design-system.md:62 | last_verified: 2026-12-05 | bỏ khi: không
- [M-020] Khi viết tiếng Việt thì cấm in hoa giãn chữ cho nội dung (vỡ dấu), letter-spacing âm không quá −0.03em | scope: user | evidence: du-an-b docs/app-map/03-design-system.md:95; du-an-a docs/app-map/03-design-system.md hook du-an-a .githooks/pre-commit 1d-i | last_verified: 2026-12-05 | bỏ khi: không
- [M-021] Khi đặt kích thước theo loại control thì cùng loại cùng cao/rộng ở mọi màn (chip 40–44px, tab 48px, hàng 48–56px), vì "kích thước đồng bộ… bao nhiêu cái design quy ước đâu?" | scope: user | evidence: du-an-a docs/app-map/03-design-system.md:100,526; du-an-b docs/app-map/03-design-system.md:235,242; du-an-h docs/app-map/14-lam-lai-ui-ux.md:395; du-an-j docs/app-map/10-design-system.md (ui-designer.md:105) | last_verified: 2026-12-05 | bỏ khi: không
- [M-022] Khi app người dùng có bàn phím/chế độ cỡ chữ thì cho chọn cỡ trong Cài đặt (thường/to), mặc định thường — không bật chữ to mặc định | scope: user | evidence: du-an-a docs/app-map/03-design-system.md:76 (Gọn/Nút to); du-an-b git 66a7d424 (×1.2/×1.4) | last_verified: 2026-12-05 | bỏ khi: không

## Câu chữ và ngôn ngữ (14 luật)

- [M-001] Khi viết chữ trên UI thì không câu giải thích/hướng dẫn chiếm chỗ, không subtitle dưới tiêu đề, không coach-tour; gợi ý để placeholder hoặc nút Trợ giúp, vì "app cần hướng dẫn là app đểu, bỏ luôn" | scope: user | evidence: du-an-a docs/app-map/03-design-system.md:176,536; du-an-c docs/ux/DESIGN.md:147 (D-27); du-an-i docs/app-map/10-design-spec.md:1056; du-an-a docs/app-map/07-design-spec.md:19 | last_verified: 2026-12-05 | bỏ khi: người dùng thử thật lạc đường
- [M-002] Khi viết chữ khách đọc thì không lộ tên nguồn/hệ thống/thuật ngữ máy (VMS, AIS, Global Fishing Watch, pipeline, AI, mã snake_case); nguồn chỉ ở khối gập "Nguồn" | scope: user | evidence: du-an-a docs/app-map/07-design-spec.md:19; du-an-h docs/app-map/14-lam-lai-ui-ux.md:56; du-an-h commit 7c0228a; du-an-g commit 7e350ef; du-an-i docs/app-map/10-design-spec.md:273-277 | last_verified: 2026-12-05 | bỏ khi: không
- [M-003] Khi gặp thuật ngữ ngành/viết tắt thì đổi sang chữ đời thường (gốc trong ngoặc nếu cần), tiếng Việt có dấu 100% | scope: user | evidence: du-an-b git 66a7d424 (EEZ/TSS…); du-an-h docs/app-map/14-lam-lai-ui-ux.md:56; du-an-i docs/app-map/10-design-spec.md:273; du-an-a CLAUDE.md | last_verified: 2026-12-05 | bỏ khi: không
- [M-004] Khi viết câu ngắn thì ≤14–20 chữ, dùng danh từ, cụm số cách " · ", vì "viết ngắn gọn, dùng danh từ" | scope: user | evidence: du-an-h docs/app-map/14-lam-lai-ui-ux.md:56,281; du-an-h docs/app-map/09-design-spec.md:90; du-an-b docs/app-map/03-design-system.md:461 (hint ≤120 ký tự) | last_verified: 2026-12-05 | bỏ khi: không
- [M-005] Khi trạng thái trống thì một icon nhạt + MỘT dòng tình trạng (title ≤40 ký tự, body ≤120) + tối đa một nút đi tiếp, không hộp xám to, không đoạn thuyết minh; trống ≠ ngoại tuyến | scope: user | evidence: du-an-c docs/ux/DESIGN.md:92 (D-38); du-an-a docs/app-map/03-design-system.md:118; du-an-b docs/app-map/03-design-system.md:461; du-an-b docs/app-map/12-nguyen-tac-ui.md:39 | last_verified: 2026-12-05 | bỏ khi: không
- [M-006] Khi báo lỗi nhập thì tại ô: viền đỏ + câu "Bạn chưa nhập…", nhãn luôn ở trên ô, con trỏ nhảy ô lỗi đầu, không alert() | scope: user | evidence: du-an-c docs/ux/EXPERIENCE.md:138; du-an-j src/components/ui/CLAUDE.md:17; du-an-i docs/audit-2026-06-11-redesign-plan.md:43 | last_verified: 2026-12-05 | bỏ khi: không
- [M-007] Khi lỗi tải dữ liệu thì có nút Thử lại + nói đang hiện bản lúc mấy giờ, không màn trắng | scope: user | evidence: du-an-h docs/app-map/14-lam-lai-ui-ux.md:54; du-an-b docs/app-map/12-nguyen-tac-ui.md:39; du-an-g docs/app-map/05-user-web.md:70 | last_verified: 2026-12-05 | bỏ khi: không
- [M-008] Khi toast/thông báo thì thành công tự ẩn 2,5–5s, lỗi không tự tắt, Hoàn tác 6–10s, tối đa 3 | scope: user | evidence: du-an-c docs/ux/DESIGN.md:83; du-an-g docs/05-cham-diem-giao-dien.md:140; du-an-b docs/app-map/12-nguyen-tac-ui.md:37 | last_verified: 2026-12-05 | bỏ khi: không
- [M-009] Khi trạng thái tốt/yên thì không hiện khối chiếm chỗ (một hàng mảnh hoặc báo 3s rồi ẩn); badge phản ánh trạng thái XẤU NHẤT, không "xanh giả" | scope: user | evidence: du-an-a docs/app-map/03-design-system.md:115; du-an-a docs/app-map/07-design-spec.md:77; du-an-i docs/app-map/10-design-spec.md:292-295 | last_verified: 2026-12-05 | bỏ khi: không
- [M-010] Khi gọi tên trạng thái chưa thật sự kiểm thì không nói quá ("Đã quét", không "đã xác minh"; không gọi AI; không "Đầy đủ/An toàn") | scope: user | evidence: du-an-c docs/ux/DESIGN.md:97,119; du-an-b docs/app-map/29-thiet-ke-ban-do-do-phu.md:179; du-an-h docs/app-map/14-lam-lai-ui-ux.md:56 | last_verified: 2026-12-05 | bỏ khi: không
- [M-011] Khi xưng hô thì đời thường ấm áp ("anh/chị", "ba mẹ", "con"; "Chào + tên" không đoán giới) | scope: user | evidence: du-an-h docs/app-map/09-design-spec.md:112; du-an-j docs/app-map/10-design-system.md:172; du-an-c docs/ux/DESIGN.md:118 | last_verified: 2026-12-05 | bỏ khi: không
- [M-012] Khi có nhiều ngôn ngữ thì mọi chuỗi qua t()/String(localized), có test bảng dịch, dịch máy phải gắn nhãn "chưa soát" | scope: user | evidence: du-an-b CLAUDE.md "Ba lớp"; du-an-g docs/02-thiet-ke.md:154; du-an-i audit A:33 ("vỏ EN ruột VI") | last_verified: 2026-12-05 | bỏ khi: hệ một ngôn ngữ
- [M-013] Khi hiển thị số/ngày/tiền thì qua Intl/format vi-VN (chấm nghìn), thời gian tương đối kèm giờ tuyệt đối, không "~" mà "khoảng" | scope: user | evidence: du-an-c src/lib/format.ts; du-an-b docs/app-map/03-design-system.md:495; du-an-i docs/app-map/10-design-spec.md:1050; du-an-a docs/app-map/03-design-system.md:166; du-an-a git aa15d9fa | last_verified: 2026-12-05 | bỏ khi: không
- [M-014] Khi liên quan Việt Nam thì tên và ranh giới theo Việt Nam ở mọi ngôn ngữ, cấm cờ quốc gia/emoji trang trí, vì "tuyệt đối, cứ liên quan việt nam thì dùng tên việt nam" | scope: user | evidence: du-an-b CLAUDE.md; du-an-b docs/app-map/03-design-system.md:495; du-an-a CLAUDE.md (nhãn chủ quyền) | last_verified: 2026-12-05 | bỏ khi: không

## Mật độ thông tin (12 luật)

- [M-001] Khi dựng trang chủ/màn chính thì ≤5–6 khối thông tin độc lập (điện thoại), ≤7 (máy tính bờ), vì trang >10 khối "cồng kềnh" | scope: user | evidence: du-an-b docs/app-map/12-nguyen-tac-ui.md:32; du-an-g docs/05-cham-diem-giao-dien.md:45,76; du-an-b docs/app-map/21-thiet-ke-man-ket-qua-tuyen.md:4 | last_verified: 2026-12-05 | bỏ khi: không
- [M-002] Khi có thẻ số KPI thì ≤4–6 thẻ (lưới 2×2 / 2×3 điện thoại), thẻ chỉ xem không bấm trừ khi chủ đòi "mọi con số bấm được"; quá 4 thẻ ở 1280 là lỗi | scope: user | evidence: du-an-c docs/ux/DESIGN.md:67,114,119; du-an-i docs/app-map/10-design-spec.md:912-915; du-an-g test-reports/triage/report-2026-11-05.md:93; du-an-j docs/app-map/10-design-system.md (ui-designer.md:121) | last_verified: 2026-12-05 | bỏ khi: không
- [M-003] Khi thao tác nhập thì chỉ 1–2 thứ phải nhập, còn lại điền sẵn/thu gọn, "ở mobile càng ít thao tác càng tốt" | scope: user | evidence: du-an-a docs/app-map/03-design-system.md:350-357; du-an-b docs/app-map/03-design-system.md:681; du-an-c docs/ux/EXPERIENCE.md:139 | last_verified: 2026-12-05 | bỏ khi: không
- [M-004] Khi thẻ/box có ít thông tin thì rộng vừa khít nội dung, không khoảng trắng chết, ô trống hẹp, vì "box lớn, thông tin không có gì, tốn diện tích" | scope: user | evidence: du-an-a docs/app-map/03-design-system.md:391,536,540; du-an-g docs/05-cham-diem-giao-dien.md:169 | last_verified: 2026-12-05 | bỏ khi: không
- [M-005] Khi thông tin lặp (mã trong tên, chip lặp, "+30" hai lần, thẻ số trùng tab) thì bỏ chỗ thừa; một con số ở một chỗ | scope: user | evidence: du-an-h test-reports/triage/phan-tich-tung-trang-2026-11-09.md:116; du-an-g docs/05-cham-diem-giao-dien.md:58; du-an-c docs/ux/danh-sach-luoi-day.md:117 | last_verified: 2026-12-05 | bỏ khi: không
- [M-006] Khi danh sách dài thì hiện 6–20 hàng đầu + "Xem thêm N"; dòng cảnh báo ≤2 dòng | scope: user | evidence: du-an-a docs/app-map/03-design-system.md:117; du-an-b docs/app-map/21-thiet-ke-man-ket-qua-tuyen.md:50,181; du-an-j docs/uiux-review/reports/nudge-whimsy.md:42 | last_verified: 2026-12-05 | bỏ khi: không
- [M-007] Khi bảng/danh sách thì MỘT khung + divide-y, chạm cả hàng; không nút lặp lại mỗi hàng, không 3 nút/dòng | scope: user | evidence: du-an-a docs/app-map/03-design-system.md:116; du-an-h test-reports/triage/toi-uu-20261109/danh-gia.md:15; du-an-c docs/ux/DESIGN.md:65 | last_verified: 2026-12-05 | bỏ khi: không
- [M-008] Khi bộ lọc thì MỘT nút mở popover/tấm đáy, áp ngay không nút "Áp dụng", không lưới ô luôn mở hay 4 tầng lọc, vì "chiếm chỗ, không thông minh" | scope: user | evidence: du-an-c docs/app-map/18-design-spec.md:372-374; du-an-g docs/05-cham-diem-giao-dien.md:48,81; du-an-a docs/app-map/07-design-spec.md:81; du-an-f docs/decisions/0007-design-system-v2.md:29 | last_verified: 2026-12-05 | bỏ khi: không
- [M-009] Khi xếp màn đầu thì thứ người dùng cần nhất lên đầu (bản đồ, giá, thông số nghiệp vụ, khối đỏ); nguồn/agent/kỹ thuật nằm trong, không silo riêng | scope: user | evidence: du-an-f docs/app-map/11-design-spec.md:54-56; du-an-g docs/05-cham-diem-giao-dien.md:49; du-an-i docs/app-map/10-design-spec.md:934,999 | last_verified: 2026-12-05 | bỏ khi: không
- [M-010] Khi đang tải thì khung xương đúng hình (10 dòng máy tính / 6 thẻ điện thoại), không chữ trơn | scope: user | evidence: du-an-c docs/ux/DESIGN.md:66,76; du-an-h docs/app-map/14-lam-lai-ui-ux.md:54; du-an-g docs/app-map/05-user-web.md:70 | last_verified: 2026-12-05 | bỏ khi: không
- [M-011] Khi mật độ lưới công cụ thì có nấc Gọn/Vừa/Thoáng (32/36/44px); mặc định Thoáng cho cán bộ, công tắc ẩn <1024px | scope: user | evidence: du-an-c docs/ux/DESIGN.md:151; du-an-c SHA a8e43ae; du-an-a docs/app-map/03-design-system.md:47,76 | last_verified: 2026-12-05 | bỏ khi: không
- [M-012] Khi chọn nội dung cá nhân hoá (loài, đối tượng) thì cho chọn 2–3 thay vì hiện tất cả | scope: user | evidence: du-an-a docs/app-map/07-design-spec.md:28; du-an-b docs/app-map/12-nguyen-tac-ui.md:32 (chip ≤6) | last_verified: 2026-12-05 | bỏ khi: không

## Cây điều hướng (11 luật)

- [M-001] Khi app người dùng trên điện thoại thì dock/tab đáy 4–5 ô (≤6), theo đối tượng người dùng nghĩ tới, chỉ ở màn gốc; màn con ẩn dock và có ‹ quay lại | scope: user | evidence: du-an-a src/lib/dock-nav.ts:48; du-an-b docs/app-map/12-nguyen-tac-ui.md:32; du-an-h docs/app-map/14-lam-lai-ui-ux.md:68; du-an-c docs/ux/DESIGN.md:132,138; du-an-g docs/app-map/05-user-web.md:56; du-an-j docs/app-map/01-pages-and-navigation.md:97 | last_verified: 2026-12-05 | bỏ khi: số đối tượng > 6
- [M-002] Khi làm dock thì thanh NỔI bo tròn cách mép 10–12px (kiểu Facebook), cao 56–70px + safe-area, tự lặn khi cuộn | scope: user | evidence: du-an-a docs/app-map/03-design-system.md:97,134; du-an-b docs/app-map/03-design-system.md:384; du-an-c docs/ux/DESIGN.md:132; du-an-h docs/app-map/14-lam-lai-ui-ux.md:51 (68px) | last_verified: 2026-12-05 | bỏ khi: không
- [M-003] Khi có hành động chính/quét/ghi thì nút tròn nổi giữa dock hoặc FAB 56px góc phải dưới, không chiếm ô đối tượng | scope: user | evidence: du-an-c docs/ux/DESIGN.md:77,132; du-an-g docs/02-thiet-ke.md:178; du-an-a CLAUDE.md (trợ lý nổi nổi) | last_verified: 2026-12-05 | bỏ khi: không
- [M-004] Khi mục đang chọn thì đủ tín hiệu ngoài màu (icon nét→đặc, pill/vạch, nhãn đậm) và một kiểu "đang chọn" duy nhất | scope: user | evidence: du-an-b docs/app-map/12-nguyen-tac-ui.md:46; du-an-a docs/app-map/03-design-system.md:97; du-an-j docs/app-map/10-design-system.md:54 | last_verified: 2026-12-05 | bỏ khi: không
- [M-005] Khi hệ văn phòng/quản trị/công cụ thì sidebar trái 224–248px, ≤5–7 nhóm, nav khai ở MỘT file lọc theo vai, mỗi route đúng một mục, không cây con (cấp 2 là sub-tab) | scope: user | evidence: du-an-c src/lib/nav.ts:1-4; du-an-f docs/app-map/11-design-spec.md:319; du-an-i docs/app-map/10-design-spec.md:880-888; du-an-g admin-web/src/styles.css:38 | last_verified: 2026-12-05 | bỏ khi: không
- [M-006] Khi màn hẹp lại thì sidebar →(768–1099px rail 68px)→ <768px bottom tab cho người dùng; công cụ admin dùng menu trượt — chủ đảo "drawer" vì drawer chôn nav sau một cú bấm | scope: user | evidence: du-an-i docs/app-map/10-design-spec.md:896-899; du-an-b docs/app-map/12-nguyen-tac-ui.md:186-195; du-an-g docs/app-map/05-user-web.md:57; du-an-f docs/app-map/11-design-spec.md:319 | last_verified: 2026-12-05 | bỏ khi: không
- [M-007] Khi app người dùng mở trên PC (≥64rem/≥1100px) thì tab đáy thành rail/thanh dọc trái, không kéo cột điện thoại thành 1400px | scope: user | evidence: du-an-b docs/app-map/12-nguyen-tac-ui.md:15-23,190; du-an-g docs/app-map/05-user-web.md:57; du-an-h docs/app-map/14-lam-lai-ui-ux.md:186 | last_verified: 2026-12-05 | bỏ khi: không
- [M-008] Khi phân cấp trong trang thì ≤3 tầng (tab → chip → chip), tab/chip một dòng, >4 tab cuộn ngang; không thêm mục menu cho tab con | scope: user | evidence: du-an-a docs/app-map/03-design-system.md:186-189,219; du-an-c docs/ux/EXPERIENCE.md:142; du-an-i docs/app-map/10-design-spec.md:888 | last_verified: 2026-12-05 | bỏ khi: không
- [M-009] Khi header thì một hàng 52–56px, bên phải ≤1–2 nút; tiêu đề trùng tên mục menu; màn con [‹][tiêu đề] | scope: user | evidence: du-an-a docs/app-map/03-design-system.md:33,114; du-an-b docs/app-map/03-design-system.md:393; du-an-c docs/ux/DESIGN.md:146; du-an-j docs/app-map/01-pages-and-navigation.md:85 | last_verified: 2026-12-05 | bỏ khi: không
- [M-010] Khi có nhiều vai thì mỗi vai một bộ dock/nav riêng, vai chỉ xem không thấy nút ghi, admin "Xem như" vai khác | scope: user | evidence: du-an-a src/lib/dock-nav.ts:47; du-an-b docs/app-map/12-nguyen-tac-ui.md:72-90; du-an-h docs/app-map/09-design-spec.md:94; du-an-f docs/app-map/11-design-spec.md:312 | last_verified: 2026-12-05 | bỏ khi: không
- [M-011] Khi điều hướng thì không cử chỉ ẩn làm đường duy nhất (kéo-làm-mới, vuốt hàng, nhấn giữ); mỗi động từ tồn tại đúng một nơi | scope: user | evidence: du-an-b docs/app-map/12-nguyen-tac-ui.md:38; du-an-i docs/app-map/10-design-spec.md:941; du-an-g docs/05-cham-diem-giao-dien.md:180 | last_verified: 2026-12-05 | bỏ khi: không

## Theo thiết bị (9 luật)

- [M-001] Khi chọn hướng thiết kế thì app người dùng hiện trường mobile-first, công cụ cán bộ/nội bộ desktop-first; hệ có cả hai thì hai vỏ theo vai, vì "PC và mobile là hai UI độc lập" | scope: user | evidence: du-an-c docs/ux/DESIGN.md:25,143; du-an-f docs/app-map/11-design-spec.md:300; du-an-i docs/app-map/10-design-spec.md:1053; du-an-b docs/app-map/12-nguyen-tac-ui.md:15; du-an-a src/components/app-shell.tsx:26 | last_verified: 2026-12-05 | bỏ khi: không
- [M-002] Khi đặt breakpoint thì 3 cỡ: điện thoại <768 · tablet 768–1023/1279 (vẫn dock đáy, ngón cái ở đáy) · máy tính ≥1024/1280 | scope: user | evidence: du-an-b docs/app-map/12-nguyen-tac-ui.md:186; du-an-h docs/app-map/14-lam-lai-ui-ux.md:180; du-an-g docs/app-map/05-user-web.md:57 | last_verified: 2026-12-05 | bỏ khi: không
- [M-003] Khi phân biệt máy tính thì 'wide' = rộng ≥768 VÀ cao ≥481 (xoay ngang không phải máy tính), và cỡ nút theo pointer:coarse chứ không theo bề rộng | scope: user | evidence: du-an-c src/app/globals.css:31-38; du-an-f src/app/globals.css:38; du-an-c docs/ux/DESIGN.md:145; du-an-i src/styles/globals.css:236 | last_verified: 2026-12-05 | bỏ khi: không
- [M-004] Khi bảng hiện trên điện thoại thì thành thẻ dọc (≤3 dòng), không cuộn ngang toàn trang, không bảng 7 cột cắt còn 3 | scope: user | evidence: du-an-f docs/app-map/11-design-spec.md:75-76; du-an-h docs/app-map/14-lam-lai-ui-ux.md:55; du-an-c docs/ux/DESIGN.md:59,72; du-an-g test-reports/triage/report-2026-11-05.md:103 | last_verified: 2026-12-05 | bỏ khi: không
- [M-005] Khi máy tính thì control thấp hơn (nút 32–36, field 40, hàng 40–52) và bỏ hộp chạm; điện thoại 44–48 | scope: user | evidence: du-an-b docs/app-map/03-design-system.md:234,306; du-an-c docs/ux/DESIGN.md:145; du-an-i docs/app-map/10-design-spec.md:53 | last_verified: 2026-12-05 | bỏ khi: không
- [M-006] Khi cột chữ/form trên màn rộng thì trần 36–48rem; vỏ app điện thoại 448–520px; công cụ nội bộ full-width không max-width, vì "màn hình full mà làm có 1 bên" | scope: user | evidence: du-an-b docs/app-map/12-nguyen-tac-ui.md:182-192; du-an-g docs/app-map/05-user-web.md:57; du-an-i docs/app-map/10-design-spec.md:894; du-an-c docs/ux/DESIGN.md:404 | last_verified: 2026-12-05 | bỏ khi: không
- [M-007] Khi lưới thẻ thì 1–2 cột điện thoại / 2–3 tablet / 3–4 PC; thẻ có nút inline tối đa 2 cột | scope: user | evidence: du-an-b docs/app-map/12-nguyen-tac-ui.md:207-216; du-an-g docs/app-map/05-user-web.md:58; du-an-i docs/app-map/10-design-spec.md:254 | last_verified: 2026-12-05 | bỏ khi: không
- [M-008] Khi sửa giao diện điện thoại thì máy tính "không đổi một pixel" và kiểm ở 360–390px + máy tính (+ tối nếu có) | scope: user | evidence: du-an-f docs/app-map/11-design-spec.md:66,70; du-an-g docs/app-map/05-user-web.md:112; du-an-h docs/app-map/14-lam-lai-ui-ux.md:50 | last_verified: 2026-12-05 | bỏ khi: không
- [M-009] Khi khung toàn chiều cao trên điện thoại thì dùng dvh + safe-area, dock không dính lỗi tràn viền | scope: user | evidence: du-an-h commit 815ea1e; du-an-a docs/app-map/07-design-spec.md:38,76; du-an-c docs/ux/DESIGN.md:77 | last_verified: 2026-12-05 | bỏ khi: không

## App có bản đồ (10 luật)

- [M-001] Khi app có bản đồ thì bản đồ full-bleed toàn màn kiểu Google Maps, không khung nổi đè thừa, vì "rối, lặp, khó chịu" | scope: user | evidence: du-an-a docs/app-map/03-design-system.md:173,336; du-an-f docs/app-map/11-design-spec.md:22; du-an-c docs/ux/DESIGN.md:158; du-an-h commit a22d65c | last_verified: 2026-12-05 | bỏ khi: không
- [M-002] Khi đặt lớp lên bản đồ thì lúc nghỉ bản đồ lộ ≥70%, mở một bảng ≥45%, sheet ≤50% chiều cao, vì "tỷ lệ che bản đồ phải tuân thủ… học logic dự án A" | scope: user | evidence: du-an-h docs/app-map/09-design-spec.md:100,104; du-an-a docs/app-map/03-design-system.md:566,574 | last_verified: 2026-12-05 | bỏ khi: không
- [M-003] Khi đặt nút nổi trên bản đồ thì ≤4–5 phần tử nổi lúc nghỉ, nút 44–48px, một FAB 56px; nút dùng <5% vào •••; các lớp gom vào MỘT nút "Lớp" | scope: user | evidence: du-an-b git 921534b9; du-an-b docs/app-map/03-design-system.md:239; du-an-h docs/app-map/14-lam-lai-ui-ux.md:186-187; du-an-a docs/app-map/03-design-system.md:415 | last_verified: 2026-12-05 | bỏ khi: không
- [M-004] Khi lớp nổi đè bản đồ thì MỘT LÚC MỘT CÁI, tự thu (sheet peek 3s, panel 5s), cuộn tính là đang đọc | scope: user | evidence: du-an-h docs/app-map/09-design-spec.md:101; du-an-a docs/app-map/03-design-system.md:179; du-an-b git a5e10fea | last_verified: 2026-12-05 | bỏ khi: không
- [M-005] Khi điện thoại có sheet đáy thì 3 nấc (peek/~50%/~88%), tay nắm 44px, Esc đóng; PC thay bằng panel cố định 320–384px, không sheet | scope: user | evidence: du-an-h docs/app-map/14-lam-lai-ui-ux.md:189; du-an-b docs/app-map/12-nguyen-tac-ui.md:222-226; du-an-h docs/app-map/09-design-spec.md:220 | last_verified: 2026-12-05 | bỏ khi: không
- [M-006] Khi mở bảng/thẻ thì dời tâm bản đồ (padding đáy ~42–45%), camera không tự kéo về vị trí người dùng đang xem chỗ khác | scope: user | evidence: du-an-h docs/app-map/09-design-spec.md:103; du-an-a docs/app-map/07-design-spec.md:115 | last_verified: 2026-12-05 | bỏ khi: không
- [M-007] Khi chạm vào bản đồ thì hiện thẻ nổi nhỏ có nút đóng/tự thu, hộp chạm ±22px; thẻ chi tiết 280–340px | scope: user | evidence: du-an-h docs/app-map/09-design-spec.md:15; du-an-f docs/app-map/11-design-spec.md:23,25; du-an-a docs/app-map/03-design-system.md:545 | last_verified: 2026-12-05 | bỏ khi: không
- [M-008] Khi chú giải thì chỉ của lớp đang bật, chữ mức luôn có (không chỉ màu) | scope: user | evidence: du-an-h docs/app-map/14-lam-lai-ui-ux.md:187; du-an-b docs/app-map/29-thiet-ke-ban-do-do-phu.md:166; du-an-c docs/ux/DESIGN.md:158 | last_verified: 2026-12-05 | bỏ khi: không
- [M-009] Khi bản đồ có nhãn Việt Nam/biển thì nhãn chủ quyền VN, tắt nhãn ranh giới nguồn ngoài trong vùng nhạy cảm | scope: user | evidence: du-an-b CLAUDE.md; du-an-a CLAUDE.md | last_verified: 2026-12-05 | bỏ khi: không
- [M-010] Khi bản đồ không phải trọng tâm thì không chiếm thao tác cuộn (phóng chỉ khi Ctrl+cuộn) và không chữ lệnh vẽ trên bản đồ | scope: user | evidence: du-an-f docs/app-map/11-design-spec.md:30; du-an-f SHA 16bc83a | last_verified: 2026-12-05 | bỏ khi: không

## Thẩm mỹ chung (14 luật)

- [M-001] Không dùng font Be Vietnam Pro ở mọi dự án — user thấy quá xấu (lời user 2026-12-04); bài học: du-an-i từng dùng (822237e) rồi đổi sang Inter "dùng font quốc tế hơn" (f969007) | scope: user | evidence: lời user 2026-12-04; du-an-i f969007; du-an-i docs/app-map/10-design-spec.md:1054 | last_verified: 2026-12-05 | bỏ khi: user đổi ý
- [M-002] Khi chọn font thì font quốc tế/hệ thống (Roboto, Inter, system-ui, SF), không font tròn trẻ con hay serif trang trí cho app công việc, vì "dùng loại international hơn", Baloo "tròn trịa quá thành trẻ con" | scope: user | evidence: du-an-a docs/app-map/03-design-system.md:294-297; du-an-c docs/ux/DESIGN.md:51; du-an-h src/app/globals.css:31; du-an-i f969007 | last_verified: 2026-12-05 | bỏ khi: không
- [M-003] Khi dùng màu thì chỉ qua token (hook BLOCK hex/rgba rời), ít hue ngữ nghĩa (hành động/định vị/trạng thái), màu thương hiệu ≈10% bề mặt, xoá "rainbow" | scope: user | evidence: du-an-a .githooks/pre-commit 1d; du-an-b H:809; du-an-c docs/ux/DESIGN.md:160,162; du-an-f docs/decisions/0007-design-system-v2.md:20; du-an-i audit A:41 | last_verified: 2026-12-05 | bỏ khi: không
- [M-004] Khi màu logo bão hoà mạnh thì giảm bão hoà cho nút; lấy màu từ logo nhưng không dùng nguyên, vì "xanh logo gốc quá mạnh" | scope: user | evidence: du-an-c docs/ux/DESIGN.md:162; du-an-i docs/app-map/10-design-spec.md:1043; du-an-g dự án G/Core/DesignSystem/Tokens.swift:47 | last_verified: 2026-12-05 | bỏ khi: không
- [M-005] Khi kiểm tương phản thì chữ ≥4,5:1 (chữ phụ/muted cũng vậy, có test), câu an toàn/chính 7:1, ký hiệu/viền ≥3:1 | scope: user | evidence: du-an-b docs/app-map/12-nguyen-tac-ui.md:33; du-an-h docs/app-map/14-lam-lai-ui-ux.md:52; du-an-j docs/app-map/10-design-system.md:123; du-an-g dự án G/Core/DesignSystem/Tokens.swift:55; du-an-a docs/app-map/03-design-system.md:84 (muted 4,95) | last_verified: 2026-12-05 | bỏ khi: không
- [M-006] Khi báo trạng thái thì màu không đứng một mình: luôn kèm icon/dấu/chữ | scope: user | evidence: du-an-a docs/app-map/03-design-system.md:246; du-an-b docs/app-map/12-nguyen-tac-ui.md:278; du-an-c docs/ux/DESIGN.md:32; du-an-j docs/app-map/10-design-system.md:134 | last_verified: 2026-12-05 | bỏ khi: không
- [M-007] Khi bo góc thì ≤4 cỡ, bo con < bo cha: control 8–12px, thẻ 12–16px, sheet 20–24px, tròn cho nút/chip — vỏ "bo ≤6px" từng bị trả lại sau 1 ngày | scope: user | evidence: du-an-b docs/app-map/03-design-system.md:128-134; du-an-j docs/app-map/10-design-system.md:81; du-an-c docs/ux/DESIGN.md:148; du-an-c SHA a8e43ae; du-an-i src/styles/globals.css:86 | last_verified: 2026-12-05 | bỏ khi: không
- [M-008] Khi khoảng cách thì lưới 4/8 (4·8·12·16·24·32·48·64), cấm bước lẻ, khoảng giữa nhóm >2× khoảng trong nhóm | scope: user | evidence: du-an-b docs/app-map/03-design-system.md:111,123; du-an-i src/styles/globals.css:132; du-an-g dự án G/Core/DesignSystem/Tokens.swift:102; du-an-a docs/app-map/03-design-system.md:94 | last_verified: 2026-12-05 | bỏ khi: không
- [M-009] Khi dùng bóng thì ít cấp (≤3–4), nút phẳng không bóng, cấm glow, không viền + bóng cùng lúc; công cụ nội bộ thẻ không bóng | scope: user | evidence: du-an-a docs/app-map/03-design-system.md:35 (hook 1d-h); du-an-b docs/app-map/03-design-system.md:138-145; du-an-j docs/app-map/10-design-system.md:82; du-an-c docs/ux/DESIGN.md:157 | last_verified: 2026-12-05 | bỏ khi: không
- [M-010] Khi dùng icon thì một bộ SVG nét (lưới 24, nét 2), một khái niệm một icon, không emoji cho điều hướng/thao tác, icon 16–24px | scope: user | evidence: du-an-b docs/app-map/03-design-system.md:195,213; du-an-i cd1c6af; du-an-c src/components/ui.tsx:46; du-an-j docs/app-map/10-design-system.md (ui-designer.md:55) | last_verified: 2026-12-05 | bỏ khi: không
- [M-011] Khi trang trí thì bỏ gradient trên chữ, emoji cờ, ①②③, dữ liệu mẫu, vết chuột — thay bằng chip/chữ thật | scope: user | evidence: du-an-a .githooks/pre-commit 1d-g; du-an-f docs/decisions/0007-design-system-v2.md:22; du-an-g 3d42519; du-an-c docs/ux/DESIGN.md:361 | last_verified: 2026-12-05 | bỏ khi: không
- [M-012] Khi có chế độ tối thì chỉ Sáng/Tối (+ Đêm đỏ cho đi biển), mỗi token cặp sáng/tối, không thêm chế độ màu khác, vì "chế độ sáng tối thôi, bỏ cái chế độ màu đồng đi" | scope: user | evidence: du-an-b docs/app-map/03-design-system.md:424; du-an-g dự án G/Core/DesignSystem/Tokens.swift:47; du-an-i audit A:80 | last_verified: 2026-12-05 | bỏ khi: không
- [M-013] Khi bấm nút mở lớp phủ thì hiện NGAY CẠNH nút (popover) trên máy tính, tấm đáy trên điện thoại; modal phủ cả dock | scope: user | evidence: du-an-a docs/app-map/03-design-system.md:548-549,593; du-an-c docs/app-map/18-design-spec.md:374; du-an-g 7e350ef | last_verified: 2026-12-05 | bỏ khi: không
- [M-014] Khi có focus thì viền focus rõ (3px lệch 2px), cấm outline-none không thay thế; tôn trọng prefers-reduced-motion, chuyển trang ≤220ms | scope: user | evidence: du-an-j docs/app-map/10-design-system.md:126; du-an-a docs/app-map/03-design-system.md:173; du-an-i audit A:88; du-an-c docs/ux/DESIGN.md:126 | last_verified: 2026-12-05 | bỏ khi: không

## Chưa thành luật: ứng viên một repo và mâu thuẫn cần bạn chốt

### Nút và chữ

# nut-va-chu — ứng viên và mâu thuẫn
#### Ứng viên một repo
- du-an-a: ô vuông icon-trên-chữ 4rem×2.75rem CHỈ trên bản đồ (D3:100).
- du-an-a: một nút không ăn riêng một hàng, trừ nút chính duy nhất màn auth full-width (D3:405-411).
- du-an-b: nút chính to hơn nút phụ tối đa một bậc (D3:93); nhấn lớp 12%, bỏ active:scale, phản hồi ≤300ms.
- du-an-c: chủ cơ sở nhãn >16 ký tự ở 360px ⇒ 1 nút/hàng (D-34); nút luôn động từ + số.
- du-an-b: thang co giãn gốc html 14px@320 → 16@390 → 18 trần.
- du-an-j: chữ không mồ côi (text-wrap balance/pretty).
- du-an-h: thẻ 3 dòng "chuyện gì · bằng chứng số · làm gì".
#### Mâu thuẫn cần chủ dự án chốt
- Vùng chạm: du-an-a hạ còn 44px (bỏ 56) vs du-an-b nâng lại 48px (2026-11-02, người dùng ngoài biển 40–60 tuổi) — cùng đối tượng người dùng ngoài biển, số khác.
- Thân chữ: du-an-a 16px/tiêu đề 600 vs du-an-b 15px/tiêu đề 500 — du-an-b mới hơn, có áp ngược du-an-a?
- Độ đậm nút: du-an-j 800 vs du-an-a 600 vs du-an-b 500 (kid có lý do trẻ em — có thể là điều kiện).
- Chế độ cỡ chữ: du-an-b bỏ rồi thêm lại (×1.2/×1.4); du-an-a giữ Gọn/Nút to.
- Thứ tự Huỷ/Lưu: du-an-j nút an toàn ở trên trong hộp huỷ diệt vs du-an-b primary trên khi xếp dọc.

### Câu chữ và ngôn ngữ

# cau-chu-ngon-ngu — ứng viên và mâu thuẫn
#### Ứng viên một repo
- du-an-b: mức độ phủ đúng 3 chữ Nhiều/Ít/Chưa có.
- du-an-h: toạ độ theo thói quen người dùng ngoài biển (độ.phút).
- du-an-f: tên cảng bỏ "Cảng cá/Bến cá", VIẾT HOA → hoa đầu từ.
- du-an-i: màn nghiệp vụ nói ngôn ngữ nghiệp vụ, màn kỹ thuật nói ngôn ngữ máy; không cắt bớt im lặng ("gợi ý 50 trong 566").
- du-an-j: hộp xác nhận tiêu đề là câu hỏi có tên đối tượng; không ghi "miễn phí".
- du-an-c: lưu ý nghiệp vụ vào hộp Trợ giúp.
#### Mâu thuẫn cần chủ dự án chốt
- Tooltip: du-an-b chỉ PC, không trên điện thoại; du-an-c đặt goal trang ở tooltip menu — không mâu thuẫn thật, nhưng chưa có luật chung.

### Mật độ thông tin

# mat-do-thong-tin — ứng viên và mâu thuẫn
#### Ứng viên một repo
- du-an-b: tiêu chí chấm an toàn > tối giản thao tác 30 > thân thiện 25 > tập trung 20 > đẹp 15 > chi phí 10.
- du-an-i: tối đa 2 item trọng số 3 mỗi màn; staff 3 metric + 1 list 5 dòng.
- du-an-j: màn bé 1 màn ≈844px không cuộn.
- du-an-a: thẻ Hôm nay tỉ lệ 4:5 trần 28rem.
- du-an-b: thẻ tóm tắt tuyến ≤5 dòng.
#### Mâu thuẫn cần chủ dự án chốt
- Mật độ mặc định: du-an-c đổi mặc định sang Thoáng (44) vs du-an-a chốt Gọn 37px (doc) — khác loại hệ hay cần một mặc định chung?

### Cây điều hướng

# cay-dieu-huong — ứng viên và mâu thuẫn
#### Ứng viên một repo
- du-an-a: Bản đồ LUÔN ô thứ 3 của dock.
- du-an-b: avatar là lối DUY NHẤT vào Menu.
- du-an-i: nhớ nhóm nav user mở lần trước.
- du-an-f: nhóm 1 mục → phẳng; nhóm ≥2 thu/mở (du-an-c bỏ gấp/mở 15/10).
#### Mâu thuẫn cần chủ dự án chốt
- Nhãn dock: du-an-a CHỈ ICON (chủ dự án 2026-10-19) vs du-an-b đổi lại CÓ NHÃN 12px (2026-11-02, "người dùng ngoài biển 40–60 tuổi không đoán được nghĩa icon trần"); du-an-h/du-an-c/kid/du-an-g đều có nhãn. Đề xuất: có nhãn — cần chốt có sửa du-an-a.
- Sidebar nhóm gấp/mở: du-an-f có, du-an-c bỏ.
- Số ô dock: du-an-a 6 mặc định vs du-an-b ≤4 vs du-an-h luật ≤5.

### Theo thiết bị

# thiet-bi — ứng viên và mâu thuẫn
#### Ứng viên một repo
- du-an-i: mobile chỉ tra cứu, không nhập liệu.
- du-an-g: người NPP dùng điện thoại vào admin bị chuyển sang user-web.
- du-an-c: xử lý DVC 3 cột ≥1440px.
#### Mâu thuẫn cần chủ dự án chốt
- du-an-a: desktop = cùng cột 480 căn giữa, KHÔNG layout riêng vs du-an-b cấm "bưng y chang" cột 480 lên PC. Dự án mới theo du-an-b? du-an-a có sửa?
- du-an-h: bỏ kẹp 448px cho chủ (26/11) vs du-an-a/du-an-b vỏ 480px.

### App có bản đồ

# ban-do — ứng viên và mâu thuẫn
#### Ứng viên một repo
- du-an-h: lớp vẽ theo mức (mức1 chỉ ký hiệu, mức2 đối tượng khác mờ 30–35%, mức3 tàu chọn + vết); gom cụm zoom ≤7 bán kính 44px.
- du-an-b: "cái gì mang toạ độ thì thuộc về bản đồ"; SOS luôn thấy.
- du-an-a: panel .glass trắng 62% + blur 14px bo 20px (du-an-h bắt kính 72% nền sẫm ≈3,4:1 → cảnh giác).
- du-an-c: bản đồ SVG thuần không thư viện.
#### Mâu thuẫn cần chủ dự án chốt
- FAB trên bản đồ: du-an-a FAB icon + chữ (cũ) vs luật icon quen không chữ.

### Thẩm mỹ chung

# tham-my — ứng viên và mâu thuẫn
#### Ứng viên một repo
- du-an-a: thẻ `.surface` viền 1px + bóng rất nhẹ, bo 1rem (D3:91).
- du-an-b: 4 mức độ nổi E1–E4 số cụ thể (D3:139-143); nét icon 2/24 vì nắng chói.
- du-an-i: dark-only tới khi có người xin (S:1055).
- du-an-j: vật phẩm viền nâu 2,2px + gradient dọc (D:167) — riêng app trẻ em.
- du-an-g: ảnh sản phẩm luôn nền trắng viền 0,5pt.
- du-an-c: nền paper #f7f6f3 không gradient.
#### Mâu thuẫn cần chủ dự án chốt
- Font mặc định: không repo nào của bạn đang tải Be Vietnam Pro (chỉ còn trong một file mẫu cũ `docs/design-review/ra-khoi-A.style.css` của dự án A và dự án B). dự án A và dự án B dùng Archivo + Plus Jakarta Sans, trong khi dự án I cấm Plus Jakarta Sans, dự án I dùng Inter, dự án C và dự án I dùng font hệ thống. Cần bạn chốt một font mặc định cho dự án mới.
- Font: du-an-a/du-an-b Archivo + Plus Jakarta Sans; du-an-i CẤM Plus Jakarta Sans; du-an-c/du-an-f Roboto; du-an-i Inter + Fraunces. Chọn một font mặc định cho dự án mới?
- Thẻ: du-an-a viền 1px + bóng nhẹ vs du-an-b bóng KHÔNG viền vs du-an-c cán bộ không bóng.
- Bo thẻ: du-an-a 1rem, du-an-b 0.75rem, du-an-c 12px (chủ cơ sở 22px), kid 24px, du-an-g 22.
- Dark mode: du-an-b/du-an-g/du-an-i có; du-an-a/du-an-c/du-an-f/du-an-h không; du-an-i chỉ tối.

## Chỗ tài liệu đang lệch code

- du-an-a: chip doc 2.5rem (docs/app-map/03-design-system.md:88) vs mã `--h-chip: 2.75rem` (src/app/globals.css:373).
- du-an-a: `--row-h` doc Gọn 37px (03:47,423) vs mã `var(--h-ctl)` = 44px (globals.css:375).
- du-an-a: dock doc cũ D3:178 (navy kính, icon kèm chữ) vs D3:97 (trắng, chỉ icon) — doc tự mâu thuẫn.
- du-an-g: bo góc doc card 16 / control 12 / chip 8 (docs/02-thiet-ke.md:732) vs code 22/14/10 (Tokens.swift:105).
- du-an-b: rail PC doc D12 ghi 15rem, D3 v4 5rem, mã 4.5/17.5rem.
- du-an-b: dark mode D12:57 "để sau" vs D3:424 + git 66a7d424 đã có Sáng/Tối/Đêm đỏ.
- du-an-i: doc 06-design-system.md:52 ghi Inter + Playfair, mã tailwind.config.mjs Inter + Fraunces.
- du-an-j: doc đề xuất icon nét cho điều hướng (ui-designer.md:55) vs tab thực tế emoji 🏠🗓️🎁💰 (01-pages:97); thẻ BÂY GIỜ viền cam bo 28 (nudge-whimsy) vs D:181 viền brand 2px.
- du-an-c: menu chọn D-20 (viền trái + blue-50) bị GD-11 trả lại — DESIGN.md:151 vs :157 cần đối chiếu mã.

