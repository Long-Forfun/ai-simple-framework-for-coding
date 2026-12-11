# Bộ nhớ nạp từ lịch sử — bản nháp chờ duyệt

Nạp ngày 04/12/2026 từ 10 repo. Mỗi dòng là một điều bạn đã quyết, kèm bằng chứng (commit hoặc file:dòng) và điều kiện để xoá nó.
Chưa có dòng nào được ghi vào repo nào. Bạn gạch dòng sai hoặc ghi chú bên cạnh, tôi sửa rồi mới mở PR.

## Tầng chung (đi theo bạn sang mọi dự án)

Chỉ hai điều xuất hiện ở từ hai repo trở lên.

- [M-001] Màn sản phẩm không có chữ hướng dẫn hay đoạn giải thích: không coach-tour/coach-mark, không đoạn văn thuyết minh; chỉ nhãn chức năng ngắn | scope: user | evidence: du-an-a e775e6c7 + du-an-h eca97c5 (cùng quyết định ở 2 repo) | last_verified: 2026-12-04 | bỏ khi: user nói một project cụ thể cần hướng dẫn trên màn
- [M-002] Luồng ngắn nhất có thể: không hỏi lại thông tin đã có (đã đăng nhập thì không hỏi tên/SĐT), mục tiêu mỗi luồng tối đa 2 chạm | scope: user | evidence: du-an-a 5ba352d2 + du-an-j .claude/cli-tasks/2026-12-04-speed-2tap.md:1 | last_verified: 2026-12-04 | bỏ khi: user chấp nhận luồng dài hơn cho một nghiệp vụ bắt buộc nhiều bước

## Ứng viên tầng chung, chỉ thấy ở một repo

Cần bạn nói "ở đâu cũng vậy" thì mới đưa lên tầng chung; không thì giữ ở repo đó.

- (du-an-c) [M-001] Giao giao diện theo đợt: mỗi đợt kèm ảnh trình duyệt, chủ dự án duyệt rồi mới commit
- (du-an-c) [M-002] Mockup đã duyệt thì làm đúng mockup; lệch thì hỏi trước, không tự quyết
- (du-an-a) [M-001] Luật 🔴 migration là HỎI TRƯỚC rồi apply khi chủ dự án nói "migrate đi", không phải cấm tuyệt đối
- (du-an-a) [M-001] Không có hướng dẫn trên màn (coach-tour/coach-mark): chủ dự án chốt "app nào cần hướng dẫn là app đểu" — không đề xuất lại
- (du-an-a) [M-002] Nhãn nút/tab = icon + ≤2 chữ, không icon trơ trọi; ngoại lệ duy nhất là dock chỉ icon
- (du-an-a) [M-003] Bấm nút nào thì panel/menu hiện ngay cạnh nút đó, không kéo xuống đáy màn
- (du-an-a) [M-004] Thẻ nổi: icon quá quen thì bỏ chữ, không box lớn rỗng thông tin, nút × không đặt dưới đáy
- (du-an-a) [M-005] Cặp Huỷ/Lưu nằm ngang, Huỷ trái, Lưu phải
- (du-an-a) [M-010] Form Gọi dự án D/đăng ký: đã đăng nhập thì không hỏi lại tên/SĐT, form đăng ký hỏi tối thiểu
- (du-an-j) [M-002] Mọi flow tối đa 2 chạm; mô hình/ảnh tải nhanh có cache, không giật
- (du-an-i) [M-001] Không kết luận repo GitHub 'không tồn tại' từ gh repo view/gh repo list (GraphQL 404, list chỉ repo sở hữu); tra REST với affiliation=collaborator
- (du-an-h) [M-002] Thông báo sự cố nguồn đi qua hộp cảnh báo chung của dự án E (một dòng jsonl), không đẻ kênh thông báo riêng
- (du-an-h) [M-001] Không đoạn giải thích dài trong UI; trang đăng nhập không có đoạn giải thích, slogan đúng 'AI phân tích, dự báo rủi ro trên biển'

## Theo từng repo

### du-an-c — 48 mục

**architect**

- [M-001] Bot báo cáo: AI chỉ viết lời văn từ bảng số, không tự truy vấn/viết toàn bộ; đổi câu mẫu phải tăng RULESET_VERSION, bản đã chốt giữ câu cũ | scope: domain:bao-cao | evidence: docs/decisions/0027-bot-lap-bao-cao-theo-mau.md:61 | last_verified: 2026-12-04 | bỏ khi: ADR 0027 bị thay | tầng: repo
- [M-002] Lấy hồ sơ DVC: dự án C tự kéo định kỳ qua LGSP bằng cron (ADR 0038), không chờ Cổng gọi vào | scope: domain:dvc | evidence: docs/ops/ket-noi/lgsp-tskn-dvc-2026-11-04.md:33 | last_verified: 2026-12-04 | bỏ khi: ADR 0038 bị thay | tầng: repo
- [M-003] API C12: thứ tự làm là đặc tả → nền API v1 dùng chung (DV-1, DV-2) → API C12 → phần DVC còn lại | scope: domain:c12 | evidence: docs/decisions/0026-du-an-c-mo-api-c12-goi-vao.md:28 | last_verified: 2026-12-04 | bỏ khi: E24/E26 đóng | tầng: repo
- [M-004] Báo kết quả cho phiên bản cũ giữ HTTP 200 + PHIEN_BAN_CU (ngoại lệ có chủ đích của ADR 0023); khóa nhóm III giữ UUID dự án C | scope: domain:c12 | evidence: docs/ops/ket-noi/dac-ta-du-an-c-c12.md:283 | last_verified: 2026-12-04 | bỏ khi: đặc tả C12 lên bản mới đổi điểm này | tầng: repo
- [M-005] Giữ nguyên truy vấn profiles ở middleware (đã bỏ phương án tối ưu A) | scope: component:middleware | evidence: docs/stories/00-adhoc/PF-1-chuyen-tab-mo-trang-cham.md:41 | last_verified: 2026-12-04 | bỏ khi: chủ dự án mở lại phương án A | tầng: repo

**ba-expert**

