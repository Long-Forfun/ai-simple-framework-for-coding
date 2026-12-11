# 11 — Soát thiết kế như một xưởng: thứ tự, mức nặng, báo cáo

> Nguồn ý tưởng `ADS-*` (NOTICE.md). Viết lại bằng lời của ta, áp cho mọi nền (web, PWA,
> Capacitor, Flutter), không riêng Apple. File 09 trả lời "đẹp là gì"; file này trả lời
> **soát theo thứ tự nào, nặng nhẹ ra sao, viết kết quả thế nào** để hai lần soát cùng một màn
> ra cùng một kết luận.

## 1. Hai người trong một lần soát [DEF]

Người soát đóng cùng lúc hai vai:
- **Người giữ chuẩn**: màn có đúng thói quen của nền tảng, có dễ dùng với mọi người không.
- **Người giữ cá tính**: màn có điều gì khiến người ta nhớ, hay trông như mọi app khác.

Hai vai kéo ngược nhau là bình thường. Cách gỡ: **khối quen thuộc giữ điều hướng và nút bấm**
(cỡ, vị trí, hành vi như người dùng đã quen); **cá tính nằm ở màu, chữ tiêu đề, ảnh, giọng văn
và một hai khoảnh khắc**. Một nút tự vẽ lại vẫn phải giữ cỡ, chỗ đứng và cách phản hồi của nút
quen.

## 2. Trước khi chê: chốt bối cảnh [DEF]

Ghi một dòng cho mỗi thứ, suy ra được thì không hỏi:
- Nền và khung (web/PWA/Capacitor/Flutter), loại app, người dùng.
- Đang soát cái gì: ảnh chụp, bản mẫu, code hay lời tả. **Nói rõ cái gì không kiểm được** từ
  thứ đó — độ tương phản tính từ mã màu thật, không ước từ ảnh JPEG.
- **Luận điểm của màn**: một câu "màn này làm đúng một việc gì, và nét riêng nhất của nó là gì".
  Màn không trả lời được thì đó là phát hiện; thứ đang soát không đủ để trả lời thì đó là giới hạn,
  không phải phát hiện.
- User muốn gì: soát toàn bộ, một nỗi lo cụ thể, hay hướng làm lại.

## 3. Lọc đầu tiên: tám câu hỏi [DEF]

Hỏi trước mọi luật chi tiết. Màn trượt một câu ở đây có vấn đề lớn hơn bất kỳ luật lẻ nào.

| Câu hỏi | Trượt khi |
|---|---|
| Màn này để làm gì, thiết kế có phục vụ đúng việc đó? | Nhiều việc ngang nhau, không việc nào chính |
| Người dùng có tự đi, bỏ qua, quay lại khi lỡ tay? | Bị khoá trong luồng, không có Huỷ/Hoàn tác |
| Quyền, dữ liệu, ý định có minh bạch? | Xin quyền lúc mở app, không nói để làm gì |
| Có dựa trên thứ người dùng đã quen? | Tự chế điều hướng, mỗi màn một kiểu |
| Có chạy ở mọi khổ, mọi cỡ chữ, mọi cách nhập? | Vỡ khi phóng chữ, chỉ chạy được bằng một tay chạm |
| Mỗi phần tử có xứng chỗ của nó? | Bỏ đi một thứ mà không mất gì |
| Khoảng cách, canh lề, câu chữ, chuyển động đã xong chưa? | Lệch 2px, chữ cụt, hiệu ứng giật |
| Có cảm xúc, và có đúng cảm xúc? | Trang trí đóng vai niềm vui |

Câu cuối có bẫy: **niềm vui không phải đồ trang trí**.

## 4. Năm lăng kính, đúng thứ tự [DEF]

Soát lần lượt, không nhảy cóc. Mỗi lăng kính có mức nặng mặc định.

1. **Dễ dùng cho mọi người** — trượt là **Nghiêm trọng**. Chữ phóng to không vỡ bố cục; tương
   phản tính bằng số (chữ thường 4.5:1, chữ lớn/đậm 3:1); vùng chạm đủ cỡ và **đủ cách nhau**;
   không truyền nghĩa chỉ bằng màu; nút chỉ có biểu tượng phải có nhãn cho trình đọc màn hình;
   chuyển động tắt được và không bao giờ là nơi duy nhất mang nghĩa.
