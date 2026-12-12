# 15 — Bản xin duyệt: gửi thiết kế cho chủ TRƯỚC khi dựng code

> v1.40.0 (2026-12-12). Luật của chủ (12/12/2026): "gửi design trước khi code, gửi duyệt phải là
> HTML". Khuôn rút từ bản xin duyệt và phiếu thẩm định thật của dự án D-Fish IOC (F-001, 11/12/2026):
> khung đúng nhưng lần đầu CHƯA ĐẠT vì ảnh không chỉ chỗ bấm, đếm click không thống nhất, thiếu luồng
> và trạng thái lỗi, còn mã thử trong ảnh. Các luật dưới đây chặn đúng những lỗi đó.

## 1. Trạm dừng hợp lệ [INV]

*(ép bởi feature status + team check)*

```
ba-spec → luồng (prototype-planner) → design-spec (ui-expert)
       → BẢN XIN DUYỆT (một file HTML) → THẨM ĐỊNH (vai khác người làm) → CHỦ DUYỆT
       → frontend-dev / mobile-dev dựng code
```

- Việc có giao diện (màn mới, đổi bố cục, đổi luồng) KHÔNG được giao dựng code khi chủ chưa duyệt
  bản. `ai-simple team check` WARN khi sổ có lượt giao `frontend-dev`/`mobile-dev` cho hồ sơ
  có giao diện mà chưa có `02c-chu-duyet.md` ghi `Kết luận: DUYỆT`.
- Đây là điểm DỪNG hợp lệ. Luật "đã giao thì làm tới hết, không dừng hỏi" không áp ở đây.
  `owner-proxy` và PM KHÔNG được ghi giả định "không dừng chờ duyệt" hay "chủ đã quen, cứ dựng"
  thay cho trạm này. Chủ nói rõ "bỏ qua duyệt cho việc này" thì ghi QD
  (`ai-simple team chot "bỏ trạm duyệt F-NNN: <lý do>" --tinh-nang NNN`) rồi mới bỏ.
- Miễn trạm: sửa lỗi hiển thị không đổi bố cục hay luồng; đổi chữ; việc nằm trong bản đã duyệt.
  Hồ sơ ghi `- Giao diện: không` hoặc nêu lý do miễn trong `02c-chu-duyet.md`.
- Trong lúc chờ duyệt, đội làm tiếp phần không phụ thuộc giao diện (API, CSDL, test logic) — dừng
  ở trạm không có nghĩa là cả dự án đứng.

## 2. Khuôn bản xin duyệt [INV]

*(ép bởi feature kiem-ban)*

Một file HTML tự chứa: `docs/features/<NNN-ten>/02-ban-xin-duyet.html`. Khuôn có sẵn:
`assets/ban-xin-duyet.html` (chép rồi điền; các thuộc tính `data-*` là thứ máy kiểm, giữ nguyên).

- **Tự chứa**: ảnh nhúng `data:image/...;base64`; không tải gì từ mạng; không script ngoài. Mở được
  trên điện thoại (có `meta viewport`), gửi qua Zalo/email vẫn xem được.
- **Giống BRD nhưng đơn giản**: viết cho chủ đọc, không cho lập trình viên. Không mã kỹ thuật (tên
  bảng, mã AC, route, mã lot, mã thử), không tiếng Anh thừa, chữ theo thể thức của dự án.
- **Đầu trang**:
  - Bảng tóm tắt: số loại người dùng; mỗi loại bao nhiêu mục menu, bao nhiêu luồng, bao nhiêu
    thông tin khi bấm; luồng dài nhất bao nhiêu click; luồng nào lệch luật.
  - **Điều cần anh quyết** — tối đa 3 câu, mỗi câu có phương án và **phương án đề xuất**. Mỗi điều
    hỏi phải có hình trong thân bản (không hỏi về thứ chủ không xem được).
