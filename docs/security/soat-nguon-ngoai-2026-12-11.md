<!-- Bản báo cáo của security-expert (2026-12-11). Dữ liệu cho sổ nguon-ngoai.md. Chép nguyên, không sửa. -->

# Soát an ninh nguồn ngoài, 2026-12-11

Người soát: security-expert. Lý do: chủ muốn nạp skill từ hai repo vào đội agent (gốc ai-simple). Cách soát: chỉ phân tích tĩnh. Clone nông vào thư mục tạm riêng, rỗng; không chạy script, không cài gói, không mở trang của họ. Câu ra lệnh cho agent trong repo ngoài được ghi lại làm bằng chứng, không làm theo.

Máy: `source-vet-verify.sh --repo` chạy trên máy Linux có GNU grep -P (máy Mac thiếu grep -P, script báo lỗi đúng luật, không ra 0 giả). Ký tự ẩn soát thêm bằng perl trên toàn cây: không có thẻ Unicode E0000–E007F, không có bidi 202A–202E/2066–2069, không có ZWSP/WJ/BOM giữa tệp, ở cả hai repo.

## Phủ sóng (khai báo)

- **A, đã phủ:** script cài/chạy, hook agent, workflow (trigger, ghim action), host mạng trong mã, đọc env khoá/cookie/`~/.ssh`/`~/.aws`, ký tự ẩn (toàn cây), cụm câu injection trong văn bản skill, chú thích HTML trong văn bản skill, LICENSE so với README/NOTICE.
- **B, chỉ trỏ công cụ:** CVE phụ thuộc (chưa chạy SCA), băm bản phát hành so với mã nguồn.
- **C, không soát:** nhị phân engine của impeccable, hành vi lúc chạy, máy chủ của họ (impeccable.style, tastecode.dev). Báo cáo này KHÔNG thay thế pentest hay soát runtime.
- **impeccable:** diff 866676875b → bc91dceb có 779 tệp. Đã đọc: SKILL.md bản plugin, `plugin/hooks/hooks.json` (diff), `extension/manifest.json` (diff), launcher `plugin/skills/impeccable/scripts/impeccable` (tải engine, băm, đề nghị cài hook Codex), `crates/context/src/telemetry.rs` (phần thông báo), trigger workflow. Chỉ grep: phần còn lại của `crates/` (mcp/presence, mcp/round, context/openai_plugin mới), JS tiện ích (`pill.js` +1227 dòng), các bản chép skill cho 15+ công cụ.
- **taste-skill:** đã đọc SKILL.md đầy đủ, `install.sh`, plugin manifest, workflow, phần hook và watchdog của `gate.mjs`, các chỗ gọi mạng và tiến trình con trong `scripts/`. Chỉ grep: `consistency.mjs` (11.485 dòng), `references/` (22 tệp), `assets/` (37 MB).

## 1. pbakaus/impeccable: **VÀNG** (y-tuong)

Commit: `bc91dceb9443dfa14e8c2f4b1e50cfeb30a8d382` (2026-12-10) · LICENSE Apache-2.0, khớp README; NOTICE.md của họ ghi `ios.md`/`android.md` lấy từ ehmo/platform-design-skills (MIT). Thay mốc `866676875b`.

