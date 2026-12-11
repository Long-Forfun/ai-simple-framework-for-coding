# 05 — Platform Adaptation: 3 thiết bị = 3 design con, không phải 1 design bóp nhỏ

"Responsive" kiểu co giãn cho vừa là tư duy sai. Desktop, tablet, mobile khác nhau về
**công cụ trỏ (chuột vs ngón tay), khoảng cách mắt, tư thế dùng, và thời lượng phiên** —
nên cùng một screen map nhưng mỗi thiết bị là một bản thiết kế riêng, quyết định riêng.

## 1. Breakpoint & tư duy theo thiết bị

| | Mobile < 768px | Tablet 768–1024px | Desktop > 1024px |
|---|---|---|---|
| Trỏ | Ngón tay (to, không hover) | Ngón tay + đôi khi bàn phím | Chuột (chính xác, có hover) |
| Phiên dùng | Ngắn, 1 việc, 1 tay | Trung bình | Dài, đa nhiệm |
| Mật độ | Bằng 1/2 desktop | Trung gian | Cao nhất |
| Thiết kế cho | Hành động nhanh + xem | Xem + nhập vừa | Làm việc thật, nhập liệu nặng |

Khai báo trong DESIGN-SPEC app là **desktop-first** (công cụ nghiệp vụ) hay **mobile-first**
(app người dùng cuối) — thiết bị chính được thiết kế đầy đủ trước, thiết bị kia là design con
có chủ đích, không phải hệ quả của CSS.

## 2. Bảng biến đổi component giữa 3 design con

| Desktop | Tablet | Mobile |
|---|---|---|
| Sidebar đầy đủ (icon + label) | Sidebar thu rail (icon, tooltip) | Bottom tabs 4 job chính + tab "Menu" (TỔNG ≤ 5 — M3 hard max, khớp SKILL.md và 01 §6) |
| Table đầy đủ cột | Table ẩn cột phụ (ưu tiên trong spec) | List card: mỗi hàng thành card 2–3 dòng (title + 2 thuộc tính + badge). KHÔNG scroll ngang table |
| Drawer phải 480px | Drawer phải full-height | Bottom sheet (kéo lên), không drawer ngang |
| Modal giữa màn hình | Modal | Modal nhỏ giữ nguyên; modal form → full-screen page có Back |
| Hover hiện action phụ trên hàng | Action hiện sẵn | Menu ⋯ mỗi card, hoặc swipe action |
| Metric 4 cột | 2×2 | Cuộn ngang snap HOẶC 2×2 — số 1 to nhất, không 4 cái bằng nhau |
| Form 2 cột được phép | 1 cột | LUÔN 1 cột |
| Toolbar đầy: search + filter + sort + export | Search + filter, còn lại ⋯ | Search + 1 nút filter mở bottom sheet |

## 3. Chuột vs chạm — quy tắc cứng

**Chuột (desktop):**
- Hover được dùng làm TĂNG TỐC (hiện action phụ, tooltip, preview) nhưng mọi việc hover làm được
  phải có đường khác làm được (menu, click). Hover là shortcut, không phải cửa duy nhất
- Click target tối thiểu 24×24px, hàng table cao 40–48px. Cursor pointer cho MỌI thứ bấm được
- Hỗ trợ thao tác lực: Enter submit form, Esc đóng overlay, `/` focus search (app dùng hằng ngày)

**Chạm (mobile/tablet):**
- Touch target ≥ 44×44pt (iOS) / 48×48dp (Android) — kể cả icon nhỏ: icon 20px thì vùng bấm vẫn 44px (padding)
- Khoảng cách 2 target phá huỷ ≥ 8px (nút Xoá không dính nút Lưu)
- Thumb zone: primary action và bottom tabs nằm 1/3 dưới màn hình — nơi ngón cái với tới.
  Action phá huỷ đặt NGOÀI thumb zone (góc trên) để khó bấm nhầm
- Không tooltip (không có hover) → thông tin trong tooltip phải hiện sẵn hoặc vào popover chạm
- Swipe action (xoá, archive) luôn có đường thay thế nhìn thấy được (menu ⋯)

## 3b. Ma trận thao tác — mỗi LOẠI ĐỐI TƯỢNG trỏ/chạm được một dòng

**[INV] Ma trận thao tác.** Mọi thứ trỏ hay chạm được đều phải được XÉT đủ cách thao tác. Ma trận khai theo TỪNG LOẠI ĐỐI TƯỢNG (thẻ, dòng, ô số, chip, ảnh, biểu đồ, trường chữ...), không chỉ theo từng màn. Một cú bấm trái không phải là thiết kế thao tác — nhưng XÉT đủ không có nghĩa là GẮN đủ: kết luận đúng cho phần lớn ô là "mặc định" (hành vi gốc của trình duyệt/HĐH). *(ép bởi design-verify.sh: spec có màn mà thiếu mục "Ma trận thao tác" hoặc thiếu cột Chạm / Nhấn giữ / Chuột / Bấm phải / Phím thì BLOCK; header không dấu hoặc tiếng Anh Touch / Long-press / Mouse / Right-click / Keyboard vẫn hợp lệ. Từ v1.39.0 ô Bấm phải trống / "—" trần chỉ WARN — ghi "mặc định, <lý do>")*

