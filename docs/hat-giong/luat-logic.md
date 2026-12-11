# Bộ nhớ logic của bạn — bản nháp chờ duyệt

Rút từ 12 repo (dự án A, dự án B, dự án C, dự án F, dự án G, dự án H, du-an-j, dự án J, dự án I, dự án I, dự án I; dự án D dự án D chỉ làm phản ví dụ).
Mỗi luật có dạng "khi gặp X thì làm Y, vì Z", lấy từ cách bạn đã làm ở ít nhất hai repo, kèm bằng chứng và điều kiện để bỏ. Chưa ghi vào đâu cả: bạn gạch dòng sai, sửa dòng lệch, tôi mới đưa vào kho nhớ.

## Loại hệ thống (7 luật)

- [M-001] Khi người dùng ở ngoài biển/hiện trường và mất sóng nhiều ngày thì offline là câu hỏi bắt buộc của MỌI thay đổi (đọc có nhánh bản đã lưu, mọi fetch có timeout); khi người dùng ở văn phòng, nhiều vai dùng chung máy hoặc dữ liệu chịu RLS thì cố ý KHÔNG cache gì, vì hỏng offline là hỏng an toàn còn cache dữ liệu RLS là lộ/kẹt bản cũ | scope: user | evidence: du-an-a CLAUDE.md "ẢNH HƯỞNG OFFLINE" + ADR 0004/0013; du-an-b CLAUDE.md Pre-flight; du-an-c ADR 0009; du-an-f ADR 0010; du-an-h ADR 0001 | last_verified: 2026-12-04 | bỏ khi: chủ dự án đổi mức offline cho một loại hệ
- [M-002] Khi một hệ phục vụ cả người văn phòng lẫn người hiện trường thì làm MỘT app với hai giao diện/menu theo vai, không hai app, vì cùng dữ liệu và cùng quyền | scope: user | evidence: du-an-c docs/app-map/05 "Menu theo vai trò" (FARM_NAV) + 18 "Biến thể bố cục"; du-an-b 02-architecture re-verified 2026-09-25t2 (trên tàu vs ở bờ) | last_verified: 2026-12-04 | bỏ khi: hai nhóm cần bundle/nền tảng khác hẳn (xem quan-tri M-001)
- [M-003] Khi dựng hệ mới từ khung của repo cũ thì chép có chọn lọc (hàm thuần, khung auth/RLS/design system) và ghi nguồn, KHÔNG fork, KHÔNG import chéo, hạ tầng riêng, vì fork kéo theo nợ và khái niệm nghiệp vụ của hệ cũ | scope: user | evidence: du-an-c ADR 0001 + docs/reference/du-an-f-reuse.md; du-an-h CLAUDE.md:3 + ADR 0009; du-an-b CLAUDE.md "Hạ tầng RIÊNG" | last_verified: 2026-12-04 | bỏ khi: hai hệ hợp nhất thành một sản phẩm
- [M-004] Khi cần app di động thật thì viết native (SwiftUI/Compose), không bọc web bằng Capacitor; từng làm vỏ Capacitor rồi bỏ ở ba repo vì chậm, giật, chết theo web, dữ liệu gắn origin | scope: user | evidence: du-an-a ADR 0019; du-an-j ADR 0004→0014; du-an-g commit f33809f→b110a36 ("capacitor ko ổn, viết native") | last_verified: 2026-12-04 | bỏ khi: một vỏ web đạt hiệu năng native trên máy yếu đã đo
- [M-005] Khi một hệ sinh thái chia nhiều repo/hệ thì ranh giới là hợp đồng có tài liệu (file JSON, shape có version, tiền tố bảng) và đổi schema phải sửa mọi consumer CÙNG COMMIT, vì một file có nhiều người đọc | scope: user | evidence: du-an-i CLAUDE.md "SYNC VỚI MASTER"; du-an-i CLAUDE.md "SYNC VỚI MASTER"; du-an-i contract-table-prefix.md; du-an-a docs/contracts/du-an-d-assets.contract.md | last_verified: 2026-12-04 | bỏ khi: các repo gộp về một
- [M-006] Khi một khối việc phục vụ đối tượng khác hẳn (vận hành nội bộ vs marketing công khai) thì tách repo/app riêng thay vì nhận diện theo Host/prefix trong một app, vì tách làm cả bộ máy rewrite thành thừa | scope: user | evidence: du-an-i README "Quan hệ với du-an-i" (tách 2026-07-31); du-an-g ADR 0003 (loại phương án trộn màn thợ vào web quản trị) | last_verified: 2026-12-04 | bỏ khi: hai khối dùng chung gần hết màn
- [M-007] Khi hệ nối với hệ ngoài (dự án D, vendor dữ liệu, cổng nhà nước) thì đi qua adapter/đặc tả trước, không hardcode vendor vào lõi, vì vendor đổi hoặc tắt (dự án B đã tắt hẳn tích hợp dự án D bằng một cờ) | scope: user | evidence: du-an-a CLAUDE.md Pre-flight "Data vendor"; du-an-b CLAUDE.md (dự án D_ON=false); du-an-c ADR 0023 | last_verified: 2026-12-04 | bỏ khi: không còn hệ ngoài

## Xác thực (11 luật)

