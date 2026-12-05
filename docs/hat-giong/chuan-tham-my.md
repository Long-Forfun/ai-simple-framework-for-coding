# Chuẩn giao diện rút gọn (nháp, chờ duyệt)

Bộ này thay 92 luật đã gộp bằng một bộ token nhỏ, một bảng theo loại hệ và 28 luật kiểm được. Dự án mới dùng nguyên bộ này; dự án cũ đo theo nó, chỗ lệch thì dọn dần, mục `[ĐÃ CHỐT 2026-12-05]` đã duyệt.

## Bộ token

| Thứ | Giá trị (chỉ dùng đúng các số này) |
|---|---|
| Cỡ chữ (4 cỡ) | Phụ 13px/400, dòng 18 · Thân 15px/400, dòng 22 (nhãn nút, tên đối tượng: 15px/500) · Tiêu đề 17px/500, dòng 24 · Tiêu đề màn 22px/500, dòng 28. Ngoại lệ kỹ thuật duy nhất: chữ trong ô nhập 16px để iOS không phóng `[ĐÃ CHỐT 2026-12-05]` |
| Độ đậm | Hai mức: 400 và 500. Không 300, không 700–800 |
| Font | Font hệ thống: `-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif`. Số dùng `tabular-nums`, không font mono riêng. Cấm Be Vietnam Pro `[ĐÃ CHỐT 2026-12-05]` |
| Khoảng cách (7 bậc) | 4 · 8 · 12 · 16 · 24 · 32 · 48 px. Khoảng giữa nhóm ít nhất gấp đôi khoảng trong nhóm |
| Bo góc (3 cỡ) | 8px ô nhập, ô nhỏ · 16px thẻ, sheet, hộp thoại · tròn hẳn cho nút, chip, dock `[ĐÃ CHỐT 2026-12-05]` |
| Nổi khối (1 kiểu) | Thẻ trong trang: viền 1px, không bóng. Chỉ lớp nổi (dock, sheet, popover, nút nổi bản đồ) có MỘT bóng nhẹ, không viền. Nút phẳng, cấm glow `[ĐÃ CHỐT 2026-12-05]` |
| Màu | 1 dải trung tính (nền, chữ, viền) · 1 màu nhấn lấy từ logo đã giảm bão hoà, phủ khoảng 10% bề mặt · 4 màu trạng thái: tốt, chú ý, nguy, thông tin. Mỗi token có cặp sáng và tối. Chỉ qua token, cấm hex rời |
| Nút (cao) | Điện thoại: nút chính 48px, nút thường 44px · Máy tính: 36px · Nút trong ô lưới: 28px |
| Vùng chạm | 44px cho mọi thứ bấm được trên màn cảm ứng (`pointer: coarse`), 48px cho app ngoài trời. Nút nhìn nhỏ hơn giữ vùng chạm vô hình. Khe giữa hai thứ bấm được ít nhất 8px |
| Icon | Một bộ SVG nét 2px lưới 24, hiển thị 20px (16px trong dòng chữ) |
| Tương phản | Chữ ít nhất 4,5:1 (kể cả chữ phụ), viền và ký hiệu ít nhất 3:1, câu an toàn ở app ngoài trời 7:1 |

## Theo loại hệ

| Loại hệ | Chữ thân | Nút chính | Vùng chạm | Mật độ mặc định | Điều hướng điện thoại | Điều hướng máy tính | Khối tối đa mỗi màn |
|---|---|---|---|---|---|---|---|
| App người dùng | 15px | 48px, 1 nút | 44px | Hàng 48px, không công tắc mật độ | Dock nổi 4–5 ô, icon kèm nhãn 13px | Rail trái 72px, nội dung tối đa 1200px, cột chữ tối đa 640px | 5 điện thoại, 7 máy tính |
| App ngoài trời (biển, ruộng, ao) | 15px | 48px, 1 nút | 48px | Hàng 48px | Dock nổi 4–5 ô, icon kèm nhãn 13px | Rail trái 72px như trên | 5 |
| Công cụ nội bộ máy tính | 13px trong lưới, 15px ngoài lưới | 36px, 1 nút | 44px khi chạm, không khi dùng chuột | Hàng 40px, có nấc Gọn 32px (ẩn dưới 1024px) | Chỉ tra cứu: menu trượt từ ‹ đầu trang | Sidebar 240px, tối đa 7 nhóm, 2 cấp, toàn chiều rộng | 7, tối đa 4 thẻ số |
| Trang công khai | 15px (đoạn đọc dài: 17px) | 48px, 1 nút | 44px | Thoáng: khoảng giữa phần 48px | Thanh đầu trang + menu trượt | Thanh đầu trang, cột chữ tối đa 640px | 1 phần một ý, không giới hạn số phần |

