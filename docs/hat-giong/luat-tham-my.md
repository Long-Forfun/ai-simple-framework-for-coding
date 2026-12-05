# Luật thẩm mỹ của bạn — bản nháp chờ duyệt

Đào từ design-system, design-spec, file nhãn, file điều hướng, token trong code và lời bạn trong commit của 9 repo (ForFish, SDMap, AMS-Aqua, IUU-Report, TPLink-Installer, SDSentry, forkid-timeline, Forlife-Ops, Forlife-web).
Mỗi luật có con số khi nguồn có số, lấy từ ít nhất hai repo hoặc từ lời bạn áp cho mọi dự án. Luật áp khác nhau theo loại hệ được ghi rõ điều kiện. Bộ này thay phần thẩm mỹ, mật độ và cây điều hướng của bản logic trước.

## Nút và chữ (22 luật)

- [M-001] Khi thiết kế bất kỳ màn/khung nào thì đúng MỘT nút chính (sheet mở tính là một màn; thẻ cũng một nút chính), hai CTA ngang cấp là lỗi, vì "design của m đang quá kém" — học Facebook | scope: user | evidence: forfish docs/app-map/03-design-system.md:122; sdmap docs/app-map/12-nguyen-tac-ui.md:27,32; sdsentry docs/app-map/14-lam-lai-ui-ux.md:57; forkid-timeline docs/app-map/10-design-system.md:181 + reports/ui-designer.md:32; ams---aqua docs/ux/DESIGN.md:97; forlife-ops docs/app-map/10-design-spec.md:905 | last_verified: 2026-12-05 | bỏ khi: chủ dự án cho phép hai CTA ngang cấp
- [M-002] Khi đặt vùng chạm thì app người dùng ≥44px (app ngoài trời/người 40–60 tuổi/trẻ em ≥48px), công cụ máy tính được nhìn 28–36px nhưng giữ vùng chạm 44px vô hình khi pointer:coarse, vì "nút đang to" nhưng vẫn phải bấm trúng | scope: user | evidence: sdmap docs/app-map/03-design-system.md:254 (touch-expand 48); ams---aqua docs/ux/DESIGN.md:145 (hit-44); sdsentry docs/app-map/14-lam-lai-ui-ux.md:50; tplink-installer TPLinkInstaller/Core/DesignSystem/Tokens.swift:108; forkid-timeline docs/app-map/10-design-system.md:118; forlife-ops src/styles/globals.css:236 | last_verified: 2026-12-05 | bỏ khi: không
- [M-003] Khi đặt cao nút thường thì điện thoại 44–48px, máy tính 32–36px, nút trong ô lưới 28px; nút chính điện thoại 48–52px, vì chủ chê nút to thô và đã chốt số qua mockup | scope: user | evidence: sdmap docs/app-map/03-design-system.md:234 (48/36); ams---aqua docs/ux/DESIGN.md:145 (36/32/28); forfish docs/app-map/03-design-system.md:72,90 (52/44); sdsentry docs/app-map/14-lam-lai-ui-ux.md:395 (48); forkid-timeline docs/app-map/10-design-system.md:90 (52); forlife-ops docs/app-map/10-design-spec.md:53 (32) | last_verified: 2026-12-05 | bỏ khi: chủ đổi thang nút
- [M-004] Khi nút chỉ có tác dụng giả/không ra gì hoặc người xem không có quyền thì ẨN (không disable), vì "click ko có tác dụng thì ẩn" | scope: user | evidence: forfish docs/app-map/03-design-system.md:393; sdmap docs/app-map/03-design-system.md:720; iuu-report docs/app-map/11-design-spec.md:312 | last_verified: 2026-12-05 | bỏ khi: không
- [M-005] Khi nút dùng <5% phiên hoặc nhóm >3 nút thì gom vào ••• / "+" mở menu, vì "tỷ lệ dùng <5% thì bỏ hết đi, rối rắm" | scope: user | evidence: sdmap git 921534b9; sdmap docs/app-map/03-design-system.md:315; tplink-installer docs/05-cham-diem-giao-dien.md:172; ams---aqua docs/ux/DESIGN.md:113 (⋮) | last_verified: 2026-12-05 | bỏ khi: không
- [M-006] Khi có cặp Huỷ/Lưu trên điện thoại thì nằm NGANG chia đều, Huỷ trái · Lưu/xoá phải (không vừa thì dọc, chính ở trên); máy tính căn phải [Huỷ][Lưu] | scope: user | evidence: forfish docs/app-map/03-design-system.md:518,526; sdmap docs/app-map/03-design-system.md:315 | last_verified: 2026-12-05 | bỏ khi: không
- [M-007] Khi có nút đóng × thì nhỏ ở góc trên-phải, không bao giờ cùng lúc × và Huỷ; form dùng Huỷ/Lưu, màn xem dùng × + vuốt, vì "nút × là cái nhỏ ở góc trên phải sát góc, bé xíu" | scope: user | evidence: forfish docs/app-map/03-design-system.md:522-537; ams---aqua docs/ux/DESIGN.md:138 (nút quay lại tròn); sdmap kế thừa sdmap docs/app-map/03-design-system.md:315 | last_verified: 2026-12-05 | bỏ khi: không
- [M-008] Khi hành động phá huỷ thì không bao giờ một chạm: khôi phục được → toast Hoàn tác 6–10s; không → hộp thoại nói rõ mất gì, nút an toàn được focus trước, cấm confirm()/alert() | scope: user | evidence: sdmap docs/app-map/12-nguyen-tac-ui.md:37 (6s); ams---aqua docs/ux/DESIGN.md:83 (10s); forfish docs/app-map/03-design-system.md:167; forkid-timeline docs/app-map/10-design-system.md:136,174 | last_verified: 2026-12-05 | bỏ khi: không
- [M-009] Khi hai control kề nhau thì khe ≥8px và mỗi thao tác là một nút riêng | scope: user | evidence: forfish docs/app-map/03-design-system.md:530; sdmap docs/app-map/03-design-system.md:315 (0.5rem); forkid-timeline docs/app-map/10-design-system.md:119; ams---aqua docs/ux/DESIGN.md:63 | last_verified: 2026-12-05 | bỏ khi: không
- [M-010] Khi nút bị khoá mà lý do không hiển nhiên thì ghi lý do trên nút hoặc một dòng meta ngay dưới ("Thiếu N mầm"), không hạ opacity cả nút | scope: user | evidence: sdmap docs/app-map/03-design-system.md:312; tplink-installer docs/05-cham-diem-giao-dien.md:184; forkid-timeline docs/app-map/10-design-system.md:142 | last_verified: 2026-12-05 | bỏ khi: không
- [M-011] Khi icon quá quen (đóng, tìm, gửi, vị trí, phóng) thì không kèm chữ nhưng bắt buộc aria-label; nút chữ chỉ 1–2 chữ, vì "icon quá quen thuộc thì đừng có text" | scope: user | evidence: forfish docs/app-map/03-design-system.md:536,538; sdsentry docs/app-map/14-lam-lai-ui-ux.md:395; forkid-timeline docs/app-map/10-design-system.md:133 | last_verified: 2026-12-05 | bỏ khi: không
- [M-012] Khi đặt nhãn nút/tab/chip/dock thì ≤2 chữ (app một tiếng) hoặc trần grapheme theo khoá (nav 12, btn 20; tiếng khác ×1.4), một dòng, nút KHÔNG nở theo chữ, có test chặn, vì "tối đa chữ 1 nhãn là 2 chữ thôi" | scope: user | evidence: forfish docs/app-map/03-design-system.md:193-196 (labels.test.ts); sdmap docs/app-map/03-design-system.md:461 (label-length.test.ts); sdmap sdmap docs/app-map/03-design-system.md:~300 §v2.1.2 | last_verified: 2026-12-05 | bỏ khi: chủ nới trần nhãn
- [M-013] Khi chữ thông tin dài thì không cắt "…" (tên, việc, sản phẩm): rút câu hoặc xuống tối đa 2 dòng; chỉ nhãn nút/chip một dòng mới được cắt | scope: user | evidence: forfish docs/app-map/03-design-system.md:542; forkid-timeline docs/app-map/10-design-system.md:75; tplink-installer docs/05-cham-diem-giao-dien.md:32,158; ams---aqua docs/ux/DESIGN.md:135 (tên ≤2 dòng) | last_verified: 2026-12-05 | bỏ khi: không
- [M-014] Khi đặt cỡ chữ thì thang nhỏ gọn: thân 15–16px (công cụ nội bộ/lưới 13–14px), phụ 13–14, tiêu đề 16–18, tiêu đề màn 20–24; không phóng chữ để sửa lỗi đọc, vì "chữ cho nhỏ đẹp chứ không phải cứ phóng to lên thô kệch" — từng đặt sàn 18px/56px "cho dân biển" rồi XOÁ | scope: user | evidence: forfish docs/app-map/03-design-system.md:13,72,80-85; sdmap docs/app-map/03-design-system.md:47-62; ams---aqua docs/ux/DESIGN.md:143; forlife-ops src/styles/globals.css:149-155; admin tplink-installer admin-web/src/styles.css:23 | last_verified: 2026-12-05 | bỏ khi: chủ đổi thang
- [M-015] Khi đặt sàn chữ thì không chữ mang thông tin <11–12px; cấm text-[9|10|11px] và text-xs trần, vì 59 chỗ 9–11px bị bắt | scope: user | evidence: sdmap docs/app-map/03-design-system.md:64,101; sdsentry docs/app-map/14-lam-lai-ui-ux.md:51; forkid-timeline docs/app-map/10-design-system.md:72-74; iuu-report docs/app-map/11-design-spec.md:39 | last_verified: 2026-12-05 | bỏ khi: không
- [M-016] Khi đặt ô nhập trên web thì chữ ≥16px thực để iOS không phóng | scope: user | evidence: forfish docs/app-map/03-design-system.md:102; sdmap docs/app-map/03-design-system.md:246; iuu-report docs/app-map/11-design-spec.md:300; forkid-timeline docs/app-map/10-design-system.md:96; tplink-installer test-reports/triage/report-2026-11-05.md:57 | last_verified: 2026-12-05 | bỏ khi: iOS bỏ auto-zoom
- [M-017] Khi một màn dùng cỡ chữ thì ≤4 cỡ mỗi màn, ≤3 cỡ + 2 độ đậm mỗi khối, thang cỡ có tên, ngoài thang → hook WARN/BLOCK | scope: user | evidence: sdmap docs/app-map/03-design-system.md:96; sdmap docs/app-map/12-nguyen-tac-ui.md:31; forfish docs/app-map/03-design-system.md:301 (hook 1d); forlife-ops src/styles/globals.css:168 | last_verified: 2026-12-05 | bỏ khi: không
- [M-018] Khi dùng chữ đậm thì ít: đậm chỉ tiêu đề, tên đối tượng, con số quan trọng; không độ đậm <400; tiêu đề 500–600 (không 700–800 ngoài số lớn) | scope: user | evidence: forfish docs/app-map/03-design-system.md:296; sdmap docs/app-map/03-design-system.md:49,102; forkid-timeline docs/app-map/10-design-system.md:62-69 | last_verified: 2026-12-05 | bỏ khi: không
- [M-019] Khi cột số/đồng hồ thì tabular-nums, không font-mono riêng | scope: user | evidence: sdmap docs/app-map/03-design-system.md:100; ams---aqua docs/ux/DESIGN.md:64; forkid-timeline docs/app-map/10-design-system.md:62 | last_verified: 2026-12-05 | bỏ khi: không
- [M-020] Khi viết tiếng Việt thì cấm in hoa giãn chữ cho nội dung (vỡ dấu), letter-spacing âm không quá −0.03em | scope: user | evidence: sdmap docs/app-map/03-design-system.md:95; forfish docs/app-map/03-design-system.md hook forfish .githooks/pre-commit 1d-i | last_verified: 2026-12-05 | bỏ khi: không
- [M-021] Khi đặt kích thước theo loại control thì cùng loại cùng cao/rộng ở mọi màn (chip 40–44px, tab 48px, hàng 48–56px), vì "kích thước đồng bộ… bao nhiêu cái design quy ước đâu?" | scope: user | evidence: forfish docs/app-map/03-design-system.md:100,526; sdmap docs/app-map/03-design-system.md:235,242; sdsentry docs/app-map/14-lam-lai-ui-ux.md:395; forkid-timeline docs/app-map/10-design-system.md (ui-designer.md:105) | last_verified: 2026-12-05 | bỏ khi: không
- [M-022] Khi app người dùng có bàn phím/chế độ cỡ chữ thì cho chọn cỡ trong Cài đặt (thường/to), mặc định thường — không bật chữ to mặc định | scope: user | evidence: forfish docs/app-map/03-design-system.md:76 (Gọn/Nút to); sdmap git 66a7d424 (×1.2/×1.4) | last_verified: 2026-12-05 | bỏ khi: không