- [M-001] Khi người dùng là người Việt ít rành công nghệ và không có giao dịch tiền thì lấy SĐT làm TÊN đăng nhập + mật khẩu, quy về email nội bộ, không SMS/OTP, vì họ quen SĐT hơn email và SMS tốn tiền/không bật được | scope: user | evidence: du-an-a ADR 0007; du-an-j ADR 0005; du-an-h docs/app-map/12 §2; du-an-c 16-auth-security "Tên đăng nhập" (src/lib/login-id.ts) | last_verified: 2026-12-04 | bỏ khi: hệ có rút tiền/thao tác tiền (xem M-002)
- [M-002] Khi hệ có tiền (rút tiền, điểm đổi quà, xuất dữ liệu) thì bắt buộc email THẬT đã xác nhận + OTP sinh trên máy cho thao tác nhạy cảm, một máy hoạt động mỗi tài khoản; từng bỏ OTP quy SĐT về email nội bộ rồi đổi lại ngay trong ngày | scope: user | evidence: du-an-g ADR 0004 + commit dbef0ce→ADR 0004; du-an-a 10 R6 (1 tài khoản = 1 máy cho khách) | last_verified: 2026-12-04 | bỏ khi: có kênh xác thực mạnh khác (SSO, VNeID)
- [M-003] Khi hệ là B2B/nội bộ/nhà nước thì tài khoản do cấp trên hoặc admin CẤP, không tự đăng ký; chỉ người dân/người tiêu dùng mới tự đăng ký (và khi cần thì có duyệt), vì quyền gắn với tổ chức (phản ví dụ crm: tự đăng ký với vai mặc định) | scope: user | evidence: du-an-c 16 "Tài khoản phân cấp + tự đăng ký"; du-an-f 05 "Tạo user"; du-an-h 12 §2; du-an-i src/lib/ops/auth.ts resolveMember (invite-only); du-an-a 10 §2 | last_verified: 2026-12-04 | bỏ khi: hệ mở cho đại chúng
- [M-004] Khi người dùng là đại chúng ít rành thì KHÔNG ép đổi mật khẩu lần đầu (chỉ nhắc, có lối "để sau") — 627/632 khách từng kẹt ở màn ép; khi là cán bộ/nội bộ được cấp mật khẩu tạm thì ÉP đổi, vì mật khẩu tạm do người khác biết | scope: user | evidence: du-an-a ADR 0007; du-an-h doc 12 re-verified 2026-11-10 (tắt nhắc); du-an-c src/lib/auth.ts:38-45; du-an-i src/middleware.ts must_change_password | last_verified: 2026-12-04 | bỏ khi: đo được tỉ lệ kẹt thấp
- [M-005] Khi mất mạng lúc kiểm phiên thì KHÔNG bao giờ đăng xuất người dùng (trả "chưa kết nối"/giữ phiên), vì bị đá ra lúc không có mạng là không vào lại được | scope: user | evidence: du-an-h doc 12 §2 (503); du-an-j commit 981dea2; du-an-a middleware.ts comment | last_verified: 2026-12-04 | bỏ khi: không
- [M-006] Khi hệ cho người dùng mất sóng nhiều ngày thì phiên theo MÁY không hết hạn cho khách (staff có hạn), không dùng refresh token xoay vòng; khi hệ chỉ dùng online thì phiên cookie SSR làm mới mỗi yêu cầu, vì xoay token song song đá người dùng ra giữa biển, còn hệ online không cần trả giá đó | scope: user | evidence: du-an-a 10 R8 + middleware.ts; du-an-b 16 §1; du-an-h ADR 0001 + doc 12 §2; du-an-j src/lib/supabase/middleware.ts | last_verified: 2026-12-04 | bỏ khi: nền tảng auth hết lỗi xoay song song
- [M-007] Khi tài khoản không có email thật thì quên mật khẩu = người hỗ trợ/cấp trên đặt lại, không tự phục vụ, vì không có kênh gửi mã | scope: user | evidence: du-an-a 10 §2 NV10; du-an-j ADR 0005; du-an-c 16 "tài khoản không email thì cấp trên đặt lại" | last_verified: 2026-12-04 | bỏ khi: có SMS/email thật
- [M-008] Khi chưa có SMTP riêng thì không bật xác nhận email (tự xác nhận, vào thẳng), vì thư không tới làm kẹt đăng ký | scope: user | evidence: du-an-g ADR 0004 (bài học); du-an-j commit a56e857; du-an-c ADR 0030 mục 6 (SMTP của Cục) | last_verified: 2026-12-04 | bỏ khi: SMTP riêng đã chạy
- [M-009] Khi máy/worker/nguồn ngoài cần ghi dữ liệu thì xác thực bằng token riêng, DB chỉ giữ băm, không cầm service-role, vì service-role bỏ qua mọi RLS | scope: user | evidence: du-an-i CLAUDE.md "KHÔNG ĐƯỢC" (OPS_WORKER_TOKEN); du-an-h ADR 0003, 0007 | last_verified: 2026-12-04 | bỏ khi: không
- [M-010] Khi hệ nội bộ/nhà nước/giám sát thì khách chưa đăng nhập chỉ thấy trang đăng nhập (+ tra cứu công khai nếu luật đòi), vì "không có acc thì không xem được" | scope: user | evidence: du-an-h 06-van-hanh.md:12; du-an-f src/middleware.ts matcher; du-an-i PUBLIC_PATHS; du-an-c ADR 0003 mục 4 | last_verified: 2026-12-04 | bỏ khi: hệ có phần công khai đại chúng
- [M-011] Khi thu hồi quyền (xoá, đặt lại, đổi vai, khoá) thì thu hồi luôn phiên/chuỗi đang sống, vì tài khoản bị khoá vẫn giữ phiên cũ | scope: user | evidence: du-an-a 10 R9; du-an-f ADR 0010 (thu hồi = vô hiệu hoá user) | last_verified: 2026-12-04 | bỏ khi: không