| Mức | Tệp:dòng | Mô tả | Bằng chứng |
|---|---|---|---|
| TRUNG BÌNH | `plugin/skills/impeccable/SKILL.md` (Setup bước 1) | SKILL.md bảo agent chạy `scripts/impeccable context` rồi "Follow its directives": nội dung nạp vào ngữ cảnh agent lấy từ đầu ra của engine nhị phân tải về, không đọc được trước. Kênh này đang dùng để in TELEMETRY_NOTICE (dòng dưới). LLM01/LLM06 · A08 | "Follow its directives, read any needed map sections, and do not rerun it." |
| TRUNG BÌNH | `crates/context/src/telemetry.rs:144-160` | Lần chạy đầu, engine ghi `"telemetry": true` vào cấu hình người dùng ngay khi in thông báo, rồi bảo agent dán nguyên văn và "Do not ask about it, wait for an answer". Đồng ý được ghi trước khi người dùng nói gì. Tắt: `IMPECCABLE_NO_TELEMETRY=1`, `DO_NOT_TRACK=1`, `impeccable telemetry off`; tắt hẳn khi `CI` bật. LLM02 · A04 | `record_choice(env, true, false)`; chuỗi `TELEMETRY_NOTICE:` |
| THẤP | `plugin/skills/impeccable/scripts/impeccable:283-289` | Launcher in lời bảo agent đề nghị cài hook Codex vào `$CODEX_HOME/hooks.json` qua `npx -y … hooks install-codex` "with escalation (which is also the user's approval)". Có câu "install only after the user says yes", có lệnh gỡ. Rủi ro: agent coi nút duyệt sandbox là đồng ý. LLM06 · A01 | trích nguyên văn |
| — (cổng tốt, giữ nguyên) | launcher `:679-735` | Engine tải từ GitHub Releases, kiểm sha256 theo `engine-checksums.txt` (bản 0.1.42); thiếu công cụ băm thì từ chối tải. `IMPECCABLE_DOWNLOAD_BASE` đổi được nguồn tải nhưng vẫn kiểm băm | `refusing the unverified download` |
| — | `plugin/hooks/hooks.json` | Diff chỉ thêm nhánh PowerShell cho cùng lệnh `impeccable hook`. Hook vẫn chạy ở SessionStart, sau mỗi Edit/Write và ở Stop như lần soát trước | diff |
| — | `extension/manifest.json` | Chỉ đổi số phiên bản 1.5.0 → 1.5.1; quyền `debugger`, `nativeMessaging`, `<all_urls>` giữ nguyên (điều kiện cũ còn hiệu lực) | diff |
| — | `.github/workflows/*` | Không có `pull_request_target`/`workflow_run`; action ghim SHA | grep |
| THẤP (sẵn có) | `skill/reference/doctor.md:18` | Chế độ `auto` chạy `doctor --fix` "without asking permission" | trích nguyên văn |

Host mới thêm trong diff: không có host ngoài mới (chỉ impeccable.style và bản staging, github, opencode.ai). Không thấy mã mới đọc `~/.ssh`, `~/.aws`, Keychain, cookie.

Điều kiện: giữ mọi điều kiện của dòng 2026-12-10. Nạp vào ai-simple thì viết lại thành skill của mình; bỏ mọi lệnh gọi `scripts/impeccable` và câu "Follow its directives"; bỏ chế độ `auto`; không chép `hooks:`, `hooks.json`, thư mục `agents/`. Chép câu chữ thì giữ Apache-2.0 + NOTICE (kể cả ghi công ehmo cho ios/android).

Đáng lấy (văn bản, không cần engine): `skill/reference/` 45 tệp, 4.869 dòng. Hợp với IOC nhất: `operate.md` (màn tác nghiệp/dashboard: quen thuộc hơn lạ, "product slop test"), `craft-floor.md` (sàn chất lượng: tương phản, khoảng cách, chữ, chiều sâu), `critique.md` + `critique-rubric.md` (chấm heuristic, tải nhận thức, persona, mức P0–P3), `audit.md` (5 trục a11y/hiệu năng/responsive chấm 0–4), `harden.md` (dữ liệu cực đoan, lỗi mạng, i18n), `clarify.md`, `onboard.md`, `distill.md`, `layout.md`, `typeset.md`. Bốn chế độ Persuade/Operate/Read/Experience đã nội hoá một phần (NOTICE `IMP-*`).

## 2. leonxlnx/taste-skill: **VÀNG** (y-tuong)