## Câu chữ và ngôn ngữ (14 luật)

- [M-001] Khi viết chữ trên UI thì không câu giải thích/hướng dẫn chiếm chỗ, không subtitle dưới tiêu đề, không coach-tour; gợi ý để placeholder hoặc nút Trợ giúp, vì "app cần hướng dẫn là app đểu, bỏ luôn" | scope: user | evidence: forfish docs/app-map/03-design-system.md:176,536; ams---aqua docs/ux/DESIGN.md:147 (D-27); forlife-ops docs/app-map/10-design-spec.md:1056; forfish docs/app-map/07-design-spec.md:19 | last_verified: 2026-12-05 | bỏ khi: người dùng thử thật lạc đường
- [M-002] Khi viết chữ khách đọc thì không lộ tên nguồn/hệ thống/thuật ngữ máy (VMS, AIS, Global Fishing Watch, pipeline, AI, mã snake_case); nguồn chỉ ở khối gập "Nguồn" | scope: user | evidence: forfish docs/app-map/07-design-spec.md:19; sdsentry docs/app-map/14-lam-lai-ui-ux.md:56; sdsentry commit 7c0228a; tplink-installer commit 7e350ef; forlife-ops docs/app-map/10-design-spec.md:273-277 | last_verified: 2026-12-05 | bỏ khi: không
- [M-003] Khi gặp thuật ngữ ngành/viết tắt thì đổi sang chữ đời thường (gốc trong ngoặc nếu cần), tiếng Việt có dấu 100% | scope: user | evidence: sdmap git 66a7d424 (EEZ/TSS…); sdsentry docs/app-map/14-lam-lai-ui-ux.md:56; forlife-ops docs/app-map/10-design-spec.md:273; forfish CLAUDE.md | last_verified: 2026-12-05 | bỏ khi: không
- [M-004] Khi viết câu ngắn thì ≤14–20 chữ, dùng danh từ, cụm số cách " · ", vì "viết ngắn gọn, dùng danh từ" | scope: user | evidence: sdsentry docs/app-map/14-lam-lai-ui-ux.md:56,281; sdsentry docs/app-map/09-design-spec.md:90; sdmap docs/app-map/03-design-system.md:461 (hint ≤120 ký tự) | last_verified: 2026-12-05 | bỏ khi: không
- [M-005] Khi trạng thái trống thì một icon nhạt + MỘT dòng tình trạng (title ≤40 ký tự, body ≤120) + tối đa một nút đi tiếp, không hộp xám to, không đoạn thuyết minh; trống ≠ ngoại tuyến | scope: user | evidence: ams---aqua docs/ux/DESIGN.md:92 (D-38); forfish docs/app-map/03-design-system.md:118; sdmap docs/app-map/03-design-system.md:461; sdmap docs/app-map/12-nguyen-tac-ui.md:39 | last_verified: 2026-12-05 | bỏ khi: không
- [M-006] Khi báo lỗi nhập thì tại ô: viền đỏ + câu "Bạn chưa nhập…", nhãn luôn ở trên ô, con trỏ nhảy ô lỗi đầu, không alert() | scope: user | evidence: ams---aqua docs/ux/EXPERIENCE.md:138; forkid-timeline src/components/ui/CLAUDE.md:17; forlife-web docs/audit-2026-06-11-redesign-plan.md:43 | last_verified: 2026-12-05 | bỏ khi: không
- [M-007] Khi lỗi tải dữ liệu thì có nút Thử lại + nói đang hiện bản lúc mấy giờ, không màn trắng | scope: user | evidence: sdsentry docs/app-map/14-lam-lai-ui-ux.md:54; sdmap docs/app-map/12-nguyen-tac-ui.md:39; tplink-installer docs/app-map/05-user-web.md:70 | last_verified: 2026-12-05 | bỏ khi: không
- [M-008] Khi toast/thông báo thì thành công tự ẩn 2,5–5s, lỗi không tự tắt, Hoàn tác 6–10s, tối đa 3 | scope: user | evidence: ams---aqua docs/ux/DESIGN.md:83; tplink-installer docs/05-cham-diem-giao-dien.md:140; sdmap docs/app-map/12-nguyen-tac-ui.md:37 | last_verified: 2026-12-05 | bỏ khi: không
- [M-009] Khi trạng thái tốt/yên thì không hiện khối chiếm chỗ (một hàng mảnh hoặc báo 3s rồi ẩn); badge phản ánh trạng thái XẤU NHẤT, không "xanh giả" | scope: user | evidence: forfish docs/app-map/03-design-system.md:115; forfish docs/app-map/07-design-spec.md:77; forlife-ops docs/app-map/10-design-spec.md:292-295 | last_verified: 2026-12-05 | bỏ khi: không
- [M-010] Khi gọi tên trạng thái chưa thật sự kiểm thì không nói quá ("Đã quét", không "đã xác minh"; không gọi AI; không "Đầy đủ/An toàn") | scope: user | evidence: ams---aqua docs/ux/DESIGN.md:97,119; sdmap docs/app-map/29-thiet-ke-ban-do-do-phu.md:179; sdsentry docs/app-map/14-lam-lai-ui-ux.md:56 | last_verified: 2026-12-05 | bỏ khi: không
- [M-011] Khi xưng hô thì đời thường ấm áp ("anh/chị", "ba mẹ", "con"; "Chào + tên" không đoán giới) | scope: user | evidence: sdsentry docs/app-map/09-design-spec.md:112; forkid-timeline docs/app-map/10-design-system.md:172; ams---aqua docs/ux/DESIGN.md:118 | last_verified: 2026-12-05 | bỏ khi: không
- [M-012] Khi có nhiều ngôn ngữ thì mọi chuỗi qua t()/String(localized), có test bảng dịch, dịch máy phải gắn nhãn "chưa soát" | scope: user | evidence: sdmap CLAUDE.md "Ba lớp"; tplink-installer docs/02-thiet-ke.md:154; forlife-web audit A:33 ("vỏ EN ruột VI") | last_verified: 2026-12-05 | bỏ khi: hệ một ngôn ngữ
- [M-013] Khi hiển thị số/ngày/tiền thì qua Intl/format vi-VN (chấm nghìn), thời gian tương đối kèm giờ tuyệt đối, không "~" mà "khoảng" | scope: user | evidence: ams---aqua src/lib/format.ts; sdmap docs/app-map/03-design-system.md:495; forlife-ops docs/app-map/10-design-spec.md:1050; forfish docs/app-map/03-design-system.md:166; forfish git aa15d9fa | last_verified: 2026-12-05 | bỏ khi: không
- [M-014] Khi liên quan Việt Nam thì tên và ranh giới theo Việt Nam ở mọi ngôn ngữ, cấm cờ quốc gia/emoji trang trí, vì "tuyệt đối, cứ liên quan việt nam thì dùng tên việt nam" | scope: user | evidence: sdmap CLAUDE.md; sdmap docs/app-map/03-design-system.md:495; forfish CLAUDE.md (nhãn chủ quyền) | last_verified: 2026-12-05 | bỏ khi: không