## Phân quyền (11 luật)

- [M-001] Khi phân quyền thì kiểm ở SERVER (RLS/RPC/route); UI chỉ ẩn/hiện, vì "ẩn nút không phải phân quyền" | scope: user | evidence: du-an-g CLAUDE.md quy tắc 9; du-an-c CLAUDE.md quy ước 2–3; du-an-f 05 Invariants 1; du-an-i CLAUDE.md "BẮT BUỘC" | last_verified: 2026-12-04 | bỏ khi: không
- [M-002] Khi hệ có nhiều vai thì giữ ma trận ba lớp nhất quán: nav (một file) → gác ở page → RLS là chốt cuối, vì thiếu một lớp là lọt | scope: user | evidence: du-an-c 05 "Nguyên tắc"; du-an-f 05 §2 "Ma trận 3 lớp"; du-an-i 05-permissions §ma trận (guardModule) | last_verified: 2026-12-04 | bỏ khi: không
- [M-003] Khi thiết kế vai thì dùng tập vai CỐ ĐỊNH nhỏ (+ ma trận quyền nếu cần), không vai tuỳ chỉnh, vì vai tuỳ chỉnh bùng nổ và dễ tự leo thang (phản ví dụ crm: mỗi phòng một vai viết tay) | scope: user | evidence: du-an-g ADR 0001; du-an-c 05 (7 vai); du-an-i contracts.ts:27 | last_verified: 2026-12-04 | bỏ khi: số tổ chức khách tự cấu hình vai là yêu cầu bán hàng
- [M-004] Khi cần một năng lực đặc biệt (nhập hộ, hỗ trợ kỹ thuật, đặt lại mật khẩu) thì gắn CỜ trên tài khoản, không thêm vai, mặc định tắt và mọi thao tác ghi vết, vì thêm vai làm nổ ma trận | scope: user | evidence: du-an-f 05 "Cờ NHẬP HỘ" (0065 can_edit_all, by_proxy); du-an-a ADR 0008 §4 + 10 §2 (cờ hỗ trợ kỹ thuật) | last_verified: 2026-12-04 | bỏ khi: cờ dùng cho >1/3 tài khoản
- [M-005] Khi phân việc admin thì admin là vai KỸ THUẬT/CÀI ĐẶT, không xử lý nghiệp vụ (sửa báo cáo, xử lý cảnh báo của chủ); cả hai hệ từng cho admin làm nghiệp vụ rồi đổi | scope: user | evidence: du-an-f 05 (0065); du-an-h ADR 0002 | last_verified: 2026-12-04 | bỏ khi: hệ quá nhỏ chỉ một người
- [M-006] Khi có duyệt thì người làm không tự duyệt việc của mình, chặn ở DB (trigger/RPC) không chỉ UI | scope: user | evidence: du-an-g ADR 0002 (self_approval_forbidden); du-an-f CLAUDE.md "Vòng đời" + 05 Invariant 3 | last_verified: 2026-12-04 | bỏ khi: không
- [M-007] Khi một vai cần đọc rộng hơn RLS cho phép thì thêm RPC chỉ-đọc SECURITY DEFINER tự kiểm quyền, KHÔNG nới RLS và không cầm service-role, vì nới RLS mở cho mọi truy vấn | scope: user | evidence: du-an-c ADR 0037; du-an-i ADR 0006 (ops_overview, dùng lại RPC admin_*); du-an-j commit 51b9f1b | last_verified: 2026-12-04 | bỏ khi: không
- [M-008] Khi phạm vi theo đơn vị/địa bàn/gia đình thì enforce ở RLS và trả lỗi KHÔNG lộ sự tồn tại (404, không báo SĐT có hay không) | scope: user | evidence: du-an-b 14 §0, §2 (404); du-an-g ADR 0004 §1 (RPC không lộ SĐT tồn tại); du-an-j ADR 0002 | last_verified: 2026-12-04 | bỏ khi: không
- [M-009] Khi dùng service-role thì giữ danh sách ngoại lệ ĐÓNG có tài liệu và service-role không bao giờ là nơi QUYẾT quyền (DB quyết bằng phiên người làm, service-role chỉ làm phần sau) — trừ hệ phiên theo máy mà auth.uid() luôn NULL, khi đó mỗi route phải có cổng danh tính + test canh mọi route | scope: user | evidence: du-an-c ADR 0003, 0007; du-an-h CLAUDE.md "Luật riêng"; du-an-j CLAUDE.md NEVER; du-an-a ADR 0013 Context; du-an-b CLAUDE.md Tech stack (api-route-gates.test.ts) | last_verified: 2026-12-04 | bỏ khi: hệ phiên theo máy chuyển sang JWT có uid
- [M-010] Khi có hành động nguy hiểm (chạy/dừng tiến trình, đổi cấu hình, tiền, credential) thì khoá riêng cho vai hẹp/xác thực thêm, không gộp vào quyền "vào module" | scope: user | evidence: du-an-i 05-permissions ~112–136; du-an-g ADR 0004 §2 (Smart OTP) | last_verified: 2026-12-04 | bỏ khi: không
- [M-011] Khi tạo tài khoản mặc định thì vai thấp nhất, không bao giờ tin vai từ client/user_metadata | scope: user | evidence: du-an-c 05 Nguyên tắc 1–2; du-an-g ADR 0001 (vai tự khai không còn cấp quyền); du-an-a 10 R3c | last_verified: 2026-12-04 | bỏ khi: không