- [M-001] Hóa chất danh mục hạn chế KHÔNG bắt buộc số ngày ngừng thuốc | scope: domain:nhat-ky | evidence: docs/architecture/nhat-ky-v2.md:65 | last_verified: 2026-12-04 | bỏ khi: Cục/BA yêu cầu bắt buộc số ngày ngừng | tầng: repo
- [M-002] Thu hoạch khi còn thuốc thiếu số ngày ngừng / thu chạy bệnh: chỉ cảnh báo, không chặn | scope: domain:nhat-ky | evidence: docs/product/features/nhat-ky-v2.md:131 | last_verified: 2026-12-04 | bỏ khi: spec đổi sang chặn | tầng: repo
- [M-003] Ghi bù vào vụ đã đóng chỉ 3 loại (Cho ăn, Môi trường, Chết/bệnh), chỉ xã/tỉnh, ngày ≤ ngày đóng | scope: domain:nhat-ky | evidence: docs/stories/nhat-ky-v2/NK-11-crop-log-rejects.md:116 | last_verified: 2026-12-04 | bỏ khi: migration mới nới log_type của 0080 | tầng: repo
- [M-004] Chỉ GCN còn hiệu lực (status = issued) vào lô gửi C12; GCN hết hạn phải cấp lại trước | scope: domain:c12 | evidence: docs/stories/lam-sach-c12/LS-13-don-dep-nghiem-thu.md:46 | last_verified: 2026-12-04 | bỏ khi: v_c12_batch_certificates được nới | tầng: repo
- [M-005] Xã được tra cứu cả tỉnh; sửa sai xã bằng đề nghị, tỉnh duyệt | scope: domain:phan-quyen | evidence: docs/decisions/0037-xa-tra-cuu-ca-tinh-qua-rpc.md:8 | last_verified: 2026-12-04 | bỏ khi: ADR 0037 bị thay | tầng: repo
- [M-006] Khối "Dữ liệu gửi C12"/kết quả C12 chỉ cho trung ương + tỉnh; xã và chủ cơ sở không có | scope: domain:c12 | evidence: docs/stories/gui-c12/GC-6-api-ket-qua-nhan.md:34 | last_verified: 2026-12-04 | bỏ khi: chủ dự án mở cho xã | tầng: repo
- [M-007] KPI không xếp hạng có hệ quả ở bản đầu (FR-K7 chỉ chừa chỗ) | scope: domain:kpi | evidence: docs/product/features/kpi.md:198 | last_verified: 2026-12-04 | bỏ khi: Cục ban hành căn cứ xếp hạng | tầng: repo
- [M-008] KPI: xã xem xã mình + cơ sở trong xã, tỉnh xem các xã trong tỉnh, không xem khác tỉnh | scope: domain:kpi | evidence: docs/product/features/kpi.md:199 | last_verified: 2026-12-04 | bỏ khi: OQ-K6 mở lại | tầng: repo
- [M-009] Mục "Giấy tờ" chỉ bắt buộc với cơ sở chủ lực hoặc lồng bè/biển; còn lại "Không áp dụng", loại khỏi tổng | scope: domain:co-so | evidence: docs/stories/giao-dien-e/GD-3-ds-co-so.md:130 | last_verified: 2026-12-04 | bỏ khi: farm_m27_missing đổi luật | tầng: repo
- [M-010] Ranh giới: cảnh báo lệch diện tích khi quá 20% so số khai; chồng lấn khi phần chồng quá 10% vùng nhỏ hơn | scope: domain:ranh-gioi | evidence: docs/product/features/ranh-gioi-co-so.md:86 | last_verified: 2026-12-04 | bỏ khi: AREA_MISMATCH_FLAG_RATIO/RG-11 đổi | tầng: repo
- [M-011] Quét QR CCCD chỉ cho tài khoản có CCCD 12 số trùng thẻ; hộ CMND 9 số/thiếu định danh đi đường xã nhập hộ (QR-2) | scope: domain:dinh-danh | evidence: docs/stories/xac-minh-dinh-danh/QR-1-chu-co-so-quet-qr-the-can-cuoc.md:102 | last_verified: 2026-12-04 | bỏ khi: C06 trả lời OQ-0021-a | tầng: repo
- [M-012] Thuốc trong nhật ký: Hoạt chất và Nhóm vẫn bắt buộc (DB crop_logs_drug_chk) | scope: domain:nhat-ky | evidence: docs/stories/vu-nuoi-than-thien/TV-1-tam-ghi-bot-truong.md:18 | last_verified: 2026-12-04 | bỏ khi: migration bỏ crop_logs_drug_chk | tầng: repo
- [M-013] Tỉnh tự cấp/khóa cán bộ province + province_viewer cùng tỉnh, không thêm vai trò mới | scope: domain:tai-khoan | evidence: docs/specs/ba-tai-khoan-phan-cap.md:254 | last_verified: 2026-12-04 | bỏ khi: migration 0130 bị thay | tầng: repo
- [M-014] Bot báo cáo: R1 nêu 5 nơi thấp nhất; R2/R3 nêu chỉ tiêu biến động quá ±20% | scope: domain:bao-cao | evidence: docs/product/features/bot-bao-cao-quy-tac.md:18 | last_verified: 2026-12-04 | bỏ khi: bộ quy tắc tăng RULESET_VERSION đổi ngưỡng | tầng: repo

**coder**

- [M-001] Đổi câu mẫu bot báo cáo phải tăng RULESET_VERSION | scope: component:bot-bao-cao | evidence: docs/decisions/0027-bot-lap-bao-cao-theo-mau.md:69 | last_verified: 2026-12-04 | bỏ khi: ADR 0027 bị thay | tầng: repo
- [M-002] Tạo tài khoản xã từ file tỉnh: dùng đúng tên + mật khẩu file; tên trùng tỉnh khác ⇒ đuôi _<tỉnh>; file chỉ có tên xã ⇒ <xã>_ntts + mật khẩu tạm (dữ liệu ở docs/excel_data/, gitignore) | scope: component:ops-import | evidence: docs/stories/00-adhoc/TX-1-tai-khoan-xa-theo-danh-sach-tinh.md:19 | last_verified: 2026-12-04 | bỏ khi: ops:import-commune-accounts đổi luật đặt tên | tầng: repo

**db-expert**