## Mật độ thông tin (12 luật)

- [M-001] Khi dựng trang chủ/màn chính thì ≤5–6 khối thông tin độc lập (điện thoại), ≤7 (máy tính bờ), vì trang >10 khối "cồng kềnh" | scope: user | evidence: sdmap docs/app-map/12-nguyen-tac-ui.md:32; tplink-installer docs/05-cham-diem-giao-dien.md:45,76; sdmap docs/app-map/21-thiet-ke-man-ket-qua-tuyen.md:4 | last_verified: 2026-12-05 | bỏ khi: không
- [M-002] Khi có thẻ số KPI thì ≤4–6 thẻ (lưới 2×2 / 2×3 điện thoại), thẻ chỉ xem không bấm trừ khi chủ đòi "mọi con số bấm được"; quá 4 thẻ ở 1280 là lỗi | scope: user | evidence: ams---aqua docs/ux/DESIGN.md:67,114,119; forlife-ops docs/app-map/10-design-spec.md:912-915; tplink-installer test-reports/triage/report-2026-11-05.md:93; forkid-timeline docs/app-map/10-design-system.md (ui-designer.md:121) | last_verified: 2026-12-05 | bỏ khi: không
- [M-003] Khi thao tác nhập thì chỉ 1–2 thứ phải nhập, còn lại điền sẵn/thu gọn, "ở mobile càng ít thao tác càng tốt" | scope: user | evidence: forfish docs/app-map/03-design-system.md:350-357; sdmap docs/app-map/03-design-system.md:681; ams---aqua docs/ux/EXPERIENCE.md:139 | last_verified: 2026-12-05 | bỏ khi: không
- [M-004] Khi thẻ/box có ít thông tin thì rộng vừa khít nội dung, không khoảng trắng chết, ô trống hẹp, vì "box lớn, thông tin không có gì, tốn diện tích" | scope: user | evidence: forfish docs/app-map/03-design-system.md:391,536,540; tplink-installer docs/05-cham-diem-giao-dien.md:169 | last_verified: 2026-12-05 | bỏ khi: không
- [M-005] Khi thông tin lặp (mã trong tên, chip lặp, "+30" hai lần, thẻ số trùng tab) thì bỏ chỗ thừa; một con số ở một chỗ | scope: user | evidence: sdsentry test-reports/triage/phan-tich-tung-trang-2026-11-09.md:116; tplink-installer docs/05-cham-diem-giao-dien.md:58; ams---aqua docs/ux/danh-sach-luoi-day.md:117 | last_verified: 2026-12-05 | bỏ khi: không
- [M-006] Khi danh sách dài thì hiện 6–20 hàng đầu + "Xem thêm N"; dòng cảnh báo ≤2 dòng | scope: user | evidence: forfish docs/app-map/03-design-system.md:117; sdmap docs/app-map/21-thiet-ke-man-ket-qua-tuyen.md:50,181; forkid-timeline docs/uiux-review/reports/nudge-whimsy.md:42 | last_verified: 2026-12-05 | bỏ khi: không
- [M-007] Khi bảng/danh sách thì MỘT khung + divide-y, chạm cả hàng; không nút lặp lại mỗi hàng, không 3 nút/dòng | scope: user | evidence: forfish docs/app-map/03-design-system.md:116; sdsentry test-reports/triage/toi-uu-20261109/danh-gia.md:15; ams---aqua docs/ux/DESIGN.md:65 | last_verified: 2026-12-05 | bỏ khi: không
- [M-008] Khi bộ lọc thì MỘT nút mở popover/tấm đáy, áp ngay không nút "Áp dụng", không lưới ô luôn mở hay 4 tầng lọc, vì "chiếm chỗ, không thông minh" | scope: user | evidence: ams---aqua docs/app-map/18-design-spec.md:372-374; tplink-installer docs/05-cham-diem-giao-dien.md:48,81; forfish docs/app-map/07-design-spec.md:81; iuu-report docs/decisions/0007-design-system-v2.md:29 | last_verified: 2026-12-05 | bỏ khi: không
- [M-009] Khi xếp màn đầu thì thứ người dùng cần nhất lên đầu (bản đồ, giá, thông số nghiệp vụ, khối đỏ); nguồn/agent/kỹ thuật nằm trong, không silo riêng | scope: user | evidence: iuu-report docs/app-map/11-design-spec.md:54-56; tplink-installer docs/05-cham-diem-giao-dien.md:49; forlife-ops docs/app-map/10-design-spec.md:934,999 | last_verified: 2026-12-05 | bỏ khi: không
- [M-010] Khi đang tải thì khung xương đúng hình (10 dòng máy tính / 6 thẻ điện thoại), không chữ trơn | scope: user | evidence: ams---aqua docs/ux/DESIGN.md:66,76; sdsentry docs/app-map/14-lam-lai-ui-ux.md:54; tplink-installer docs/app-map/05-user-web.md:70 | last_verified: 2026-12-05 | bỏ khi: không
- [M-011] Khi mật độ lưới công cụ thì có nấc Gọn/Vừa/Thoáng (32/36/44px); mặc định Thoáng cho cán bộ, công tắc ẩn <1024px | scope: user | evidence: ams---aqua docs/ux/DESIGN.md:151; ams---aqua SHA a8e43ae; forfish docs/app-map/03-design-system.md:47,76 | last_verified: 2026-12-05 | bỏ khi: không
- [M-012] Khi chọn nội dung cá nhân hoá (loài, đối tượng) thì cho chọn 2–3 thay vì hiện tất cả | scope: user | evidence: forfish docs/app-map/07-design-spec.md:28; sdmap docs/app-map/12-nguyen-tac-ui.md:32 (chip ≤6) | last_verified: 2026-12-05 | bỏ khi: không

