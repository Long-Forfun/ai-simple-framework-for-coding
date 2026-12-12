# 14 — Chữ trên màn: rõ, gọn, không giọng máy

> v1.40.0 (2026-12-12). Ý tưởng nội hoá từ Impeccable (`IMP-clarify`, `IMP-distill`; Apache-2.0,
> `bc91dce`) và taste-skill (`TS-copy`: các tệp về chữ; MIT, Copyright (c) 2026 Leonxlnx, `952435f`).
> Viết lại cho tiếng Việt; danh sách từ dưới đây là của ta, không dịch danh sách của họ. Ghi công:
> `NOTICE.md`.
>
> Quan hệ với luật cũ: SKILL.md [DEF] "không viết chữ giải thích kiểu AI", 03 §4 (câu chuẩn màn
> trống), 11 §4 lăng kính 5 (câu chữ), G11 (không lộ ruột hệ thống). File này thêm cách VIẾT LẠI và
> danh sách dấu hiệu để soát. Bộ nhớ logic `cau-chu-ngon-ngu.md` của user thắng file này.

## 1. Thứ tự một thông điệp [DEF]

_Nguồn ý tưởng: IMP-clarify · soát: mắt QA 06 §2 + eval 17 (dòng luật và người ép ở SKILL.md)._

Với mỗi trạng thái của màn, quyết bốn điều theo thứ tự rồi mới viết:

1. Một điều người dùng cần biết NGAY.
2. Việc họ làm được tiếp theo.
3. Bối cảnh phụ — chỉ khi nó đổi quyết định.
4. Giọng hợp với lúc đó (bình thường / căng thẳng / rủi ro / thành công).

Mỗi ý nói một lần. Tiêu đề đã nói rồi thì đoạn dưới phải thêm điều mới hoặc bỏ.

## 2. Viết lại theo chức năng [DEF]

_Nguồn ý tưởng: IMP-clarify · soát: mắt QA 06 §2 + checklist 06 §2 (dòng luật và người ép ở SKILL.md)._

- **Nút, liên kết**: động từ + đối tượng khi kết quả chưa hiển nhiên ("Lưu báo cáo", không "Gửi",
  không "OK"); tả điều sẽ xảy ra, không tả cử chỉ ("Mở", không "Bấm vào đây"). Cùng một việc giữ
  cùng một từ suốt sản phẩm (khớp 11 §4: nút "Đăng" thì kết quả "Đã đăng").
- **Xoá, phá huỷ**: gọi tên đối tượng và hậu quả. Hoàn tác được thì làm luôn + Hoàn tác (G4). Bắt
  buộc xác nhận thì cả câu hỏi lẫn nút đều gọi tên việc ("Xoá 3 tàu?" → [Xoá 3 tàu] [Huỷ]), không
  "Có/Không".
- **Biểu mẫu**: nhãn luôn hiện; chữ mờ trong ô là ví dụ, không phải nhãn. Yêu cầu định dạng nói
  TRƯỚC khi gửi. Lỗi nói cần sửa gì, không trách người dùng, nằm ngay dưới ô, được đọc cho trình đọc
  màn hình.
- **Lỗi, quyền**: trả lời ba câu — cái gì hỏng; vì sao (khi biết và có ích); làm gì để gỡ hoặc
  còn đường nào. Không đưa mã lỗi lên làm thông điệp chính (G11). Không hứa nguyên nhân hệ thống
  không biết. Chuyện riêng tư, tiền, xoá, mất quyền: nghiêm túc, không đùa.
- **Đang tải**: gọi đúng việc đang làm ("Đang tải danh sách tàu"); có tiến độ thật thì hiện tiến độ,
  không bịa tiến độ.
- **Màn trống**: phân biệt lần đầu / lọc không ra / tìm không ra / không đủ quyền / lỗi — mỗi kiểu
  một câu và một bước tiếp (03 §4).
