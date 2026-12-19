# Bộ nhớ theo vai của agent chuyên gia
<!-- ai-simple-version: 1.29.0 -->

> Mỗi agent của đội hình cố định (`.claude/agents/`: `owner-proxy`, `architect`, `compat-qa`, `vendor-manager`, `optimizer`, `voice-config-expert`, `reverse-engineer`, `email-officer`, `module-packager`, `patch-keeper`, `db-expert`, `mobile-dev`, `prototype-planner`, `proportion-expert`, `doc-writer`, `video-producer`, `mkt-video`, `ba-expert`, `srd-expert`, `ui-expert`, `frontend-dev`, `coder`, `qa`, `devops`, `security-expert`, `verifier`, `sre-monitor`, `cskh`, `data-analyst`, `privacy-officer`, `payment-officer`, `arch-critic`) có MỘT file ở đây: `docs/agent-memory/<tên-agent>.md`.
> File nằm trong git: mọi máy, mọi phiên, mọi công cụ AI đọc cùng một bản; sửa sai bằng `git revert`.
> Đây là nguồn DUY NHẤT của giao thức — file agent chỉ trỏ về đây, không chép lại.

## Hai tầng nhớ (v1.28.0)

| Tầng | Ở đâu | Nhớ gì | Đồng bộ |
|---|---|---|---|
| **Gu của user** | `.claude/ai-simple-user/agent-memory/<vai>.md` (liên kết tới `~/.ai-simple-user/`, `init` tạo) | Cách user muốn vai này làm, **không gắn với project hay khách hàng nào**: "bảng admin luôn dày đặc", "không dùng bóng đổ trang trí" | Mọi repo trên MÁY NÀY. Không lên GitHub (owner chốt 2026-11-26); có git local để hoàn tác |
| **Chuyện của repo** | `docs/agent-memory/<vai>.md` | Thứ riêng của project này: domain, khách hàng, brand, bẫy đã dính | Trong git của repo: mọi máy, mọi phiên |

- **Mâu thuẫn → tầng repo thắng** (NT12 thứ tự ưu tiên: spec/domain của project > gu của user > skill mặc định). Ví dụ gu chung là "dày đặc" nhưng dự án A cho người dùng ngoài biển ngoài trời ghi "chữ to, thưa" → ở dự án A làm theo dự án A.
- **Lên tầng gu của user khi**: user nói thẳng kiểu "từ giờ luôn…/ở đâu cũng…" (`explicit-instruction`), HOẶC cùng một lần sửa lặp lại ở ≥ 2 repo khác nhau. Một lần sửa ở một repo → chỉ ghi tầng repo. Quyết định do khách hàng/brand ép → CẤM lên tầng user.
- **Sửa tầng user xong phải commit vào git local** của nó, để lần sau máy so được lịch sử và còn đường hoàn tác:
  `git -C .claude/ai-simple-user add -A && git -C .claude/ai-simple-user commit -qm "<vai>: <mã> <tóm tắt>"`
- Cổng máy kiểm cả hai tầng: `ai-simple doctor` (tầng user), `agent-memory-verify.sh` (tầng repo).
- **Tầng công ty chỉ nhận luật chung đã khử tên khách (v1.38.0, ADR 006):** lên tầng này qua `ai-simple team hoc-len <vai> <M-NNN>` — máy soát chữ nhận diện khách (danh sách băm ở `~/.ai-simple-user/chan-bam.json`, miễn tên chủ và tên công ty AI), tên repo, đường dẫn tuyệt đối, email, số điện thoại, khoá bí mật; `agent-memory-verify.sh` quét lại tầng này mỗi lần chạy (máy chưa có `chan-bam.json` thì bỏ qua). Viết ở dạng luật chung ("khi gặp loại hệ thống X thì …"), không kể chuyện một khách.
- **Mặc định chỉ trên máy** (lựa chọn gốc của owner). Từ v1.29.0 có đường đồng bộ TUỲ CHỌN qua repo riêng tư của user — xem "Dùng một nhân viên ở nhiều project". Không cấu hình remote thì máy khác và phiên cloud chỉ thấy tầng repo.