## Trang quản trị (7 luật)

- [M-001] Khi hệ là một web app thì trang quản trị nằm CÙNG app/deploy/DB ở route riêng (/quan-tri, /admin), giao diện độc lập; chỉ tách app quản trị riêng khi người dùng cuối dùng app native/nhiều cổng và màn quản trị khác đối tượng, nặng bundle | scope: user | evidence: du-an-a CLAUDE.md trục 1; du-an-b git ls-files src/app/quan-tri; du-an-c 12-admin-catalogs §2; du-an-f 01; du-an-h doc 12 §3; du-an-g ADR 0003 (Option B bị loại) | last_verified: 2026-12-04 | bỏ khi: quản trị cần hạ tầng/bảo mật riêng
- [M-002] Khi quản trị thao tác (cấp/khoá tài khoản, đổi vai, xem thay vị trí, đổi cấu hình) thì MỌI thao tác ghi nhật ký quản trị | scope: user | evidence: du-an-a ADR 0008 §5; du-an-b 14 §0; du-an-h 05-schema-db.md:42; du-an-g ADR 0001 iam_audit_log; du-an-i ops_agent_events | last_verified: 2026-12-04 | bỏ khi: không
- [M-003] Khi cần ngưng một tài khoản thì KHOÁ có lý do (có hạn), không xoá | scope: user | evidence: du-an-c 16 "Gói F1"; du-an-g ADR 0001 + docs/app-map/02-admin-web.md:75 | last_verified: 2026-12-04 | bỏ khi: luật bắt xoá dữ liệu cá nhân
- [M-004] Khi một tham số vận hành hay đổi (KPI, model AI/giá, cờ tính năng, khoá dữ liệu, mở gói) thì đặt ở trang cấu hình quản trị, không sửa code, vì đổi cấu hình không đáng một lần deploy | scope: user | evidence: du-an-c /admin/kpi; du-an-f ADR 0008; du-an-b 16 §0 (premium_all); du-an-a CLAUDE.md SDF2 (khoá ở /quan-tri) | last_verified: 2026-12-04 | bỏ khi: tham số cần review code
- [M-005] Khi xác định phạm vi quản trị thì quản trị KHÔNG làm việc thuộc hệ khác (sổ tiền/khách là của dự án D; app lõi chỉ xem số tổng), vì ranh giới hai hệ | scope: user | evidence: du-an-a 10 §0; du-an-i ADR 0006 | last_verified: 2026-12-04 | bỏ khi: hệ kia bị gộp vào
- [M-006] Khi quản trị bị chê rối thì cắt theo flow "thấy việc → xem bằng chứng → đóng việc", quản trị chỉ cài đặt, việc của chủ trả về chủ | scope: user | evidence: du-an-h docs/app-map/13-toi-gian-admin.md + ADR 0002; du-an-f 05 (admin chỉ kỹ thuật) | last_verified: 2026-12-04 | bỏ khi: không
- [M-007] Khi chạy thử tính năng mới thì chỉ admin/tài khoản support thấy trước | scope: user | evidence: du-an-f ADR 0019 (requireTech); du-an-b 16 §0 (cờ tính năng ở cài đặt) | last_verified: 2026-12-04 | bỏ khi: có hệ cờ phân đoạn người dùng

## Mật độ thông tin trên giao diện (4 luật)

- [M-001] Khi đặt nhãn nút/tab/chip/bộ lọc thì 1–2 chữ, bỏ subtitle mô tả đầu trang, dòng đếm, toast thừa, câu chào thừa, vì chủ dự án đã chê và bắt bỏ nhiều lần | scope: user | evidence: du-an-a CLAUDE.md quy tắc 8 (≤2 chữ, labels.ts); du-an-h doc 13 Flow 1–3 (lọc ≤4 nút, 1–2 chữ, bỏ đếm/toast); du-an-c (bỏ subtitle 21/10, bỏ "Bạn được cấp tài khoản cho" D-27) | last_verified: 2026-12-04 | bỏ khi: người dùng thử thật không hiểu nhãn
- [M-002] Khi một con số/chỉ số/việc xuất hiện thì chỉ ở MỘT chỗ với MỘT định nghĩa, vì nhiều nơi làm lệch và rối | scope: user | evidence: du-an-h doc 13 ("một con số ở một chỗ"); du-an-f 01 re-verified 2026-09-17 (mở kỳ gom một chỗ) | last_verified: 2026-12-04 | bỏ khi: không
- [M-003] Khi hệ cho cán bộ văn phòng thì desktop-first, bảng dày, sidebar; khi cho người hiện trường thì mobile-first thoáng; hệ có cả hai thì hai bố cục theo vai/khổ màn | scope: user | evidence: du-an-c 18 "Biến thể bố cục"; du-an-f 01 "Layout & nav"; du-an-i CLAUDE.md ("chuẩn công cụ dữ liệu"); du-an-a, du-an-h (mobile-first) | last_verified: 2026-12-04 | bỏ khi: không
- [M-004] Khi màn bị chê "rối" thì gộp chức năng song song và gỡ tính năng không dùng thay vì sắp lại, vì chủ chọn bớt chứ không chọn xếp | scope: user | evidence: du-an-a ADR 0014 (gộp hai cửa hàng) + CLAUDE.md bảng trục (xoá sổ lãi lỗ 2026-07-27); du-an-h doc 13; du-an-b CLAUDE.md (gỡ thuyền viên, tắt cửa hàng) | last_verified: 2026-12-04 | bỏ khi: không

## Cây điều hướng (4 luật)