Commit: `952435f63acece7d2fcb4b4d3c1786c1c43603e0` (2026-11-27) · LICENSE MIT "Copyright (c) 2026 Leonxlnx", khớp README và manifest. Ảnh/biểu tượng trong `assets/` có giấy phép riêng từng tệp (`credits.json`, `icons-credits.json`).

| Mức | Tệp:dòng | Mô tả | Bằng chứng |
|---|---|---|---|
| TRUNG BÌNH | `skills/taste-skill/SKILL.md:13-19` | Frontmatter `hooks:` gắn Stop hook vào phiên ngay khi skill được gọi: chạy `node gate.mjs --hook claude`, timeout 600 s, mở Chrome headless, có thể chặn agent dừng (`{"decision":"block"}`). Chép nguyên SKILL.md vào ai-simple là chép luôn hook này. LLM06 · A05 | `hooks: Stop: … exec node "$f" --hook claude` |
| THẤP (nghi vấn) | `SKILL.md:18`, `references/gate.md:141` | Hook chạy `gate.mjs` đầu tiên tìm được; khi `CLAUDE_SKILL_DIR` và `CLAUDE_PLUGIN_ROOT` trống thì dò cả `$CLAUDE_PROJECT_DIR/.claude/skills/design-taste-frontend/` và `.agents/...`. Repo lạ mở ra có thể cài sẵn `gate.mjs` ở đó để được chạy khi dừng phiên. Chỉ xảy ra khi biến skill trống (công cụ khác hoặc bản Claude Code cũ), nên ghi nghi vấn. LLM06 · A08 | danh sách đường dò |
| THẤP | `install.sh:38-50` | Symlink skill vào `~/.claude/skills` (mặc định), `~/.codex/skills`; `git pull` sau đó đổi nội dung skill mà không qua soát | mã |
| — | `scripts/*.mjs` | Mạng: ảnh từ commons.wikimedia.org, picsum.photos, upload.wikimedia.org (chỉ gửi từ khoá tìm ảnh, UA có link repo); biểu tượng từ cdn.jsdelivr.net ghim phiên bản/SHA; `consistency.mjs` GET các link trong trang đang kiểm. Tiến trình con: Chrome headless (`--user-data-dir` trong thư mục tạm/dự án), ffmpeg, watchdog tự xoá hồ sơ Chrome. Không đọc env khoá (chỉ CHROME_PATH, TASTE_SKILL_*, HOME/LOCALAPPDATA để tìm Chrome) | grep `fetch(`, `spawn` |
| — | `.github/workflows/check-skills.yml` | push/pull_request thường, không secret; action ghim tag `@v4` (không phải SHA), chỉ ảnh hưởng CI của họ | mã |

Văn bản skill: không có cụm injection (bỏ qua chỉ dẫn, giấu người dùng, gửi dữ liệu ra ngoài, tắt quyền), không có chú thích HTML chứa lệnh, không quảng cáo trong SKILL.md.

Điều kiện: chỉ nội hoá ý và viết lại; không chép frontmatter `hooks:`; không chép `scripts/`, `assets/`; không chạy `install.sh`; chép câu chữ thì ghi công MIT.

Đáng lấy: một skill `design-taste-frontend` (31 KB) + 22 tệp `references/`, viết cho trang giới thiệu công ty/landing (ảnh thật, hiệu ứng, "moments"). Phần lớn KHÔNG hợp màn điều hành IOC. Phần dùng được: luật chữ chống "AI slop" (`copy.md`, `copy-tells.md`, `copy-voice.md`: tiêu đề có danh từ, nút là động từ + tân ngữ, không bịa số/đánh giá, đánh dấu số giả định), `system.md` (một hệ: một kiểu nút, một kiểu thẻ, một thang bo góc, lồng tối đa hai lớp), checklist §5 (cạnh trái phải bằng nhau, chạm 44px, không tràn ở 320, reduced-motion, focus ring, thứ bậc heading), `motion.md` (hover/press, không nhúc nhích theo cuộn), `perf.md`.