## Cây điều hướng (11 luật)

- [M-001] Khi app người dùng trên điện thoại thì dock/tab đáy 4–5 ô (≤6), theo đối tượng người dùng nghĩ tới, chỉ ở màn gốc; màn con ẩn dock và có ‹ quay lại | scope: user | evidence: forfish src/lib/dock-nav.ts:48; sdmap docs/app-map/12-nguyen-tac-ui.md:32; sdsentry docs/app-map/14-lam-lai-ui-ux.md:68; ams---aqua docs/ux/DESIGN.md:132,138; tplink-installer docs/app-map/05-user-web.md:56; forkid-timeline docs/app-map/01-pages-and-navigation.md:97 | last_verified: 2026-12-05 | bỏ khi: số đối tượng > 6
- [M-002] Khi làm dock thì thanh NỔI bo tròn cách mép 10–12px (kiểu Facebook), cao 56–70px + safe-area, tự lặn khi cuộn | scope: user | evidence: forfish docs/app-map/03-design-system.md:97,134; sdmap docs/app-map/03-design-system.md:384; ams---aqua docs/ux/DESIGN.md:132; sdsentry docs/app-map/14-lam-lai-ui-ux.md:51 (68px) | last_verified: 2026-12-05 | bỏ khi: không
- [M-003] Khi có hành động chính/quét/ghi thì nút tròn nổi giữa dock hoặc FAB 56px góc phải dưới, không chiếm ô đối tượng | scope: user | evidence: ams---aqua docs/ux/DESIGN.md:77,132; tplink-installer docs/02-thiet-ke.md:178; forfish CLAUDE.md (Sen Biển nổi) | last_verified: 2026-12-05 | bỏ khi: không
- [M-004] Khi mục đang chọn thì đủ tín hiệu ngoài màu (icon nét→đặc, pill/vạch, nhãn đậm) và một kiểu "đang chọn" duy nhất | scope: user | evidence: sdmap docs/app-map/12-nguyen-tac-ui.md:46; forfish docs/app-map/03-design-system.md:97; forkid-timeline docs/app-map/10-design-system.md:54 | last_verified: 2026-12-05 | bỏ khi: không
- [M-005] Khi hệ văn phòng/quản trị/công cụ thì sidebar trái 224–248px, ≤5–7 nhóm, nav khai ở MỘT file lọc theo vai, mỗi route đúng một mục, không cây con (cấp 2 là sub-tab) | scope: user | evidence: ams---aqua src/lib/nav.ts:1-4; iuu-report docs/app-map/11-design-spec.md:319; forlife-ops docs/app-map/10-design-spec.md:880-888; tplink-installer admin-web/src/styles.css:38 | last_verified: 2026-12-05 | bỏ khi: không
- [M-006] Khi màn hẹp lại thì sidebar →(768–1099px rail 68px)→ <768px bottom tab cho người dùng; công cụ admin dùng menu trượt — chủ đảo "drawer" vì drawer chôn nav sau một cú bấm | scope: user | evidence: forlife-ops docs/app-map/10-design-spec.md:896-899; sdmap docs/app-map/12-nguyen-tac-ui.md:186-195; tplink-installer docs/app-map/05-user-web.md:57; iuu-report docs/app-map/11-design-spec.md:319 | last_verified: 2026-12-05 | bỏ khi: không
- [M-007] Khi app người dùng mở trên PC (≥64rem/≥1100px) thì tab đáy thành rail/thanh dọc trái, không kéo cột điện thoại thành 1400px | scope: user | evidence: sdmap docs/app-map/12-nguyen-tac-ui.md:15-23,190; tplink-installer docs/app-map/05-user-web.md:57; sdsentry docs/app-map/14-lam-lai-ui-ux.md:186 | last_verified: 2026-12-05 | bỏ khi: không
- [M-008] Khi phân cấp trong trang thì ≤3 tầng (tab → chip → chip), tab/chip một dòng, >4 tab cuộn ngang; không thêm mục menu cho tab con | scope: user | evidence: forfish docs/app-map/03-design-system.md:186-189,219; ams---aqua docs/ux/EXPERIENCE.md:142; forlife-ops docs/app-map/10-design-spec.md:888 | last_verified: 2026-12-05 | bỏ khi: không
- [M-009] Khi header thì một hàng 52–56px, bên phải ≤1–2 nút; tiêu đề trùng tên mục menu; màn con [‹][tiêu đề] | scope: user | evidence: forfish docs/app-map/03-design-system.md:33,114; sdmap docs/app-map/03-design-system.md:393; ams---aqua docs/ux/DESIGN.md:146; forkid-timeline docs/app-map/01-pages-and-navigation.md:85 | last_verified: 2026-12-05 | bỏ khi: không
- [M-010] Khi có nhiều vai thì mỗi vai một bộ dock/nav riêng, vai chỉ xem không thấy nút ghi, admin "Xem như" vai khác | scope: user | evidence: forfish src/lib/dock-nav.ts:47; sdmap docs/app-map/12-nguyen-tac-ui.md:72-90; sdsentry docs/app-map/09-design-spec.md:94; iuu-report docs/app-map/11-design-spec.md:312 | last_verified: 2026-12-05 | bỏ khi: không
- [M-011] Khi điều hướng thì không cử chỉ ẩn làm đường duy nhất (kéo-làm-mới, vuốt hàng, nhấn giữ); mỗi động từ tồn tại đúng một nơi | scope: user | evidence: sdmap docs/app-map/12-nguyen-tac-ui.md:38; forlife-ops docs/app-map/10-design-spec.md:941; tplink-installer docs/05-cham-diem-giao-dien.md:180 | last_verified: 2026-12-05 | bỏ khi: không