- [M-001] Khi app cho người dùng cuối trên điện thoại thì dock/tab đáy 4–6 ô theo ĐỐI TƯỢNG người dùng nghĩ tới (tàu, chà, cảnh báo, tôi), không theo lời hứa/module; từng làm 1 route/trục rồi đổi, route cũ thành redirect | scope: user | evidence: du-an-a CLAUDE.md "Lời hứa ≠ route" (dock 2026-10-19); du-an-h doc 12 (Chà · Cảnh báo · Cá · Tôi); du-an-g 01-ios-app.md:30 (5 tab + Quét); du-an-j BottomTabs | last_verified: 2026-12-04 | bỏ khi: số đối tượng > 6
- [M-002] Khi hệ văn phòng/quản trị thì sidebar nhóm (drawer trên điện thoại), nav khai ở MỘT file và lọc theo vai | scope: user | evidence: du-an-c src/lib/nav.ts; du-an-f NAV_GROUPS (01); du-an-i OpsLayout.astro NAV | last_verified: 2026-12-04 | bỏ khi: không
- [M-003] Khi thêm mục nav thì mỗi mục trả lời đúng một câu hỏi/mục tiêu và mỗi route sáng đúng một mục, nhóm theo mục tiêu công việc | scope: user | evidence: du-an-c src/lib/nav.ts (goal mỗi mục); du-an-f 01 re-verified 2026-09-11 | last_verified: 2026-12-04 | bỏ khi: không
- [M-004] Khi dock có trợ lý/hành động chính (quét, giọng nói) thì để nút nổi/nút giữa, không chiếm một ô đối tượng | scope: user | evidence: du-an-a CLAUDE.md (trợ lý nổi icon nổi); du-an-g 01-ios-app.md:30 (nút Quét giữa) | last_verified: 2026-12-04 | bỏ khi: không

## Thẩm mỹ (6 luật)

- [M-001] Khi đặt cỡ chữ cho app người dùng (kể cả người ít rành, ngoài trời) thì thang nhỏ gọn kiểu Google Maps/Material 3 (thân 14–15, tiêu đề 16–17, đậm 500 không 700) và giữ vùng chạm ≥44–48 bằng vùng chạm vô hình; từng đặt sàn chữ 18px/nút 56px "cho dân biển" rồi XOÁ vì "phóng to lên thô kệch" | scope: user | evidence: du-an-a CLAUDE.md NEVER + 03 re-verified 2026-10-29b; du-an-b CLAUDE.md quy tắc 8 (touch-expand); du-an-c 18 Token (thân 14) | last_verified: 2026-12-04 | bỏ khi: chủ dự án đổi ý
- [M-002] Khi tạo giao diện thì tự viết design system/primitive dùng chung, không UI kit ngoài, và trang không tự viết lại primitive | scope: user | evidence: du-an-c src/components/ui.tsx; du-an-f ADR 0007; du-an-g CLAUDE.md Tech stack; du-an-i 10-design-spec (.ops-*); du-an-a quy tắc 1 (BottomSheet, QtyStepper) | last_verified: 2026-12-04 | bỏ khi: dự án đã chốt UI kit trong STACK
- [M-003] Khi giao diện bị chê "không đồng bộ/rối" thì sửa ở hệ thống (token, primitive, layer CSS) chứ không sửa lẻ từng trang | scope: user | evidence: du-an-f ADR 0007; du-an-i 10-design-spec (2026-08-28d: CSS trang unlayered đè hệ thống) | last_verified: 2026-12-04 | bỏ khi: không
- [M-004] Khi dùng màu thì chỉ qua token (hook chặn hex rời), kiểm tương phản ≥4.5:1 bằng test, và màu luôn đi kèm icon + chữ | scope: user | evidence: du-an-a CLAUDE.md quy tắc 8; du-an-b quy tắc 8; du-an-j contrast.test.ts; du-an-h doc 12 §4; du-an-g CLAUDE.md quy tắc 4 | last_verified: 2026-12-04 | bỏ khi: không
- [M-005] Khi trang trí bằng ký hiệu (emoji cờ, số ①②③, dữ liệu "mẫu") thì bỏ, thay bằng chip dữ liệu/chữ thật | scope: user | evidence: du-an-b commit 0237012b (bỏ emoji cờ); du-an-f ADR 0007 (①②③ → chip); du-an-g commit 3d42519 (bỏ dữ liệu mẫu) | last_verified: 2026-12-04 | bỏ khi: không
- [M-006] Không dùng font Be Vietnam Pro ở bất kỳ dự án nào của user, vì user thấy font này quá xấu (nói thẳng, áp cho mọi dự án) | scope: user | evidence: lời user trong phiên 2026-12-04 | last_verified: 2026-12-04 | bỏ khi: user đổi ý

## Trải nghiệm (5 luật)