## Từ riêng của user (v1.29.0 · nguồn ý tưởng KW-memory)

File `.claude/ai-simple-user/agent-memory/tu-rieng.md` (tầng user, MỌI vai đọc): từ viết tắt, biệt danh, cách gọi riêng của user mà không tra ở đâu ra — "SRD", "QC", tên gọi tắt của một khách hàng. Cùng dạng một-dòng như mọi mục nhớ, `evidence` là câu user giải thích.

- Gặp từ lạ: tra `tu-rieng.md` → tra mục Từ vựng của ba-spec → vẫn không có thì **hỏi user đúng một lần rồi ghi vào**. Đoán nghĩa rồi làm tiếp là lỗi: một từ hiểu sai làm lệch cả một vai.
- Chỉ ghi CÁCH NÓI của user. Thuật ngữ nghiệp vụ của một project thuộc mục Từ vựng của ba-spec project đó, không thuộc file này.

## Bộ nhớ logic theo lĩnh vực (v1.29.0 · tầng user)

Bộ nhớ theo VAI nhớ "vai này ở repo này đã bị sửa gì". Bộ nhớ LOGIC nhớ cái lớn hơn: **cách user tổ chức mọi hệ thống của mình** — "khi gặp X thì làm Y, vì Z". Nó nằm ở `.claude/ai-simple-user/logic/<lĩnh-vực>.md`, áp cho MỌI dự án của user, và nhiều vai cùng đọc một file.

| Lĩnh vực | Nhớ gì | Vai đọc |
|---|---|---|
| `tham-my` | font, màu, hình khối, thứ user thấy xấu — vd "cấm Be Vietnam Pro ở mọi dự án" | ui-expert, prototype-planner, frontend-dev, mobile-dev, video-producer, mkt-video, verifier |
| `nut-va-chu` | số nút mỗi màn/hàng, nút chính, kích thước nút và vùng chạm, tiêu đề, số chữ mỗi nhãn, số dòng, thang cỡ chữ | ui-expert, prototype-planner, frontend-dev, mobile-dev, verifier |
| `cau-chu-ngon-ngu` | ghi chú/hint/trạng thái trống/thông báo lỗi viết thế nào, giọng, từ cấm, thuật ngữ, ngôn ngữ và bản dịch | ui-expert, prototype-planner, frontend-dev, ba-expert, doc-writer, video-producer, mkt-video, owner-proxy, verifier |
| `thiet-bi` | máy tính / máy tính bảng / điện thoại khác nhau ra sao, breakpoint, khi nào thanh dưới khi nào sidebar, bảng thành thẻ | ui-expert, prototype-planner, frontend-dev, mobile-dev, compat-qa |
| `ban-do` | app có bản đồ: tỷ lệ che bản đồ, số nút nổi, bảng lớp, thẻ nổi | ui-expert, prototype-planner, frontend-dev, mobile-dev, compat-qa |
| `mat-do-thong-tin` | tỷ lệ thông tin trên giao diện: dày/thoáng, bao nhiêu khối mỗi màn, chữ giải thích | ui-expert, prototype-planner, frontend-dev |
| `cay-dieu-huong` | cách dựng cây điều hướng: theo đối tượng hay theo vai, số mục cấp 1, tab dưới/sidebar/dock | ui-expert, prototype-planner, ba-expert |
| `video-tai-lieu` | video hướng dẫn, video quảng cáo, tài liệu HDSD: khổ hình, giọng, nhạc, thứ không được quay | video-producer, mkt-video, doc-writer |
| `trai-nghiem` | luồng, số chạm, chữ trên màn, nhãn nút, cách hỏi người dùng | ui-expert, frontend-dev, mobile-dev, ba-expert, owner-proxy, qa, compat-qa, verifier |
| `xac-thuc` | cách đăng nhập, phiên, phân quyền theo loại hệ thống | security-expert, srd-expert, coder, db-expert, architect |
| `quan-tri` | có trang quản trị không, tách hay chung app, quản trị làm gì | architect, srd-expert, ui-expert, ba-expert |
| `du-lieu` | xoá mềm/cứng, migration, ngoại tuyến, đồng bộ | db-expert, srd-expert, coder, mobile-dev, optimizer |
| `trien-khai` | nơi chạy, cách phát hành, thông báo sự cố | devops, patch-keeper, architect, optimizer |
| `loai-he-thong` | "hệ loại này (app cho người ngoài trời / hệ nhà nước nhiều cấp / công cụ nội bộ…) thì tổ chức thế này" | architect, owner-proxy, ba-expert, srd-expert, ui-expert, context-router |
| `cach-lam-viec` | cách user muốn đội làm việc: duyệt ảnh trước commit, hỏi trước khi migrate… | owner-proxy, verifier, qa, architect, vendor-manager |