## Theo thiết bị (9 luật)

- [M-001] Khi chọn hướng thiết kế thì app người dùng hiện trường mobile-first, công cụ cán bộ/nội bộ desktop-first; hệ có cả hai thì hai vỏ theo vai, vì "PC và mobile là hai UI độc lập" | scope: user | evidence: ams---aqua docs/ux/DESIGN.md:25,143; iuu-report docs/app-map/11-design-spec.md:300; forlife-ops docs/app-map/10-design-spec.md:1053; sdmap docs/app-map/12-nguyen-tac-ui.md:15; forfish src/components/app-shell.tsx:26 | last_verified: 2026-12-05 | bỏ khi: không
- [M-002] Khi đặt breakpoint thì 3 cỡ: điện thoại <768 · tablet 768–1023/1279 (vẫn dock đáy, ngón cái ở đáy) · máy tính ≥1024/1280 | scope: user | evidence: sdmap docs/app-map/12-nguyen-tac-ui.md:186; sdsentry docs/app-map/14-lam-lai-ui-ux.md:180; tplink-installer docs/app-map/05-user-web.md:57 | last_verified: 2026-12-05 | bỏ khi: không
- [M-003] Khi phân biệt máy tính thì 'wide' = rộng ≥768 VÀ cao ≥481 (xoay ngang không phải máy tính), và cỡ nút theo pointer:coarse chứ không theo bề rộng | scope: user | evidence: ams---aqua src/app/globals.css:31-38; iuu-report src/app/globals.css:38; ams---aqua docs/ux/DESIGN.md:145; forlife-ops src/styles/globals.css:236 | last_verified: 2026-12-05 | bỏ khi: không
- [M-004] Khi bảng hiện trên điện thoại thì thành thẻ dọc (≤3 dòng), không cuộn ngang toàn trang, không bảng 7 cột cắt còn 3 | scope: user | evidence: iuu-report docs/app-map/11-design-spec.md:75-76; sdsentry docs/app-map/14-lam-lai-ui-ux.md:55; ams---aqua docs/ux/DESIGN.md:59,72; tplink-installer test-reports/triage/report-2026-11-05.md:103 | last_verified: 2026-12-05 | bỏ khi: không
- [M-005] Khi máy tính thì control thấp hơn (nút 32–36, field 40, hàng 40–52) và bỏ hộp chạm; điện thoại 44–48 | scope: user | evidence: sdmap docs/app-map/03-design-system.md:234,306; ams---aqua docs/ux/DESIGN.md:145; forlife-ops docs/app-map/10-design-spec.md:53 | last_verified: 2026-12-05 | bỏ khi: không
- [M-006] Khi cột chữ/form trên màn rộng thì trần 36–48rem; vỏ app điện thoại 448–520px; công cụ nội bộ full-width không max-width, vì "màn hình full mà làm có 1 bên" | scope: user | evidence: sdmap docs/app-map/12-nguyen-tac-ui.md:182-192; tplink-installer docs/app-map/05-user-web.md:57; forlife-ops docs/app-map/10-design-spec.md:894; ams---aqua docs/ux/DESIGN.md:404 | last_verified: 2026-12-05 | bỏ khi: không
- [M-007] Khi lưới thẻ thì 1–2 cột điện thoại / 2–3 tablet / 3–4 PC; thẻ có nút inline tối đa 2 cột | scope: user | evidence: sdmap docs/app-map/12-nguyen-tac-ui.md:207-216; tplink-installer docs/app-map/05-user-web.md:58; forlife-ops docs/app-map/10-design-spec.md:254 | last_verified: 2026-12-05 | bỏ khi: không
- [M-008] Khi sửa giao diện điện thoại thì máy tính "không đổi một pixel" và kiểm ở 360–390px + máy tính (+ tối nếu có) | scope: user | evidence: iuu-report docs/app-map/11-design-spec.md:66,70; tplink-installer docs/app-map/05-user-web.md:112; sdsentry docs/app-map/14-lam-lai-ui-ux.md:50 | last_verified: 2026-12-05 | bỏ khi: không
- [M-009] Khi khung toàn chiều cao trên điện thoại thì dùng dvh + safe-area, dock không dính lỗi tràn viền | scope: user | evidence: sdsentry commit 815ea1e; forfish docs/app-map/07-design-spec.md:38,76; ams---aqua docs/ux/DESIGN.md:77 | last_verified: 2026-12-05 | bỏ khi: không