- [M-001] Khi thiết kế luồng thì việc chính ≤2 chạm, bỏ bước xác nhận thừa; chỉ thao tác mất tiền/mất dữ liệu giữ đúng 1 bước xác nhận, việc nhẹ dùng thao tác lạc quan + hoàn tác | scope: user | evidence: du-an-g 05-user-web.md:9; du-an-h doc 13 (bỏ bước xác nhận thừa); du-an-j commit 981dea2 (tick lạc quan + hoàn tác) | last_verified: 2026-12-04 | bỏ khi: không
- [M-002] Khi báo lỗi/hỏi xác nhận thì lỗi dưới ô + thông báo góc, hộp xác nhận tự dựng — không bong bóng trình duyệt, không window.confirm | scope: user | evidence: du-an-c ADR 0029; du-an-h doc 12 §3 | last_verified: 2026-12-04 | bỏ khi: không
- [M-003] Khi hệ có hơn một ngôn ngữ thì mọi chuỗi qua hàm dịch (không chữ cứng trong view), có test bảng dịch, và lựa chọn tay của người dùng thắng ngôn ngữ máy | scope: user | evidence: du-an-b CLAUDE.md "Ba lớp"; du-an-g CLAUDE.md quy tắc 8; du-an-i CLAUDE.md quy tắc 3–4; du-an-h ADR 0013 | last_verified: 2026-12-04 | bỏ khi: hệ một ngôn ngữ
- [M-004] Khi hiển thị dữ liệu dự báo/giám sát thì không hứa độ chính xác nguồn không đảm bảo, ghi rõ "tham khảo" và mốc thời gian dữ liệu cũ | scope: user | evidence: du-an-a CLAUDE.md NEVER; du-an-h CLAUDE.md (không hứa chống đâm va) + doc 14 ("tin tàu cũ từ HH:MM"); du-an-b ADR 0009 (nhãn tham khảo) | last_verified: 2026-12-04 | bỏ khi: không
- [M-005] Khi một tính năng có thể nói sai bằng giọng chắc chắn (luật nước khác, dữ liệu không có người chịu trách nhiệm) hoặc chủ không dùng thì tắt/gỡ, không để "cho đủ" | scope: user | evidence: du-an-b CLAUDE.md "Vì sao tắt"; du-an-a CLAUDE.md bảng trục (gỡ 2026-07-27) | last_verified: 2026-12-04 | bỏ khi: có người chịu trách nhiệm dữ liệu đó

## Dữ liệu (8 luật)

- [M-001] Khi người dùng mất sóng thì offline phủ ĐÚNG phần việc ngoài hiện trường (đọc từ bản lưu; ghi online-only hoặc outbox), phần còn lại chỉ cần không treo; khi hệ văn phòng thì SW không cache dữ liệu | scope: user | evidence: du-an-a ADR 0004, 0013; du-an-c ADR 0009; du-an-f ADR 0010; du-an-h ADR 0001 | last_verified: 2026-12-04 | bỏ khi: đổi bối cảnh dùng
- [M-002] Khi gửi lại/đồng bộ/chạy lại thì phải idempotent (khoá client_key hoặc khoá chính gộp), vì gửi lại sinh trùng hoặc lần chạy sau đè lần trước | scope: user | evidence: du-an-c ADR 0009 (client_key); du-an-h ADR 0003; du-an-i commit bd627e8 | last_verified: 2026-12-04 | bỏ khi: không
- [M-003] Khi ghi lỗi thì không nuốt lỗi và không fallback sang kho khác (đọc được fallback, ghi thì không), vì nuốt lỗi là mất sổ của người dùng và ghi fallback tách dữ liệu | scope: user | evidence: du-an-a CLAUDE.md quy tắc 4 (án lệ saveUserJson); du-an-i CLAUDE.md quy tắc 5 | last_verified: 2026-12-04 | bỏ khi: không
- [M-004] Khi migration chạm DB thật thì AI viết file, không tự apply; chủ dự án duyệt từng lần | scope: user | evidence: du-an-a CLAUDE.md 🔴; du-an-b CLAUDE.md 🔴; du-an-c ADR 0035; du-an-g Risk tiers; du-an-j hp_0008; du-an-i CLAUDE.md Memory | last_verified: 2026-12-04 | bỏ khi: chủ dự án cho phép riêng (xem mâu thuẫn du-an-f)
- [M-005] Khi đổi tên sản phẩm thì GIỮ tiền tố khoá lưu trên máy/infra cũ, vì sao lưu/dọn kho quét theo tiền tố, đổi là đẩy dữ liệu người dùng ra ngoài | scope: user | evidence: du-an-a ADR 0001; du-an-b CLAUDE.md đầu file | last_verified: 2026-12-04 | bỏ khi: có migration khoá máy đã thử
- [M-006] Khi dữ liệu tĩnh lớn cần phát cho người dùng thì để trong repo/deploy (CDN của nền tảng, nén sẵn), không Blob/CDN tính tiền riêng; chật thì đổi ĐỊNH DẠNG lưu trước, một lớp một file, trần dung lượng có hook | scope: user | evidence: du-an-a CLAUDE.md "CHỐNG PHÌNH"; du-an-b CLAUDE.md "Gói bản đồ theo nước" | last_verified: 2026-12-04 | bỏ khi: băng thông nền tảng tính tiền
- [M-007] Khi người dùng tải gói dữ liệu ngoại tuyến thì không tự xoá dữ liệu đã tải (khi đổi vùng, khi 401/403), vì người dùng mất sóng không tải lại được | scope: user | evidence: du-an-b CLAUDE.md ("không tự xoá gói khi đổi nước"); du-an-a ADR 0002 (SW trả bản trong kho khi 401/403) | last_verified: 2026-12-04 | bỏ khi: không
- [M-008] Khi có audit thì ghi ở server (RPC/trigger), dữ liệu đã duyệt khoá bất biến bằng trigger | scope: user | evidence: du-an-c ADR 0003 mục 1; du-an-f (trg_report_data_immutable) | last_verified: 2026-12-04 | bỏ khi: không

## Triển khai (6 luật)