Dạng một mục giống mọi bộ nhớ khác (cùng cổng `agent-memory-verify.sh`), câu khẳng định viết dạng luật có lý do:

```text
- [M-001] Không dùng font Be Vietnam Pro ở bất kỳ dự án nào — user thấy quá xấu | scope: user | evidence: lời user 2026-12-04 | last_verified: 2026-12-04 | bỏ khi: user đổi ý
- [M-002] Hệ cho người dùng ngoài trời, ít rành công nghệ → đăng nhập bằng SĐT, không mật khẩu; vì … | scope: loai-he-thong:ngoai-troi | evidence: du-an-a <path:dòng> + du-an-h <path:dòng> | last_verified: … | bỏ khi: …
```

Vào bộ nhớ logic khi: user nói thẳng ("cấm ở mọi dự án", "từ giờ luôn…"), HOẶC cùng một cách tổ chức xuất hiện ở ≥ 2 repo của user. Một repo → chỉ ghi bộ nhớ của repo đó. Luật nghề chung (không riêng gu của user) → thuộc skill, không thuộc đây.

Thứ tự ưu tiên: spec/bộ nhớ của dự án > bộ nhớ logic của user > mặc định của skill. Khi dự án đi ngược bộ nhớ logic, vai phải NÊU ra chỗ lệch cho user, không lặng lẽ theo bên nào — có thể dự án đã chốt ngoại lệ, có thể dự án đang sai.

## Nạp trí nhớ từ lịch sử (v1.29.0) — để nhân viên không bắt đầu từ số không

Trí nhớ được nạp sẵn từ những gì user ĐÃ quyết, theo ba nguồn, xếp theo độ tin:

| Nguồn | Lấy bằng | Ghi chú đo 2026-12-04 |
|---|---|---|
| Lịch sử commit + dòng quyết định trong tài liệu | `npx ai-simple seed-scan <repo>… --owner "<tên chủ dự án>" --docs` | đo 2026-12-04 trên 10 repo: commit giàu ở repo ghi quyết định vào tiêu đề (dự án A 55 / 1.510), tài liệu giàu ở repo ghi "đã chốt" trong spec/ADR (dự án C 0 ứng viên commit nhưng 472 dòng tài liệu). Tổng 958 ứng viên |
| Mục Memory của `CLAUDE.md` | đọc trực tiếp | ngắn, đọc tay |
| Sổ `/learn` (`docs/learning/events.jsonl`) | đọc trực tiếp | chỉ có ở repo đã dùng `/learn` |

Quy trình nạp (một repo một lần, `owner-proxy` + `architect` làm, user duyệt):

1. Chạy `seed-scan`, đọc từng ứng viên bằng `git show <sha>` — tiêu đề commit là gợi ý, không phải bằng chứng đủ.
2. Phân vai: quyết định về hành vi → `ba-expert`; về hiển thị → `ui-expert`/`frontend-dev`; về dữ liệu → `db-expert`; về phát hành → `devops`… Sự thật mà nhiều vai cần → KHÔNG vào bộ nhớ, đưa lên spec/app-map.
3. Viết thành mục một-dòng đúng dạng: khẳng định + `evidence: <sha>` + `last_verified` + `bỏ khi`. Không viết được `bỏ khi` thì chưa đủ hiểu để nhớ.
4. Mặc định ghi tầng REPO. Chỉ đưa lên tầng user khi cùng một quyết định xuất hiện ở ≥ 2 repo, hoặc user nói thẳng "ở đâu cũng vậy"; quyết định do khách hàng/brand ép thì cấm.
5. Chạy `agent-memory-verify.sh`, mở PR riêng chỉ chứa file nhớ để user duyệt từng dòng. Trần 40 mục mỗi vai vẫn áp: nạp thứ còn hiệu lực, không nạp nhật ký.

