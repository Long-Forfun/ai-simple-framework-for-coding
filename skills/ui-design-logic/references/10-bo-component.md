# 10 — Bộ component đã gộp trùng

> Nguồn ý tưởng: Flutter Component Library (quan sát, mã FCL) — 54 bộ giao diện mẫu xem qua ảnh trình bày công khai, 2026-12-05. Ở đây chỉ còn **cấu tạo và lý lẽ** viết lại bằng lời mình; không mã, không ảnh, không tên sản phẩm của nguồn. Con số là số **đã quy về token chuẩn** (cỡ chữ 13/15/17/22, đậm 400/500, khoảng 4·8·12·16·24·32·48, bo 8/16/tròn), không phải số đo của nguồn.
>
> Đọc kèm `09-lam-cho-dep.md` (vì sao đẹp) — file này trả lời **dựng bằng khối nào**. Mẫu sống: `../assets/bo-component.html`.

## Luật chủ không thoả hiệp khi dùng bất kỳ khối nào

Font hệ thống, không Be Vietnam Pro · nhãn nút/tab/chip/dock ≤2 chữ · tối đa 4 cỡ chữ · một màu nhấn (~10% bề mặt) · một nút chính mỗi màn · không hiệu ứng lúc tải ở màn dùng hằng ngày (chỉ phản hồi khi bấm ≤200ms) · vùng chạm 44px, 48px cho app ngoài trời.

Ký hiệu loại app của chủ: **NT** ngoài trời ít rành công nghệ · **NN** hệ quản lý nhà nước nhiều cấp · **NB** công cụ nội bộ · **GĐ** app gia đình/trẻ em · **TH** app thợ/nhà phân phối · **CK** trang công khai.

## Bộ component (26)

### Khung và điều hướng

**1. Dock đáy** — thấy ở ~24/54 bộ
- Cấu tạo: cao 64px + vùng an toàn; 4–5 ô, icon 20px trên nhãn 13px/500; ô chọn = icon đặc + nền pill màu nhấn nhạt; bản nổi cách mép 12px, bo tròn, một bóng nhẹ.
- Triết lý: chỗ để đi giữa các việc chính, luôn cùng một chỗ cho ngón cái.
- Dùng khi: màn gốc của NT, GĐ, TH. KHÔNG dùng khi: màn con, NB trên máy tính (dùng sidebar 240px), CK (dùng thanh đầu trang). Cấm bản không nhãn cho NT; cấm nút giữa nhô lên làm trang trí.
- Trạng thái: ô có việc chờ mang chấm/huy hiệu số; offline không đổi dock.

**2. Đầu trang màn gốc** — ~12/54
- Cấu tạo: cao 56px; tiêu đề màn 22px/500 trái (hoặc lời chào ngắn), tối đa 2 nút icon 44px phải (thông báo, tài khoản).
- Triết lý: một dòng cho biết "đang ở đâu", không kể chuyện.
- Dùng khi: mọi app có dock. KHÔNG dùng khi: màn bản đồ toàn màn (thay bằng thanh tìm nổi). Không thêm phụ đề giải thích.

**3. Đầu trang màn con** — ~5/54
- Cấu tạo: cao 56px; nút ‹ 44px, tiêu đề 17px/500, tối đa 2 nút phải; không dock bên dưới.
- Triết lý: lối về luôn ở góc trái trên, màn con không mang điều hướng của màn gốc.
- Dùng khi: mọi màn chi tiết/biểu mẫu. KHÔNG dùng khi: màn gốc.

**4. Tab gạch chân / phân đoạn** — ~4/54
- Cấu tạo: cao 44px; nhãn ≤2 chữ 15/500; tab chọn có gạch 2px màu nhấn (gạch chân) hoặc nền pill (phân đoạn 2–3 mục); trên 4 tab cuộn ngang.
- Triết lý: đổi góc nhìn cùng một dữ liệu, không đổi chỗ.
- Dùng khi: NN/NB lọc theo trạng thái, TH theo nhóm hàng. KHÔNG dùng khi: các tab là việc khác nhau (đó là dock); quá 3 tầng tab–chip–chip.