**[INV] Mặc định trước, menu riêng phải có ích (v1.39.0).** Nhấn giữ và bấm phải MẶC ĐỊNH để hành vi gốc của trình duyệt/HĐH (link: mở thẻ mới, chép liên kết; chữ: chọn/chép; ảnh: lưu). Chỉ chiếm chúng bằng menu riêng khi menu đó có ích:
- Mỗi mục trong menu riêng phải **bớt ≥ 1 thao tác** so với đường nhìn thấy làm cùng việc, HOẶC là việc **không có đường nào khác** trên màn (vd: ghim, đổi tên tại chỗ trong danh sách dài, chọn nhiều).
- Menu chỉ gồm Mở / Mở thẻ mới / Chép liên kết, hoặc các mục trùng một liên kết/ô đã thấy ngay trên đối tượng, là **lỗi**: nó không bớt click nào và còn cướp menu gốc của HĐH (mất "mở thẻ mới", "chép liên kết", "chọn chữ" thật). Đối tượng là liên kết thì dùng `<a href>` và để menu gốc làm việc đó.
- **Không có menu riêng thì không có nút ⋯.** ⋯ chỉ là cửa nhìn thấy của một menu có ích, không phải đồ trang trí cho đủ luật.
- Mỗi đường thêm qua menu hoặc cử chỉ khai trong bảng **"Đường tắt — bớt được gì"** (mẫu ở `design-spec.md.template`) với cột **Bớt được** = số click/chạm tiết kiệm so với đường nhìn thấy. Bớt được = 0 thì GỠ đường đó, không giữ "cho đủ ma trận". *(ép bởi design-verify.sh: bảng có cột Bớt được mà ô = 0 → BLOCK; menu khai trong bảng chỉ gồm Mở/Mở thẻ mới/Chép liên kết → BLOCK; ô Nhấn giữ/Bấm phải ghi "menu: …" chỉ các mục đó → WARN; có menu riêng mà chưa có bảng Bớt được → WARN)*

**[INV] Chống nghi thức (anti-ceremony, v1.39.0).** Thành phần thêm vào CHỈ để đủ luật (menu cho ô Bấm phải khỏi trống, ⋯ cho có đường thứ hai, cử chỉ cho kín ma trận) là lỗi thiết kế, không phải tuân thủ. Trước mỗi thứ thêm vào, vai thiết kế hỏi **"cái này bớt được gì cho người dùng?"** — trả lời không ra con số hoặc một việc mới làm được thì không thêm. Luật bắt KHAI và XÉT, không bắt GẮN; ô "mặc định, <lý do>" là câu trả lời hợp lệ và thường là câu trả lời tốt nhất.

Mỗi loại đối tượng khai đủ ba nhóm thiết bị:
- **PC:** bấm trái, bấm phải, bấm đúp, rê, kéo thả, phím khi đang chọn.
- **Điện thoại:** chạm, nhấn giữ, vuốt trái/phải, kéo, chụm.
- **Máy tính bảng:** như điện thoại, thêm chuột, bút hoặc bàn phím rời (cột Chuột và Phím áp dụng khi có).

| Loại đối tượng | Hành động | Chạm | Nhấn giữ | Vuốt / kéo / chụm | Chuột (bấm trái, đúp, rê, kéo thả) | Bấm phải | Phím khi đang chọn |
|---|---|---|---|---|---|---|---|
| {{Thẻ tàu}} | {{Mở chi tiết; Ghim}} | {{chạm cả thẻ}} | {{menu: Ghim / Bỏ theo dõi (bớt 2 click so với vào chi tiết)}} | {{vuốt trái: bỏ + Hoàn tác}} | {{bấm mở; rê xem nhanh}} | {{CÙNG menu với nhấn giữ}} | {{Enter, Delete}} |
| {{Ô danh mục (là liên kết)}} | {{Mở}} | {{chạm}} | {{mặc định, menu liên kết của HĐH (mở thẻ mới, chép liên kết)}} | {{—, không có việc vuốt}} | {{bấm mở}} | {{mặc định, menu liên kết của trình duyệt}} | {{Enter}} |
| {{Trường tên}} | {{Sửa tại chỗ}} | {{chạm vào chữ là gõ}} | {{mặc định, chọn/chép chữ của HĐH}} | {{—}} | {{bấm vào chữ}} | {{mặc định, menu chữ của trình duyệt}} | {{F2}} |