## Dùng một nhân viên ở nhiều project

Một vai mang được trí nhớ sang project khác nhờ tầng user (`~/.ai-simple-user/agent-memory/<vai>.md`): `init` ở project nào cũng liên kết tới cùng kho đó. Muốn có ở máy khác và phiên cloud thì kho phải có remote — một repo RIÊNG TƯ của user:

```bash
git -C ~/.ai-simple-user remote add origin <repo riêng tư>   # user làm một lần, agent không tự thêm remote
npx ai-simple user sync                                       # pull --ff-only rồi push; lệch thì dừng, không tự gộp
export AI_SIMPLE_USER_REMOTE=<repo riêng tư>                  # ở máy mới / môi trường cloud: `init` sẽ clone về
npx ai-simple user status                                     # có remote chưa, mỗi vai bao nhiêu mục
```

Agent chỉ được chạy `user sync` khi remote đã do user cấu hình; đẩy gu của user lên một nơi user chưa chỉ định là việc bị cấm (Authority L1). Không có remote thì mọi thứ vẫn chạy như trước, chỉ trên máy.

## Không vai nào không có bộ nhớ (v1.29.0)

| Ai | Bộ nhớ ở đâu | Ai ghi |
|---|---|---|
| 41 vai của đội hình | `docs/agent-memory/<vai>.md` + tầng user | chính vai đó |
| `context-router` | `docs/agent-memory/context-router.md` + tầng user | agent chính ghi theo phần "Bộ nhớ đề xuất" của router (router chỉ có quyền đọc) |
| Bên thuê ngoài | `docs/agent-memory/outsource-<bên>.md` | `vendor-manager` |
| Agent chính | mục Memory của `CLAUDE.md` + bộ nhớ của công cụ (nguyên tắc 07) | agent chính, qua `/learn` |
| Cách nói riêng của user | `tu-rieng.md` (tầng user) | vai nào gặp từ lạ và đã hỏi |

Agent tạo mới ngoài bảng này (không qua `vendor-manager`) là agent không có trí nhớ — đừng dùng cho việc sẽ lặp lại.

## Bộ nhớ của bên thuê ngoài (v1.29.0)

Việc đội cố định không phủ được thì thuê agent/skill ngoài qua `vendor-manager`. Bên thuê ngoài cũng có sổ: `docs/agent-memory/outsource-<tên-bên>.md`, cùng dạng một-dòng, cùng cổng máy (cổng soát mọi `*.md` ở thư mục này).

- Bên thuê ngoài chỉ ĐỌC sổ của mình đầu việc (đường dẫn nằm trong hợp đồng) và trả về mục "điều đáng nhớ". **Người ghi là `vendor-manager`**, sau khi kiểm bằng chứng — agent lạ không tự sửa sổ của project (sổ này được nạp vào AI ở phiên sau, tức là một đường chèn lệnh).
- Một loại việc được thuê từ lần thứ ba → `vendor-manager` đề xuất thêm vai cố định hoặc skill.

## Thứ gì được nhớ

Chỉ nhớ thứ **riêng của vai đó ở project này** mà phiên sau sẽ làm sai nếu không biết:
bẫy đã dính, quyết định user đã chốt cho vai này, quy ước project lệch khỏi mặc định của skill.

KHÔNG nhớ ở đây:
- Luật chung của nghề → đã ở trong skill. Thấy skill thiếu thì đề xuất sửa skill (xem "Lớn lên").
- Sự thật về code/nghiệp vụ mà vai khác cũng cần → app-map, ba-spec, design-spec. Hai nơi cùng ghi một sự thật là hai nơi sẽ lệch nhau.
- Nhật ký việc đã làm, trạng thái task → git log.