- **Thành công**: xác nhận điều đã xong; nói hậu quả kế tiếp chỉ khi nó đổi việc người dùng làm.
  Thành công thường ngày thì ngắn.
- **Chữ trợ giúp** trả lời câu hỏi ngầm, không nhắc lại nhãn. Liên kết đọc riêng vẫn hiểu. Nút chỉ
  có biểu tượng phải có tên cho trình đọc màn hình, khớp với chữ nhìn thấy.
- **Dịch được**: câu trọn có biến đặt tên, không ghép mảnh; không để dấu câu, màu hay biểu tượng một
  mình mang nghĩa.

## 3. Gọn: bỏ cái không đáng có mặt [DEF]

_Nguồn ý tưởng: IMP-distill · soát: mắt QA 06 §2 + eval 17 (dòng luật và người ép ở SKILL.md)._

- Mỗi màn MỘT mục tiêu chính (khớp [INV] "1 màn = 1 nhiệm vụ chính"). Hỏi: cái gì bỏ được, giấu được
  tới khi cần, gộp được? 20% nào mang 80% giá trị?
- Không rõ từ mã hay spec thì KHÔNG đoán — hỏi (qua `ba-expert` nếu là nghiệp vụ).
- Bỏ: nút phụ cạnh tranh, thông tin lặp, viền/bóng/nền không phục vụ thứ bậc, thẻ chỉ để làm bố cục,
  câu mở đầu nhắc lại tiêu đề, chữ đệm, chữ quảng cáo, rào đón.
- Câu chủ động ("Lưu thay đổi", không "Thay đổi sẽ được lưu").
- Không được bỏ: chức năng cần thiết, nhãn và tên cho trình đọc màn hình, thông tin người dùng cần
  để quyết định, thứ bậc (vẫn phải có thứ nổi bật). Tối giản không phải bí ẩn.
- Bỏ một tính năng hay tuỳ chọn thì ghi lại lý do và đường vào khác (nếu có) trong design-spec.

## 4. Dấu hiệu chữ do máy viết [DEF]

_Nguồn ý tưởng: TS-copy · soát: feature kiem-ban + mắt QA 06 §2 (dòng luật và người ép ở SKILL.md)._

Một dấu hiệu chưa chứng minh gì; nhiều dấu hiệu cùng lúc và lặp lại mới là tín hiệu. Ba mức:
**cấm** (một lần đã là lỗi), **trần** (một lần được, lặp là lỗi), **ngữ cảnh** (chỉ tính khi đi
cùng dấu hiệu khác).

- **Sót lại từ máy (cấm)**: "Chắc chắn rồi!", "Hy vọng điều này giúp ích", `[Tên công ty]`,
  `lorem ipsum`, `{{…}}`, dấu `**` hay `##` hiện trên màn, `TODO`, `undefined`, `NaN`,
  `[object Object]`, nhãn thử như `[THỬ …]` trong ảnh trình chủ. `feature kiem-ban` bắt các mẫu này
  trong bản xin duyệt.
- **Từ sáo thay cho sự thật (cấm ở màn `product`, trần 1 ở landing)**: liền mạch, mạnh mẽ, toàn
  diện, vượt trội, đột phá, tối ưu hoá trải nghiệm, nâng tầm, giải pháp hàng đầu, tiên tiến, thông
  minh vượt bậc, cách mạng hoá, trao quyền, khai phá tiềm năng, hệ sinh thái (khi không nói về sinh
  thái thật), hành trình (khi không phải đi lại). Mỗi từ đứng thay cho một sự thật: "liền mạch" thay
  cho số bước, "mạnh mẽ" thay cho trường hợp lỗi — viết sự thật đó ra. Từ là nghĩa đen của nghề thì
  giữ.
- **Câu mẫu (cấm)**: "Trong thế giới số ngày nay", "Hãy cùng khám phá", "Không chỉ là X, mà còn
  là Y", "Dưới đây là", "Phần này cho thấy", "Chúng tôi đã thêm" — màn không nói về chính nó hay
  cách nó được làm.
