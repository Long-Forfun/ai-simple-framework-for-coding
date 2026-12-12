# 13 — Chấm thiết kế và kiểm kỹ thuật: hai lần soát độc lập, thang điểm, mức P0–P3

> v1.40.0 (2026-12-12). Ý tưởng nội hoá từ Impeccable (`IMP-critique`, `IMP-audit`, `IMP-harden`;
> Apache-2.0, commit `bc91dce`, soát VÀNG). Viết lại, không dùng engine `impeccable`, không lưu ảnh
> chụp lên máy chủ của họ, không chế độ tự sửa. Ghi công: `NOTICE.md`.
>
> Quan hệ với file cũ: 11 là CÁCH soát (thứ tự lăng kính, cá tính, khuôn báo cáo). File này thêm
> THANG ĐO để hai lần chấm so được với nhau và để `ui-ux-triage` xếp mức nặng giống nhau.

## 1. Hai lần soát không nhìn thấy nhau [DEF]

_Nguồn ý tưởng: IMP-critique · soát: mắt QA 06 §2 + review người thẩm định (dòng luật và người ép ở SKILL.md)._

- **Lần A — nhận định thiết kế**: người soát đọc mã, xem bản dựng, nghĩ như giám đốc thiết kế.
  Làm TRƯỚC, khi chưa thấy kết quả máy.
- **Lần B — bằng chứng máy**: `design-verify.sh`, hook UI 1d, `ui-fingerprint`, đo tương phản,
  chụp đủ khổ (06 §1), lint của dự án.
- Lý do tách: kết quả máy kéo người chấm theo nó (neo), rồi bỏ qua những điều máy không biết hỏi.
- Ở ai-simple: A và B do HAI vai khác nhau làm khi PM giao được (ví dụ `ui-expert` làm A,
  `verifier` hoặc `qa` làm B). Một vai làm cả hai (vai con không gọi được vai con) thì dòng đầu báo
  cáo ghi **"Soát một mình: <lý do>"** — báo cáo không ghi dòng này mà chỉ một người làm là báo cáo
  hỏng.
- Gộp: nêu chỗ hai lần cùng thấy, chỗ chỉ máy thấy, chỗ máy báo oan.

## 2. Thang điểm lần A [DEF]

_Nguồn ý tưởng: IMP-critique · soát: mắt QA 06 §2 + eval 16 (dòng luật và người ép ở SKILL.md)._

**a. Đặc thù sản phẩm (chấm đầu tiên)**: màn này làm riêng cho sản phẩm này, hay đem sang một sản
phẩm khác vẫn dùng nguyên được? (khớp 11 §8 "kế hoạch này có ra y hệt cho sản phẩm khác không").

**b. Mười tiêu chí dễ dùng, mỗi tiêu chí 0–4** (thang Nielsen):

| # | Tiêu chí | 0 | 4 |
|---|---|---|---|
| 1 | Thấy được trạng thái hệ thống | bấm xong không biết gì xảy ra | mọi thao tác có phản hồi, tiến độ luôn thấy |
| 2 | Khớp thế giới thật | toàn từ kỹ thuật | nói đúng tiếng của người dùng |
| 3 | Kiểm soát và thoát | bị kẹt, phải tải lại trang | hoàn tác, huỷ, quay lại, thoát ở mọi chỗ |
| 4 | Nhất quán | như nhiều sản phẩm ghép lại | một hệ, đoán trước được |
| 5 | Ngăn lỗi | dễ làm sai, không chặn | thiết kế làm lỗi khó xảy ra |
| 6 | Nhận ra thay vì phải nhớ | phải nhớ từ màn trước | thứ cần có ngay tại chỗ |
| 7 | Linh hoạt, nhanh cho người quen | một đường duy nhất, chậm | có đường tắt, phím, mặc định tốt |
| 8 | Gọn, tối giản | rối, mọi thứ nặng như nhau | chỉ thứ cần, thứ bậc rõ |
| 9 | Gỡ lỗi | lỗi mơ hồ, mã lỗi | lỗi nói sai gì và sửa sao (14 §2) |
| 10 | Trợ giúp | không có gì khi kẹt | trợ giúp đúng chỗ, đúng lúc |