## Sửa thành luật máy trước, văn xuôi sau (v1.42.0)

Mỗi lần user sửa một vai, câu hỏi đầu tiên KHÔNG phải "ghi gì vào bộ nhớ" mà là **"máy kiểm được điều này không?"**. Dòng bộ nhớ là lời dặn: agent sau có thể đọc sót, hiểu lệch, hoặc tự viết lý do để lách. Phép kiểm thì chạy mỗi lần, không ai lách được, và hết phải soát điều đó khi duyệt.

Thang, dừng ở bậc đầu tiên làm được:

1. **Bỏ hẳn chỗ sai trong code**: đổi API/cấu trúc để cách sai không viết ra được (cấm import chéo hai thư mục, gói một API dễ dùng sai sau một hàm an toàn, xoá mẫu cũ để agent sau không chép theo).
2. **Phép kiểm tất định**: luật lint, kiểu dữ liệu, test, script kiểm cấu trúc trong hook/CI, hoặc một tệp cấu hình công cụ (vd thiếu `.prettierrc` nên prettier format lại cả tệp → thêm tệp cấu hình, không ghi nhớ). Thông báo lỗi phải nói **cách sửa gốc**, không chỉ nói "sai".
3. **Đóng gói công thức kiểm chạy thật thành script trong repo** (`scripts/kiem-*.mjs|sh`): chuỗi Playwright, giả lập, đo trên máy thật mà agent phải làm lại nhiều lần. Bộ nhớ chỉ giữ một dòng trỏ tới script. Công thức nằm trong bộ nhớ thì mỗi lần chạy lại tốn token và mỗi lần chép lại lệch một chút.
4. **Văn xuôi** (`loai: van`): chỉ khi điều cần nhớ là gu, phán đoán hoặc bối cảnh mà máy không phân xử được.

Ghi kèm trường `loai: check` khi mục chỉ còn là dòng trỏ tới phép kiểm (evidence = đường dẫn phép kiểm hoặc SHA thêm nó); `loai: van` khi là văn xuôi. Mục cũ không có trường `loai` được tính là văn xuôi. `agent-memory-verify.sh --stats` in tỉ lệ văn xuôi từng vai; `--goi-y-check` liệt kê các mục văn xuôi có dấu hiệu kiểm được (nhắc lệnh, cờ, đường dẫn, mẫu code cấm) để đổi dần. Tỉ lệ văn xuôi phải giảm theo quý, như số lần user sửa.

**Cấm chú thích biện minh.** Agent không được viết comment trong code giải thích vì sao được lách cách làm đúng ("tạm dùng setTimeout vì…", "bỏ qua kiểm vì…"). Comment kiểu đó không ép được ai, lại thành mẫu để agent sau chép và lan khắp repo. Gặp chỗ làm đúng quá khó: dừng, báo trạm trên (đổi API/kiến trúc) hoặc để lại `// nợ: <trần>, <điều kiện nâng cấp>` đúng nguyên tắc 15 — không phải lời biện minh. Repo nào đã bị lây thì thêm phép kiểm chặn mẫu cụ thể đó (bậc 2).

## Dạng một mục (mỗi mục MỘT dòng, máy kiểm được)

```text
- [M-007] <khẳng định kiểm chứng được> | scope: <project|domain:x|component:y> | evidence: <SHA | path:dòng | event> | last_verified: YYYY-MM-DD | bỏ khi: <điều kiện mục này hết đúng> | loai: <check|van>
```

- `loai` (từ v1.42.0, không bắt buộc): `check` khi mục chỉ trỏ tới một phép kiểm máy, `van` khi là văn xuôi. Thiếu thì tính là `van`. Trước khi ghi `van`, đi thang ở mục "Sửa thành luật máy trước, văn xuôi sau".

