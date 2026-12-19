# 07 — Memory as Feedback

> Khi user feedback lặp lại 2 lần ("đừng commit khi tôi chỉ hỏi", "không touch DB prod") → persist vào memory file, không re-explain mỗi session.

**v2 — 2026-07-28 (hợp nhất vào NT12 v3 vòng B):** NT07 không còn là pipeline học độc lập — nó là **fast-path `explicit-instruction`** của vòng B (nguyên tắc 12 §Vòng B): user nói thẳng/lặp ≥ 2 lần = bằng chứng mạnh nhất, nhảy thẳng mức PROJECT RULE không cần chờ thêm case. Một ladder, một destination table, một nơi ghi — hết cảnh hai pipeline hai ngưỡng cùng ghi một đích. NT07 giữ nguyên vai trò: **format entry, index MEMORY.md, lifecycle** (phần dưới). Khi bản ghi explicit (NT07) và learned-rule inferred (vòng B) cùng scope mâu thuẫn → **explicit thắng**.

**v3 — 2026-12-19 (luật máy trước, văn xuôi sau):** memory là bậc CUỐI, không phải bậc đầu. Mỗi lần user sửa, trước khi persist phải đi thang: (1) bỏ chỗ sai trong code bằng API/cấu trúc; (2) phép kiểm tất định — lint, type, test, script kiểm cấu trúc, tệp cấu hình công cụ — với thông báo lỗi chỉ cách sửa gốc; (3) đóng công thức kiểm chạy thật lặp lại thành script trong repo; (4) chỉ khi không được mới ghi văn xuôi. Lý do: văn xuôi không ép được agent, agent còn tự viết lý do để lách; phép kiểm thì chạy mỗi lần và xoá hẳn một mục khỏi việc duyệt. Code là input lớn nhất của agent, nên mẫu sai còn trong repo sẽ bị chép lại — dọn mẫu cũ là một phần của việc sửa. Chi tiết và trường `loai: check|van`: giao thức `docs/agent-memory/README.md` mục "Sửa thành luật máy trước, văn xuôi sau"; máy đo tỉ lệ văn xuôi: `agent-memory-verify.sh --stats` / `--goi-y-check`. Nguồn ý tưởng: bài nói "All Code Is Slop (Except Mine)" (Lauren Tan, 2026) — 11.000 PR/tháng, revert ~0,5% nhờ biến mỗi lần sửa agent thành kiểm tất định; ý tưởng, không chép nội dung.

---

## Vấn đề / The problem

User dạy AI cùng 1 thứ ngày này qua ngày khác:
- "Tôi muốn confirm trước khi commit" — session 1
- "Đừng auto-push" — session 2
- "Không tự chạy migration" — session 3
- ...

→ User chán, mất niềm tin. AI cần **persistent memory** chứ không chỉ context window.

---

## Giải pháp / The solution

Memory file structure:
```
~/.claude/projects/<project-id>/memory/
├── MEMORY.md                          # Index — link tới các entry
├── feedback_db_safety.md              # Rule: không touch DB prod
├── feedback_commit_flow.md            # Rule: confirm trước commit
├── feedback_classify_logic_request.md # Rule: classify utterance
├── project_<domain>_<topic>.md        # Domain knowledge persist
└── ...
```

`MEMORY.md` là index — root CLAUDE.md inline content của index.

---

## Khi nào persist / When to persist

Trigger persist:
1. **User repeat 2 lần trở lên** — không phải one-off feedback
2. **Behavioral preference** — không phải technical decision (tech decision → ADR)
3. **Cross-task safety rail** — áp dụng cho mọi task, không chỉ task hiện tại
4. **User explicit request** — "ghi nhớ giúp tôi: ..."

Preference suy ra từ **diff được chấp nhận** (user không nói thành lời) KHÔNG đi đường này — đó là vòng B thường (nguyên tắc 12): cần bằng chứng tích lũy (2–3 case độc lập / survival) trước khi thành rule. Đường NT07 chỉ dành cho explicit.

KHÔNG persist:
- Task-specific decision ("commit này dùng feat type") — vì task đã xong
- Context của 1 session ("hôm nay debug bug X") — không cross-session
- Architectural decision → ADR thay vì memory

---

## Format memory entry / Memory entry format

File `feedback_*.md` thường ngắn (50-150 từ):

```markdown
# <One-line title>

**Date**: 2026-04-29
**Trigger**: User nói "..." trong session X (link nếu có)
**Repetition**: 3 lần (session X, Y, Z)

## Rule
1. ...
2. ...

## Áp dụng khi
- ...

## KHÔNG áp dụng khi
- ...

## Liên quan
- ADR: docs/decisions/NNNN-*.md (nếu có)
- Doc: docs/app-map/NN-*.md
```

---

## Index pattern

`MEMORY.md` chỉ là 1 list link, không trùng nội dung file con:

```markdown
- [DB safety](feedback_db_safety.md) — never auto-touch prod
- [Commit flow](feedback_commit_flow.md) — confirm before commit
- [Classify utterance](feedback_classify_logic_request.md) — LOGIC vs REQUEST
- [Auth domain](project_auth_overview.md) — JWT flow + refresh token
```

Root CLAUDE.md inline list này (không inline nội dung từng file con) → AI biết file nào tồn tại + đọc khi cần.

---

## Lifecycle

- **Tạo**: khi trigger persist
- **Update**: khi rule thay đổi (vd "trước đây cho commit auto, giờ không")
- **Merge**: nếu 2 entry overlap → merge thành 1, update index
- **Sunset**: rule không còn áp dụng → đánh dấu `# DEPRECATED 2026-04-29 — replaced by Y` thay vì xoá

---

## Anti-patterns

| Anti-pattern | Hậu quả |
|---|---|
| Persist sau 1 lần | Memory bloat, rule không stable |
| Trùng content giữa MEMORY.md index và file con | Update lệch |
| Memory chứa tech decision | Lẫn với ADR, khó tìm |
| Xoá memory khi sunset | Mất history |
| Memory không có date | Không biết còn fresh không |
| Ghi văn xuôi cho điều máy kiểm được (tên lệnh, cờ, đường dẫn cấm, mẫu code cấm) | Agent đọc sót hoặc lách; điều đó phải soát mãi khi duyệt. Viết phép kiểm thay thế |
| Để agent viết comment biện minh cho cách làm tắt | Comment thành mẫu, agent sau chép theo, cách tắt lan khắp repo |
| Để công thức kiểm chạy thật (Playwright, giả lập) trong bộ nhớ | Mỗi lần chạy lại tốn token và lệch một chút; đóng thành script |

---

## Câu khẩu hiệu / Slogan

> "Đừng dạy AI 2 lần. Lần thứ 2 là viết phép kiểm; chỉ thứ máy không kiểm được mới vào memory."
