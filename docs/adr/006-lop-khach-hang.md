# ADR 006 — Lớp khách hàng giữa công ty và dự án (phía ai-simple)

- **Ngày**: 2026-12-11 · **Trạng thái**: ACCEPTED (phạm vi đã thu hẹp theo bản phản biện kiến trúc) · **Thi công**: v1.38.0
- **Nguồn**: ADR 0025 của công ty dùng ai-simple (không chép vào đây; ví dụ dùng "khach-a", "khach-b"). Bổ sung ADR 005 (công ty/dự án).

## Quyết định

1. **Một repo thuộc đúng một khách**, khai ở `.ai-simple/bien-che.json › khach`; hồ sơ máy ở `~/.ai-simple-user/khach/<mã>/repo.json`. Khoá nhận diện repo = URL `origin` chuẩn hoá (bỏ giao thức, `user@`, cổng, `.git`, chữ thường), không có remote thì `realpath`; hai bản clone cùng remote là một repo (C8).
2. **Sổ lượt tự mang `khach`** (hàm `append` của `lib/team.js`), không nhận cờ ghi đè. Dòng cũ không có `khach` đọc là "chưa xếp". `team check` FAIL khi một dòng mang khách khác khách đã khai (C7); dòng trước lần chuyển giao gần nhất được miễn.
3. **Chuyển giao khách** (`team khach chuyen … --duyet <tệp>`) cần tệp duyệt (người duyệt + mã lượt + khớp tu/den) và bị từ chối khi chạy trong phiên Claude Code (`CLAUDECODE`, `CLAUDE_CODE_ENTRYPOINT`, `CLAUDE_CODE_SESSION_ID`).
4. **Bộ nhớ công ty chỉ nhận luật chung đã khử tên**: `team hoc-len` là đường duyệt, `agent-memory-verify.sh` quét lại tầng công ty. Danh sách chặn ở dạng băm sha256 từng cụm chữ (`~/.ai-simple-user/chan-bam.json`), có danh sách miễn đóng (tên chủ công ty, tên công ty AI).
5. **Hook rào đường dẫn và hook ra ngoài chỉ PHÁT HIỆN** (`docs/team/rao.jsonl`, `team check` WARN, `doctor` WARN). Không chặn lượt nào.
6. **C9 tối giản**: `team khach kiem-train` loại dòng train thiếu `khach` hoặc thuộc khách ngoài danh sách được phép.

## Giới hạn thật (không over-claim)

- **Lớp chặn thật nằm ngoài ai-simple**: user hệ điều hành / sandbox mỗi khách, proxy ra ngoài theo khách, token MCP riêng từng khách. Hook ở đây là lớp phát hiện; Bash tự dựng đường dẫn (`$X`, `python -c`, `cd` rồi dùng đường dẫn tương đối ở lệnh sau) thoát khỏi nó.
- **Hook có áp cho công cụ của subagent không: CHƯA ĐO.** Đã đo trong fixture: hình dạng stdin giả theo tài liệu công khai (`tool_name`, `tool_input.file_path|path|pattern|command`), phát hiện đúng/không báo oan, ghi sổ không chứa đường dẫn. Chưa đo trên Claude Code thật: (a) PreToolUse của settings dự án có chạy khi công cụ được gọi từ subagent (Task) không, (b) stdin có `agent_id`/`agent_type` không, (c) Grep/Glob có truyền đủ `path`/`pattern` không. Cách đo: đặt `AI_SIMPLE_RAO_TRACE=<tệp>` trong môi trường chạy Claude Code ở một repo đã khai khách, cho một subagent đọc một tệp, xem tệp trace (chỉ ghi tên khoá, không ghi nội dung).
- Tệp duyệt chuyển giao mới được kiểm hình dạng, chưa có chữ ký: ai ghi được tệp thì giả được. Nâng lên chữ ký khoá ngoài tầm agent khi app sinh tệp duyệt (lô B01) tồn tại.
- Danh sách chặn bắt chữ ĐÃ BIẾT; bài học diễn đạt lại nghiệp vụ riêng không có tên thì máy không bắt được — `architect` đọc câu trước khi lên.

## Để lại (nợ có điều kiện)

S3 (`office --all --khach`, C6), S4 (tầng bộ nhớ khách `.claude/ai-simple-khach/` + mục Bộ nhớ ba tầng ở template vai), S11 (lệnh đồng bộ `chan-bam.json` từ công ty AI), S13 (mẫu sandbox + doctor WARN sandbox tắt), hook đặt thành rào mặc định-từ-chối (`.*`, danh sách cho phép, nhánh `mcp__.*`), hook C5 thành chặn. **Điều kiện nâng cấp**: khi có khách ngoài thứ 2–3, hoặc khi đo xong user hệ điều hành trên máy GPU. Mỗi chỗ có `// nợ:` trong `lib/khach.js`.

## Assumptions

- A1. Khách `noi-bo` đi qua đúng các cổng như khách ngoài. A2. Repo chưa khai khách: chỉ WARN (init/update nhắc, `doctor` WARN), lượt ghi "chưa xếp"; không đổi hành vi nào có sẵn.
- A3. `team khach <mã>` tự ghi repo vào `~/.ai-simple-user/khach/<mã>/repo.json` (công ty AI cũng có thể đồng bộ vào đó); không có tệp thì C8 chỉ dựa vào `bien-che.json`.
- A4. Chữ nhận diện ngắn hơn 3 ký tự (sau chuẩn hoá) bị bỏ khỏi danh sách băm để khỏi chặn oan. Tên repo chỉ bị chặn khi đủ đặc trưng (≥ 6 ký tự có `-_.` hoặc số, hoặc ≥ 8 ký tự).
- A5. `tu-rieng.md` (từ riêng của user) nhắc tên khách chỉ WARN ở bước quét tầng công ty.
- A6. Hook phát hiện chỉ được ghép vào `.claude/settings.json` khi repo đã khai khách (mỗi lệnh công cụ tốn một lần chạy `node`).
