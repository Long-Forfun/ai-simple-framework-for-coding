# Hạt giống bộ nhớ cho đội agent

Rút từ các repo của chủ dự án (ForFish, SDMap, AMS Aqua, IUU, TPLink, SDSentry, Forlife, ForKids). Đây là bản gốc. Agent không đọc thẳng thư mục này mà đọc bản đã nạp vào kho nhớ.

| File | Nội dung | Nạp vào |
|---|---|---|
| `chuan-tham-my.md` | Chuẩn rút gọn: 11 token, 4 loại hệ, 28 luật. 10 mục đã chốt ngày 2026-12-05 | `~/.ai-simple-user/logic/tham-my.md` |
| `luat-tham-my.md` | 92 luật thẩm mỹ gốc, có bằng chứng | tra cứu khi chuẩn rút gọn chưa đủ |
| `luat-logic.md` | 72 luật logic theo loại hệ (xác thực, quản trị, điều hướng…) | `~/.ai-simple-user/logic/<miền>.md` |
| `bo-nho-theo-du-an.md` | 128 mục nhớ theo dự án và vai | `docs/agent-memory/<vai>.md` của từng repo |

## Quyết định ngày 2026-12-05
- Nhận cả 10 mục trong `chuan-tham-my.md`. Ngoại lệ duy nhất: forkid-timeline giữ font Nunito vì là app trẻ em.
- Số chính trên thẻ số được 48–56px, nằm ngoài 4 cỡ chữ (09 §1: gấp 2,5–4 lần chữ thân). Mỗi màn chỉ một số như vậy.

## Cách nạp
Trên máy có repo dự án, sau khi `npx ai-simple update` đã cài đủ 32 vai: chép từng mục vào đúng file đích ở bảng trên, giữ nguyên dòng `[M-NNN] … | evidence: … | last_verified: …`, rồi chạy `sh skills/ai-simple-product-dev/agent-memory-verify.sh` để kiểm định dạng.