**5. Thanh tìm kiếm** — ~9/54
- Cấu tạo: cao 48px, bo tròn, nền trung tính nhạt, icon kính lúp 20px trái, chữ trong ô 16px; nút lọc tách riêng 48px bên phải (một nút mở sheet).
- Triết lý: một ô nói "muốn gì" thay cho menu nhiều tầng.
- Dùng khi: danh sách >20 mục, bản đồ (nổi trên đỉnh). KHÔNG dùng khi: danh sách ngắn hơn một màn.
- Trạng thái: không kết quả = 1 icon + 1 dòng + 1 nút "Xoá lọc".

**6. Chip lọc / chip gợi ý** — ~6/54
- Cấu tạo: cao 32px nhìn, vùng chạm 44px; bo tròn; nhãn ≤2 chữ 13/500; chip chọn = nền màu nhấn + chữ nền; khe 8px; một hàng cuộn ngang.
- Triết lý: chạm thay vì gõ — người ít gõ vẫn đi tiếp.
- Dùng khi: NT (chọn loại hàng, vùng), CK tra cứu, NB thêm ngữ cảnh. KHÔNG dùng khi: lựa chọn loại trừ có >6 mục (dùng sheet chọn).

**7. Dải tuần / chọn ngày** — ~4/54
- Cấu tạo: 7 ô 44×56, chữ thứ 13px trên, số ngày 15/500 dưới; hôm nay nền pill màu nhấn; ngày có dữ liệu chấm 4px.
- Triết lý: thời gian là trục chính thì đặt nó thành một dải chạm được.
- Dùng khi: lịch nhắc, nhật ký vụ nuôi, chuyến biển. KHÔNG dùng khi: chọn ngày xa (dùng ô ngày mở lịch).

### Số và tiến độ

**8. Thẻ số chính (điểm nhìn)** — ~6/54
- Cấu tạo: chiếm 25–40% màn đầu; số 48–56px/500 tabular (ngoại lệ hiển thị đã chốt 2026-12-05 duy nhất, xem 09 §1), đơn vị 15px hạ dòng, một dòng nhãn 13px; bo 16px; có thể nền đậm duy nhất của màn.
- Triết lý: một con số quan trọng nhất đứng một mình, mọi thứ khác phục vụ nó.
- Dùng khi: NT (điểm đi biển, sóng), NN (tổng cơ sở), GĐ. KHÔNG dùng khi: không có số nào trội — đừng bịa điểm nhìn.
- Trạng thái: đang tải = khung xương đúng hình; lỗi = số cũ + giờ cập nhật + Thử lại; trống = "—" không phải 0.

**9. Lưới thẻ số** — ~4/54
- Cấu tạo: 2 cột điện thoại (4 máy tính), khe 12px, cùng chiều cao; mỗi thẻ: chấm/icon màu + nhãn ≤2 chữ 13px, số 22px/500 + đơn vị 13px, dòng chênh lệch 13px kèm mũi tên (không chỉ màu); viền 1px không bóng.
- Triết lý: cùng một khuôn cho mọi thẻ nên đọc lướt được như bảng.
- Dùng khi: NN/NB bảng chỉ số (tối đa 4 thẻ), NT. KHÔNG dùng khi: các số không cùng loại so sánh được.

**10. Vòng / thanh tiến độ** — ~5/54
- Cấu tạo: vòng 96–120px nét 8px hoặc thanh cao 8px bo tròn; phần đã đạt màu nhấn, nền trung tính; số % 22px giữa vòng.
- Triết lý: tiến độ là một hình đầy dần, hiểu không cần đọc.
- Dùng khi: mục tiêu có đích rõ (liều thuốc, hồ sơ đủ giấy). KHÔNG dùng khi: số không có trần (dùng thẻ số).

**11. Biểu đồ theo giờ/ngày** — ~4/54
- Cấu tạo: cột hoặc chấm, cao 120–160px, cột hiện tại màu nhấn, còn lại trung tính; trục chỉ 3–4 mốc 13px; không lưới dày.
- Triết lý: dữ liệu chính là hình — không khung, không chú thích thừa.
- Dùng khi: sóng/gió theo giờ (NT), sản lượng theo tháng (NN). KHÔNG dùng khi: cần số chính xác từng ô (dùng bảng).
- Trạng thái: thiếu điểm = khoảng trống có nhãn "Chưa có", không nối đường qua.

