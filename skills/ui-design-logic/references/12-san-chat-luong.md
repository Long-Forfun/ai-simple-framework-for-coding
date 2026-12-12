# 12 — Sàn chất lượng: màn tác nghiệp, một hệ, bố cục, chữ, chuyển động, tốc độ

> v1.40.0 (2026-12-12). Ý tưởng nội hoá từ hai nguồn đã soát VÀNG
> (`docs/security/soat-nguon-ngoai-2026-12-11.md`): Impeccable (`IMP-*`, Apache-2.0, commit `bc91dce`)
> và taste-skill (`TS-*`, MIT, Copyright (c) 2026 Leonxlnx, commit `952435f`). Viết lại bằng lời
> của ta, không chép câu chữ, không dùng engine, script, hook hay chế độ tự động của họ. Ghi công:
> `NOTICE.md`.
>
> File này là SÀN: thứ phải đúng trước khi nói tới đẹp (09) hay cá tính (11 §5). Không lặp lại
> những gì 06 §2 đã có. Mỗi mục nói rõ nó thêm gì so với luật cũ.

## 0. Luật nào thắng khi hai nguồn nói khác nhau

Hai nguồn viết cho hai loại màn khác nhau. Impeccable mạnh ở màn tác nghiệp (đang làm việc trong
app). Taste-skill viết cho trang giới thiệu (landing). Đọc theo cột `Type` của screen map (01 §7):

| Chuyện | `product` / `read` (mặc định) | `marketing-public` |
|---|---|---|
| Chuyển động lúc mở trang | KHÔNG có (06 §2, §5 dưới) | được một lần vào trang + một "khoảnh khắc" |
| Mật độ, cỡ chữ | dày được; bảng 14px được; chữ văn ≥ 16px | chữ người đọc ≥ 16px mọi nơi |
| Hiệu ứng nền, ảnh lớn | không | được, theo 08 |
| Số lượng chữ | nhãn ngắn (SKILL.md: không văn thuyết minh) | theo 14 §3 (giọng riêng) |

Thứ tự ưu tiên khi vẫn mâu thuẫn, cao thắng thấp:

1. [INV] của SKILL.md và 06 §2 BLOCK.
2. `## Sổ đã chốt` và `## Ngoại lệ đã duyệt` của design-spec dự án; bộ nhớ logic của user.
3. [DEF] của skill này ở SKILL.md và các file tham chiếu trước file này.
4. File này (12–14): mục `product` theo Impeccable, mục landing theo taste-skill.
5. Nguồn ngoài nguyên bản: không bao giờ đọc thẳng làm luật.

## 1. Màn tác nghiệp: quen thuộc là tính năng [DEF]

_Nguồn ý tưởng: IMP-operate · soát: mắt QA 06 §2 + eval 15 (dòng luật và người ép ở SKILL.md)._

- **Phép thử "người quen nghề"**: một người đã dùng các phần mềm cùng loại phải tin được màn ngay,
  không khựng lại ở từng thành phần hơi lạ. Màn tác nghiệp hỏng vì LẠ không có lý do, không vì
  nhạt: nút trang trí quá tay, ô nhập lệch kiểu nhau, chuyển động thừa, font tiêu đề ở chỗ nhãn,
  tự chế cách làm cho việc chuẩn. Đúng với G5 (chép mẫu quen).
- **Một họ chữ là đủ.** Thang cỡ cố định theo rem, không co giãn theo khổ. Hệ số giữa hai bậc
  1,125–1,2 (màn tác nghiệp có nhiều bậc chữ hơn trang giới thiệu, tương phản quá lớn thành ồn).
- **Màu mặc định là kiềm chế.** Màu nhấn chỉ cho hành động chính, mục đang chọn và trạng thái,
  không trang trí. Thêm một lớp nền trung tính thứ hai cho thanh bên, thanh công cụ, ngăn (ấm hơn
  hoặc lạnh hơn nền nội dung một chút). Trạng thái không hoạt động không dùng màu bão hoà.
- **Bộ từ vựng trạng thái chuẩn hoá một lần**: rê, focus, đang bấm, tắt, đã chọn, đang tải, lỗi,
  cảnh báo, thành công, thông tin. Mọi thành phần tương tác đủ bộ này (khớp 03 §6, sàn 5 trạng thái).