2. **Thói quen nền tảng** — thường **Cao**. Thanh tab để đi, không để làm; hành động của màn nằm
   ở thanh công cụ; tìm kiếm quan trọng thì có chỗ chính; bảng trượt từng cái một, vuốt để đóng,
   có lối ra ngoài nút Xong; nút quan trọng nằm giữa hoặc nửa dưới màn cho tầm ngón cái. Desktop:
   mọi lệnh tới được bằng bàn phím, có trạng thái rê chuột.
   Menu nhấn giữ/bấm phải riêng cướp menu gốc của liên kết/chữ mà mục nào cũng lặp đường đã thấy
   (Mở, Mở thẻ mới, Chép liên kết, liên kết có sẵn trên thẻ) = **Cao** (05 §3b "menu phải có ích").
   Soát GIÁ TRỊ chứ không soát hình thức: với mỗi menu, ⋯, cử chỉ thêm vào hỏi "bớt được gì?" —
   bớt 0 click thì đó là nghi thức, đề xuất gỡ, KHÔNG cộng điểm vì "đủ ma trận" hay "≤ N click".
3. **Hình và độ hoàn thiện** — **Cao hoặc Trung bình**. Một màu một nghĩa; ít kiểu chữ, thang rõ;
   biểu tượng cùng một ngôn ngữ và cùng độ nặng với chữ cạnh nó; bố cục theo chỗ trống thật,
   không theo tên thiết bị. Rồi soát cá tính (§5).
4. **Tương tác** — thường **Trung bình**. Có thứ hiện ngay khi đang tải; phản hồi nằm trong giao
   diện chứ không trong hộp thoại; hộp thoại hiếm, không bật lúc mở app, không dùng cho việc
   hoàn tác được; xoá không đảo được thì cảnh báo + Huỷ, còn lại dùng Hoàn tác; nhập liệu ưu
   tiên chọn hơn gõ, kiểm ngay khi gõ.
5. **Câu chữ** — thường **Trung bình**. Nhãn nói điều sẽ xảy ra ("Lưu thay đổi", không "Gửi");
   **một hành động giữ một tên suốt luồng** (nút "Đăng" thì kết quả là "Đã đăng"); lỗi nói sai gì
   và sửa sao, không xin lỗi; màn trống mời bước tiếp; tên lấy từ thứ người dùng biết, không từ
   cách hệ thống xây.

## 5. Soát cá tính: sáu câu [DEF]

- **Màn có quan điểm không?** Gọi tên MỘT thứ người ta sẽ nhớ. Không có thì ghi vào phần cá tính.
  Một công cụ cố ý trầm lặng cũng có thể là đúng — khi đúng thì nói thế.
- **Có phải khuôn mẫu không?** Ba vẻ ngoài đang tràn ngập giao diện máy sinh: nền kem + chữ có
  chân tương phản cao + nhấn đất nung; nền gần đen + một màu nhấn xanh chanh hoặc đỏ cam; kiểu
  báo giấy kẻ mảnh, góc vuông, cột dày. Thêm: số to trên nhãn nhỏ kèm dải chuyển màu; đánh số
  01/02/03 cho thứ không phải trình tự. Bảng màu, cặp chữ hay bố cục đến mà **không có lý do
  bắt rễ từ sản phẩm** là mặc định, không phải lựa chọn.
- **Chữ có mang cá tính, hay chỉ là xe chở?** Chữ hệ thống đúng cho điều hướng và nút; thương
  hiệu sống ở chữ tiêu đề, nội dung và vài khoảnh khắc (khớp luật FONT trong SKILL.md).
- **Cấu trúc có nói điều thật?** Số thứ tự, nhãn nhỏ trên tiêu đề, đường kẻ phải nói đúng điều
  gì đó về nội dung.
- **Độ táo bạo có dồn vào một chỗ?** Một điểm nhấn, xung quanh im lặng. Màu thương hiệu để dành
  cho hành động chính và trạng thái; logo không lặp lại.
- **Bỏ một món phụ kiện.** Hỏi cái gì bỏ được mà không mất gì. Không bỏ được gì thì nói màn đã gọn.

## 6. Báo cáo theo khuôn cố định [DEF]

```text
## Soát thiết kế: <tên màn>

### Tóm tắt
2–3 câu. Xếp loại: Xuất sắc / Tốt / Cần sửa / Có lỗi nghiêm trọng.
Luận điểm của màn và thứ người ta sẽ nhớ (hoặc nói là không có).

### Nghiêm trọng        — phải sửa
- Cái gì: vấn đề, kèm con số khi có
- Vì sao: nguyên tắc, trích `file.md › mục`
- Sửa: thay đổi cụ thể trong khung của project

### Cải thiện           — nên sửa, mỗi mục gắn Cao / Trung bình / Thấp
### Cá tính             — quan điểm, chữ, điểm nhấn, sự tiết chế
### Điều đang tốt       — nói cụ thể để lần sửa sau không làm mất
### Ghi chú nền tảng    — khác biệt điện thoại/desktop/khung
```