## App có bản đồ (10 luật)

- [M-001] Khi app có bản đồ thì bản đồ full-bleed toàn màn kiểu Google Maps, không khung nổi đè thừa, vì "rối, lặp, khó chịu" | scope: user | evidence: forfish docs/app-map/03-design-system.md:173,336; iuu-report docs/app-map/11-design-spec.md:22; ams---aqua docs/ux/DESIGN.md:158; sdsentry commit a22d65c | last_verified: 2026-12-05 | bỏ khi: không
- [M-002] Khi đặt lớp lên bản đồ thì lúc nghỉ bản đồ lộ ≥70%, mở một bảng ≥45%, sheet ≤50% chiều cao, vì "tỷ lệ che bản đồ phải tuân thủ… học logic SDFish" | scope: user | evidence: sdsentry docs/app-map/09-design-spec.md:100,104; forfish docs/app-map/03-design-system.md:566,574 | last_verified: 2026-12-05 | bỏ khi: không
- [M-003] Khi đặt nút nổi trên bản đồ thì ≤4–5 phần tử nổi lúc nghỉ, nút 44–48px, một FAB 56px; nút dùng <5% vào •••; các lớp gom vào MỘT nút "Lớp" | scope: user | evidence: sdmap git 921534b9; sdmap docs/app-map/03-design-system.md:239; sdsentry docs/app-map/14-lam-lai-ui-ux.md:186-187; forfish docs/app-map/03-design-system.md:415 | last_verified: 2026-12-05 | bỏ khi: không
- [M-004] Khi lớp nổi đè bản đồ thì MỘT LÚC MỘT CÁI, tự thu (sheet peek 3s, panel 5s), cuộn tính là đang đọc | scope: user | evidence: sdsentry docs/app-map/09-design-spec.md:101; forfish docs/app-map/03-design-system.md:179; sdmap git a5e10fea | last_verified: 2026-12-05 | bỏ khi: không
- [M-005] Khi điện thoại có sheet đáy thì 3 nấc (peek/~50%/~88%), tay nắm 44px, Esc đóng; PC thay bằng panel cố định 320–384px, không sheet | scope: user | evidence: sdsentry docs/app-map/14-lam-lai-ui-ux.md:189; sdmap docs/app-map/12-nguyen-tac-ui.md:222-226; sdsentry docs/app-map/09-design-spec.md:220 | last_verified: 2026-12-05 | bỏ khi: không
- [M-006] Khi mở bảng/thẻ thì dời tâm bản đồ (padding đáy ~42–45%), camera không tự kéo về vị trí người dùng đang xem chỗ khác | scope: user | evidence: sdsentry docs/app-map/09-design-spec.md:103; forfish docs/app-map/07-design-spec.md:115 | last_verified: 2026-12-05 | bỏ khi: không
- [M-007] Khi chạm vào bản đồ thì hiện thẻ nổi nhỏ có nút đóng/tự thu, hộp chạm ±22px; thẻ chi tiết 280–340px | scope: user | evidence: sdsentry docs/app-map/09-design-spec.md:15; iuu-report docs/app-map/11-design-spec.md:23,25; forfish docs/app-map/03-design-system.md:545 | last_verified: 2026-12-05 | bỏ khi: không
- [M-008] Khi chú giải thì chỉ của lớp đang bật, chữ mức luôn có (không chỉ màu) | scope: user | evidence: sdsentry docs/app-map/14-lam-lai-ui-ux.md:187; sdmap docs/app-map/29-thiet-ke-ban-do-do-phu.md:166; ams---aqua docs/ux/DESIGN.md:158 | last_verified: 2026-12-05 | bỏ khi: không
- [M-009] Khi bản đồ có nhãn Việt Nam/biển thì nhãn chủ quyền VN, tắt nhãn ranh giới nguồn ngoài trong vùng nhạy cảm | scope: user | evidence: sdmap CLAUDE.md; forfish CLAUDE.md | last_verified: 2026-12-05 | bỏ khi: không
- [M-010] Khi bản đồ không phải trọng tâm thì không chiếm thao tác cuộn (phóng chỉ khi Ctrl+cuộn) và không chữ lệnh vẽ trên bản đồ | scope: user | evidence: iuu-report docs/app-map/11-design-spec.md:30; iuu-report SHA 16bc83a | last_verified: 2026-12-05 | bỏ khi: không

## Thẩm mỹ chung (14 luật)

