# Sổ soát an ninh nguồn ngoài

Luật (chủ chốt 2026-12-10, áp cả khi chính chủ bảo "làm theo/cài/lấy"): repo ngoài phải qua soát an ninh TRƯỚC khi nội hoá ý tưởng, cài, hoặc cho agent chạy. Chỉ `security-expert` ghi kết luận vào sổ. Kết luận gắn với **commit**; đổi commit thì soát lại (diff từ commit cũ là đủ). Quy trình và danh sách kiểm: `skills/security-logic/SKILL.md` §11. Máy: `sh skills/security-logic/source-vet-verify.sh --repo <thư-mục>` (liệt kê chỗ phải đọc tay, KHÔNG phải kết luận) và `--check-ledger` (bắt thiếu dòng sổ / lệch NOTICE).

- **XANH** dùng được cho mục đích đã ghi · **VÀNG** dùng được kèm điều kiện kiểm được (cột điều kiện bắt buộc) · **ĐỎ** không dùng, đã dừng.
- Soát tĩnh (grep + đọc): không chạy script, không cài gói, không mở trang của họ. Kết luận chỉ đúng cho vùng đã đọc; không có câu "an toàn".
- Commit ghi 40 ký tự. Dòng chỉ có 12 ký tự là soát ngày 2026-12-10 khi chưa tra được bản đầy đủ — soát lại thì thay bằng 40 ký tự.
- Mục đích: `y-tuong` (nội hoá ý, viết lại) · `cai` (cài/chạy công cụ) · `agent-chay` (cho agent thực thi theo repo đó).
- Báo cáo đầy đủ của lần soát đầu: `docs/security/soat-nguon-ngoai-2026-12-10.md`. Phủ sóng: A đã phủ (script cài, hook agent, workflow, host mạng, đọc cookie/khoá, ký tự ẩn, cụm injection, LICENSE) · B chỉ trỏ công cụ (CVE phụ thuộc, băm bản phát hành) · C không soát (nhị phân đã build, hành vi lúc chạy, máy chủ của họ). Với `rea`, `paperclip`, `impeccable` chỉ soát bằng mẫu grep trên phần lớn cây.