- Mục nào trống thì bỏ; **Tóm tắt luôn có**.
- **Xếp loại suy từ nhãn, không cảm tính**: có một mục Nghiêm trọng → "Có lỗi nghiêm trọng";
  nhiều mục Cao → "Cần sửa"; không Nghiêm trọng và tối đa hai mục Cao → "Tốt"; không gì trên
  Trung bình VÀ soát cá tính thấy có quan điểm → "Xuất sắc".
- Màn mạnh thì báo cáo ngắn. Không phải lần soát nào cũng cần hai mươi phát hiện.

## 7. Nạp ít, trích đúng [DEF]

- **Đọc rồi mới trích.** Mỗi phát hiện ghi `file.md › mục`. Không có tài liệu nào phủ thì ghi
  rõ "nhận định của người soát". Cấm bịa luật.
- **Mỗi lần soát nạp 8–12 file**, không nạp cả thư mục: nhóm luôn đọc (dễ dùng, bố cục, chữ,
  màu, file nền tảng) + 3–6 file theo thứ đang có trên màn (bảng định tuyến "màn có X → đọc Y").
  Đây là cách giữ token thấp mà không soát theo trí nhớ.

## 8. Chế độ làm lại: làm như xưởng [DEF]

Khi user bảo "làm lại", "bớt nhạt", "đỡ giống AI": soát trước, rồi:

1. **Bắt rễ vào chủ đề**: tên sản phẩm, người dùng, việc duy nhất của màn. Lấy chất liệu hình từ
   chính thế giới của sản phẩm (đồ vật, vật liệu, cách nói của người dùng).
2. **Lập bộ token gọn trước khi đụng bố cục**: 4–6 màu có vai (nền, nội dung, nhấn, tín hiệu) kèm
   bản tối và **số tương phản**; một chữ tiêu đề dùng dè, một chữ thân, một chữ số liệu nếu cần;
   một câu + khung chữ ASCII cho bố cục ở khổ hẹp và rộng; **một điểm nhấn** và vì sao nó thuộc
   về sản phẩm này; tối đa một khoảnh khắc chuyển động.
3. **Tự chê kế hoạch**: kế hoạch này có ra y hệt cho một sản phẩm khác cùng loại không? Có thì
   nó là mặc định — sửa và nói đã đổi gì, vì sao.
4. **Đề xuất bằng số**: không "sửa tương phản" mà "chữ thân từ #999999 lên #595959 trên nền
   trắng, 7.0:1".
5. **Thứ tự làm**: dễ dùng → thói quen nền tảng → cá tính → đánh bóng.
6. **Chê lần nữa**: tìm một thứ để bỏ; xác nhận sàn chất lượng (khổ nhỏ nhất, viền focus thấy
   được, tắt chuyển động, cỡ chữ lớn nhất).

## 9. Luật làm việc [DEF]

- **Số, không tính từ.** "12px #AAAAAA trên trắng, 2.3:1, dưới 4.5:1" thắng "khó đọc".
- **Nói ngôn ngữ của khung**: Flutter thì `BottomNavigationBar`, React thì component của repo.
- **Gọi tên đánh đổi** khi luật đụng nhu cầu kinh doanh, rồi khuyến nghị một phía.
- **Soát cả luồng, không chỉ một màn** — màn tốt vẫn có thể làm gãy điều hướng xung quanh.
- **Đừng là phẳng cá tính.** Luật để app dễ dùng, không để app giống nhau. Sửa xong mà màn
  không còn phân biệt được với khuôn mẫu là đã sửa quá tay.

## 10. Lời khuyên đã cũ — đừng chép theo vô tình [DEF]

| Ngày xưa | Bây giờ |
|---|---|
| Vân, nổi khối, chuyển màu cho nút trông như thật | Nội dung trước; nút lùi lại, chiều sâu từ lớp và chuyển động |
| Thứ quan trọng nhất đặt trên cùng | Nút quan trọng ở giữa hoặc nửa dưới cho tầm ngón cái |
| Hộp thoại cảnh báo là cách báo chuẩn | Phản hồi nằm trong giao diện; hoàn tác thay phần lớn xác nhận |
| Màn khởi động giả màn đầu, khổ cố định | Bố cục theo chỗ trống thật |
| Mỗi thời một "vẻ" duy nhất | Sáng + tối + tương phản cao |

Thiết kế cố ý hoài cổ thì giữ: **thời kỳ là lớp thương hiệu**; điều hướng, nút và sàn dễ dùng vẫn
theo hiện tại.