- Chấm thật: 4 là xuất sắc thật, phần lớn giao diện thật đạt 20–32/40.
- Tiêu chí không áp dụng (vd 7, 10 trên trang giới thiệu) ghi `không áp dụng` kèm một câu lý do;
  mẫu số đổi theo (vd 24/32), không in /40 trên bộ thiếu.
- Mỗi tiêu chí dưới 4 ghi phát hiện nào sửa xong thì lên điểm (`F3, F7 → 3`).
- Dải: ≥ 90% Xuất sắc · ≥ 70% Tốt · ≥ 50% Tạm được · ≥ 30% Kém · < 30% Phải làm lại.

**c. Tải nhận thức — 8 câu, đếm câu trượt** (0–1 tốt, 2–3 cần sửa, ≥ 4 nghiêm trọng):
một trọng tâm · chia nhóm ≤ 4 mục · nhóm bằng gần/viền/nền · thứ bậc rõ · mỗi lúc một quyết định ·
≤ 4 lựa chọn nhìn thấy ở mỗi điểm quyết định · không phải nhớ từ màn trước · mở dần độ phức tạp.
Điểm quyết định có 5–7 lựa chọn là sát giới hạn; ≥ 8 là quá tải. Áp vào thực tế: 1 nút chính,
1–2 nút phụ, còn lại vào menu (khớp [DEF] "1 hàng ≤ 3 nút"); menu cấp 1 ≤ 5 mục (khớp [INV] tab ≤ 5).

**d. Năm kiểu người dùng thử** — chọn theo loại màn, cộng 1–2 kiểu riêng của dự án lấy từ
thang người dùng của design-spec. Đi từng kiểu qua hành động chính, gọi đúng phần tử làm họ vấp:

| Kiểu | Họ vấp ở đâu | Dùng cho |
|---|---|---|
| Người dùng quen, sốt ruột | thiếu đường tắt, phải bấm nhiều | quản trị, bảng điều hành, dữ liệu dày |
| Người mới, bối rối | nhãn mơ hồ, không biết bước tiếp | màn đầu, đăng ký, biểu mẫu |
| Người dùng trình đọc màn hình / bàn phím | thiếu tên, focus mất, chỉ màu mang nghĩa | quản trị, biểu mẫu, dữ liệu |
| Người thử giới hạn | tên dài, số 0, danh sách 1000 dòng, mạng chậm | thanh toán, biểu mẫu, mọi màn nhận nhập |
| Người dùng điện thoại, bị ngắt quãng | mất chữ đang gõ, nút xa ngón cái | điện thoại, quy trình nhiều bước |

## 3. Mức nặng P0–P3 và cách khớp với nhãn cũ [INV]

_Nguồn ý tưởng: IMP-critique · soát: checklist 06 §2 + triage-verify (dòng luật và người ép ở SKILL.md)._

Một thang dùng chung cho `ui-design-logic` (06, 11), `ui-ux-triage` và `verifier`:

| Mức | Nghĩa | 06 §2 | 11 §6 | Khi nào sửa |
|---|---|---|---|---|
| **P0** Chặn | không làm xong được việc | BLOCK | Nghiêm trọng | ngay, trước mọi việc khác |
| **P1** Lớn | khó khăn lớn, hiểu sai, vi phạm WCAG AA | BLOCK hoặc MAJOR | Nghiêm trọng / Cao | trước khi giao |
| **P2** Nhỏ | phiền, có đường vòng | MAJOR | Trung bình | lượt sửa kế |
| **P3** Hoàn thiện | không ảnh hưởng thật | MINOR | Thấp | khi còn thời gian |

- Mẹo xếp: người dùng sẽ gọi hỗ trợ vì nó → ít nhất P1.
- Mỗi lỗi một phát hiện riêng (`F1`, `F2`…), không gộp, không cắt bớt — để lần sau kiểm được từng
  cái đã sửa chưa. Bảng cuối báo cáo: `| Mã | Mức | Tiêu chí | Ở đâu | Sai gì | Sửa |`.
- Giữ P3 ít: đuôi dài lỗi nhỏ che mất lỗi lớn.
- Lần soát sau: mở báo cáo cũ của cùng màn, đánh từng mã cũ `đã sửa` / `sửa một phần` / `còn` /
  `chưa kiểm`; KHÔNG sửa điểm của lần cũ.