- [M-001] Không dùng font Be Vietnam Pro ở mọi dự án — user thấy quá xấu (lời user 2026-12-04); bài học: forlife-web từng dùng (822237e) rồi đổi sang Inter "dùng font quốc tế hơn" (f969007) | scope: user | evidence: lời user 2026-12-04; forlife-web f969007; forlife-ops docs/app-map/10-design-spec.md:1054 | last_verified: 2026-12-05 | bỏ khi: user đổi ý
- [M-002] Khi chọn font thì font quốc tế/hệ thống (Roboto, Inter, system-ui, SF), không font tròn trẻ con hay serif trang trí cho app công việc, vì "dùng loại international hơn", Baloo "tròn trịa quá thành trẻ con" | scope: user | evidence: forfish docs/app-map/03-design-system.md:294-297; ams---aqua docs/ux/DESIGN.md:51; sdsentry src/app/globals.css:31; forlife-web f969007 | last_verified: 2026-12-05 | bỏ khi: không
- [M-003] Khi dùng màu thì chỉ qua token (hook BLOCK hex/rgba rời), ít hue ngữ nghĩa (hành động/định vị/trạng thái), màu thương hiệu ≈10% bề mặt, xoá "rainbow" | scope: user | evidence: forfish .githooks/pre-commit 1d; sdmap H:809; ams---aqua docs/ux/DESIGN.md:160,162; iuu-report docs/decisions/0007-design-system-v2.md:20; forlife-web audit A:41 | last_verified: 2026-12-05 | bỏ khi: không
- [M-004] Khi màu logo bão hoà mạnh thì giảm bão hoà cho nút; lấy màu từ logo nhưng không dùng nguyên, vì "xanh logo gốc quá mạnh" | scope: user | evidence: ams---aqua docs/ux/DESIGN.md:162; forlife-ops docs/app-map/10-design-spec.md:1043; tplink-installer TPLinkInstaller/Core/DesignSystem/Tokens.swift:47 | last_verified: 2026-12-05 | bỏ khi: không
- [M-005] Khi kiểm tương phản thì chữ ≥4,5:1 (chữ phụ/muted cũng vậy, có test), câu an toàn/chính 7:1, ký hiệu/viền ≥3:1 | scope: user | evidence: sdmap docs/app-map/12-nguyen-tac-ui.md:33; sdsentry docs/app-map/14-lam-lai-ui-ux.md:52; forkid-timeline docs/app-map/10-design-system.md:123; tplink-installer TPLinkInstaller/Core/DesignSystem/Tokens.swift:55; forfish docs/app-map/03-design-system.md:84 (muted 4,95) | last_verified: 2026-12-05 | bỏ khi: không
- [M-006] Khi báo trạng thái thì màu không đứng một mình: luôn kèm icon/dấu/chữ | scope: user | evidence: forfish docs/app-map/03-design-system.md:246; sdmap docs/app-map/12-nguyen-tac-ui.md:278; ams---aqua docs/ux/DESIGN.md:32; forkid-timeline docs/app-map/10-design-system.md:134 | last_verified: 2026-12-05 | bỏ khi: không
- [M-007] Khi bo góc thì ≤4 cỡ, bo con < bo cha: control 8–12px, thẻ 12–16px, sheet 20–24px, tròn cho nút/chip — vỏ "bo ≤6px" từng bị trả lại sau 1 ngày | scope: user | evidence: sdmap docs/app-map/03-design-system.md:128-134; forkid-timeline docs/app-map/10-design-system.md:81; ams---aqua docs/ux/DESIGN.md:148; ams---aqua SHA a8e43ae; forlife-ops src/styles/globals.css:86 | last_verified: 2026-12-05 | bỏ khi: không
- [M-008] Khi khoảng cách thì lưới 4/8 (4·8·12·16·24·32·48·64), cấm bước lẻ, khoảng giữa nhóm >2× khoảng trong nhóm | scope: user | evidence: sdmap docs/app-map/03-design-system.md:111,123; forlife-ops src/styles/globals.css:132; tplink-installer TPLinkInstaller/Core/DesignSystem/Tokens.swift:102; forfish docs/app-map/03-design-system.md:94 | last_verified: 2026-12-05 | bỏ khi: không
- [M-009] Khi dùng bóng thì ít cấp (≤3–4), nút phẳng không bóng, cấm glow, không viền + bóng cùng lúc; công cụ nội bộ thẻ không bóng | scope: user | evidence: forfish docs/app-map/03-design-system.md:35 (hook 1d-h); sdmap docs/app-map/03-design-system.md:138-145; forkid-timeline docs/app-map/10-design-system.md:82; ams---aqua docs/ux/DESIGN.md:157 | last_verified: 2026-12-05 | bỏ khi: không
- [M-010] Khi dùng icon thì một bộ SVG nét (lưới 24, nét 2), một khái niệm một icon, không emoji cho điều hướng/thao tác, icon 16–24px | scope: user | evidence: sdmap docs/app-map/03-design-system.md:195,213; forlife-web cd1c6af; ams---aqua src/components/ui.tsx:46; forkid-timeline docs/app-map/10-design-system.md (ui-designer.md:55) | last_verified: 2026-12-05 | bỏ khi: không
- [M-011] Khi trang trí thì bỏ gradient trên chữ, emoji cờ, ①②③, dữ liệu mẫu, vết chuột — thay bằng chip/chữ thật | scope: user | evidence: forfish .githooks/pre-commit 1d-g; iuu-report docs/decisions/0007-design-system-v2.md:22; tplink-installer 3d42519; ams---aqua docs/ux/DESIGN.md:361 | last_verified: 2026-12-05 | bỏ khi: không
- [M-012] Khi có chế độ tối thì chỉ Sáng/Tối (+ Đêm đỏ cho đi biển), mỗi token cặp sáng/tối, không thêm chế độ màu khác, vì "chế độ sáng tối thôi, bỏ cái chế độ màu đồng đi" | scope: user | evidence: sdmap docs/app-map/03-design-system.md:424; tplink-installer TPLinkInstaller/Core/DesignSystem/Tokens.swift:47; forlife-web audit A:80 | last_verified: 2026-12-05 | bỏ khi: không
- [M-013] Khi bấm nút mở lớp phủ thì hiện NGAY CẠNH nút (popover) trên máy tính, tấm đáy trên điện thoại; modal phủ cả dock | scope: user | evidence: forfish docs/app-map/03-design-system.md:548-549,593; ams---aqua docs/app-map/18-design-spec.md:374; tplink-installer 7e350ef | last_verified: 2026-12-05 | bỏ khi: không
- [M-014] Khi có focus thì viền focus rõ (3px lệch 2px), cấm outline-none không thay thế; tôn trọng prefers-reduced-motion, chuyển trang ≤220ms | scope: user | evidence: forkid-timeline docs/app-map/10-design-system.md:126; forfish docs/app-map/03-design-system.md:173; forlife-web audit A:88; ams---aqua docs/ux/DESIGN.md:126 | last_verified: 2026-12-05 | bỏ khi: không

## Chưa thành luật: ứng viên một repo và mâu thuẫn cần bạn chốt

### Nút và chữ

# nut-va-chu — ứng viên và mâu thuẫn
#### Ứng viên một repo
- forfish: ô vuông icon-trên-chữ 4rem×2.75rem CHỈ trên bản đồ (D3:100).
- forfish: một nút không ăn riêng một hàng, trừ nút chính duy nhất màn auth full-width (D3:405-411).
- sdmap: nút chính to hơn nút phụ tối đa một bậc (D3:93); nhấn lớp 12%, bỏ active:scale, phản hồi ≤300ms.
- ams---aqua: chủ cơ sở nhãn >16 ký tự ở 360px ⇒ 1 nút/hàng (D-34); nút luôn động từ + số.
- sdmap: thang co giãn gốc html 14px@320 → 16@390 → 18 trần.
- forkid-timeline: chữ không mồ côi (text-wrap balance/pretty).
- sdsentry: thẻ 3 dòng "chuyện gì · bằng chứng số · làm gì".
#### Mâu thuẫn cần chủ dự án chốt
- Vùng chạm: forfish hạ còn 44px (bỏ 56) vs sdmap nâng lại 48px (2026-11-02, ngư dân 40–60 tuổi) — cùng đối tượng ngư dân, số khác.
- Thân chữ: forfish 16px/tiêu đề 600 vs sdmap 15px/tiêu đề 500 — sdmap mới hơn, có áp ngược forfish?
- Độ đậm nút: forkid 800 vs forfish 600 vs sdmap 500 (kid có lý do trẻ em — có thể là điều kiện).
- Chế độ cỡ chữ: sdmap bỏ rồi thêm lại (×1.2/×1.4); forfish giữ Gọn/Nút to.
- Thứ tự Huỷ/Lưu: forkid nút an toàn ở trên trong hộp huỷ diệt vs sdmap primary trên khi xếp dọc.

### Câu chữ và ngôn ngữ

# cau-chu-ngon-ngu — ứng viên và mâu thuẫn
#### Ứng viên một repo
- sdmap: mức độ phủ đúng 3 chữ Nhiều/Ít/Chưa có.
- sdsentry: toạ độ theo thói quen ngư dân (độ.phút).
- iuu-report: tên cảng bỏ "Cảng cá/Bến cá", VIẾT HOA → hoa đầu từ.
- forlife-ops: màn nghiệp vụ nói ngôn ngữ nghiệp vụ, màn kỹ thuật nói ngôn ngữ máy; không cắt bớt im lặng ("gợi ý 50 trong 566").
- forkid-timeline: hộp xác nhận tiêu đề là câu hỏi có tên đối tượng; không ghi "miễn phí".
- ams---aqua: lưu ý nghiệp vụ vào hộp Trợ giúp.
#### Mâu thuẫn cần chủ dự án chốt
- Tooltip: sdmap chỉ PC, không trên điện thoại; ams đặt goal trang ở tooltip menu — không mâu thuẫn thật, nhưng chưa có luật chung.