- `evidence` phải truy được: commit, dòng trong spec, hoặc câu user nói (ghi event bằng `/learn`). Không có bằng chứng thì không ghi.
- `bỏ khi` là điều kiện xoá. Mục không nói được khi nào hết đúng thì sẽ sống mãi và thành tiền đề cũ.
- Mã `M-NNN` tăng dần trong từng file, không tái dùng mã đã xoá (máy chặn: mã mới phải lớn hơn mã lớn nhất ở HEAD).
- **Sửa từng dòng, không viết lại cả file.** Mỗi lần chỉ thêm, sửa hoặc xoá đúng mục cần đổi. Để AI viết lại cả file sau mỗi việc là cách nhanh nhất làm mòn chi tiết và mất bằng chứng (máy cảnh báo khi một lần sửa làm mất quá nửa số mục).

## Vòng đời

| Lúc | Việc | Ai |
|---|---|---|
| Agent bắt đầu việc | Đọc file bộ nhớ của mình. Mục sắp dùng mà quá 180 ngày hoặc code liên quan đã đổi → đối chiếu lại rồi mới tin, sửa `last_verified` | Agent |
| Agent xong việc | Có điều đáng nhớ và đủ bằng chứng → thêm 1 mục. Mục đã sai → xoá ngay (git giữ lịch sử). Không có gì mới → không ghi | Agent |
| User chỉnh bản agent làm | `/learn` ghi event; quyết định thuộc riêng một vai → promote vào file của vai đó | AI + user |
| Trước commit / `doctor` | `sh .claude/skills/ai-simple-product-dev/agent-memory-verify.sh` | Máy |
| Đo xuyên repo | `MEM_DIR=.claude/ai-simple-user/agent-memory MEM_EVENTS=.claude/ai-simple-user/learning/events.jsonl sh .claude/skills/ai-simple-product-dev/agent-memory-verify.sh --stats` (chạy ở gốc repo) — số lần user sửa từng vai, gộp MỌI repo trên máy, theo tháng | AI + user |
| Mỗi quý (`/audit`) | Soát mục SUSPECT; mục lặp ở nhiều project → hồ sơ đề xuất đưa vào skill. Chạy `agent-memory-verify.sh --stats`: số lần user sửa từng vai theo tháng phải giảm; vai nào không giảm sau một quý thì soát lại bộ nhớ và skill của vai đó | AI + user duyệt |

## Điều phối: phiếu giao việc, sổ tiến độ, KPI (v1.29.0 · nguồn ý tưởng AG-orchestrator)

Agent chính là người điều phối. Nó làm ba việc bằng máy, không bằng trí nhớ:

**1. Phiếu giao việc** — mỗi lần gọi một vai, prompt có đủ năm dòng: việc cần làm (kèm mã việc) · đầu vào (đường dẫn file, không chép nội dung) · tiêu chí nghiệm thu kiểm được (AC hoặc lệnh) · điều không được làm · trả kết quả cho trạm nào.

**2. Sổ tiến độ** — `docs/team/runs.jsonl` (trong git), ghi bằng lệnh để dạng dòng không lệch:

```bash
npx ai-simple team log --task T-012 --agent coder --result giao        # lúc giao
npx ai-simple team log --task T-012 --agent coder --result dat         # verifier/qa xác nhận đạt
npx ai-simple team log --task T-012 --agent coder --result chua-dat --note "AC-3 đỏ"
npx ai-simple team log --task T-012 --agent devops --result chan --note "chờ user cho phép deploy"
npx ai-simple team done --task T-012                                   # user đã duyệt
npx ai-simple team status                                              # việc nào đang ở trạm nào
```

Từ v1.31.0 hook Claude Code tự ghi mỗi lượt giao/trả (`kind: bat-dau|xong`, kèm thời gian và tính năng nếu lời giao nhắc `F-NNN`) — lệnh tay ở trên vẫn dùng để ghi kết quả do trạm sau quyết, đóng việc, và dòng `BÁO USER`. Soát dây chuyền: `npx ai-simple team check`; xem trực quan: `npx ai-simple team office`.

Kết quả `dat` / `chua-dat` của một vai do trạm SAU nó quyết (thường là `qa` hoặc `verifier`), không do chính vai đó tự khai.