- **Đang tải dùng khung xương (skeleton)** ở chỗ nội dung sẽ hiện, không vòng quay giữa nội dung.
- **Màn trống dạy cách dùng**: nói đây là gì và bước tiếp theo, không "Không có gì" trơn (03 §4).
  Phân biệt 5 kiểu trống: lần đầu, lọc không ra, tìm không ra, không đủ quyền, lỗi (14 §2).
- **Hộp thoại không phải ý đầu tiên.** Thử sửa tại chỗ, mở dần, ngăn bên trước. Hộp thoại chỉ khi
  cần ngắt hoặc cần giữ focus (khớp 11 §4 lăng kính 4).
- **Lớp nổi thoát khỏi khung chứa**: danh sách thả, menu, chú thích nằm trong khung `overflow:
  hidden/auto` sẽ bị cắt; dùng `<dialog>`, popover, `position: fixed` hoặc portal.
- **Bố cục co theo cấu trúc** (thu thanh bên, bảng thành danh sách thẻ, đổi số cột), không co chữ.
- **Màn tác nghiệp được phép**: font hệ thống, điều hướng chuẩn (thanh trên + thanh bên, đường dẫn,
  tab, bảng lệnh), mật độ cao khi người dùng cần, giống nhau giữa các màn hơn là bất ngờ.

## 2. Sàn soát mỗi lần nhìn bản dựng [INV cho bản giao]

_Nguồn ý tưởng: IMP-craft-floor · soát: mắt QA 06 §2 + checklist 06 §2 (dòng luật và người ép ở SKILL.md)._

Soát cùng lúc trong một lần chụp (06 §1), thêm vào 06 §2 những điểm 06 chưa có:

- **Chiều sâu**: bóng có độ lệch và độ nhoè mềm; quầng màu không lệch quanh khối là trang trí, bỏ.
- **Nhịp khoảng cách**: nhóm chặt, giữa nhóm thoáng; khoảng trên tiêu đề lớn hơn khoảng dưới nó.
  Đo bằng giá trị tính ra, không đoán từ mã.
- **Bề mặt trình duyệt**: màu bôi chọn chữ, con trỏ nhập, thanh cuộn, vòng focus, khoảng gạch chân,
  số dạng bảng (`tabular-nums`) lấy từ bảng màu của hệ, không để mặc định trình duyệt (khớp IMP cũ ở 04).
- **Đủ yêu cầu**: mọi yêu cầu trong bản giao việc và AC hiện trên màn và tìm thấy trong vài giây.
- **Từ chối theo mặc định** (dựng lại phần tử, trừ khi design-spec có dòng Ngoại lệ đã duyệt):
  - lưới thẻ cùng cỡ "biểu tượng + tiêu đề + chữ" làm khung cả trang; thẻ lồng thẻ (luôn sai);
  - khuôn "số to, nhãn nhỏ, dải số phụ, màu nhấn" ở đầu trang khi số đó không trả lời câu hỏi
    nào của người dùng (G12);
  - nhãn nhỏ đặt trên mỗi tiêu đề (eyebrow) — XOÁ, không ngoại lệ;
  - đánh số mục 01/02/03 khi thứ tự không mang thông tin (khớp 11 §5);
  - một vạch màu dọc một cạnh của khối bo góc (để báo trạng thái/nhấn mạnh) — dùng viền đủ bốn
    cạnh, nền nhạt, hoặc biểu tượng/nhãn đứng đầu;
  - bóng đổ cứng lệch (kiểu `4px 4px 0`) ngoài phong cách cố ý;
  - đường biểu đồ nhỏ, vòng tiến độ, khối bo góc có bóng đứng thay cho nội dung thật;
  - chữ đơn cách (mono) làm "vẻ kỹ thuật" thay vì cho mã, dữ liệu, số đo;
  - ký tự Unicode hay emoji đứng thay biểu tượng (khớp 06 §2);
  - chọn nền sáng/tối theo thói quen của ngành thay vì theo nơi dùng thật (ai, ở đâu, ánh sáng).
- **Sàn không phải trần**: qua hết sàn rồi mới dồn sức cho chất riêng của màn (09, 11 §5).

## 3. Một hệ cho cả app [INV]

_Nguồn ý tưởng: TS-system · soát: mắt QA 06 §2 + ui-fingerprint (dòng luật và người ép ở SKILL.md)._