### Mật độ thông tin

# mat-do-thong-tin — ứng viên và mâu thuẫn
#### Ứng viên một repo
- sdmap: tiêu chí chấm an toàn > tối giản thao tác 30 > thân thiện 25 > tập trung 20 > đẹp 15 > chi phí 10.
- forlife-ops: tối đa 2 item trọng số 3 mỗi màn; staff 3 metric + 1 list 5 dòng.
- forkid-timeline: màn bé 1 màn ≈844px không cuộn.
- forfish: thẻ Hôm nay tỉ lệ 4:5 trần 28rem.
- sdmap: thẻ tóm tắt tuyến ≤5 dòng.
#### Mâu thuẫn cần chủ dự án chốt
- Mật độ mặc định: ams đổi mặc định sang Thoáng (44) vs forfish chốt Gọn 37px (doc) — khác loại hệ hay cần một mặc định chung?

### Cây điều hướng

# cay-dieu-huong — ứng viên và mâu thuẫn
#### Ứng viên một repo
- forfish: Bản đồ LUÔN ô thứ 3 của dock.
- sdmap: avatar là lối DUY NHẤT vào Menu.
- forlife-ops: nhớ nhóm nav user mở lần trước.
- iuu-report: nhóm 1 mục → phẳng; nhóm ≥2 thu/mở (ams bỏ gấp/mở 15/10).
#### Mâu thuẫn cần chủ dự án chốt
- Nhãn dock: forfish CHỈ ICON (anh Long 2026-10-19) vs sdmap đổi lại CÓ NHÃN 12px (2026-11-02, "ngư dân 40–60 tuổi không đoán được nghĩa icon trần"); sdsentry/ams/kid/tplink đều có nhãn. Đề xuất: có nhãn — cần chốt có sửa forfish.
- Sidebar nhóm gấp/mở: iuu có, ams bỏ.
- Số ô dock: forfish 6 mặc định vs sdmap ≤4 vs sdsentry luật ≤5.

### Theo thiết bị

# thiet-bi — ứng viên và mâu thuẫn
#### Ứng viên một repo
- forlife-ops: mobile chỉ tra cứu, không nhập liệu.
- tplink-installer: người NPP dùng điện thoại vào admin bị chuyển sang user-web.
- ams---aqua: xử lý DVC 3 cột ≥1440px.
#### Mâu thuẫn cần chủ dự án chốt
- forfish: desktop = cùng cột 480 căn giữa, KHÔNG layout riêng vs sdmap cấm "bưng y chang" cột 480 lên PC. Dự án mới theo sdmap? forfish có sửa?
- sdsentry: bỏ kẹp 448px cho chủ (26/11) vs forfish/sdmap vỏ 480px.

### App có bản đồ

# ban-do — ứng viên và mâu thuẫn
#### Ứng viên một repo
- sdsentry: lớp vẽ theo mức (mức1 chỉ ký hiệu, mức2 đối tượng khác mờ 30–35%, mức3 tàu chọn + vết); gom cụm zoom ≤7 bán kính 44px.
- sdmap: "cái gì mang toạ độ thì thuộc về bản đồ"; SOS luôn thấy.
- forfish: panel .glass trắng 62% + blur 14px bo 20px (sdsentry bắt kính 72% nền sẫm ≈3,4:1 → cảnh giác).
- ams---aqua: bản đồ SVG thuần không thư viện.
#### Mâu thuẫn cần chủ dự án chốt
- FAB trên bản đồ: forfish FAB icon + chữ (cũ) vs luật icon quen không chữ.

### Thẩm mỹ chung

# tham-my — ứng viên và mâu thuẫn
#### Ứng viên một repo
- forfish: thẻ `.surface` viền 1px + bóng rất nhẹ, bo 1rem (D3:91).
- sdmap: 4 mức độ nổi E1–E4 số cụ thể (D3:139-143); nét icon 2/24 vì nắng chói.
- forlife-ops: dark-only tới khi có người xin (S:1055).
- forkid-timeline: vật phẩm viền nâu 2,2px + gradient dọc (D:167) — riêng app trẻ em.
- tplink-installer: ảnh sản phẩm luôn nền trắng viền 0,5pt.
- ams---aqua: nền paper #f7f6f3 không gradient.
#### Mâu thuẫn cần chủ dự án chốt
- Font mặc định: không repo nào của bạn đang tải Be Vietnam Pro (chỉ còn trong một file mẫu cũ `docs/design-review/ra-khoi-A.style.css` của ForFish và SDMap). ForFish và SDMap dùng Archivo + Plus Jakarta Sans, trong khi Forlife-Ops cấm Plus Jakarta Sans, Forlife-web dùng Inter, AMS-Aqua và Forlife-Ops dùng font hệ thống. Cần bạn chốt một font mặc định cho dự án mới.
- Font: forfish/sdmap Archivo + Plus Jakarta Sans; forlife-ops CẤM Plus Jakarta Sans; ams/iuu Roboto; forlife-web Inter + Fraunces. Chọn một font mặc định cho dự án mới?
- Thẻ: forfish viền 1px + bóng nhẹ vs sdmap bóng KHÔNG viền vs ams cán bộ không bóng.
- Bo thẻ: forfish 1rem, sdmap 0.75rem, ams 12px (chủ cơ sở 22px), kid 24px, tplink 22.
- Dark mode: sdmap/tplink/forlife-web có; forfish/ams/iuu/sdsentry không; forlife-ops chỉ tối.

## Chỗ tài liệu đang lệch code

- forfish: chip doc 2.5rem (docs/app-map/03-design-system.md:88) vs mã `--h-chip: 2.75rem` (src/app/globals.css:373).
- forfish: `--row-h` doc Gọn 37px (03:47,423) vs mã `var(--h-ctl)` = 44px (globals.css:375).
- forfish: dock doc cũ D3:178 (navy kính, icon kèm chữ) vs D3:97 (trắng, chỉ icon) — doc tự mâu thuẫn.
- tplink-installer: bo góc doc card 16 / control 12 / chip 8 (docs/02-thiet-ke.md:732) vs code 22/14/10 (Tokens.swift:105).
- sdmap: rail PC doc D12 ghi 15rem, D3 v4 5rem, mã 4.5/17.5rem.
- sdmap: dark mode D12:57 "để sau" vs D3:424 + git 66a7d424 đã có Sáng/Tối/Đêm đỏ.
- forlife-web: doc 06-design-system.md:52 ghi Inter + Playfair, mã tailwind.config.mjs Inter + Fraunces.
- forkid-timeline: doc đề xuất icon nét cho điều hướng (ui-designer.md:55) vs tab thực tế emoji 🏠🗓️🎁💰 (01-pages:97); thẻ BÂY GIỜ viền cam bo 28 (nudge-whimsy) vs D:181 viền brand 2px.
- ams---aqua: menu chọn D-20 (viền trái + blue-50) bị GD-11 trả lại — DESIGN.md:151 vs :157 cần đối chiếu mã.