## 4. Kiểm kỹ thuật năm trục, mỗi trục 0–4 [DEF]

_Nguồn ý tưởng: IMP-audit · soát: mắt QA 06 §2 + review người thẩm định (dòng luật và người ép ở SKILL.md)._

Kiểm ở mức mã, đo được, không chấm gu. Không sửa trong lúc kiểm — chỉ ghi để vai khác sửa.

| Trục | Kiểm gì | 0 → 4 |
|---|---|---|
| 1. Dễ dùng cho mọi người | tương phản, giảm chuyển động có phương án thay thế giữ phản hồi, thiếu tên/vai trò, bàn phím (focus, thứ tự, bẫy), HTML đúng nghĩa (tiêu đề, vùng mốc, `<button>`), chữ thay ảnh, nhãn biểu mẫu | trượt WCAG A → đạt đủ AA |
| 2. Hiệu năng | đọc/ghi bố cục trong vòng lặp, chuyển động thuộc tính bố cục, ảnh không lazy/quá cỡ, `will-change` để thường trực, gói thừa, vẽ lại thừa | nặng mọi chỗ → nhẹ, gọn (12 §6) |
| 3. Token, giao diện sáng/tối | màu viết cứng, chế độ tối hỏng, dùng sai token, giá trị không đổi khi đổi giao diện | viết cứng hết → hệ token đủ, tối chạy đúng |
| 4. Co giãn theo khổ | độ rộng cố định, vùng chạm < 44px (24px + khoảng cách là tối thiểu WCAG 2.5.8), cử chỉ chạm hỏng, cuộn ngang, vỡ khi phóng chữ, thiếu điểm gãy | chỉ chạy máy tính → mọi khổ, chạm đúng (12 §7) |
| 5. Toàn vẹn cách dựng | lối tắt lặp lại, trôi khỏi design system, nội dung giả/trang trí, cấu trúc đem sang sản phẩm khác vẫn dùng được | trôi khắp nơi → một hệ có chủ ý |

Tổng /20: 18–20 Xuất sắc · 14–17 Tốt · 10–13 Tạm được · 6–9 Kém · 0–5 Nghiêm trọng. Báo cáo mở
bằng kết luận trục 5 (đạt / không đạt, có bằng chứng), rồi tóm tắt (điểm, số lỗi theo P0–P3, 3–5
lỗi lớn nhất), lỗi theo mức, **lỗi có hệ thống** ("màu viết cứng ở 15 component" — sửa ở gốc, đúng
nguyên tắc 15), và điều đang tốt.

## 5. Gia cố với dữ liệu thật [INV cho bản giao]

_Nguồn ý tưởng: IMP-harden · soát: checklist 06 §2 + QA loop (dòng luật và người ép ở SKILL.md)._

"Ma trận trạng thái" của SKILL.md đòi trạng thái `dữ liệu cực đoan`; đây là danh sách cụ thể để thử:

- **Chữ**: tên rất dài; rỗng; một ký tự; tiếng Việt đủ dấu chồng (Nguyễn Thị Hường, "Quỳnh Lưu");
  emoji; chuỗi không khoảng trắng (mã, email, đường dẫn) — phải xuống dòng hoặc cắt có `title`.
- **Số**: 0; âm; hàng triệu, hàng tỷ (định dạng vi-VN `1.234.567`); số thập phân dấu phẩy; tiền tệ.
- **Danh sách**: 0 mục, 1 mục, 1000+ mục, 50+ lựa chọn trong ô chọn.
- **Lỗi**: mất mạng, mạng chậm, hết giờ chờ, 400/401/403/404/500, lỗi kiểm dữ liệu, không đủ quyền,
  bị giới hạn tần suất, hai người sửa cùng lúc.
- **Ngày giờ**: múi giờ, `dd/mm/yyyy`, năm nhuận, cuối tháng.
- **Dịch và mở rộng**: chừa chỗ chữ dài thêm ~35% (khớp `frontend-dev` Kỹ năng bổ sung).
- Thiết kế chỉ chạy với dữ liệu đẹp là chưa xong. Ảnh chụp QA phải có ít nhất một khổ với dữ liệu cực
  đoan (06 §2 MAJOR "Demo bằng dữ liệu đẹp").