**Hồ sơ tính năng và vòng hội tụ** (ý tưởng từ github/spec-kit, NOTICE `SK-*`): tính năng mới có hồ sơ `docs/features/NNN-ten/` với mã việc `F-NNN` — dùng mã này khi ghi sổ. Hồ sơ trỏ tới ba-spec, luồng, design-spec, thiết kế ở chỗ chính của chúng, không chép. `verifier` ghi từng tiêu chí chưa đạt vào `con-thieu.md`; agent chính giao lại đúng vai ghi trên dòng đó; lặp tới khi `npx ai-simple feature status F-NNN` báo "đã hội tụ". Luật ba vòng bên dưới vẫn áp cho từng vai.

**3. Luật ba vòng** — một vai nhận `chua-dat` lần thứ ba cho cùng một việc thì `team status` gắn cờ BÁO USER: agent chính dừng giao lại và đưa user quyết (đổi cách làm, đổi vai, hay sửa spec). Giao lại lần thứ tư với cùng lời dặn là đốt thời gian.

**KPI từng vai** — `npx ai-simple team kpi [--since YYYY-MM-DD]`:

| Cột | Nghĩa | Đọc thế nào |
|---|---|---|
| Lượt giao | số lần vai được gọi | 0 cả quý → cân nhắc gộp vai |
| Đạt lần đầu | số việc mà kết quả đầu tiên của vai là `dat` | thấp → vai làm ẩu hoặc phiếu giao việc thiếu |
| Chưa đạt | tổng số lần phải làm lại | cao ở một vai → soát bộ nhớ + skill của vai đó |
| Bị chặn | số lần dừng chờ người | cao → thiếu quyền/quyết định, không phải lỗi của vai |
| User sửa | số lần user chỉnh bản vai làm (từ `/learn`) | phải GIẢM theo tháng |

Ranh giới của lời bảo đảm: máy ép dạng dòng và tên vai; việc agent chính có ghi sổ đủ hay không vẫn là lời dặn. Sổ thiếu dòng thì KPI thấp hơn thật, không cao hơn.

## Vòng tối ưu của đội

| Vòng | Lúc nào | Việc | Ai |
|---|---|---|---|
| 1 — trong việc | `verifier` báo CHƯA ĐẠT | quay lại đúng trạm làm sai, sửa, nghiệm thu lại | agent chính |
| 2 — sau mỗi lần user sửa | user chỉnh bản một vai làm | `/learn` ghi event có tên vai → đi thang "luật máy trước": bỏ chỗ sai trong code / thêm phép kiểm / đóng script; chỉ khi không được mới thêm/sửa đúng một dòng văn xuôi trong bộ nhớ của vai đó | vai bị sửa + `owner-proxy` |
| 3 — hằng tháng / `/audit` | cuối tháng hoặc khi đội lặp lỗi | `agent-memory-verify.sh --stats`: số lần user sửa từng vai phải GIẢM; vai không giảm → soát bộ nhớ + skill; mục lặp nhiều project → đề xuất sửa skill | `architect`, user duyệt |

## Lớn lên theo thời gian (không phình)

Trần 40 mục mỗi vai. Chạm trần là tín hiệu phải làm một trong ba việc, theo thứ tự:
1. Mục đã thành luật ổn định của project → chuyển sang spec/app-map/CLAUDE.md rồi xoá khỏi bộ nhớ.
2. Cùng một mục xuất hiện ở từ ba project khác lĩnh vực → hồ sơ đề xuất sửa skill (NT12 vòng C, owner duyệt).
3. Mục hết đúng theo `bỏ khi` → xoá.

## Ranh giới của lời bảo đảm

Máy kiểm được **hình dạng** của mục (mã, bằng chứng có ghi, ngày, điều kiện bỏ, trần, không tái dùng mã) và cảnh báo hai dấu hiệu xấu (viết lại cả file; cùng một khẳng định nằm ở hai vai — sự thật chung phải lên spec/app-map). Máy không kiểm được bằng chứng có **đúng** không — phần đó là việc của agent `verifier` và của người duyệt diff. Bộ nhớ là nội dung nạp thẳng vào AI: duyệt diff của thư mục này kỹ như duyệt code.