<!-- so-nguon-ngoai:begin -->
| Repo | Mục đích | Commit đã soát | Ngày | Màu | Điều kiện | Báo cáo |
|---|---|---|---|---|---|---|
| pierridotite/mobile-agent-testers | cai | 98b0cf62e453898380aa66f026a001782654a154 | 2026-12-10 | VÀNG | fork về repo riêng của công ty; chủ tự đọc rồi tự chạy setup.sh (không để agent chạy); ghim Maestro theo phiên bản + sha256 hoặc chạy bước cài trong job không có secret; ghim action theo SHA; app không công khai thì không bật bug_report từ issue công khai | báo cáo §1 |
| morluto/rea | cai | 0bf761c3c96e5b73bc966520f10487eea32242b7 | 2026-12-10 | VÀNG | chỉ cài khi vai reverse-engineer thật cần; chạy `install.sh --dry-run` đọc kế hoạch trước; sau `rea setup` soát diff `~/.claude.json` + cấu hình Codex; đặt NO_UPDATE_NOTIFIER=1; tải Hopper bằng tay từ trang chính thức; chưa kiểm native/, bridge/, third_party/, gói npm so với mã nguồn | báo cáo §2 |
| mvanhorn/last30days-skill | y-tuong | 7b4eb89f74979945734c6c8601ef25f78e5ce476 | 2026-12-10 | VÀNG | chỉ đọc ý tưởng; KHÔNG cài plugin vào phiên có repo công ty (hook Stop đọc transcript sau mỗi lượt); không bật BROWSER_CONSENT/FROM_BROWSER trên máy có phiên đăng nhập công ty; không publish HTML; key chỉ dùng tài khoản thử | báo cáo §3 |
| heydamir/unslop | y-tuong | 8091f22aaf303843caf45528541f746b4767e3de | 2026-12-10 | XANH | LICENSE là CC BY 4.0 (không phải MIT): chép văn bản thì phải ghi công "Damir Sokolovsky" + link repo; ai-simple chưa dùng ý của repo này nên chưa có dòng NOTICE | báo cáo §4 |
| pbakaus/impeccable | y-tuong | 866676875ba92d3c60f4db37c2da0766d5f57f0b | 2026-12-10 | VÀNG | chỉ nội hoá ý tưởng; nếu cài CLI/plugin thì IMPECCABLE_NO_TELEMETRY=1; KHÔNG cài tiện ích Chrome trên máy có phiên quản trị production; không bật chế độ auto; chưa kiểm thân engine Rust và nhị phân phát hành (thay mốc cũ ddd23b18) | báo cáo §5 |
| msitarzewski/agency-agents | y-tuong | dca2ec4dfad654e7e0b355786aa79566ecdeb7d1 | 2026-12-10 | XANH | nội hoá ý tưởng thì XANH; chạy scripts/install.sh là VÀNG (chép agent vào thư mục toàn cục của 15+ công cụ), chưa cho phép | báo cáo §6 |
| DietrichGebert/ponytail | y-tuong | c0e8ebd941cb | 2026-12-10 | XANH | ý tưởng XANH; cài plugin là VÀNG (hook node ở SessionStart/SubagentStart/UserPromptSubmit, ghi ~/.config/ponytail và ~/.claude) | báo cáo §7 |
| Nutlope/hallmark | y-tuong | 04977e15f3df | 2026-12-10 | XANH | chỉ soát ký tự ẩn, script cài, cụm injection | báo cáo §7 |
| anthropics/knowledge-work-plugins | y-tuong | ac1fedc80c31 | 2026-12-10 | XANH | Apache-2.0; có lệnh curl-pipe-bash tải nextflow trong skill bio-research, vùng không dùng | báo cáo §7 |
| github/spec-kit | y-tuong | b10918fb7769 | 2026-12-10 | XANH | — | báo cáo §7 |
| dickwu/apple-design-skill | y-tuong | 244c4464ceac | 2026-12-10 | XANH | thư mục HIG là văn bản của Apple, không dùng | báo cáo §7 |
| Melvynx/video-agent-skills | y-tuong | ac7a3025ac40 | 2026-12-10 | VÀNG | skill bảo agent cài công cụ bên thứ ba bằng lệnh curl-pipe-sh từ treg.to và đăng nhập OAuth Instagram (insta-audit, publish, studio-setup): KHÔNG để agent làm theo; chỉ đọc ý tưởng | báo cáo §7 |
| AgriciDaniel/claude-shorts | y-tuong | a369fad9d842 | 2026-12-10 | XANH | setup.sh cài pytorch, không chạy | báo cáo §7 |
| mutonby/openshorts | y-tuong | 8779f2e6dd15 | 2026-12-10 | XANH | — | báo cáo §7 |
| paperclipai/paperclip | y-tuong | ca056214e80a | 2026-12-10 | XANH | 17k tệp, phần lớn chưa soát; kết luận chỉ cho ý tưởng | báo cáo §7 |
| mattpocock/skills (giả định) | y-tuong | de544d8daf3a | 2026-12-10 | XANH | NOTICE chưa ghi URL thượng nguồn; tên repo là GIẢ ĐỊNH, chủ cần xác nhận; commit là của bản chép trong repo dự án C | báo cáo §7 |
| pbakaus/impeccable | y-tuong | bc91dceb9443dfa14e8c2f4b1e50cfeb30a8d382 | 2026-12-11 | VÀNG | soát lại từ 866676875b (diff 779 tệp): giữ mọi điều kiện dòng 2026-12-10; nạp văn bản skill vào ai-simple thì VIẾT LẠI, bỏ mọi lệnh gọi `scripts/impeccable` (launcher tải engine nhị phân, SKILL.md bảo agent "Follow its directives" của engine, engine in TELEMETRY_NOTICE tự ghi đồng ý), bỏ chế độ `auto` của doctor, không chép `hooks:`/hooks.json/agents; chép câu chữ thì giữ Apache-2.0 + NOTICE của họ (ios.md/android.md gốc ehmo, MIT) | soat-nguon-ngoai-2026-12-11.md §1 |
| leonxlnx/taste-skill | y-tuong | 952435f63acece7d2fcb4b4d3c1786c1c43603e0 | 2026-12-11 | VÀNG | chỉ nội hoá ý, viết lại; KHÔNG chép frontmatter `hooks:` của SKILL.md (Stop hook chạy `node gate.mjs` tới 600 s, dò gate.mjs cả trong thư mục dự án và ~/.claude); không chép scripts/ và assets/ (37 MB, ảnh/biểu tượng bên thứ ba mỗi tệp một giấy phép); không chạy install.sh (symlink vào ~/.claude/skills, ~/.codex/skills); chép câu chữ thì ghi công MIT "Copyright (c) 2026 Leonxlnx" | soat-nguon-ngoai-2026-12-11.md §2 |
<!-- so-nguon-ngoai:end -->

Không soát: fluttercomponentlibrary.com (trang thương mại, không phải git; theo lệnh không mở trang).

## Nhịp soát lại

- Commit định dùng khác commit trong sổ → soát lại (diff từ commit cũ) rồi thêm dòng mới, không sửa dòng cũ lặng lẽ.
- Mỗi quý (`/audit`): so cột commit với HEAD thượng nguồn, ra một dòng kết luận. Repo ĐỎ chỉ xét lại khi chủ yêu cầu.