Luật:
1. **Hành động quan trọng có ít nhất hai đường** (vd: chạm vào chính đối tượng + phím tắt). Đường thứ hai phải có thật một người dùng (bàn phím, người dùng trình đọc màn hình, người dùng thạo) — không dựng menu ⋯ chỉ để đếm đủ hai. Mở một liên kết đã có hai đường gốc (chạm/bấm + Enter + menu của HĐH).
2. **Cử chỉ là đường tắt, không phải cửa duy nhất.** Mọi việc làm được bằng cử chỉ (vuốt, chụm, kéo xuống, kéo thả, nhấn giữ, bấm đúp, rê chuột) PHẢI có một đường nhìn thấy được làm cùng việc; đường nhìn thấy được là chính đối tượng (chạm thẻ, chạm chữ để sửa) hoặc menu ⋯, không phải một nút riêng cho mỗi việc (xem 03 §7). Người ít rành công nghệ không đoán ra cử chỉ ẩn.
3. **Bấm phải (chuột) và nhấn giữ (chạm): mặc định là hành vi gốc.** Ghi "mặc định, <lý do>" (vd: "mặc định, ô là liên kết — menu của trình duyệt đã có mở thẻ mới/chép liên kết"). Chỉ khi có menu riêng ĐẠT luật "menu phải có ích" ở trên thì hai nơi mở CÙNG một menu, cùng mục, cùng thứ tự. KHÔNG dựng menu riêng chỉ để ô Bấm phải khỏi trống (luật cũ v1.37 "bấm phải không được trống" đã bỏ ở v1.39.0 — nó sinh ra menu lặp đường đã thấy).
4. Điền đủ các cột cho từng loại đối tượng; ô không áp dụng ghi "—" kèm lý do ngắn (vd: "—, không có chuột trên máy này").
5. Cân nhắc đủ bộ cử chỉ trước khi ghi "không có": nhấn giữ, vuốt ngang/dọc, chụm/giãn (bản đồ, ảnh), kéo xuống làm mới, kéo thả đổi thứ tự; trên PC thêm rê chuột (xem trước, gợi ý), bấm đúp, bấm phải, kéo thả, chọn nhiều bằng Shift/Ctrl; phím tắt cho việc làm hằng ngày (Enter, Esc, `/`, Ctrl+K, mũi tên trong danh sách). Hover/vuốt vẫn theo luật §3: tăng tốc, không phải cửa duy nhất.
6. Cử chỉ có thể xung đột với hệ thống (vuốt mép = Back của iOS/Android, kéo xuống = làm mới của trình duyệt): ghi rõ vùng nhận cử chỉ trong ô.

## 4. iOS theo iOS, Android theo Android

Áp dụng khi build app native/hybrid hoặc PWA nghiêm túc. Web thuần: dùng chuẩn web nhất quán
2 nền tảng, chỉ giữ touch target + thumb zone + bottom sheet.

| Quyết định | iOS (HIG) | Android (Material 3) |
|---|---|---|
| Điều hướng về | Nút Back góc trái + swipe cạnh trái | Nút back hệ thống/gesture — KHÔNG cần vẽ nút back riêng trong header |
| Tab chính | Tab bar dưới, icon + label, không đổi vị trí | Bottom navigation, có thể kèm FAB |
| Action chính | Nút trong nav bar trên hoặc trong nội dung | FAB tròn góc phải dưới |
| Picker ngày/giờ | Wheel/sheet kiểu iOS | Dialog calendar Material |
| Confirm phá huỷ | Action sheet trượt từ dưới, nút đỏ | Dialog giữa màn hình |
| Font | SF Pro (system) | Roboto/system |
| Radius & đậm nhạt | Bo lớn, nền mờ, mỏng nhẹ | Bo lớn, màu tonal, đậm hơn |
| Settings | List group bo góc (inset) | List phẳng full-width + divider |

Cập nhật 2025–2026 (kiểm tra lại khi build native mới):
- **M3 Expressive**: navigation drawer đã bị DEPRECATED — tablet/desktop Android dùng nav rail
  collapse/expand; bottom nav bar còn 64dp
- **iOS 26 Liquid Glass**: tab bar nổi ở đáy, có thể thu nhỏ khi scroll; content tràn
  edge-to-edge chạy dưới lớp control kính mờ — thiết kế content phải chịu được việc bị che mép

Nguyên tắc: **user không nên cảm thấy app "lạc loài" trên máy của họ**. Một app Material
trên iPhone gây cảm giác rẻ; một app bắt chước iOS trên Android gây bối rối nút back.
Logic nghiệp vụ + screen map + token màu GIỮ NGUYÊN; chỉ lớp component convention đổi theo OS.

## 5. Kiểm tra 3 design con (nối với 06)

Mọi màn hình trong screen map phải được xem ở 3 viewport: **375×812 (mobile), 768×1024 (tablet),
1440×900 (desktop)** + spot-check 320×568 cho scroll ngang / label wrap / heading tràn (06 §1).
Màn hình chỉ đẹp ở desktop = mới làm xong 1/3 việc.