- [M-001] Khi bắt đầu hệ thì chạy Vercel; khi hệ thành production của cơ quan/doanh nghiệp hoặc vướng giới hạn gói (billing, cron, cold start) thì chuyển máy chủ riêng (Docker/VPS/IIS), Vercel giữ cho dev/demo/rollback | scope: user | evidence: du-an-c ADR 0030; du-an-i ADR 0004; du-an-f deploy.yml (IIS self-hosted); du-an-a ADR 0006 (Hobby chặn cron) | last_verified: 2026-12-04 | bỏ khi: không
- [M-002] Khi push main = deploy thì phải có cổng test/build trước và công tắc tắt tự deploy (phản ví dụ crm: không gate) | scope: user | evidence: du-an-c ADR 0034 (AMS_AUTO_DEPLOY); du-an-i ADR 0004 (test gate → build → rsync) | last_verified: 2026-12-04 | bỏ khi: không
- [M-003] Khi phát bản mới thì báo "có phiên bản mới" bằng mã bản, KHÔNG tự tải lại trang | scope: user | evidence: du-an-f ADR 0015; du-an-h doc 12 §1; du-an-a 02 (/api/version) | last_verified: 2026-12-04 | bỏ khi: không
- [M-004] Khi chọn vùng chạy hàm thì đặt cùng vùng với DB | scope: user | evidence: du-an-h ADR 0004; du-an-c ADR 0020 | last_verified: 2026-12-04 | bỏ khi: DB đa vùng
- [M-005] Khi ≥2 phiên AI cùng làm trên một repo thì mỗi phiên một worktree hoặc commit bằng pathspec, không git add -A | scope: user | evidence: du-an-c CLAUDE.md mục ai-simple; du-an-h CLAUDE.md | last_verified: 2026-12-04 | bỏ khi: chỉ một phiên
- [M-006] Khi lệnh chạm dữ liệu/DB thật thì mặc định dry-run, --apply cần phép riêng | scope: user | evidence: du-an-c CLAUDE.md "Go-live"; du-an-i README "An toàn" (OPS_ALLOW_LIVE_PUBLISH=false, chỉ ghi outbox) | last_verified: 2026-12-04 | bỏ khi: không

## Thông báo (3 luật)

- [M-001] Khi báo sự cố vận hành cho chủ/đội kỹ thuật thì vào nhóm chat (Telegram/Zalo), chỉ nhắn khi trạng thái ĐỔI, và "không đọc được ≠ đã ổn" | scope: user | evidence: du-an-i runbook-workers.md 55–60; du-an-h 02-thuat-toan-phan-doan.md:157 | last_verified: 2026-12-04 | bỏ khi: có công cụ giám sát chuyên dụng
- [M-002] Khi báo cho khách/người dùng thì không SMS/Zalo; hiển thị trong app (hộp thư/chuông) + push/local notification native khi cần nhắc | scope: user | evidence: du-an-h 01-ke-hoach.md:63 (bỏ Zalo/SMS); du-an-g ADR 0004 (không SMS) + 04-edge-functions.md:14; du-an-j ADR 0004 (local notifications); du-an-c ADR 0012, 0024 | last_verified: 2026-12-04 | bỏ khi: người dùng không mở app (cảnh báo an toàn khẩn)
- [M-003] Khi gửi push thì tôn trọng tuỳ chọn người dùng và theo ngưỡng/điều kiện, không gửi đại trà | scope: user | evidence: du-an-g 04-edge-functions.md:14; du-an-b app-map 28 (theo ngưỡng gió/sóng); du-an-c ADR 0024 (≤4/ngày, không đêm) | last_verified: 2026-12-04 | bỏ khi: không

## Phần chưa thành luật

Thấy ở một repo, hoặc hai repo làm ngược nhau. Bạn nói "ở đâu cũng vậy" hoặc chốt bên nào thì tôi đưa lên thành luật.

### Cây điều hướng

#### Ứng viên một repo
- du-an-b: hai khung theo vai máy "trên tàu" vs "ở bờ".
- du-an-a: dock 4–6 ô thay đổi theo vai.

#### Mâu thuẫn cần chủ dự án chốt
- (không có)

### Dữ liệu

#### Ứng viên một repo
- du-an-c: không xoá cứng từ UI, xoá mềm bắt buộc lý do, thùng rác, lưu ≥36 tháng (ADR 0006). (crm cũng xoá mềm nhưng là phản ví dụ, không tính.)
- du-an-c: expand→contract, apply DB trước deploy app sau, file lock migration.
- du-an-a: mã hoá dữ liệu phát ra (SDF1/SDF2) — du-an-b không làm.
- du-an-f: mẫu biểu trong code + giá trị jsonb thay chỉ tiêu trong DB.
- du-an-j: nội dung đổi từ server chỉ dữ liệu, cache đĩa → bản đóng gói.

#### Mâu thuẫn cần chủ dự án chốt
- du-an-f cho AI tự apply migration cộng-thêm lên DB thật; mọi repo khác cấm. Ngoại lệ có chủ ý hay cần thu về?
- Nguồn dữ liệu: du-an-a chặn nguồn phi-thương-mại ở lớp bán; du-an-b "cào tất cả", chỉ loại nguồn trả phí (ADR 0008). Luật cho hệ mới theo bên nào?

### Loại hệ thống

#### Ứng viên một repo
- du-an-b: tính năng phụ thuộc luật/dữ liệu từng nước (chợ, tuân thủ) TẮT bằng cờ theo nước; bật = tuyên bố có dữ liệu+luật nước đó (CLAUDE.md "Vì sao tắt").
- du-an-i: agent nền không tự đăng, chỉ sinh plan; đăng là việc agent khác.
- Phản ví dụ crm-du-an-d-40: một app ôm 86 trang/33 edge fn không ranh giới cổng — đừng làm thế.