**12. Viên trạng thái / huy hiệu** — ~5/54
- Cấu tạo: cao 24px, bo tròn, icon 16px + chữ ≤2 chữ 13/500; 4 màu trạng thái (tốt/chú ý/nguy/thông tin), nền nhạt chữ đậm, tương phản 4,5:1.
- Triết lý: trạng thái gắn đúng chỗ nó nói tới, màu không bao giờ đứng một mình.
- Dùng khi: mọi loại. KHÔNG dùng khi: trạng thái yên (không chiếm khối); nhiều viên một hàng — chỉ hiện trạng thái xấu nhất.

### Danh sách và lựa chọn

**13. Hàng danh sách** — ~10/54
- Cấu tạo: cao tối thiểu 56px (48px NB); ảnh/icon 40px bo 8px trái, tên 15/500, dòng phụ 13px một dòng, giá trị/chevron phải; chia dòng 1px, chạm cả hàng; không nút lặp mỗi hàng (ngoại lệ: nút + đặt hàng của TH).
- Triết lý: một khung, chia dòng, cả hàng là một lần chạm.
- Dùng khi: mọi loại. Trên điện thoại thay bảng. KHÔNG dùng khi: cần so cột (máy tính dùng bảng).
- Trạng thái: 20 hàng đầu + "Xem thêm N"; trống; đang tải 5 hàng xương; lỗi giữ dữ liệu cũ.

**14. Thẻ lựa chọn có trạng thái chọn** — ~4/54
- Cấu tạo: cao 72–88px, viền 1px bo 16px; tên 15/500 + phụ 13px trái, giá trị phải, ảnh vật thật góc phải nếu có; chọn = viền 2px màu nhấn + nền nhấn rất nhạt + dấu ✓ (không chỉ màu).
- Triết lý: chọn bằng vật nhìn thấy, trạng thái chọn hiện trên chính thẻ chứ không cần nút riêng.
- Dùng khi: NT chọn gói/tàu/loại hàng, TH chọn biến thể, trang bán gói. KHÔNG dùng khi: NN nhiều dữ liệu (tốn chỗ) — dùng ô chọn.

**15. Ô chọn thay gõ (thẻ biểu mẫu)** — ~2/54
- Cấu tạo: mỗi hàng 56px: icon 20px, nhãn 13px trên giá trị 15px, mũi tên xuống phải; mở sheet/lịch; nhãn luôn trên ô, lỗi báo tại ô viền đỏ + một câu.
- Triết lý: người dùng chọn chứ không gõ.
- Dùng khi: NN chọn tỉnh/xã/ngày, NB, NT. KHÔNG dùng khi: dữ liệu tự do (tên, ghi chú).
- Trạng thái: bắt nhập tối đa 2 ô, còn lại điền sẵn; nguồn chọn lỗi tải = nút Thử lại trong sheet.

**16. Thẻ "việc hôm nay"** — ~6/54
- Cấu tạo: thẻ duy nhất nền đậm (màu nhấn hoặc tối) trên nền nhạt; tiêu đề 17/500, 1–2 dòng dữ liệu 15px, đúng một nút 44px.
- Triết lý: một việc cần làm nổi giữa màn yên tĩnh, mắt rơi đúng một chỗ.
- Dùng khi: GĐ (liều hôm nay), NT (lịch bảo dưỡng tới hạn), TH. KHÔNG dùng khi: đã có thẻ số chính — hai điểm nhìn là không điểm nào.
- Trạng thái: không có việc = ẩn thẻ, không hiện thẻ rỗng.

**17. Băng-rôn + hàng cuộn ngang** — ~4/54
- Cấu tạo: một thẻ lớn ảnh 16:9 bo 16px; dưới là các hàng thẻ 120–160px cuộn ngang, đầu mục 17/500 + nút "Tất cả" phải; mép phải lộ nửa thẻ để gợi cuộn.
- Triết lý: một cấp nổi bật rồi mới đến kho.
- Dùng khi: CK, GĐ (kho truyện), TH (danh mục). KHÔNG dùng khi: NN/NB — cuộn ngang giấu dữ liệu.