- **Một** kiểu nút chính, **một** kiểu nút phụ, **một** họ bo góc (3 cỡ: khối lớn / ngăn / điều
  khiển), **một** công thức thẻ, **một** kiểu đường kẻ mảnh, **một** kiểu liên kết. Kiểu thứ ba của
  nút (nghiêng, chuyển màu, rỗng có bóng) là lỗi.
- **Đúng một nút tô màu** cho hành động chính trong mỗi khung nhìn (khớp [INV] "1 màn 1 primary").
- **Lồng tối đa hai lớp khung** (khung trong khung là hết). Ranh giới thứ ba dùng đường chia.
- **Một cỡ cho mỗi loại phần tử** trên toàn trang (mọi tiêu đề thẻ, mọi con số cùng loại).
  Con số không bao giờ to hơn tiêu đề của chính khu vực đó, kể cả ở 390px.
- **Không có chữ dưới 12px** trên màn; nhãn 13px trở lên được khuyến nghị (bảng dày ở màn
  `product` được 12px cho nhãn phụ, phải có dòng trong `## Ngoại lệ đã duyệt`).
- **Nhấn bằng tương phản, không bằng màu**: không tô nền dạ quang sau chữ, không vạch màu sau từ.
- **Thang khoảng cách** giữ đúng thang của SKILL.md (4…96) — nguồn ngoài có thang 128, ta không dùng
  128 ở màn `product`.
- **Ui-fingerprint đo được**: số kiểu nút, số bo góc, số kiểu bóng giảm hoặc giữ sau mỗi đợt làm
  lại; tăng thì phải có lý do (SKILL.md "Vẻ ngoài phải đo được").

## 4. Bố cục và chữ: hai lần soát độc lập [DEF]

_Nguồn ý tưởng: IMP-layout IMP-typeset · soát: mắt QA 06 §2 + eval 15 (dòng luật và người ép ở SKILL.md)._

**Bố cục** — trước khi dời khối, gọi tên vấn đề cấu trúc:

- **Phép nheo mắt**: làm mờ chi tiết, vẫn nhận ra khối chính, khối phụ và các nhóm lớn theo thứ tự.
- **Nhóm theo nghĩa**: gần nhau trước, thêm khung sau. Khung đang bù cho việc đặt xa nhau là dấu hỏng.
- **Nhịp**: xen khoảng chặt và khoảng rộng có chủ ý; một giá trị lặp mãi làm mọi thứ nặng như nhau.
- **Cấu trúc khớp nội dung**: các thẻ/cột lặp lại có thật sự ngang hàng hay chỉ là khuôn mặc định?
- **Thứ tự đọc = thứ tự focus**: thứ tự bàn phím, trình đọc màn hình khớp thứ tự nhìn.
- **Luận điểm không gian** viết trong design-spec trước khi sửa: đường đọc chính, cái gì đi cùng,
  cái gì phải tách, cái gì dẫn, mật độ định nhắm, cấu trúc đổi thế nào qua các khổ.

**Chữ** — trả lời bằng tên file, bộ chọn hoặc giá trị tính ra, không "có vẻ ổn":

- Các vai chữ (tiêu đề, thân, nhãn, phụ, số) phân biệt được bằng mắt mà không cần đọc.
- Văn đọc dài 45–75 ký tự một dòng; dòng càng dài càng cần giãn dòng lớn hơn. Bảng, dữ liệu dày
  được dài hơn.
- Chữ sáng trên nền tối: tăng nhẹ giãn dòng, giãn chữ, và một bậc độ đậm nếu font cần.
- Thân chữ trên web tối thiểu 16px (trừ vai dày có lý do); giữ phóng to của trình duyệt và cỡ chữ
  hệ thống.
- Số trong bảng, số so sánh dùng `tabular-nums` (đã có ở 06 §2).
- `text-wrap: balance` cho tiêu đề, `text-wrap: pretty` cho đoạn văn; ngắt tay chỉ giữa hai cụm và
  phải xem lại ở mọi khổ.
- Chỉ nạp font và độ đậm đang dùng; có font dự phòng cùng số đo để không nhảy chữ.

## 5. Chuyển động: báo trạng thái, không trang trí [DEF]

_Nguồn ý tưởng: IMP-operate TS-motion · soát: mắt QA 06 §2 + checklist 06 §2 (dòng luật và người ép ở SKILL.md)._