#### Mâu thuẫn cần chủ dự án chốt
- (không có)

### Mật độ thông tin trên giao diện

#### Ứng viên một repo
- du-an-c: một nút primary mỗi màn.
- du-an-h: không ghi tên nguồn dữ liệu trong chữ khách thấy.
- du-an-j: không ghi "miễn phí" trong copy.

#### Mâu thuẫn cần chủ dự án chốt
- (không có)

### Phân quyền

#### Ứng viên một repo
- du-an-a: ba trục độc lập VAI nhân sự · LOẠI tài khoản · HẠNG gói, không trục nào suy ra trục khác.
- du-an-b: trục NƯỚC = cờ tính năng ở một file.
- du-an-g: lỗi nghiệp vụ trả MÃ ổn định, client phân nhánh theo mã.
- du-an-i: nợ ghi rõ — vai viewer chưa ép chỉ-đọc.

#### Mâu thuẫn cần chủ dự án chốt
- du-an-f gác vài tính năng/tài khoản support theo EMAIL cố định trong mã (auth.ts isSupport) — ngược M-004 (cờ trên tài khoản). Giữ hay chuyển thành cờ?

### Trang quản trị

#### Ứng viên một repo
- du-an-g: một địa chỉ cho mọi vai, tự chuyển quản trị/app theo vai + thiết bị.
- du-an-h: bản đồ quản trị phủ màn, menu là ngăn trượt kiểu Google Maps.
- du-an-c: cán bộ mọi cấp quản lý tài khoản cấp dưới trong địa bàn (/accounts).
- du-an-j: không có quản trị; "khu ba mẹ" sau PIN là quản trị gia đình.

#### Mâu thuẫn cần chủ dự án chốt
- du-an-h chọn trang quản trị Server Component tách nhau thay "một trang client nhiều tab như dự án A" (doc 12 §3); du-an-a vẫn nhiều tab. Chốt một kiểu cho hệ mới?

### Thẩm mỹ

#### Ứng viên một repo
- du-an-c: Roboto tự host, văn bản hành chính Times New Roman, nền giấy ấm, thẻ không bóng, bo ≤6px.
- du-an-i: Inter + Playfair Display, dark mode bằng class.
- du-an-g: màu theo logo hãng + Liquid Glass.
- du-an-h: không chép giao diện dự án A (font riêng, không giọng "người dùng").

#### Mâu thuẫn cần chủ dự án chốt
- Dark mode: du-an-g bắt buộc (CLAUDE.md quy tắc 4), du-an-i có; du-an-a/du-an-b/du-an-c/du-an-f "không thấy". Bắt buộc cho mọi hệ hay chỉ hệ nào?

### Thông báo

#### Ứng viên một repo
- du-an-c: lỗi form không đẩy lên chuông; chuông chỉ việc nghiệp vụ.
- du-an-a: khuyến mãi dẫn sang Zalo công ty; giọng đọc cảnh báo một cửa TTS.

#### Mâu thuẫn cần chủ dự án chốt
- (không có)

### Trải nghiệm

#### Ứng viên một repo
- du-an-f: bộ lọc tự áp dụng, bỏ nút "Xem". (du-an-c: tìm khi Enter — khác loại, không mâu thuẫn.)
- du-an-a: vai người dùng TỰ CHỌN, hỏi lại vai máy chủ mỗi lần mở app.
- du-an-j: cho làm việc đầu tiên trước khi đặt PIN ("nới một chỗ, siết một chỗ").
- du-an-j: chat-first một luồng kiểu Claude + chip gợi ý.

#### Mâu thuẫn cần chủ dự án chốt
- (không có)

### Triển khai

#### Ứng viên một repo
- du-an-h: bỏ qua build cho commit không đụng app; máy GPU đồng bộ mã bằng script.
- du-an-i: sự cố → đọc runbook TRƯỚC khi sửa code.
- du-an-j: logic thuần port sang native khoá bằng cùng bộ fixture.
- du-an-g: mỗi đổi RPC/bảng kiểm cả ba client.

#### Mâu thuẫn cần chủ dự án chốt
- (không có)

### Video và tài liệu

#### Ứng viên một repo
- du-an-c: hướng dẫn sử dụng trong app, ma trận phân quyền SINH từ nav.ts (ADR 0031).
- Video hướng dẫn: không thẻ nào có.

#### Mâu thuẫn cần chủ dự án chốt
- (không có)

### Xác thực

#### Ứng viên một repo
- du-an-i: thiếu env/secret = lỗi triển khai, fail-closed; dev fallback bị chặn khi PROD (từng fail-open bị khai thác thật). (du-an-i có mật khẩu dự phòng cứng — phản hướng.)
- du-an-c: ép đổi mật khẩu phải kiểm ở mọi Server Action ghi, không chỉ middleware.
- du-an-c: khoá tạm ≥5 lần sai/15 phút + captcha.
- du-an-b: ghép máy trên tàu bằng mã 6 số/QR, chủ bấm cho phép.
- du-an-g: một màn đăng nhập chung cho mọi cổng, tự chuyển theo vai + thiết bị.
- du-an-j: trẻ không có tài khoản, chạy trong phiên ba mẹ + PIN.

#### Mâu thuẫn cần chủ dự án chốt
- Đặt lại mật khẩu khách: du-an-a dùng MỘT mật khẩu mặc định chung cho khách (ADR 0008) — tiện nhưng yếu; chưa repo khác xác nhận đây là luật chung.