**18. Ảnh bìa đầu trang** — ~6/54
- Cấu tạo: ảnh tràn ngang cao 200–240px, nút tròn 44px nền sáng nổi trên ảnh (về, chia sẻ), tên 22/500 ngay dưới ảnh, không chữ đè ảnh.
- Triết lý: vật thật làm nhân vật, giao diện trung tính để vật tự tô màu.
- Dùng khi: trang một sản phẩm/cơ sở (TH, CK). KHÔNG dùng khi: NB, màn danh sách; NT dưới nắng nếu chữ đè ảnh.
- Trạng thái: ảnh lỗi = nền trung tính + icon, giữ nguyên chiều cao.

### Hành động

**19. Nút chính dính đáy** — ~11/54
- Cấu tạo: cao 48px (36px máy tính), toàn ngang trừ lề 16px, bo tròn, màu nhấn, nhãn ≤2 chữ 15/500; biến thể giỏ: số món trái + tổng tiền phải trên cùng thanh; cách đáy vùng an toàn + 12px.
- Triết lý: việc chính luôn ở tầm ngón cái, chỉ có một.
- Dùng khi: biểu mẫu, giỏ (TH), xác nhận. KHÔNG dùng khi: màn chỉ để xem; khi đã có nút chính khác.
- Trạng thái: đang xử lý = vòng quay trong nút + khoá bấm; khoá vì thiếu điều kiện = ghi lý do ngay dưới.

**20. Cặp nút đáy** — ~4/54
- Cấu tạo: điện thoại chia đôi ngang khe 8px, Huỷ trái (viền) – Lưu phải (đặc); hoặc chồng dọc: nút chính đặc trên, nút phụ viền dưới, liên kết chữ cuối; máy tính căn phải.
- Triết lý: thứ bậc nút nói rõ cái nào là đường chính.
- Dùng khi: biểu mẫu, màn đăng nhập. KHÔNG dùng khi: có hơn 3 nút — dồn vào •••.

**21. Thẻ xác nhận** — ~2/54
- Cấu tạo: sheet bo 16px; giá trị quan trọng nhất (giờ, số tiền) 22/500, 2–3 dòng chi tiết 15px, cặp nút đáy; xoá: nói rõ mất gì, nút an toàn chọn sẵn.
- Triết lý: nhắc lại đúng điều sắp xảy ra bằng con số to.
- Dùng khi: đặt lịch, gửi hồ sơ (NN), đặt hàng (TH). KHÔNG dùng khi: thao tác khôi phục được (dùng toast Hoàn tác 8 giây).

**22. Thẻ gói giá** — ~3/54
- Cấu tạo: 2 thẻ lựa chọn (khối 14) cạnh nhau hoặc chồng; giá 22/500, kỳ hạn 13px, gói khuyên dùng mang viên "Nên chọn"; 3 dòng lợi ích có icon ✓; một nút chính dính đáy.
- Triết lý: mắt đi một đường từ lợi ích xuống quyết định.
- Dùng khi: nâng cấp gói (NT dự báo trả phí), CK. KHÔNG dùng khi: NN, NB.

### Bản đồ

**23. Bảng trượt trên bản đồ** — ~4/54
- Cấu tạo: 3 nấc (thấp ~25%, nửa, gần đầy), tay nắm 44px, bo trên 16px, một bóng nhẹ; bản đồ lộ ≥45% khi mở; máy tính thay bằng panel cố định 360px.
- Triết lý: bản đồ là mục lục, dữ liệu kéo lên khi cần rồi trả lại bản đồ.
- Dùng khi: NT có bản đồ. KHÔNG dùng khi: màn không có bản đồ (dùng màn con).
- Trạng thái: mất mạng = bảng vẫn mở bản đã lưu + giờ của bản.