Ba cỡ màn: điện thoại dưới 768px · tablet 768–1023px vẫn dùng dock đáy · máy tính từ 1024px và cao từ 481px.

## Luật bố cục và điều hướng

1. Mỗi màn, sheet, thẻ có đúng 1 nút chính. Nút chính to hơn nút phụ tối đa một bậc.
2. Tối đa 3 nút thấy được trên một hàng. Nút dùng dưới 5% phiên vào menu •••.
3. Nút không có tác dụng hoặc người xem không có quyền thì ẩn, không làm mờ. Nút khoá vì thiếu điều kiện thì ghi lý do ngay dưới.
4. Dock chỉ ở màn gốc. Màn con: một hàng đầu 56px gồm ‹, tiêu đề, tối đa 2 nút bên phải.
5. Phân cấp trong trang tối đa 3 tầng (tab, chip, chip). Trên 4 tab thì cuộn ngang.
6. Mục đang chọn có tín hiệu ngoài màu: icon đặc và nền pill.
7. Danh sách và bảng: một khung, chia dòng, chạm cả hàng. Không nút lặp ở mỗi hàng. Trên điện thoại bảng thành thẻ tối đa 3 dòng, không cuộn ngang trang.
8. Danh sách dài hiện 20 hàng đầu rồi "Xem thêm N".
9. Bộ lọc là MỘT nút mở popover (máy tính) hoặc sheet (điện thoại), áp ngay, không nút "Áp dụng".
10. Form chỉ bắt nhập tối đa 2 ô, còn lại điền sẵn hoặc thu gọn. Cặp Huỷ/Lưu: điện thoại chia đôi ngang, Huỷ trái; máy tính căn phải.
11. Xoá không bao giờ một chạm: khôi phục được thì toast Hoàn tác 8 giây, không được thì hộp thoại nói rõ mất gì, nút an toàn được chọn sẵn. Cấm `alert()` và `confirm()`.
12. Mọi màn có đủ trạng thái: đang tải (khung xương đúng hình), trống (1 icon, 1 dòng, tối đa 1 nút), lỗi (nút Thử lại kèm giờ của bản đang hiện), ngoại tuyến. Không cử chỉ ẩn làm đường duy nhất.

## Luật chữ và câu

1. Nhãn nút, tab, chip, dock tối đa 2 chữ, một dòng, nút không nở theo chữ. Nhiều tiếng thì trần 12 ký tự cho dock, 20 cho nút. Có test chặn.
2. Không câu giải thích trên màn: không phụ đề dưới tiêu đề, không tour hướng dẫn. Gợi ý để trong ô nhập hoặc nút Trợ giúp.
3. Câu hiện ra tối đa 14 chữ. Ưu tiên danh từ, cụm số cách nhau bằng " · ".
4. Không lộ tên hệ thống, nguồn, mã máy. Thuật ngữ ngành đổi sang chữ đời thường. Nguồn chỉ ở khối gập "Nguồn".
5. Không nói quá điều chưa kiểm ("Đã quét", không "Đã xác minh"). Trạng thái yên thì không chiếm khối; huy hiệu theo trạng thái xấu nhất.
6. Chữ thông tin không cắt "…": rút câu hoặc xuống tối đa 2 dòng.
7. Icon quen (đóng, tìm, gửi, vị trí, phóng) không kèm chữ nhưng có `aria-label`. Màu không bao giờ đứng một mình: luôn kèm icon hoặc chữ.
8. Lỗi nhập báo ngay tại ô: viền đỏ, một câu, con trỏ nhảy ô lỗi đầu tiên. Nhãn luôn nằm trên ô.
9. Toast: thành công tự ẩn sau 4 giây, lỗi không tự ẩn, tối đa 3 cái.
10. Số, ngày, tiền theo định dạng vi-VN. Viết "khoảng", không dùng dấu ngã. Không in hoa giãn chữ tiếng Việt. Tên và ranh giới liên quan Việt Nam theo Việt Nam ở mọi tiếng.