- **Số và chi tiết bịa (cấm)**: "giảm 38% thời gian", "10.000+ người dùng", mã lô, giờ phút cụ thể
  bày cho có vẻ thật. Chỉ số có nguồn (06 §2 đã BLOCK số bịa). Dải 3–4 con số dưới tiêu đề chỉ khi
  là sự thật được cấp.
- **Từ tự khen (cấm khi nói về mình)**: tận tâm, chu đáo, minh bạch, đáng tin cậy, thật sự, đơn
  giản là. Chứng minh bằng một sự thật, không tự nhận.
- **Khuôn câu lặp (trần 1–2)**: tiêu đề hai mảnh "X. Y."; đối lập "không phải X mà là Y" và các
  biến thể "thay vì", "chứ không"; chuỗi phủ định "Không giấy tờ, không chờ đợi"; câu hỏi tự trả lời
  ngay ("Kết quả? …"); câu kết dí dỏm cuối mỗi đoạn.
- **Dấu câu (ngữ cảnh)**: gạch ngang dài khắp nơi; chấm than trong thân bài; emoji làm gạch đầu dòng;
  mũi tên sau mọi liên kết.
- **Đều tăm tắp (ngữ cảnh)**: mọi thẻ dài bằng nhau, mọi đoạn cùng một nhịp. Viết dài ở chỗ biết
  nhiều, ngắn ở chỗ biết ít.

**Sửa quá tay cũng thành dấu hiệu** — cấm một thói quen thì máy chạy sang thói quen gần nhất:

| Luật đã áp | Thói quen mới sinh ra | Cách đúng |
|---|---|---|
| Bỏ gạch ngang | toàn câu cụt chấm | dùng dấu hai chấm, ngoặc khi tự nhiên |
| Bỏ "không phải X mà Y" | "thay vì", "chứ không" | đếm chung, nói thẳng điều đúng |
| Bỏ từ sáo | từ "điềm tĩnh": nhẹ nhàng, chân thành | một sự thật thay cho mọi tính từ |
| Phải cụ thể | bịa số, bịa chuyện | dùng sự thật được cấp, không có thì câu thường |
| Thêm cá tính | đùa ở mọi mục | ngân sách đùa, chỉ tiêu ở chữ nhỏ |

**Không phải dấu hiệu (để yên)**: ngữ pháp đúng; "là", "có" bình thường; danh sách ba mục khi có ba
thứ thật; chữ chính khách hàng viết; lời mời mua trên trang bán hàng khi đứng trên sự thật.

## 5. Giọng: sự thật trước, giọng sau [DEF]

_Nguồn ý tưởng: TS-copy · soát: mắt QA 06 §2 + eval 17 (dòng luật và người ép ở SKILL.md)._

- **Bảng sự thật trước câu đầu tiên**: sản phẩm là gì (một câu không tính từ); cho ai và không cho
  ai; họ đang dùng gì thay thế; điểm khác thật có bằng chứng; lời của chính khách hàng; con số kèm
  nguồn; một giới hạn thật. Ô trống thì để trống: phần đó co lại hoặc bỏ, và báo cáo liệt kê thứ chủ
  cần cấp. Không bao giờ để `[CẦN]`, ngoặc vuông hay "sắp có" trên màn.
- **Giọng giữ, sắc thái đổi**: tiêu đề lớn mang giọng nhiều nhất; giá, câu hỏi thường gặp, biểu
  mẫu, lỗi, xác nhận thì viết trơn, ngắn, tử tế — người đọc ở đó đang lo.
- **Phép thử chín nghề**: đặt câu này lên chín doanh nghiệp khác nghề; hợp với nghề nào thì đẩy câu
  về phía khách hàng này thêm.
- **Màn tác nghiệp và văn bản hành chính**: giọng là giọng của tổ chức (thể thức, xưng hô theo bộ
  nhớ logic của user), không "giọng thương hiệu". Nhãn hai chữ trang trọng thắng câu văn nói.