**24. Nút nổi bản đồ / viên điều khiển gập** — ~3/54
- Cấu tạo: tối đa 4 nút tròn 48px (NT) xếp dọc mép phải khe 8px + 1 nút chính 56px; mọi lớp gom vào một nút "Lớp"; điều khiển phụ gập thành một viên, chạm mới mở.
- Triết lý: màn sạch, điều khiển chỉ mở khi cần.
- Dùng khi: NT bản đồ. KHÔNG dùng khi: quá 5 nút — gom lại.

### Trợ lý và màn một lần

**25. Ô hỏi + chip ngữ cảnh** — ~3/54
- Cấu tạo: ô nhập 48px bo tròn dính đáy, nút gửi 44px tròn phải, nút giọng nói 48px cho NT; trên ô 2–3 chip gợi ý ≤2 chữ.
- Triết lý: người ít rành nói ra điều muốn, giao diện gần như trống.
- Dùng khi: NB có trợ lý, GĐ, tra cứu CK. KHÔNG dùng khi: NN cần biểu mẫu và điều hướng rõ — chat không thay được.
- Trạng thái: đang trả lời = ba chấm; lỗi = câu ngắn + Thử lại; offline = khoá ô kèm lý do.

**26. Màn chào / giới thiệu** — ~14/54
- Cấu tạo: một vật/hình ở nửa trên, một câu 22/500 tối đa 2 dòng, một nút chính 48px + một liên kết "Đăng nhập"; chấm phân trang dạng thanh cho trang hiện tại.
- Triết lý: trang trí dồn vào chỗ chỉ xem một lần.
- Dùng khi: lần mở đầu của mọi loại; đây là nơi DUY NHẤT được hiệu ứng vào màn. KHÔNG dùng khi: bất kỳ màn dùng hằng ngày; NN nên bỏ hẳn (vào thẳng đăng nhập).

## Triết lý từng bộ mẫu (54)