## App có bản đồ

1. Bản đồ phủ toàn màn. Lúc nghỉ lộ ít nhất 70%, khi mở một bảng lộ ít nhất 45%.
2. Lúc nghỉ tối đa 4 nút nổi 44px (48px ngoài trời) và 1 nút nổi chính 56px. Mọi lớp gom vào một nút "Lớp".
3. Mỗi lúc chỉ một lớp nổi đè bản đồ. Sheet có 3 nấc (thấp, nửa, gần đầy), tay nắm 44px. Máy tính dùng panel cố định 360px thay sheet.
4. Mở bảng thì dời tâm bản đồ lên, không tự kéo camera về vị trí người dùng.
5. Chạm vào điểm thì hiện thẻ nhỏ rộng tối đa 320px, có nút đóng. Chú giải chỉ cho lớp đang bật, mức luôn có chữ.
6. Bản đồ không phải trọng tâm thì không ăn thao tác cuộn trang (phóng bằng Ctrl+cuộn).

## Đã chọn thay chủ dự án

- `[ĐÃ CHỐT 2026-12-05]` **Font: font hệ thống.** Lý do: mặc định của skill, đã có ở forlife-ops; chủ dự án đòi "font quốc tế hơn" và cấm Be Vietnam Pro; không tải font là nhanh hơn. Repo phải đổi: forfish, sdmap (Archivo + Plus Jakarta Sans), forlife-web (Inter, Fraunces), forkid-timeline (Nunito, có thể giữ làm ngoại lệ app trẻ em). ams---aqua và iuu-report dùng Roboto tự host: Roboto đã nằm trong chuỗi font hệ thống, không bắt đổi.
- `[ĐÃ CHỐT 2026-12-05]` **Chữ thân 15px/400, tiêu đề 500.** Lý do: quyết định mới nhất (sdmap v2, "font chữ vẫn to và thô"), đúng gu Google Maps. Repo phải đổi: forfish (16px, tiêu đề 600), forkid-timeline (nút 800).
- `[ĐÃ CHỐT 2026-12-05]` **Ô nhập 16px là ngoại lệ duy nhất ngoài 4 cỡ.** Lý do: dưới 16px iOS tự phóng màn. Repo phải đổi: không.
- `[ĐÃ CHỐT 2026-12-05]` **Dock có nhãn, 4–5 ô.** Lý do: quyết định mới nhất của sdmap (2026-11-02, người 40–60 tuổi không đoán được icon trần), 5 repo làm vậy, Material giới hạn 5. Repo phải đổi: forfish (chỉ icon, 6 ô).
- `[ĐÃ CHỐT 2026-12-05]` **Vùng chạm 44px chung, 48px cho app ngoài trời.** Lý do: sdmap nâng lại 48px gần nhất cho ngư dân; hai số khớp chuẩn iOS và Android. Repo phải đổi: forfish (44px, sang 48px).
- `[ĐÃ CHỐT 2026-12-05]` **Máy tính có bố cục riêng (rail trái), không kéo cột 480px.** Lý do: sdmap cấm "bưng y chang", chủ dự án nói "PC và mobile là hai UI độc lập", sdsentry bỏ kẹp 448px. Repo phải đổi: forfish.
- `[ĐÃ CHỐT 2026-12-05]` **Thẻ viền 1px không bóng; bóng chỉ cho lớp nổi.** Lý do: ít số nhất, công cụ nội bộ đã không bóng, cấm viền cộng bóng. Repo phải đổi: forfish (viền cộng bóng), sdmap (bóng không viền, 4 mức nổi).
- `[ĐÃ CHỐT 2026-12-05]` **Bo góc 8 / 16 / tròn.** Lý do: giữa các bản 12–24px đang dùng, đủ để bo con nhỏ hơn bo cha. Repo phải đổi: sdmap (thẻ 12), ams---aqua (12 và 22), forkid-timeline (24), tplink-installer (22).
- `[ĐÃ CHỐT 2026-12-05]` **Chế độ tối: Sáng và Tối theo máy, thêm Đêm đỏ chỉ cho app đi biển.** Lý do: skill bắt kiểm chế độ tối; chủ dự án "chế độ sáng tối thôi". Repo phải đổi: forfish, ams---aqua, iuu-report, sdsentry, forkid-timeline (thêm Tối); forlife-ops (thêm Sáng).
- `[ĐÃ CHỐT 2026-12-05]` **Mật độ: app người dùng không công tắc, hàng 48px; công cụ nội bộ hàng 40px kèm nấc Gọn 32px.** Lý do: ít lựa chọn hơn; ams chọn thoáng cho cán bộ, forfish chọn gọn cho app. Repo phải đổi: forfish (bỏ Gọn/Nút to, hàng 37px), ams---aqua (bỏ nấc Thoáng 44px), sdmap (bỏ chọn cỡ chữ ×1,2/×1,4).

