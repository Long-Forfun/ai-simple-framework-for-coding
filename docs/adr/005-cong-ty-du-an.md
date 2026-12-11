# ADR 005 — Công ty / dự án: hồ sơ nhân sự, vai lõi cấp người dùng, biên chế theo dự án, PM là phiên chính

- **Ngày**: 2026-12-05 · **Trạng thái**: ACCEPTED (chủ duyệt hướng "ai-simple = công ty, mỗi repo = dự án có PM") · **Thi công**: v1.33.0
- **Quy trình**: một phiên, đo bằng lệnh trên repo nguồn + bản sao dự án A. KHÔNG qua hội đồng.

## Bối cảnh

- Nguyên tắc chủ chốt: *"Mỗi vị trí giống người thật: có VAI TRÒ, có PHẠM VI, có KỸ NĂNG, có BỘ NHỚ."* 27 file agent v1.32 không đồng đều (có file thiếu `skills:`, thiếu mục Kỹ năng, thiếu dòng KHÔNG).
- v1.32 chép đủ 26 vai + context-router vào `.claude/agents/` của MỌI repo. Claude Code nạp `description` của mọi agent nhìn thấy vào mỗi phiên.

## Quyết định

1. **Hồ sơ nhân sự 6 mục cố định** cho mọi template vai: `## Vai trò` · `## Phạm vi` (Làm / KHÔNG làm / Quyền) · `## Kỹ năng` (skill nạp + checklist nghề, gồm "Kỹ năng bổ sung" cũ) · `## Bộ nhớ` (đọc đầu việc / ghi cuối việc `[M-NNN]`) · `## Đầu vào / Đầu ra` · `## Chỉ số`. Cổng `lib/ho-so-nhan-su.js`: repo nguồn thiếu mục → FAIL (trong `npm test`); project tiêu thụ → WARN ở `doctor` (agent project tự viết không bị chặn — fixture chống oan trong self-test).
2. **Vai LÕI cài cấp người dùng** (`ai-simple company install` → `~/.claude/agents/`): `owner-proxy, ba-expert, prototype-planner, ui-expert, frontend-dev, coder, qa, verifier, security-expert, architect`. Lý do chọn: đây là dây chuyền mà một tính năng thường đi qua ở mọi dự án đã quan sát (dự án A, dự án B, dự án C, dự án D — đều có giao diện + logic + kiểm thử + nghiệm thu), cộng bảo mật (mọi dự án có auth) và kiến trúc (vòng tối ưu đội). Vai còn lại phụ thuộc loại dự án (DB, native, video, khách ngoài, máy chủ tự vận hành) nên là **chuyên biệt**: nằm ở kho công ty `~/.ai-simple-user/agents/`, vào repo chỉ khi có trong `.ai-simple/bien-che.json`.
3. **Biên chế theo dự án**: `init`/`update` khi công ty đã cài chỉ chép vai chuyên biệt có trong biên chế (đề xuất tự động theo dấu vết repo: migration → db-expert/srd-expert/privacy-officer/data-analyst; CI/deploy → devops; native → mobile-dev + compat-qa; video → video-producer + mkt-video; `docs/khach-hang` → cskh…). Sửa bằng `team bien-che them|bo <vai>`. `--local` hoặc máy chưa có công ty → chép đủ đội như v1.32 (để người clone repo không có công ty vẫn dùng được). Repo đã có bản chép vai lõi: `update` KHÔNG xoá; `doctor` WARN gợi ý (giữ nếu cần chia sẻ).
4. **Quyết định hai cấp**: `team chot --cong-ty` ghi `~/.ai-simple-user/quyet-dinh-cong-ty.md` (QC-NNN). Hook prompt kiểm lật với cả QC và QD. Dự án đi ngược QC → ghi QD có `ngoai_le: QC-xxx` (không sửa luật chung); QC có ngoại lệ thì không còn nhắc ở dự án đó.
5. **PM = phiên chính** của repo (thay "giám đốc"): mục "PM dự án" trong `CLAUDE.md.template`, `/giao` gọi là PM. Mặc định một người làm; thi đua tốn gấp 2–3 lần token, chỉ khi đủ điều kiện.
6. **Mọi repo biết gọi đội**: `company install` ghép khối `<!-- ai-simple:company start/end -->` (≤ 1500 byte, chỉ thay trong khối) vào `~/.claude/CLAUDE.md`. Hook `UserPromptSubmit` thêm MỘT dòng gợi ý giao theo từ khoá (không in cho câu hỏi/câu ngắn). Hook `PostToolUse` matcher `Edit|Write|MultiEdit` ghi `{kind:"pm-tu-sua", file}` khi phiên chính sửa file ngoài `docs/`; `team kpi`/văn phòng có chỉ số "PM tự làm"; `team check` WARN khi một F-NNN có > 3 file mã do PM sửa mà không lượt giao nào. Không chặn.
7. **Văn phòng tổng** `ai-simple office --all`: mỗi dự án một phòng + KPI gộp theo vai + cảnh báo lật. Chỉ đọc sổ.

## Giới hạn thật (ghi rõ để không over-claim)

- **Subagent không gọi được subagent** — chỉ phiên chính (PM) giao việc được; vai không tự chuyền việc cho nhau.
- **Không ép được 100%**: Claude Code tự quyết giao việc dựa trên `description` của agent + hướng dẫn trong CLAUDE.md. Khối định tuyến, gợi ý hook và chỉ số "PM tự làm" chỉ NHẮC và ĐO; muốn chắc chắn qua đội thì dùng `/giao`.
- **Người clone repo không có công ty** sẽ không thấy vai lõi (chúng nằm ở máy người cài) → repo cần chia sẻ đội cho người khác dùng `init --local` (hoặc giữ bản chép cũ).
- Vai cấp người dùng làm **mọi repo trên máy** (kể cả repo không dùng ai-simple) nạp thêm mô tả 10 vai lõi + khối CLAUDE.md — đây là cái giá có chủ ý, đo ở CHANGELOG v1.33.0.
- Thứ tự ưu tiên agent cùng tên (repo đè cấp người dùng) và trường `agent_id`/`agent_type` trong input hook của subagent theo tài liệu Claude Code — **chưa đo bằng máy trong phiên này**. Code xử lý cả hai trường hợp: có trường → bỏ qua (lính làm); không có → ghi kèm `trong_luot_giao:true` nếu đang có lượt Task mở cùng phiên và không tính vào "PM tự làm".