| # | Loại app (tên chung) | Triết lý | Đáng học | Tránh |
|---|---|---|---|---|
| 1 | Giao đồ ăn nền tối | Ảnh thật trên, danh sách gọn dưới | Một màu nhấn chỉ cho thứ bấm được | Nền tối + chữ xám nhỏ dưới nắng |
| 2 | Giao đồ ăn nền sáng | Màu thương hiệu = màu chỗ bấm | Thanh giỏ dính đáy có tổng tiền | Mascot chuyển động liên tục |
| 3 | Gọi xe vàng chanh | Chọn bằng thẻ có ảnh vật thật | Trạng thái chọn = viền + nền nhạt | Dòng giải thích dưới tiêu đề |
| 4 | Du lịch – đầu tư nền đổi sắc | Một thẻ ảnh chiếm gần hết màn | Phần còn lại im lặng | Nền đổi màu, icon không nhãn |
| 5 | Cửa hàng áo tập | Sản phẩm là màu duy nhất | Giao diện trung tính, nút đen | Chữ phụ xám nhạt quá nhỏ |
| 6 | Đặt phòng | Biểu mẫu thành hàng chọn | Chọn thay gõ | Ảnh đầu trang cho công cụ |
| 7 | Xem phim | Một băng-rôn rồi đến kho | Thứ bậc nổi bật → duyệt | Cuộn ngang cho dữ liệu quản lý |
| 8 | Gọi xe cam đất | Màn chủ là một câu hỏi | Lối tắt nhỏ quanh ô tìm | Minh hoạ thành phố |
| 9 | Chào app sức khoẻ | Một câu + ba nút theo cấp | Thứ bậc nút rõ | Hiệu ứng ở màn hằng ngày |
| 10 | Pizza | Một thẻ "món hôm nay" đậm màu | Chip trung tính giữ màu nhấn | Chữ trắng nhỏ trên cam |
| 11 | Bản đồ nhật ký du lịch | Bản đồ là mục lục | Bản đồ + bảng kéo | Tem pastel, chữ viết tay |
| 12 | Trang trả phí thói quen | Lộ trình cảm xúc → quyết định | Hai gói + một nút | Nhân vật trang trí |
| 13 | Chào app kết nối | Khoảng trống là thiết kế | Một câu, một nút | Dùng cho màn hằng ngày |
| 14 | Chào app kính lỏng | Vật thể chơi được dẫn tới nút | Tò mò thay lời | Tương phản thấp |
| 15 | Trợ lý sức khoẻ pastel | Một dải đậm giữa nền nhạt | Một điểm nhìn | Pastel mờ dưới nắng |
| 16 | Dinh dưỡng chào mừng | Ảnh cắt nền 2/3 màn | Để vật tự nói | Font hiển thị tròn mập |
| 17 | Thể hình nền tối vàng | Một màu chỉ cho "đang chọn" | Trạng thái đọc tức thì | Nền đen toàn bộ |
| 18 | Thể hình tối xanh chanh | Màu sáng làm đèn hiệu | Phần đang chạy nổi lên | Nút giữa dock nhô lên |
| 19 | Đếm bước xếp hạng | Một số khổng lồ đứng một mình | Hàng nhỏ phục vụ số | Bục xếp hạng trang trí |
| 20 | Hồi phục vận động | Dữ liệu gắn với cơ thể | Số phủ trên hình liên quan | Ảnh phát sáng nặng |
| 21 | Huấn luyện vận động | Nhập bằng chỉ vào hình | Chạm thay danh sách | Khó dùng cho dữ liệu hành chính |
| 22 | Chăm sóc gia đình | Xem trước app khi đã đầy | Hứa bằng hình | Thẻ nổi chồng chéo |
| 23 | Ngày tập yên tĩnh | Một thẻ "kế tiếp" rồi yên | Chữ thường, giọng nhẹ | Băng chuyền tự chạy |
| 24 | Không gian an toàn | Cộng đồng thật thay lời kể | Bằng chứng thay câu chữ | Thẻ nghiêng khó đọc |
| 25 | Trợ lý giọng nói | Cả màn một khối màu | Một câu hỏi, một ô | Không còn điều hướng |
| 26 | Ghi tâm trạng | Lựa chọn đổi màu toàn màn | Biết đã chọn không cần đọc | Màu đứng một mình |
| 27 | Y tế chào mừng | Giới thiệu bằng mảnh giao diện | Dùng chính sản phẩm minh hoạ | Lớp lang chồng nhiều |
| 28 | Sức khoẻ nhập vai | Chỉ số thành chỉ số nhân vật | Động lực việc lặp lại | Trò chơi hoá cho người lớn |
| 29 | Chăm sóc da | Nhãn đậu trên vật thể | Nhãn trên bản đồ/ảnh | Gradient, giọng mỹ phẩm |
| 30 | Công thức nấu ăn | Linh vật gánh cảm xúc | Chữ đen + một màu | Linh vật cho hệ nghiêm túc |
| 31 | Thể hình nhập vai | Tiến độ thành phần thưởng | Huy hiệu tròn cho số | Chữ nhỏ trên nền tranh |
| 32 | Bảng sức khoẻ | Một thẻ tối + thẻ cùng khuôn | Lưới số đọc như bảng | — |
| 33 | Chăm sóc người thân | Quan hệ vẽ thành hình | Huy hiệu góc ảnh = trạng thái | Quá cảm xúc cho hệ nhà nước |
| 34 | Thói quen chuỗi ngày | Một vật + một câu + một nút | Hàng mờ dần gợi danh sách | Dùng ngoài màn chào |
| 35 | Thói quen chìa khoá | Một biểu tượng xuyên suốt | Chấm trang dạng thanh, ô mã | Gradient đen–cam |
| 36 | Kiểm tra triệu chứng | Một câu hỏi + một ô tìm | Chip chạm, nút giọng nói | Ít mật độ cho công cụ |
| 37 | Chạy đêm | Bản đồ đơn sắc, đường phát sáng | Bảng chồng nửa dưới, 3 số | Nhãn hoa 8px |
| 38 | Ghi buổi tập | Màu nóng chỉ ở dải đầu | Ghi xong tự điền dòng sau | Dock không nhãn |
| 39 | Đồng hồ tập trung | Một vật thể là cả giao diện | Điều khiển gập thành viên | Vật trang trí cho hệ nghiêm túc |
| 40 | Thể hình hành tinh | Kết quả thành một thế giới | Số đẩy lên dải trên | Nặng, nhiều màu |
| 41 | Âm thanh ngủ | Chọn bằng vật nhận ra bằng mắt | Nhận diện không cần đọc | Cho hệ nhà nước |
| 42 | Ghi cảm xúc | Màu nền = trạng thái | Thấy dữ liệu không cần đọc | Quá vui cho hệ nghiêm túc |
| 43 | Nhật ký lắc máy | Một cử chỉ thay menu | Màn một vật để chạm | Cử chỉ ẩn làm đường duy nhất |
| 44 | Hẹn giờ ngọn nến | Số trừu tượng thành vật quen | Vật đo tiến độ | Cho màn nhiều bảng |
| 45 | Nhắc uống thuốc | Trang trí chỉ ở màn chào | Thẻ "hôm nay" rõ | Tranh vẽ cho hệ nhà nước |
| 46 | Thể hình linh vật | Linh vật trên nền phẳng trắng | Nền phẳng cho một điểm nhìn | Cho công cụ nội bộ |
| 47 | Phiêu lưu vận động | Số nổi trên bản đồ tranh | Dữ liệu là lớp phủ bản đồ | Phong cách tranh |
| 48 | Truyện trước giờ ngủ | Trắng tuyệt đối + một tranh | Khoảng trắng làm điểm ấm | Cho hệ nhà nước |
| 49 | Rương phần thưởng | Vật, tên, nút — ba thứ | Màn thưởng tiết chế | Lộng lẫy cho hệ nghiêm túc |
| 50 | Nhật ký ăn uống | Một câu chào + một nút | Ô hỏi + chip ngữ cảnh | Chỉ có chat, thiếu điều hướng |
| 51 | Thời tiết chấm | Số to + biểu đồ chấm nửa màn | Dữ liệu chính là hình | Cho màn nhiều bảng |
| 52 | Trợ lý AI | Trang chủ trống, ô hỏi | Thẻ xác nhận "giờ lớn" | Thay biểu mẫu bằng chat |
| 53 | Trang trả phí nhạc | Một đường đọc từ trên xuống | Lợi ích có icon → một nút | Nút gradient |
| 54 | Khám phá chỗ ở | Tìm → nổi bật → duyệt thêm | Cấu trúc ba tầng rõ | Kính mờ giảm tương phản |