## Đã bỏ hoặc gộp

- Cỡ chữ (M-014, M-015, M-017, M-018, M-019, M-020, M-016): gộp vào dòng cỡ chữ, độ đậm, font của bộ token.
- Cao nút, vùng chạm, kích thước theo loại control, máy tính control thấp hơn (nut-va-chu M-002, M-003, M-021, thiet-bi M-005, M-003): gộp vào dòng nút, vùng chạm và bảng loại hệ.
- Màu, logo, tương phản, bóng, bo, khoảng cách, icon (tham-my M-003 đến M-010): gộp vào bộ token.
- Dock, sidebar, rail, breakpoint, lưới thẻ, trần cột (cay-dieu-huong M-001, M-002, M-005 đến M-007; thiet-bi M-001, M-002, M-006, M-007): gộp vào bảng loại hệ.
- Một nút chính, gom •••, ẩn nút giả (nut-va-chu M-001, M-004, M-005, ban-do M-003 phần •••): gộp thành luật bố cục 1 đến 3.
- Trống, lỗi tải, đang tải (cau-chu M-005, M-007, mat-do M-010): gộp thành luật bố cục 12.
- Số khối, thẻ số, thông tin lặp, box vừa khít (mat-do M-001, M-002, M-004, M-005): gộp vào cột "khối tối đa" và luật 7; "box vừa khít" và "bỏ lặp" là hệ quả của giới hạn khối nên bỏ.
- Bỏ vì là hệ quả hoặc là quy trình chứ không phải thẩm mỹ: sửa điện thoại thì máy tính không đổi (thiet-bi M-008), dvh + safe-area (thiet-bi M-009), nhiều vai nhiều dock (cay-dieu-huong M-010), chọn 2–3 loài (mat-do M-012), xưng hô (cau-chu M-011), đa ngôn ngữ qua t() (cau-chu M-012), xếp thứ quan trọng lên đầu (mat-do M-009, đã có trong skill), focus ring và giảm chuyển động (tham-my M-014, đã là [INV] của skill), trang trí cấm (tham-my M-011, đã là cổng hook).
- Tách hai giá trị thành một: Hoàn tác 6–10 giây thành 8 giây; toast 2,5–5 giây thành 4 giây; panel 320–384px thành 360px; sidebar 224–248px thành 240px; câu 14–20 chữ thành 14.
- Luật một repo không đưa vào chuẩn chung (vẫn sống ở dự án đó): kính mờ forfish, vật phẩm viền nâu forkid, nền giấy ams, lớp vẽ theo mức sdsentry.

## Số đo

- Trước: 92 luật gộp (cộng 34 ứng viên một repo và 17 mâu thuẫn chưa chốt).
- Sau: 1 bảng token 11 dòng, 1 bảng 4 loại hệ, 28 luật văn xuôi (12 bố cục, 10 chữ, 6 bản đồ). Tính cả 11 dòng token và 4 hàng loại hệ là 43 điều, giảm hơn một nửa. 10 mục đã chốt ngày 2026-12-05.