- Màn `product`: chuyển 150–250 ms; chuyển động chỉ để báo đổi trạng thái, phản hồi, đang tải, mở
  ra. Không chuỗi chuyển động lúc tải trang, không hiện dần theo cuộn (06 §2 đã BLOCK).
- Số liệu gợi ý cho lớp rê/bấm (áp cả hai loại màn): rê vào ~150 ms, rời ~120 ms, bấm ~90 ms, mở
  ngăn/menu ~200 ms, đóng ~120 ms. Một đường cong giảm tốc cho mọi bước giao diện, không nảy, không
  vượt đích.
- Chỉ chuyển `transform`, `opacity`, màu. Không chuyển `width`, `height`, `top`, `left`, `margin`,
  `padding`.
- Rê chuột chỉ có hiệu ứng với con trỏ tinh (`(hover: hover) and (pointer: fine)`); focus bàn phím
  hiện cùng trạng thái đó; không gì đổi cỡ hay xô phần tử bên cạnh; không xoay, nghiêng, quầng sáng.
- Thứ chạy quá 5 giây có nút tạm dừng.
- **Giảm chuyển động** (`prefers-reduced-motion`): mọi thứ đứng yên nhưng KHÔNG thứ gì bị ẩn, và
  phản hồi trạng thái vẫn còn (đổi màu, đổi chữ). Cấm cách tắt toàn cục `0.01ms` làm mất phản hồi.
- Mỗi chuyển động ghi một dòng "để làm gì" trong design-spec; không nói được thì cắt.

## 6. Tốc độ: ngân sách đo được [DEF]

_Nguồn ý tưởng: TS-perf · soát: checklist 06 §2 + QA loop (dòng luật và người ép ở SKILL.md)._

Màn `product` không cần ảnh lớn hay hiệu ứng; ngân sách dưới đây là sàn cho cả hai loại màn:

- Mọi `<img>` có `width` + `height` (hoặc `aspect-ratio`); dưới màn đầu thì `loading="lazy"`,
  trong màn đầu thì không lazy.
- Ảnh không lớn hơn ~2,2 lần cỡ hiển thị; ảnh nằm dưới màn đầu là `<img>`, không làm nền CSS.
- Font: tối đa 2 họ, 4 tệp; `font-display: swap`.
- Xô lệch bố cục (CLS) < 0,1: giữ chỗ cho ảnh, thanh điều hướng, bộ đếm.
- Không nghe sự kiện cuộn để làm hiệu ứng; không đọc bố cục trong vòng lặp di chuột.
- Đo bằng công cụ sẵn có của dự án (Lighthouse, Playwright trace); ghi số vào báo cáo QA. Không cài
  công cụ đo của nguồn ngoài.

## 7. Checklist khổ và chạm [INV]

_Nguồn ý tưởng: TS-checklist IMP-audit · soát: checklist 06 §2 + design-verify (dòng luật và người ép ở SKILL.md)._

Bổ sung cho 06 §2, chụp đủ 4 khổ 1440 / 1024 / 390 / **320**:

- **Cạnh đều**: mọi khối nằm trên cùng hai đường lề trái phải của khung hoặc trên cột lưới; không
  khối nào lòi ra một bên; không cuộn ngang ở 320.
- **Vùng chạm**: mọi điều khiển ngoài dòng chữ cao ≥ 44px; hai vùng chạm cách nhau ≥ 8px (dưới 8px
  là lỗi dù mỗi vùng đủ cỡ). Mức tối thiểu tuyệt đối theo WCAG 2.5.8 là 24×24px kèm khoảng cách.
- **Không đè nhau** ở 320: không chữ nằm dưới thanh cố định, không khối nằm lên khối.
- **Bàn phím**: mọi điều khiển có tên; tiêu đề xuống từng bậc một; không `tabindex` > 0; Tab đầu tiên
  tới liên kết "bỏ qua tới nội dung" (nếu trang có thanh điều hướng dài); vòng focus hiện ngay và
  không bị thanh dính che.
- **Cử chỉ chạm thật**: kéo, trượt, thanh chọn tự làm phải chạy được bằng chạm (có `touch-action`,
  trạng thái kéo được xoá khi huỷ). Ảnh chụp chứng minh bố cục, không chứng minh cử chỉ: ghi rõ đã
  thử bằng gì (giả lập, máy thật) và cái gì chưa thử.