- [M-001] kpi_facts/kpi_benchmarks dòng is_final bất biến (trigger chặn update/delete/truncate); hàm tính upsert chỉ where is_final = false | scope: component:kpi | evidence: docs/decisions/0011-kpi-snapshots.md:16 | last_verified: 2026-12-04 | bỏ khi: ADR 0011 bị thay | tầng: repo
- [M-002] Cấu hình KPI chỉ-thêm (kpi_config_versions): sửa = chèn dòng mới | scope: component:kpi | evidence: docs/decisions/0011-kpi-snapshots.md:15 | last_verified: 2026-12-04 | bỏ khi: ADR 0011 bị thay | tầng: repo
- [M-003] Ranh giới cơ sở lưu GeoJSON jsonb, không PostGIS | scope: component:ranh-gioi | evidence: docs/architecture/ranh-gioi-co-so.md:105 | last_verified: 2026-12-04 | bỏ khi: đo chậm và chủ dự án duyệt PostGIS | tầng: repo
- [M-004] Ghi ranh giới chỉ qua RPC save_farm_boundary; Hoàn tác dùng action restore (giữ nguồn), không dùng edit | scope: component:ranh-gioi | evidence: docs/architecture/ranh-gioi-co-so.md:47 | last_verified: 2026-12-04 | bỏ khi: ADR 0016 bị thay | tầng: repo
- [M-005] Telemetry sử dụng giữ chi tiết 7 ngày rồi gộp theo ngày — ngoại lệ có chủ đích của ADR 0006 | scope: component:usage | evidence: docs/decisions/0010-usage-telemetry.md:17 | last_verified: 2026-12-04 | bỏ khi: chủ dự án đổi hạn giữ | tầng: repo
- [M-006] Camera: purge_enabled tắt cho tới khi pháp chế trả lời OQ-C3; hạn lưu ảnh chỉ là mặc định | scope: component:camera | evidence: docs/decisions/0014-camera-image-retention.md:3 | last_verified: 2026-12-04 | bỏ khi: pháp chế trả lời OQ-C3 | tầng: repo
- [M-007] camera_ingest_gate chỉ chặn theo đồng ý hiệu lực, trả cùng mã camera_unauthorized cho mọi nguyên nhân | scope: component:camera | evidence: docs/app-map/03-database-and-rls.md:378 | last_verified: 2026-12-04 | bỏ khi: D-5 bị thay | tầng: repo
- [M-008] Lịch chốt KPI chạy mỗi ngày 02:30 giờ VN (30 19 * * * UTC), tự bỏ qua khi tháng trước đã chốt | scope: component:kpi | evidence: docs/decisions/0011-kpi-snapshots.md:22 | last_verified: 2026-12-04 | bỏ khi: đổi lịch cron KPI | tầng: repo

**devops**