- **Chia theo LOẠI NGƯỜI DÙNG** (lấy từ thang người dùng của ba-spec/design-spec và bảng phân
  quyền thật). Phần dùng chung cho mọi loại (đăng nhập, quên mật khẩu, đổi mật khẩu) để ở mục
  "Phần chung". Mỗi loại đủ **ba phần**:
  1. **Màn chính theo thanh bên/menu**: có bao nhiêu mục (khớp menu thật), mỗi mục mở ra màn mặc
     định nào — ảnh máy tính + điện thoại cho từng mục (hoặc liên kết bấm sang ảnh ở loại khác).
  2. **Từng luồng** (đăng ký, đăng nhập, mỗi hành động chính, nhánh trả lại/từ chối/lỗi):
     - một câu **cách đếm click** ở đầu phần, dùng chung cho mọi luồng (ví dụ "tính từ màn đang
       đứng, mỗi lần bấm hoặc chọn là một click, gõ chữ không tính");
     - bước đánh số; mỗi bước một ảnh có **đánh dấu chỗ bấm** (vòng số trùng số bước) và một dòng
       "bấm gì → thấy gì";
     - **tổng số bước / click** của luồng; vượt luật của dự án (ví dụ ≤ 2 click) thì ghi đỏ "lệch
       luật" và đưa vào "Điều cần anh quyết" hoặc sửa thiết kế;
     - điện thoại phải qua menu "Thêm" thì cộng click và ghi rõ.
  3. **Thông tin hiện ra khi bấm** — hộp thoại, ngăn trượt, thẻ, thanh Hoàn tác, thông báo lỗi biểu
     mẫu, màn trống, đang tải, lỗi đọc dữ liệu, không đủ quyền — **nhóm theo mục menu**, mỗi mục ghi
     "hiện khi …", có ảnh và chỗ bấm.
- **Ảnh**: chụp bản dựng thật (hoặc bản mẫu/Figma khi chưa có code) bằng dữ liệu thử SẠCH (không nhãn
  `[THỬ…]`, không mã `NV-…`, không "tài khoản thử"), có số liệu ở các ô chính để màn không trống.
  Chữ trong ảnh máy tính phải đọc được: cắt vùng liên quan khi chữ < 11px; bấm ảnh thì phóng to.
  Ảnh "minh hoạ" (không phải màn thật) ghi rõ và giữ ít.
- **Phụ lục** (tuỳ chọn): bản đồ luồng bấm được (`ai-simple flow-map`, có ảnh từng màn — xem
  prototype-planner).

## 3. Thẩm định trước khi gửi chủ [INV]

*(ép bởi feature kiem-ban + review người thẩm định)*

Một vai KHÁC người làm bản (thường `owner-proxy` đóng vai chủ đọc bản, hoặc `verifier`) viết
`02b-tham-dinh.md` với dòng `Kết luận: ĐẠT` hoặc `Kết luận: CHƯA ĐẠT`, bảng checklist và danh sách
sửa theo ưu tiên (Phải sửa trước khi gửi / Nên sửa). Mặc định CHƯA ĐẠT. Cách soát: mở bản ở 375px và
1440px (Playwright hoặc trình duyệt thật), đo tràn ngang và cỡ chữ, đối chiếu menu với mã thật.

| # | Tiêu chí | Đối chiếu với |
|---|---|---|
| 1 | Đủ mọi loại người dùng thật | bảng phân quyền, vai trong CSDL |
| 2 | Mỗi loại đủ 3 phần | khuôn §2 |
| 3 | Số mục menu khớp thanh bên/menu thật | file điều hướng của app |
| 4 | Mỗi mục có ảnh màn mặc định máy tính + điện thoại | — |
| 5 | Đủ luồng chính, cả nhánh trả lại / từ chối / lỗi / quên mật khẩu | ba-spec, AC |
| 6 | Mỗi bước có ảnh + chỗ bấm + "bấm gì → thấy gì" | — |
| 7 | Cách đếm click một câu, đếm lại từng luồng, lệch luật ghi rõ | bộ nhớ dự án (luật số click) |
| 8 | Phần 3 đủ lỗi biểu mẫu, trống, đang tải, lỗi đọc, không đủ quyền; nhóm đúng menu | ma trận trạng thái design-spec |
| 9 | Bảng tóm tắt đầu trang | — |
| 10 | Điều cần anh quyết ≤ 3, có đề xuất, có hình trong bản | — |
| 11 | Chữ trang trọng, không mã kỹ thuật, không tiếng Anh thừa, không xưng hô sai | bộ nhớ logic `cau-chu-ngon-ngu` |
| 12 | Ảnh minh hoạ ít và ghi rõ | — |
| 13 | Đọc được trên điện thoại, chữ trong ảnh đọc được | đo ở 375px |
| 14 | Không trình thứ đã chốt bỏ | sổ QD, Sổ đã chốt |

- Chạy `npx ai-simple feature kiem-ban docs/features/<NNN>/02-ban-xin-duyet.html` và dán nguyên kết
  quả vào phiếu. Máy kiểm phần đo được (tự chứa, đủ phần, ảnh có chỗ bấm, có tổng click, ≤ 3 điều
  quyết, chữ sót lại); người thẩm định kiểm phần còn lại.
- CHƯA ĐẠT → giao lại người làm bản kèm danh sách sửa; tối đa 3 vòng rồi báo chủ (luật `/giao`).

## 4. Chủ duyệt [INV]

*(ép bởi feature status)*

PM gửi chủ đường dẫn file (hoặc chính file) kèm bảng tóm tắt và "Điều cần anh quyết". Chủ trả lời
thì PM ghi `02c-chu-duyet.md`:

```markdown
# Chủ duyệt bản xin duyệt
Kết luận: DUYỆT            <!-- hoặc: Kết luận: CHƯA DUYỆT -->
- Ngày: 2026-12-12
- Lời chủ (nguyên văn): "…"
- Quyết định đã ghi: QD-…   <!-- mỗi điều chủ chốt → ai-simple team chot -->
- Sửa thêm trước khi dựng: …
```

Chỉ dòng `Kết luận: DUYỆT` mới mở trạm cho `frontend-dev`. Lời chủ sửa bản = dữ liệu quý: ghi vào
Sổ đã chốt của design-spec và bộ nhớ của `ui-expert`/`prototype-planner`.

## 5. Dựng và trình bằng Figma khi đã nối [DEF]

*(ép bởi review người thẩm định + /giao)*

Figma là nơi DỰNG, không phải thứ GỬI chủ. Thứ gửi chủ luôn là bản xin duyệt HTML.

- **Ai làm**: vai con chỉ có Read/Edit/Bash, không gọi được công cụ Figma. Bước trên Figma do PM
  (phiên chính) hoặc vai được cấp quyền gọi công cụ Figma làm, theo bản mô tả màn của
  `prototype-planner`/`ui-expert`. Không có công cụ Figma trong phiên → làm như cũ bằng bản mẫu
  HTML và ảnh chụp bản dựng; KHÔNG cần Figma để làm việc.
- **Trần số file**: gói hiện tại cho tối đa 3 file cùng lúc. Trước khi tạo file mới: đếm file đang
  có; đủ 3 thì xuất + xoá file của việc đã xong trước, hoặc hỏi PM xoá file nào. Không tạo file
  thứ 4.
- **Xong việc thì xuất rồi xoá**: lưu vào hồ sơ tính năng `docs/features/<NNN>/figma/`:
  ảnh từng khung (PNG), HTML/CSS xuất được, dữ liệu node (JSON) cần để dựng lại; ghi `figma/README.md`
  (tên file Figma, ngày xuất, khung nào là màn nào). Ảnh xuất dùng thẳng cho bản xin duyệt. Rồi
  xoá file Figma để trả chỗ. Công cụ không có lệnh xoá → ghi đường dẫn file vào báo cáo cho chủ
  xoá tay, đánh dấu "chờ chủ xoá" trong `figma/README.md`.
- **Không ghi tên tài khoản, email, mã nhóm Figma vào repo** (kể cả trong `figma/README.md`); chỉ
  tên file và đường dẫn tương đối của khung.
- Lời chủ góp ý trên Figma: chép nguyên văn vào `02c-chu-duyet.md` trước khi xoá file.
