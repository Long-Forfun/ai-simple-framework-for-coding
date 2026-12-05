# 09 — Làm cho đẹp: từ "đúng" lên "trông chuyên nghiệp"

> Luật 01–08 và checklist 06 §2 là SÀN: chúng loại lỗi, nhưng một màn không lỗi vẫn có thể nhạt và rối. File này là
> phần TRẦN: các nguyên tắc làm một màn trông chuyên nghiệp, mỗi nguyên tắc có con số và có cách kiểm.
> Nguồn ý tưởng: quan sát bộ mẫu Flutter Component Library (fluttercomponentlibrary.com, 2026-12-05) — viết lại theo
> luật của ta, không chép tài sản (NOTICE `FCL-*`). Thứ tự ưu tiên giữ nguyên: [INV] và gu của user (bộ nhớ logic)
> thắng mọi dòng dưới đây; con số cụ thể của từng app lấy từ design-system của app đó.

## 1. Một điểm nhìn chính mỗi màn [DEF]

- Mỗi màn có ĐÚNG MỘT khối chính: con số quan trọng nhất, ảnh chính, hoặc bản đồ. Nó chiếm 25–40% màn đầu (phần thấy
  được khi chưa cuộn) và nằm ở nửa trên.
- Con số trong khối chính to gấp 2,5–4 lần chữ thân (thân 15px → số 40–56px), độ đậm 500, `tabular-nums`; nhãn của nó
  nhỏ và nhạt.
- Mọi khối khác LÙI lại: nhỏ hơn ít nhất một bậc cỡ chữ, nhạt hơn ít nhất một bậc màu. Hai khối cùng "hét" là màn
  không có điểm nhìn.
- Ghi điểm nhìn chính của từng màn vào cột `Điểm nhìn chính` của Screen map. *(ép bởi design-verify WARN thiếu cột ·
  mắt QA 06 §2)*

## 2. Ba tầng thứ bậc rõ ràng [DEF]

Tầng chính (khối chính) · tầng nội dung (thẻ, danh sách) · tầng phụ (nhãn, ngày, đơn vị). Hai tầng liền nhau khác nhau
ở CẢ cỡ chữ lẫn màu chữ — chỉ khác một thứ thì mắt không tách được tầng.

## 3. Lưới thẻ số đều [DEF]

- Điện thoại: 2 cột; máy tính bảng/máy tính: 3–4 cột theo bề rộng. Mọi thẻ trong một lưới CÙNG chiều cao.
- Một thẻ = một chấm hoặc icon màu (8–20px) + một con số + một nhãn tối đa 2 chữ (+ đơn vị nhỏ). Không câu giải thích,
  không nút thứ hai trong thẻ.
- Màu của chấm/icon mã hoá loại số liệu và GIỮ NGUYÊN giữa các màn (nhịp tim luôn đỏ, giấc ngủ luôn tím…).

## 4. Một màu nhấn, dùng tiết kiệm [DEF]

- Một app một màu nhấn. Nó chỉ xuất hiện ở: nút chính, khối chính, trạng thái đang chọn — dưới khoảng 10% diện tích màn.
- Nền trung tính sáng (hoặc tối ở chế độ tối); màu trạng thái (lỗi, cảnh báo, đạt) không dùng làm trang trí.
- *(ép bởi `ai-simple ui-fingerprint`: số họ màu có sắc + mẫu gradient)*

## 5. Bề mặt sạch [DEF]

Nền một màu; thẻ tách nền bằng viền mảnh 1px HOẶC nền nhạt hơn — không cả hai, không chồng bóng. Bo góc lớn và ĐỀU (tối
đa 3 cỡ cho cả app). *(ép bởi `ui-fingerprint` độ phức tạp: bo góc ≤ 3, kiểu nổi khối ≤ 1)*

## 6. Dữ liệu và ảnh trông như thật [INV cho bản giao]

Dựng và chụp màn bằng dữ liệu thật hoặc giống thật: tên dài, số lớn, số 0, danh sách dài. Sản phẩm có ảnh thật (hàng,
tàu, phòng, người) thì dùng ảnh thật, không icon thay ảnh. Biểu đồ vẽ từ số thật. *(ép bởi 06 §2 MAJOR "lorem/dữ liệu
đẹp" — mắt QA)*

## 7. Khoảng trắng là cấu trúc [DEF]

- Khoảng giữa các khối ít nhất GẤP ĐÔI khoảng bên trong một khối (trong khối 8–12px, giữa khối 24–32px). Tỷ lệ này
  cho mắt biết thứ gì đi cùng nhau — gom bằng khoảng trắng trước, chỉ dùng viền khi khoảng trắng không đủ.
- Lề màn điện thoại 16–24px, mọi khối bám chung mép trái.

## 8. Chuyển động theo ngân sách của loại màn [DEF]

| Loại màn (cột Type) | Được | Không được |
|---|---|---|
| `product` (dùng hằng ngày) | phản hồi khi bấm ≤ 200ms; chuyển màn; số đổi giá trị thì chạy nhanh tới giá trị mới | chữ/khối hiện dần lúc tải, pháo giấy, hiệu ứng chặn nội dung |
| màn chào, màn giới thiệu lần đầu, `marketing-public` | chuyển động cho khối chính (ảnh, logo, số chạy), một lần | lặp vô hạn, chặn người dùng chờ hết hiệu ứng |

Luôn tôn trọng cài đặt "giảm chuyển động" của máy. *(ép bởi hook 1d-j..1d-o WARN + 04 §6)*

## 9. Đổi bố cục theo khổ, không kéo giãn [DEF]

Điện thoại một cột. Từ 768px: hai ô cạnh nhau có nghĩa (danh sách | chi tiết, hôm nay | xu hướng), không kéo một cột
điện thoại cho rộng ra. Ghi bố cục từng khổ trong mục Platform của design-spec. *(ép bởi `compat-qa` ma trận thiết bị)*

## 10. Hoàn thiện ở đủ khổ [INV cho bản giao]

Chụp từng màn ở 375, 390, 402, 430 (điện thoại phổ biến) + 320 kiểm nhanh + một khổ rộng nếu có bố cục rộng. Không vỡ,
không trượt ngang, nhãn không xuống dòng. *(ép bởi 06 §1 QA loop)*

## 11. Ảnh trình bày tách khỏi app [DEF]

Ảnh giới thiệu (màn đặt trong khung máy thật, nền nhạt cùng tông màu nhấn, tên app to + một dòng mô tả) dùng cho trang
bán hàng, HDSD, slide — KHÔNG đưa khung máy giả vào trong app (06 §2 đã cấm "fake chrome").

## Cách dùng khi soát một màn

Hỏi theo thứ tự, dừng ở câu đầu tiên trả lời "không": (1) chỉ ra được điểm nhìn chính không? (2) ba tầng tách được
không? (3) thẻ cùng loại có cùng hình dạng không? (4) màu nhấn có dưới 10% và đúng chỗ không? (5) khoảng giữa khối có
gấp đôi khoảng trong khối không? (6) dữ liệu có giống thật không? Sửa câu đầu tiên sai trước — thường là câu 1.