- [M-001] Deploy C06: GitHub Actions build ảnh theo commit lên ghcr riêng tư; WEB02 chỉ kéo ảnh theo thẻ, kiểm /api/health, hỏng thì tự lùi thẻ trước | scope: project | evidence: docs/decisions/0030-trien-khai-may-chu-c06-wsl2.md:17 | last_verified: 2026-12-04 | bỏ khi: ADR 0030/0034 bị thay | tầng: repo
- [M-002] Sao lưu: RPO ≤ 15 phút = WAL liên tục + pg_dump hằng ngày; restic chép sang máy kia ở chế độ chỉ-thêm | scope: project | evidence: docs/ops/phan-mem-may-chu-c06.md:16 | last_verified: 2026-12-04 | bỏ khi: Q3/Q4 ở phan-mem-may-chu-c06.md đổi | tầng: repo
- [M-003] Mọi quyết định triển khai C06 nằm ở mục "Đã chốt" Q1–Q9 cuối phan-mem-may-chu-c06.md — đọc trước, muốn đổi thì hỏi chủ dự án | scope: project | evidence: docs/ops/phan-mem-may-chu-c06.md:18 | last_verified: 2026-12-04 | bỏ khi: file được thay bằng runbook khác | tầng: repo
- [M-004] Container jobs chỉ chạy 3 việc /api/cron/* + email cảnh báo; không cào ntts | scope: project | evidence: docs/ops/huong-dan-tu-trien-khai-c06.md:402 | last_verified: 2026-12-04 | bỏ khi: chủ dự án bật lại cào trên máy chủ | tầng: repo

**owner-proxy**

- [M-001] Giao giao diện theo đợt: mỗi đợt kèm ảnh trình duyệt, chủ dự án duyệt rồi mới commit | scope: project | evidence: docs/stories/danh-sach-luoi-day/epic.md:94 | last_verified: 2026-12-04 | bỏ khi: chủ dự án cho commit thẳng không cần duyệt ảnh | tầng: user-ung-vien
- [M-002] Mockup đã duyệt thì làm đúng mockup; lệch thì hỏi trước, không tự quyết | scope: project | evidence: docs/stories/00-adhoc/GT-1-giay-to-chu-co-so-the-giay-to.md:34 | last_verified: 2026-12-04 | bỏ khi: chủ dự án đổi quy trình duyệt mockup | tầng: user-ung-vien
- [M-003] Cào đồng bộ ntts đã ngắt lịch (29/10/2026) và bỏ hẳn trên WEB02; chỉ chạy tay khi chủ dự án yêu cầu | scope: domain:dong-bo-ntts | evidence: docs/ops/huong-dan-tu-trien-khai-c06.md:402 | last_verified: 2026-12-04 | bỏ khi: chủ dự án bật lại lịch (install.sh --apply) | tầng: repo
- [M-004] Xác nhận trường C12 (E1–E9, 0141) là mặc định tạm do Huy giao, chờ chốt lại với sếp — không coi là luật đã chốt | scope: domain:c12 | evidence: docs/specs/ba-xac-nhan-truong-c12.md:9 | last_verified: 2026-12-04 | bỏ khi: Huy/sếp chốt E1–E9 | tầng: repo

**security-expert**

- [M-001] Khóa LGSP chỉ ở biến môi trường máy chủ (LGSP_CONSUMER_KEY/SECRET/BASE_URL), không vào DB, log, git hay Zalo | scope: domain:dvc | evidence: docs/decisions/0038-lay-ho-so-dvc-qua-lgsp-du-an-c-bo-sung.md:33 | last_verified: 2026-12-04 | bỏ khi: ADR 0038 bị thay | tầng: repo
- [M-002] Che số điện thoại/số giấy tờ trong hộp ghi đè đồng bộ cho mọi vai trừ admin/central | scope: domain:dong-bo-ntts | evidence: docs/ux/dong-bo-ntts.md:79 | last_verified: 2026-12-04 | bỏ khi: OQ-U2 mở lại | tầng: repo
- [M-003] Vai *_viewer bị che số định danh chủ (CCCD/MST) cả ngoài bảng C12 (ADR 0019) | scope: domain:dinh-danh | evidence: docs/decisions/0019-owner-identity-masked-reads.md:10 | last_verified: 2026-12-04 | bỏ khi: ADR 0019 bị thay | tầng: repo
- [M-004] Lịch sử cấu hình KPI: chỉ admin/central thấy tên người lưu; central_viewer thấy "Quản trị viên" | scope: domain:kpi | evidence: docs/stories/kpi/KP-8-admin-kpi-cau-hinh.md:71 | last_verified: 2026-12-04 | bỏ khi: UX KPI đổi nguyên tắc riêng tư | tầng: repo

**ui-expert**

- [M-001] Danh sách lưới: bấm dòng CHỈ đánh dấu (nền xanh nhạt), không mở Xem nhanh, không đổi URL; Xem nhanh mở bằng Enter | scope: component:datagrid | evidence: docs/stories/danh-sach-luoi-day/LD-1-datagrid-tracer-vu-nuoi.md:67 | last_verified: 2026-12-04 | bỏ khi: chủ dự án đổi D-A2 | tầng: repo
- [M-002] Lọc nhanh mọi danh sách = hàng tab gạch chân có số (QuickTabs) ở đầu khung, trên hàng ô tìm | scope: component:danh-sach | evidence: docs/ux/DESIGN.md:68 | last_verified: 2026-12-04 | bỏ khi: DESIGN D5 bị thay | tầng: repo
- [M-003] Nút của form đặt trên hàng tiêu đề trang, đầu trang KHÔNG dính khi cuộn (đã thử bản dính, chủ dự án bỏ) | scope: component:form | evidence: docs/app-map/18-design-spec.md:231 | last_verified: 2026-12-04 | bỏ khi: chủ dự án đổi bố cục form | tầng: repo
- [M-004] Chủ cơ sở (vai farm): điện thoại là đích chính, thanh dưới (Vụ nuôi · Cơ sở · + Ghi · Giấy tờ · Thêm); cán bộ giữ nguyên | scope: domain:farm-mobile | evidence: docs/ux/DESIGN.md:143 | last_verified: 2026-12-04 | bỏ khi: D-31 bị thay | tầng: repo
- [M-005] Mật độ mặc định Thoáng (đổi 15/10/2026), công tắc ẩn dưới 1024px | scope: component:vo-ung-dung | evidence: docs/ux/DESIGN.md:151 | last_verified: 2026-12-04 | bỏ khi: D-22 bị thay | tầng: repo
- [M-006] Bản đồ /map: luật mức phóng ≥ 16 cho gom/đặt ghim áp cho cả trang | scope: component:map | evidence: docs/stories/00-adhoc/VT-2-gom-dat-ghim-chung.md:21 | last_verified: 2026-12-04 | bỏ khi: chủ dự án đổi ngưỡng zoom | tầng: repo
- [M-007] Camera nằm trong luồng nhật ký, không có trang xem video riêng | scope: domain:camera | evidence: docs/ux/camera.md:11 | last_verified: 2026-12-04 | bỏ khi: Epic 08 đổi hướng UX | tầng: repo

### du-an-a — 34 mục

**ba-expert**

- [M-001] Không làm lớp "ngày nào ra đánh được" — đừng đề xuất lại như tính năng mới | scope: domain:truc-1 | evidence: f598c514 | last_verified: 2026-12-04 | bỏ khi: 01-product bỏ dòng loại trừ | tầng: repo
- [M-002] Lộ trình không quy dầu ra tiền (chỉ lít) | scope: domain:lo-trinh | evidence: 0fd250c6 | last_verified: 2026-12-04 | bỏ khi: chủ dự án yêu cầu quy đổi tiền | tầng: repo
- [M-003] Premium gác cửa TẢI, không gác cửa XEM: người đã tải mà rớt phiên vẫn xem được | scope: domain:premium | evidence: docs/adr/0002-sw-cuu-401-403-bang-ban-trong-kho.md:77 | last_verified: 2026-12-04 | bỏ khi: ADR 0002 bị thay | tầng: repo
- [M-004] Có sóng lại thì tự đồng bộ, không bắt người dùng bấm "Thử lại" | scope: project | evidence: docs/adr/0004-pham-vi-offline-chi-du-lieu-di-bien.md:56 | last_verified: 2026-12-04 | bỏ khi: ADR 0004 bị thay | tầng: repo
- [M-005] Xoá trên máy thì bản trên server vẫn giữ (không bảng mới, nằm trong jsonb sổ) | scope: domain:dong-bo | evidence: docs/app-map/04-data-model.md:413 | last_verified: 2026-12-04 | bỏ khi: 04 §giữ bản đã xoá đổi | tầng: repo
- [M-006] 1 tài khoản = 1 máy cho khách + đại lý; ADMIN được nhiều máy (thay D2 cũ "cả staff 1 máy") | scope: domain:quan-tri | evidence: docs/app-map/10-ba-spec-quan-tri-van-hanh.md:229 | last_verified: 2026-12-04 | bỏ khi: R6 đổi | tầng: repo
- [M-007] Chợ vật tư không có mã giảm giá/voucher, chỉ giá gạch | scope: domain:cho-vat-tu | evidence: docs/app-map/12-kien-truc-san-thuong-mai.md:1772 | last_verified: 2026-12-04 | bỏ khi: chủ dự án mở voucher | tầng: repo
- [M-008] Không thanh toán trong app; gia hạn qua luồng QR/dự án D; không nhắn tin ra ngoài app cho SĐT chưa đồng ý — giữ gọi điện chăm sóc | scope: domain:kinh-doanh | evidence: docs/research/chien-luoc-du-lieu-2026-11-06/README.md:108 | last_verified: 2026-12-04 | bỏ khi: chủ dự án đổi kênh | tầng: repo
- [M-009] Vai tài khoản hỏi máy chủ mỗi lần mở app (bỏ mốc 12 giờ); màn chọn vai: Chủ tàu thẻ 1, Đi bạn thẻ 2 | scope: domain:vai | evidence: b2141353 | last_verified: 2026-12-04 | bỏ khi: 17-ba-spec đổi | tầng: repo
- [M-010] Không vẽ EEZ/ranh giới trên biển | scope: domain:ban-do | evidence: docs/research/09-nautical-map-sources.md:417 | last_verified: 2026-12-04 | bỏ khi: chủ dự án chốt vẽ | tầng: repo

**db-expert**

- [M-001] Luật 🔴 migration là HỎI TRƯỚC rồi apply khi chủ dự án nói "migrate đi", không phải cấm tuyệt đối | scope: project | evidence: docs/app-map/04-data-model.md:233 | last_verified: 2026-12-04 | bỏ khi: CLAUDE.md đổi pre-flight DB | tầng: user-ung-vien

**devops**

- [M-001] Nguồn Vercel prod là du-an-a (tài khoản Vercel khác): prod chỉ đổi khi main của tài khoản khác đổi | scope: project | evidence: docs/app-map/ops/runbook.md:102 | last_verified: 2026-12-04 | bỏ khi: runbook đổi nguồn prod | tầng: repo
- [M-002] App native trỏ server.url <miền riêng của dự án A> — có HAI deploy (web công ty + Vercel của chủ dự án) | scope: project | evidence: docs/app-map/ops/runbook.md:45 | last_verified: 2026-12-04 | bỏ khi: capacitor.config đổi | tầng: repo
- [M-003] PM2 chạy cluster -i 2 trên web công ty; bước swap kiểm đúng 2 bản | scope: project | evidence: docs/app-map/ops/runbook.md:131 | last_verified: 2026-12-04 | bỏ khi: đổi cách host | tầng: repo
- [M-004] Đồng bộ company/main: merge THẲNG trên main + tag backup/main-before-sync-<date>, không nhánh riêng | scope: project | evidence: docs/app-map/ops/sync-base-flow.md:91 | last_verified: 2026-12-04 | bỏ khi: sync-base-flow đổi | tầng: repo
- [M-005] /quan-tri chung deploy Vercel với app, chỉ độc lập về giao diện | scope: project | evidence: 38bd4444 | last_verified: 2026-12-04 | bỏ khi: tách deploy | tầng: repo
- [M-006] Node 24 LTS cho engines + mọi workflow | scope: project | evidence: 45a4b30c | last_verified: 2026-12-04 | bỏ khi: nâng Node | tầng: repo
- [M-007] Dữ liệu bản đồ nằm trong public/ của repo, không đưa ra Vercel Blob/CDN ngoài | scope: project | evidence: CLAUDE.md:72 | last_verified: 2026-12-04 | bỏ khi: chủ dự án đổi chỗ lưu | tầng: repo

**mobile-dev**

- [M-001] Bản native xin quyền GPS ngay lần mở đầu; web không tự bung, giữ hành vi chạm mới xin | scope: project | evidence: docs/app-map/ops/native-deploy.md:46 | last_verified: 2026-12-04 | bỏ khi: native-gps-prime bị gỡ | tầng: repo
- [M-002] Không vá vị trí dock iOS (--vvgap, v3→v6.1 đã revert về nguyên trạng) | scope: component:dock | evidence: 5b87f2e0 | last_verified: 2026-12-04 | bỏ khi: có lỗi dock iOS mới được tái hiện | tầng: repo

**security-expert**

- [M-001] Không để lộ nguồn dữ liệu, thuật toán, mô hình ra máy khách — máy chỉ giữ con số tải về | scope: project | evidence: docs/app-map/ops/khong-lo-nguon.md:4 | last_verified: 2026-12-04 | bỏ khi: khong-lo-nguon.md bị bãi | tầng: repo

**ui-expert**

- [M-001] Không có hướng dẫn trên màn (coach-tour/coach-mark): chủ dự án chốt "app nào cần hướng dẫn là app đểu" — không đề xuất lại | scope: project | evidence: e775e6c7 | last_verified: 2026-12-04 | bỏ khi: chủ dự án yêu cầu onboarding trên màn | tầng: user-ung-vien
- [M-002] Nhãn nút/tab = icon + ≤2 chữ, không icon trơ trọi; ngoại lệ duy nhất là dock chỉ icon | scope: project | evidence: docs/app-map/03-design-system.md:134 | last_verified: 2026-12-04 | bỏ khi: 03 §nhãn đổi luật | tầng: user-ung-vien
- [M-003] Bấm nút nào thì panel/menu hiện ngay cạnh nút đó, không kéo xuống đáy màn | scope: project | evidence: docs/app-map/03-design-system.md:548 | last_verified: 2026-12-04 | bỏ khi: 03 mục 9 bị gỡ | tầng: user-ung-vien
- [M-004] Thẻ nổi: icon quá quen thì bỏ chữ, không box lớn rỗng thông tin, nút × không đặt dưới đáy | scope: project | evidence: docs/app-map/03-design-system.md:536 | last_verified: 2026-12-04 | bỏ khi: 03 mục 8 bị gỡ | tầng: user-ung-vien
- [M-005] Cặp Huỷ/Lưu nằm ngang, Huỷ trái, Lưu phải | scope: project | evidence: docs/app-map/03-design-system.md:526 | last_verified: 2026-12-04 | bỏ khi: 03 mục 3 đổi | tầng: user-ung-vien
- [M-006] Nút chính duy nhất của form auth giữ full-width — ngoại lệ của luật cấm nút full-width | scope: component:auth-form | evidence: docs/app-map/03-design-system.md:411 | last_verified: 2026-12-04 | bỏ khi: 03 §Nút hành động bỏ ngoại lệ | tầng: repo
- [M-007] Nhấn giữ bản đồ dùng 0,6 s (không 3 s); giữ tiếp tới 3 s mới ra "Tàu quanh đây" | scope: component:map | evidence: docs/app-map/07-design-spec.md:1473 | last_verified: 2026-12-04 | bỏ khi: LONG_PRESS_MS đổi trong 07 | tầng: repo
- [M-008] Thẻ ô mật độ tàu ghi tên cá với mức nhiều/trung bình/ít, câu "Cá vùng này hay có" — không số %, không chữ "đánh" | scope: component:mat-do-tau | evidence: 89ed96cc | last_verified: 2026-12-04 | bỏ khi: lớp mật độ tàu thiết kế lại | tầng: repo
- [M-009] Không viết giải thích dài dòng lộ nguồn dữ liệu/VMS/hệ thống khác trong chữ giao diện | scope: project | evidence: docs/app-map/ops/khong-lo-nguon.md:95 | last_verified: 2026-12-04 | bỏ khi: khong-lo-nguon.md bị bãi | tầng: repo
- [M-010] Form Gọi dự án D/đăng ký: đã đăng nhập thì không hỏi lại tên/SĐT, form đăng ký hỏi tối thiểu | scope: project | evidence: 5ba352d2 | last_verified: 2026-12-04 | bỏ khi: chủ dự án đòi thêm trường | tầng: user-ung-vien
- [M-011] Chủ dự án đã xoá luật "to chữ cho dân biển" (sàn 18px/56px) — không thêm lại; theo thang Codex | scope: project | evidence: docs/app-map/03-design-system.md:107 | last_verified: 2026-12-04 | bỏ khi: 03 §0 đổi thang | tầng: repo

**vendor-manager**

- [M-001] MarineTraffic: chỉ lấy từ trang bản đồ công khai, KHÔNG dùng API trả phí | scope: project | evidence: docs/app-map/ops/external-services.md:460 | last_verified: 2026-12-04 | bỏ khi: chủ dự án duyệt mua API | tầng: repo
- [M-002] Nguồn non-commercial vẫn dùng cho lớp bản đồ miễn phí; chỉ chặn ở dự báo cá + lớp gói | scope: project | evidence: CLAUDE.md:78 | last_verified: 2026-12-04 | bỏ khi: mô hình tier đổi | tầng: repo

### du-an-j — 9 mục

**architect**

- [M-001] Đăng nhập bằng số điện thoại làm username, không email | scope: domain:auth | evidence: docs/decisions/0005-phone-as-username.md:6 | last_verified: 2026-12-04 | bỏ khi: ADR 0005 bị thay | tầng: repo

**db-expert**

- [M-001] Migration chưa áp (hp_0005_praises, proposed/hp_rollover_child, hp_0008_pet_needs_friends) chờ chủ dự án duyệt; app phải tự tắt tính năng khi thiếu bảng (isMissingTable) | scope: project | evidence: docs/BUILD-MOBILE.md:154 | last_verified: 2026-12-04 | bỏ khi: các migration này đã áp | tầng: repo

**frontend-dev**

- [M-001] Mic có ở cả màn bé (chạm-để-nói, không nghe nền) và khu ba mẹ từ 04/12 | scope: component:voice | evidence: docs/app-map/09-timetable-and-voice.md:60 | last_verified: 2026-12-04 | bỏ khi: chủ dự án bỏ mic màn bé | tầng: repo
- [M-002] Mọi flow tối đa 2 chạm; mô hình/ảnh tải nhanh có cache, không giật | scope: project | evidence: .claude/cli-tasks/2026-12-04-speed-2tap.md:1 | last_verified: 2026-12-04 | bỏ khi: chủ dự án nới yêu cầu 2 chạm | tầng: user-ung-vien

**mobile-dev**

- [M-001] App native viết lại: iOS SwiftUI+SceneKit, Android Compose+Filament, bám design doc 10 (icon mẫu 1, token màu/chữ/nút/thẻ) | scope: project | evidence: docs/decisions/0014-native-rewrite.md:9 | last_verified: 2026-12-04 | bỏ khi: ADR 0014 bị thay | tầng: repo
- [M-002] Xoá tài khoản phải có ngay trong app (Apple 5.1.1(v)): Ba mẹ → Cấu hình → Xoá tài khoản | scope: component:tai-khoan | evidence: docs/BUILD-MOBILE.md:130 | last_verified: 2026-12-04 | bỏ khi: Apple bỏ yêu cầu | tầng: repo

**owner-proxy**

- [M-001] Giá ngoài Việt Nam: 5 USD/tháng, 39 USD/năm, đặt theo quốc gia trên store | scope: domain:billing | evidence: docs/decisions/0015-billing-trial-subscription.md:15 | last_verified: 2026-12-04 | bỏ khi: chủ dự án đổi giá | tầng: repo

**ui-expert**

- [M-001] Icon app = mẫu 1 (rồng con san hô nở từ trứng, nền xanh bạc hà), thay mẫu 2; màn chờ/hero/og dùng cùng nhân vật | scope: project | evidence: 9f2c5ee | last_verified: 2026-12-04 | bỏ khi: chủ dự án chọn icon khác | tầng: repo
- [M-002] Thú 3D phải giống ảnh AI ~95%; thú ráp khối cầu/chibi bằng code bị chê xấu | scope: component:pet3d | evidence: docs/decisions/0016-pet-mesh-from-ai-art.md:6 | last_verified: 2026-12-04 | bỏ khi: ADR 0016 bị thay | tầng: repo

### du-an-i — 4 mục

**architect**

- [M-001] Điều khiển agent từ xa = phương án A (worker spawn) + bốn tính chất của B: catalog action trên máy (server chỉ gửi action_id+params), token poll ≠ token spawn, arm-switch cục bộ | scope: component:workers | evidence: docs/decisions/0001-dieu-khien-agent-tu-xa.md:29 | last_verified: 2026-12-04 | bỏ khi: ADR 0001 bị thay | tầng: repo

**security-expert**

- [M-001] Server không bao giờ gửi exec/cwd/env/command string cho worker; file ARMED cục bộ web không tạo được | scope: component:workers | evidence: docs/decisions/0001-dieu-khien-agent-tu-xa.md:33 | last_verified: 2026-12-04 | bỏ khi: ADR 0001 bị thay | tầng: repo

**ui-expert**

- [M-001] IA cuối: GIỮ sidebar trái 232px skin Zentra, active = pill đen chữ trắng; top-nav ngang đã bị owner bác | scope: project | evidence: docs/app-map/10-design-spec.md:659 | last_verified: 2026-12-04 | bỏ khi: owner đổi IA | tầng: repo

**verifier**

- [M-001] Không kết luận repo GitHub 'không tồn tại' từ gh repo view/gh repo list (GraphQL 404, list chỉ repo sở hữu); tra REST với affiliation=collaborator | scope: project | evidence: a0e66e6 | last_verified: 2026-12-04 | bỏ khi: gh porcelain thấy được repo được share | tầng: user-ung-vien

### du-an-f — 11 mục

**architect**

- [M-001] Repo chỉ chứa dự án F; dự án M IOC đã tách sang repo/CSDL/Vercel riêng, không đưa tài liệu hay code dự án M vào đây | scope: project | evidence: c783be9 | last_verified: 2026-12-04 | bỏ khi: chủ dự án gộp dự án M IOC lại vào repo dự án F | tầng: repo

**coder**

- [M-001] Báo cáo Mẫu 02 đã duyệt/khóa thì điểm dự án F bị chốt: scorePeriodF chỉ chấm tỉnh 'submitted', muốn chấm lại phải mở/trả lại báo cáo | scope: domain:du-an-f-index | evidence: 89392f1 | last_verified: 2026-12-04 | bỏ khi: BA đổi luật chốt điểm ở 12-ba-spec AC dự án F | tầng: repo
- [M-002] Bản đồ Đội tàu lấy đúng hàng Tổng Bảng 2.1 tỉnh khai, KHÔNG cộng tàu chưa đăng ký (luật 04/10 đã rollback); tàu chưa ĐK chỉ hiện ở khối Bảng 3.2 | scope: domain:doi-tau | evidence: 395b5c1 | last_verified: 2026-12-04 | bỏ khi: chủ dự án chốt lại cách tính tổng đội tàu | tầng: repo
- [M-003] Số tàu kỳ đã duyệt = báo cáo đã duyệt; kỳ chưa chốt theo DataLake realtime, biến động = DataLake lúc xem − báo cáo gốc | scope: domain:doi-tau | evidence: 5505e89 | last_verified: 2026-12-04 | bỏ khi: ADR 0016 bị thay | tầng: repo
- [M-004] Trạng thái nhiệm vụ chốt tại ngày cuối kỳ, không theo ngày lưu | scope: domain:tasks | evidence: 356db3e | last_verified: 2026-12-04 | bỏ khi: ba-spec đổi mốc chốt nhiệm vụ | tầng: repo
- [M-005] Đổi mẫu Mẫu 02 thì không sửa m02.ts (v1): kỳ cũ đã nộp/khóa, đổi v1 là đổi bản in đã chốt | scope: component:m02 | evidence: docs/app-map/13-m02-v2-spec.md:60 | last_verified: 2026-12-04 | bỏ khi: kỳ dùng v1 được lưu trữ hẳn và gỡ v1 | tầng: repo

**db-expert**

- [M-001] Số đã chốt không tự sửa: kỳ approved/locked bị trigger chặn ghi; hồ sơ tỉnh khác kê vào kỳ đã chốt được cộng lũy kế từ kỳ SAU | scope: domain:m02 | evidence: docs/app-map/12-ba-spec.md:771 | last_verified: 2026-12-04 | bỏ khi: BA bỏ AC bất biến số đã chốt | tầng: repo
- [M-002] Khóa kỳ phải chặn ghi ở DB (RLS/trigger), không chỉ ẩn nút — audit 05/06 bắt lỗi reports.data ghi được sau khi duyệt | scope: domain:reports | evidence: docs/audit/2026-06-05-system-logic-audit.md:27 | last_verified: 2026-12-04 | bỏ khi: mô hình khóa kỳ đổi kiến trúc | tầng: repo

**frontend-dev**

- [M-001] Vai *_lead/viewer: ẩn hẳn nút ghi, không disable; quyền thật gác ở server (requireRole/RLS), nav chỉ là UX | scope: project | evidence: docs/app-map/11-design-spec.md:312 | last_verified: 2026-12-04 | bỏ khi: design-spec đổi quy tắc vai chỉ xem | tầng: repo

**ui-expert**

- [M-001] Vai *_lead và viewer CHỈ XEM: ẩn (không disable) mọi nút ghi | scope: project | evidence: docs/app-map/11-design-spec.md:312 | last_verified: 2026-12-04 | bỏ khi: design-spec đổi quy tắc vai chỉ xem | tầng: repo
- [M-002] Nền bản đồ dự án F giữ public/ban-do-vn.svg vẽ tay 34 tỉnh (BA chốt 09/09), không thay bằng bản dựng tự động | scope: component:ban-do | evidence: docs/decisions/0011-xa-risk-map.md:54 | last_verified: 2026-12-04 | bỏ khi: BA duyệt nền bản đồ mới | tầng: repo

### du-an-h — 16 mục

**architect**

- [M-001] dự án H là PWA cài được nhưng KHÔNG offline: SW không cache/không xử lý fetch, đăng nhập giữ phiên cookie @supabase/ssr — không chép token thiết bị/offline-first của dự án A | scope: project | evidence: docs/decisions/0001-pwa-khong-offline.md:1 | last_verified: 2026-12-04 | bỏ khi: chủ dự án đổi ADR 0001 (vd bật Web Push/offline) | tầng: repo

**coder**

- [M-001] Dữ liệu đối tượng VN lọc theo đa giác vùng biển VN, bỏ phía bắc (không giám sát) | scope: domain:doi-tuong | evidence: docs/app-map/06-van-hanh.md:145 | last_verified: 2026-12-04 | bỏ khi: chủ dự án mở rộng vùng giám sát | tầng: repo

**db-expert**

- [M-001] Mỗi migration áp lên Supabase thật cần chủ dự án duyệt riêng và ghi ngày + kết quả thử rollback vào 05-schema-db | scope: project | evidence: docs/app-map/05-schema-db.md:65 | last_verified: 2026-12-04 | bỏ khi: chủ dự án trao quyền áp tự động | tầng: repo

**devops**

- [M-001] Luồng máy thu: Vercel đẩy UDP sang VesselFinder + AISHub, GPU chỉ ghi kho; cổng nhận trên GPU chỉ là dự phòng (cách bật lại ở ADR 0007) | scope: component:may-thu | evidence: 07a3281 | last_verified: 2026-12-04 | bỏ khi: Vercel bị khoá lại hoặc chủ dự án chuyển sang GPU | tầng: repo
- [M-002] Thông báo sự cố nguồn đi qua hộp cảnh báo chung của dự án E (một dòng jsonl), không đẻ kênh thông báo riêng | scope: component:canh-bao-van-hanh | evidence: docs/app-map/03-kien-truc-du-lieu.md:131 | last_verified: 2026-12-04 | bỏ khi: đổi quy ước kênh bên dự án E | tầng: user-ung-vien

**owner-proxy**

- [M-001] Ràng buộc không bàn lại: phải đăng nhập mới xem; chủ đối tượng dùng khung điện thoại + dock dưới, quản trị đủ bề rộng; không đẩy Zalo/SMS cho chủ, mở app xem; cá dưới chà chỉ là ước phỏng đoán | scope: project | evidence: docs/app-map/08-flow-chu-cha.md:5 | last_verified: 2026-12-04 | bỏ khi: chủ dự án mở lại sổ đã chốt | tầng: repo
- [M-002] Cảnh báo cho chủ chỉ khi tàu neo/đánh bắt; tàu chạy qua không cần xử lý | scope: domain:canh-bao | evidence: 5af8988 | last_verified: 2026-12-04 | bỏ khi: chủ dự án đổi luật cảnh báo | tầng: repo

**ui-expert**

- [M-001] Không đoạn giải thích dài trong UI; trang đăng nhập không có đoạn giải thích, slogan đúng 'AI phân tích, dự báo rủi ro trên biển' | scope: project | evidence: eca97c5 | last_verified: 2026-12-04 | bỏ khi: chủ dự án đổi slogan/giọng UI | tầng: user-ung-vien
- [M-002] Chủ chà mở bản đồ: lớp gió + bão tắt mặc định; quản trị tắt gió sẵn, chủ tuyến vẫn bật gió | scope: component:ban-do | evidence: 2f86691 | last_verified: 2026-12-04 | bỏ khi: chủ dự án đổi mặc định lớp | tầng: repo
- [M-003] Không có trạng thái 'đã xem' cho cảnh báo — dòng chỉ 'đang mở' hoặc 'đã đóng' | scope: domain:canh-bao | evidence: docs/app-map/02-thuat-toan-phan-doan.md:674 | last_verified: 2026-12-04 | bỏ khi: chủ dự án yêu cầu lại 'đã xem' | tầng: repo
- [M-004] Logo chính thức dự án H (mắt sóng xanh cam, tàu + vệ tinh) đã chốt 09/11 — không vẽ lại/thay | scope: project | evidence: 636e042 | last_verified: 2026-12-04 | bỏ khi: brand đổi logo | tầng: repo
- [M-005] Bàn trực của quản trị là chính bản đồ '/', panel trái tab Cảnh báo — không tách menu trực riêng | scope: component:quan-tri | evidence: docs/app-map/08-flow-quan-tri.md:139 | last_verified: 2026-12-04 | bỏ khi: chủ dự án tách lại bàn trực | tầng: repo

**vendor-manager**

- [M-001] MarineTraffic: chỉ dùng trang bản đồ công khai, KHÔNG dùng API trả phí | scope: domain:nguon-ais | evidence: docs/app-map/06-van-hanh.md:78 | last_verified: 2026-12-04 | bỏ khi: chủ dự án duyệt mua API | tầng: repo
- [M-002] VesselFinder chạy Free không đăng nhập là chế độ thường; không cảnh báo 'rớt phiên Premium' | scope: domain:nguon-ais | evidence: 2344d0a | last_verified: 2026-12-04 | bỏ khi: mua lại gói Premium | tầng: repo
- [M-003] Global Fishing Watch đã gỡ khỏi thẻ chà (26/11); bảng 0049/lib/gfw.ts còn nhưng không hiện cho chủ | scope: component:the-cha | evidence: 7c0228a | last_verified: 2026-12-04 | bỏ khi: chủ dự án bật lại khối GFW | tầng: repo
- [M-004] ShipFinder (khoá Starter) rải hạn mức: mỗi 22,5 phút một lượt 'tàu quanh' cho cụm phao chà có chủ chờ lâu nhất | scope: domain:nguon-ais | evidence: 6f07e5a | last_verified: 2026-12-04 | bỏ khi: đổi gói ShipFinder | tầng: repo

### du-an-g — 6 mục

**architect**

- [M-001] Bốn cổng vào: app iOS, app Android, PWA du-an-g.du-an-i.love/app, portal quản trị; một tên miền, user-web build chung dự án Vercel admin-web ở /app/ | scope: project | evidence: docs/decisions/0003-user-web-song-song-ios.md:17 | last_verified: 2026-12-04 | bỏ khi: ADR 0003 bị thay | tầng: repo

**db-expert**

- [M-001] Chưa thêm points_adjust_limit/phone_verification_required và mã lỗi trần chỉnh điểm cho tới khi chủ dự án chốt câu hỏi 6 | scope: domain:iam | evidence: docs/07-iam-phan-quyen.md:501 | last_verified: 2026-12-04 | bỏ khi: câu hỏi 6 được chốt | tầng: repo

**mobile-dev**

- [M-001] Phần lớn thợ dùng Android: mọi tính năng phải chạy được ngoài app iOS (web/Android), không chỉ iOS | scope: project | evidence: docs/decisions/0003-user-web-song-song-ios.md:5 | last_verified: 2026-12-04 | bỏ khi: ADR 0003 bị thay | tầng: repo

**qa**

- [M-001] Bảng tài khoản test hiện công khai ở /gioi-thieu/dung-thu, mật khẩu điền lúc build từ biến TEST_PASSWORD trên Vercel — không ghi mật khẩu vào repo | scope: component:dung-thu | evidence: docs/hdsd/tai-khoan-test.md:23 | last_verified: 2026-12-04 | bỏ khi: gỡ tab Dùng thử | tầng: repo

**security-expert**

- [M-001] Không dùng OTP SMS (chủ dự án không muốn chi phí nhà cung cấp SMS); xác thực theo ADR 0004 | scope: domain:auth | evidence: docs/decisions/0004-xac-thuc-email-va-d-otp.md:66 | last_verified: 2026-12-04 | bỏ khi: chủ dự án duyệt nhà cung cấp SMS | tầng: repo

**ui-expert**

- [M-001] Một màn đăng nhập duy nhất /app/auth/login cho mọi vai (kể cả admin TP-Link, chủ NPP); admin-web không có form đăng nhập riêng | scope: domain:auth | evidence: docs/app-map/05-user-web.md:119 | last_verified: 2026-12-04 | bỏ khi: chủ dự án tách lại đăng nhập quản trị | tầng: repo