## Nguyên tắc rút ra (10)

1. **Một điểm nhìn mỗi màn**: thẻ số chính HOẶC thẻ việc hôm nay HOẶC ảnh bìa — không hai cái cùng lúc (khối 8, 16, 18).
2. **Màu nhấn chỉ cho thứ bấm được và thứ đang chọn**; lựa chọn trung tính (chip, tab chưa chọn) để màu nhấn không loãng.
3. **Trạng thái chọn hiện trên chính vật được chọn** (viền + nền nhạt + ✓), không thêm nút "Chọn".
4. **Chọn thay gõ**: hàng chọn, chip, dải ngày — người ít rành không phải gõ (khối 6, 7, 15).
5. **Cùng khuôn mới đọc lướt được**: mọi thẻ số, mọi hàng danh sách một cấu tạo (khối 9, 13).
6. **Bản đồ là mục lục**: dữ liệu kéo lên rồi trả lại bản đồ, điều khiển gập lại khi không dùng (khối 23, 24).
7. **Trang trí dồn vào chỗ xem một lần**: linh vật, tranh, chuyển động chỉ ở màn chào/thưởng; màn hằng ngày phẳng và yên (khối 26).
8. **Dữ liệu là hình**: số to + biểu đồ không khung thay cho bảng khi người xem cần cảm nhận chứ không cần tra (khối 8, 11).
9. **Việc chính ở tầm ngón cái, chỉ một**: nút chính dính đáy; mọi nút khác thấp hơn một bậc (khối 19, 20).
10. **Nền tối, pastel, kính mờ, chữ xám nhỏ đều thua nắng** — app ngoài trời giữ nền sáng, tương phản 7:1 cho câu an toàn.
