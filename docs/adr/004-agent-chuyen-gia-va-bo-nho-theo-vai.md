# ADR 004 — Agent chuyên gia vỏ mỏng + bộ nhớ theo vai trong git (đánh giá agency-agents, không cài)

- **Ngày**: 2026-11-25 · **Trạng thái**: ACCEPTED — owner duyệt merge vào main ngày 2026-11-26 · **Thi công**: v1.27.0
- **Nguồn đánh giá**: github.com/msitarzewski/agency-agents tại commit `8ae6164` (2026-11-08), MIT.
- **Quy trình**: một phiên, đọc repo nguồn + đo bằng lệnh. KHÔNG qua hội đồng nhiều agent — ghi rõ để không bị đọc nhầm là án lệ hội đồng.

## Quyết định

Không cài agency-agents. Nội hoá ba ý, viết lại:

1. **Mỗi vai chuyên gia một file agent** — nhưng là vỏ mỏng: vai, ranh giới, dạng trả về. Chuyên môn ở lại trong skill (`ba-flow-logic`, `ui-design-logic`, `ui-ux-triage`, `security-logic`). Bốn agent: `ba-expert`, `ui-expert`, `security-expert`, `verifier`.
2. **Người thẩm định mặc định "chưa đạt"** → `verifier`: lấy tiêu chí từ spec, tự chạy lệnh, lời kể không phải bằng chứng.
3. **Agent có trí nhớ qua phiên** → `docs/agent-memory/<vai>.md`, là file trong git, mỗi mục một dòng có mã + `evidence` + `last_verified` + `bỏ khi`, trần 40 mục, có cổng máy `agent-memory-verify.sh`.

Số bản sắc (nguyên tắc / lớp / skill) KHÔNG đổi: agent là cách đóng gói vai, không phải skill hay nguyên tắc mới.

## Đo được gì ở nguồn (tại `8ae6164`)

| Điều đo | Lệnh | Kết quả |
|---|---|---|
| File có mục "Learning & Memory" | `grep -rlE '^## .*(Learning\|Memory)' --include='*.md' . \| wc -l` | 262 |
| Bộ nhớ thật nằm ở đâu | đọc `integrations/mcp-memory/README.md` | một MCP server ngoài, không kèm theo repo; README chỉ yêu cầu server có 4 tool `remember/recall/rollback/search` |
| Lint agent kiểm gì | đọc `scripts/lint-agents.sh` | frontmatter `name/description/color` là lỗi; các mục nội dung chỉ cảnh báo |
| Cỡ file agent | `wc -l engineering/*.md testing/*.md` | khoảng 200–700 dòng mỗi file |

## Phản biện — vì sao không lấy nguyên

- **"Memory" phần lớn là văn tả vai.** Dòng "You remember…" trong file agent không lưu gì. Phần lưu thật giao cho một MCP server người dùng tự tìm, với chỉ dẫn để mô hình tự quyết nhớ gì. Không có bằng chứng, không hạn dùng, không phạm vi, không nằm trong git nên không duyệt được và không đồng bộ giữa hai máy. Với hệ này đó là đúng lỗi nguyên tắc 12 đã nêu: tiền đề cũ không đánh dấu thì agent vẫn tin.
- **Persona không phải chuyên môn.** Chuyên môn trong file agent là danh sách chung của nghề, cộng giả định stack cứng: `testing-reality-checker.md` chạy `ls resources/views` và một script chụp ảnh không có ở project của ta. Chép về là có lệnh ma.
- **Chép luật vào từng agent là hai nguồn sự thật.** Skill đổi thì agent lệch (bài học #08/#10: copy = drift). Vì vậy agent ở đây chỉ trỏ tới `SKILL.md`.
- **Đội hình lớn tốn routing.** Mỗi agent thêm một description vào context của mọi phiên; vai trùng nhau làm việc chọn agent kém đi. Ta chỉ thêm vai nào đã có skill + cổng máy đứng sau.
- **Điểm mạnh thật của nguồn, ta chưa cần:** một nguồn → convert sang nhiều công cụ với test đầu ra từng byte; manifest phân khu đối chiếu thư mục trên đĩa. Ghi nhận, không làm lúc này vì ta mới có bốn agent.

## Vì sao bộ nhớ là file trong `docs/`, không dùng `memory:` của Claude Code

Đo trên binary Claude Code 2.1.331 (`strings | grep agent-memory`): frontmatter `memory` của subagent có ba phạm vi, `project` lưu ở `.claude/agent-memory/<agentType>/`. Tính năng có thật, nhưng không dùng vì:
- dạng ghi do harness quyết, ta không ép được một-dòng-có-bằng-chứng;
- chỉ Claude Code đọc; file trong `docs/` thì công cụ nào cũng đọc được bằng một lệnh Read;
- chưa đo hành vi nạp (giới hạn dòng, thứ tự) nên không được ghi thành lời hứa.

Đổi lại: agent tốn một lần Read đầu việc.

## Lời bảo đảm và chỗ hở (nói thẳng)

- Máy kiểm **hình dạng** mục nhớ. Bằng chứng có đúng không là việc của `verifier` và người duyệt diff.
- Agent có đọc bộ nhớ và skill đầu việc hay không là prompt-level, chưa có cổng máy.
- `agent-memory-verify.sh` chạy trong `npm test` và `doctor`; **chưa nối pre-commit** và thư mục `docs/agent-memory/` **chưa nằm trong phạm vi lint prompt-injection** của hook. Nợ: nối cả hai sau khi chạy thử trên dự án A ít nhất hai tuần không chặn oan (đổi hook là YELLOW).
- Chưa có số đo hiệu quả (agent có bộ nhớ làm ít sai hơn không). Điều kiện rollback: sau một quý, nếu file bộ nhớ ở project tiêu thụ trống hoặc toàn mục SUSPECT không ai soát → gỡ bộ nhớ, giữ agent.

## Phản biện vòng 2 (cùng ngày, trước khi merge)

Đối chiếu lại agency-agents (HEAD vẫn `8ae6164`, 170.199★ đo qua GitHub API ngày 2026-11-25) và khảo sát khoảng 40 repo về bộ nhớ agent (letta-code, mem0, Graphiti, cognee, MemOS, LangMem, claude-mem, basic-memory), cách tự cải thiện (ACE, DSPy/GEPA, Reflexion, Voyager) và framework điều phối team (crewAI, LangGraph, MetaGPT, agno). Kết luận vòng 1 giữ nguyên: không cài framework nào, bộ nhớ là file trong git. Bốn chỗ hở được vá:

| Chỗ hở của vòng 1 | Vá | Nguồn ý tưởng |
|---|---|---|
| Bước "đọc SKILL.md" chỉ là lời dặn trong prompt; ở repo nguồn đường `.claude/skills/...` còn không tồn tại | Frontmatter `skills:` → Claude Code tự nạp skill vào context agent. Đo trên binary 2.1.331 (`strings`): schema có `skills` "Array of skill names to preload into the agent context". Giữ đường dự phòng Read cho công cụ khác và cho repo nguồn (`skills/<tên>/SKILL.md`) | Docs sub-agents của Claude Code |
| Giao thức nói "không tái dùng mã" nhưng máy không kiểm | `agent-memory-verify.sh` so với HEAD: mã mới ≤ mã lớn nhất ở HEAD → FAIL | — |
| Không có gì ngăn AI viết lại cả file nhớ (mòn chi tiết, mất bằng chứng) | Luật "sửa từng dòng" + WARN khi mất quá nửa số mục so với HEAD | ACE (Agentic Context Engineering): delta update thay vì viết lại, chống "context collapse" |
| "Agent giỏi lên theo thời gian" không đo được | Event `/learn` có trường `agent`; `agent-memory-verify.sh --stats` đếm số lần user sửa từng vai theo tháng | Không nguồn nào trong khảo sát đo chỉ số này — các nguồn chỉ đo benchmark |
| Một sự thật ghi ở hai vai sẽ lệch nhau | WARN khi cùng khẳng định nằm ở ≥ 2 file vai | Bài học #08/#10: copy = drift |

Không làm (có lý do):
- **Bộ đếm helpful/harmful từng mục kiểu ACE**: agent phải tự cập nhật số đếm sau mỗi việc → prompt-level, dễ thành số tự chấm. Thay bằng số đo từ event `/learn` (user thật sửa).
- **Thêm agent UX / user-flow riêng**: user flow nằm trong `ba-flow-logic`, UX nằm trong `ui-design-logic` + `ui-ux-triage`. Tách vai không có skill riêng đứng sau chỉ thêm chi phí chọn agent.
- **Dùng `memory:` của Claude Code**: lý do vòng 1 vẫn đúng. Docs nay xác nhận hành vi nạp (200 dòng hoặc 25KB đầu `MEMORY.md`), nhưng dạng ghi vẫn do harness quyết và chỉ Claude Code đọc.
- **Nối pre-commit**: giữ điều kiện vòng 1 (chạy thử trên dự án A hai tuần không chặn oan).

Chỗ hở còn lại (nêu tên):
- Kiểm tái dùng mã chỉ so với một mốc (HEAD): xoá đúng mã lớn nhất rồi dùng lại chính số đó ở commit sau thì không bắt được.
- `--stats` chỉ đúng khi `/learn` được chạy và ghi `agent`. Không chạy `/learn` thì bảng trống, không có nghĩa là không ai sửa.
- Nạp sẵn hai skill UI làm context ui-expert tăng khoảng 43KB mỗi lần gọi (trước đây agent chỉ Read một trong hai).

## Vòng 3 — hai tầng nhớ (v1.28.0, 2026-11-26)

**Câu hỏi của owner**: cùng một con thiết kế, làm ở nhiều repo, có học và tích luỹ gu của owner không? Vòng 1–2 trả lời: chưa. Bộ nhớ chỉ nằm trong từng repo; một lần sửa vì gu riêng ở repo A không sang được repo B. Đường lên skill (≥ 3 repo khác lĩnh vực, duyệt tay) quá chậm cho gu cá nhân, và đưa gu cá nhân vào skill phát hành là sai chỗ.

**Quyết định**: thêm tầng "gu của user" theo vai, ở `~/.ai-simple-user/agent-memory/<vai>.md`.
- **Nơi lưu**: owner chọn chỉ trên máy, không tạo repo GitHub. Bù lại có git local để hoàn tác, và cổng so được lịch sử.
- **Ưu tiên**: tầng repo thắng khi mâu thuẫn. Đây không phải luật mới, là thứ tự ưu tiên NT12 đã có ("project spec > domain rule > user preference").
- **Ngưỡng lên tầng user**: owner nói thẳng, hoặc cùng lần sửa ở ≥ 2 repo. Quyết định do khách hàng hoặc brand ép thì không được lên.
- **Đo**: sổ event gộp ở tầng user → `--stats` cho số lần owner sửa từng vai, gộp mọi repo trên máy. Đây là chỉ số "chuyên gia của anh giỏi lên".

**Chỗ hở nêu tên**:
- Mac và PC có hai kho riêng, không tự đồng bộ (hệ quả của lựa chọn "chỉ trên máy"). Điều kiện nâng cấp: owner muốn đồng bộ → biến `~/.ai-simple-user` thành clone của một repo riêng tư; cấu trúc không phải đổi.
- Việc chép event vào sổ gộp và commit git local là prompt-level. `doctor` chỉ kiểm hình dạng và lịch sử của những gì đã ghi.
- Agent đọc file ngoài repo qua liên kết: công cụ nào không theo liên kết thì chỉ thấy tầng repo.

## Bổ sung 2026-12-04 (v1.29.0) — đội hình cố định 8 vai

Owner yêu cầu: mỗi repo có một bộ khung agent cố định theo vòng đời việc (BA, đặc tả kỹ thuật, frontend, code, QA, QC), gọi lại đúng vai để nó mang theo thứ đã bị sửa trước đây, thay vì tạo agent mới không có trí nhớ.

Thêm bốn vai, cùng khuôn vỏ mỏng + bộ nhớ hai tầng: `srd-expert`, `frontend-dev`, `coder`, `qa`. QC là `verifier` đã có.

| Vai | Thứ đứng sau (không chép vào agent) |
|---|---|
| `srd-expert` | `tech-design.md.template`, `engineering-standards.md.template`, ADR. **Chưa có cổng máy** — lệch khỏi luật "chỉ thêm vai đã có skill + cổng" ở trên, chấp nhận vì owner yêu cầu thẳng |
| `frontend-dev` | skill `ui-design-logic` + hook 1d/1f |
| `coder` | nguyên tắc 15 trong `CLAUDE.md` + hook 1f |
| `qa` | skill `ui-ux-triage` (phần flow-tester) + bảng Doc + Test sync |

Giá phải trả, nói thẳng: tám description nằm trong context của mọi phiên; hai cặp dễ chọn nhầm là `ui-expert`/`frontend-dev` (thiết kế so với dựng) và `qa`/`verifier` (xây test so với nghiệm thu). Ranh giới ghi ở description và mục Ranh giới của từng vai. Chưa đo tỉ lệ chọn đúng vai — điều kiện rút: `--stats` sau một quý cho thấy một vai không được gọi hoặc bị sửa nhiều hơn main agent tự làm → gộp vai đó lại.

"Trí nhớ" ở đây là file do vai đó đọc đầu việc và sửa cuối việc, không phải nhớ lại hội thoại: mỗi lần gọi vẫn là context mới. Tầng repo (`docs/agent-memory/`) nằm trong git nên có ở mọi máy, mọi tài khoản, mọi phiên cloud. Tầng user vẫn chỉ trên máy — phiên cloud và máy khác không thấy, cho tới khi owner chọn đồng bộ bằng repo riêng tư (chỗ hở đã nêu ở trên).

### Cùng ngày — đánh giá knowledge-work-plugins (không cài) và vai thứ chín

Owner đưa github.com/anthropics/knowledge-work-plugins làm mẫu "công ty đủ phòng ban". Đọc tại `93a4bd1` (Apache-2.0):

| Điều đo | Kết quả |
|---|---|
| Cách tổ chức | mỗi thư mục gốc là một phòng ban (engineering, product-management, design, legal, sales…), bên trong là skill |
| Agent có trí nhớ | không có ở các phòng ban chính; chỉ một plugin đối tác có thư mục `agents/` |
| Bộ nhớ | một skill ở `productivity/`: bảng nóng trong CLAUDE.md + thư mục sâu (từ điển, người, dự án); tra bảng nóng → tra sâu → hỏi user rồi nhớ |
| Cỡ skill kỹ thuật | `system-design` 42 dòng, `testing-strategy` 33 dòng — khung mục của nghề, không có cổng máy |

Lấy hai ý, viết lại: (1) đội hình phủ đủ phòng ban của một công ty phần mềm và có **dây chuyền** giao việc cố định — thêm vai `devops` (đứng sau là nguyên tắc 11: runbook, state-registry, sổ lịch chạy) và ghi thứ tự trạm vào `CLAUDE.md.template`; (2) bộ nhớ giải mã cách nói riêng của user → `tu-rieng.md` ở tầng user, mọi vai đọc, không biết thì hỏi một lần rồi ghi.

Không lấy: nội dung skill (là thứ ADR này đã gọi là "danh sách chung của nghề"; skill của ta cụ thể hơn và có cổng); vai quản lý dự án (subagent không gọi được subagent, nên người điều phối phải là main agent — ghi thành dây chuyền thay vì thêm một vai không làm được việc của nó); các phòng ban không phải làm phần mềm.

### Cùng ngày — owner soát đội hình: thêm bốn vai, model theo vai, vòng tối ưu hiện hình

Owner nêu năm chỗ thiếu. Cách xử từng chỗ và giới hạn thật:

| Owner đòi | Làm gì | Giới hạn nói thẳng |
|---|---|---|
| "một đứa hiểu ý của tôi" | `owner-proxy`: đọc bộ nhớ tầng user của mọi vai + sổ đã chốt, trả bản giao việc mỗi dòng có nguồn; điều không căn cứ thành câu hỏi, không thành yêu cầu | "hiểu ý" = đọc lại điều đã ghi; điều user chưa từng nói thì vẫn phải hỏi |
| quản lý outsource, outsource cũng có bộ nhớ | `vendor-manager` + sổ `docs/agent-memory/outsource-<bên>.md` | subagent không gọi được subagent: vai này viết hợp đồng và nghiệm thu, agent chính là người gọi. Người ngoài không tự ghi sổ (đường chèn lệnh) |
| test ở các bản khác nhau | `compat-qa`: ma trận sáu trục, chọn tổ hợp theo rủi ro | thiết bị thật và cửa hàng ứng dụng không chạy được trong phiên → ghi KHÔNG KIỂM ĐƯỢC, không tính đạt |
| admin architect | `architect`: ADR, chuẩn chung, duyệt thiết kế của `srd-expert`, quản trị nền, chủ vòng tối ưu | trùng một phần với `srd-expert`; ranh giới: toàn hệ thống so với từng tính năng |
| model cho từng vai | `model: inherit` cho vai phán đoán, `model: sonnet` cho vai dựng theo spec | chưa đo chất lượng theo model; `inherit` phụ thuộc phiên chính mở bằng model nào |
| thể hiện vòng tối ưu | bảng ba vòng + sơ đồ dây chuyền trong `CLAUDE.md.template` | vòng 2 và 3 vẫn là prompt-level; số đo duy nhất là `--stats` |

Mười ba vai là nhiều so với luật "chỉ thêm vai đã có skill + cổng" ở đầu ADR. Bốn vai mới đều chưa có cổng máy riêng. Điều kiện rút giữ nguyên: sau một quý, vai nào `--stats` cho thấy không được gọi thì gộp lại.

Vai thứ mười bốn, cùng ngày: `optimizer` (dọn code + tối ưu hiệu năng) theo yêu cầu của owner. Luật riêng của vai: đo trước, đo sau bằng cùng một lệnh; test hiện có xanh cả hai đầu; thay đổi không cải thiện số đo thì gỡ. Tách khỏi `coder` vì hai việc ngược mục tiêu — `coder` thêm hành vi theo AC, `optimizer` bị cấm đổi hành vi.

Vai thứ mười lăm, cùng ngày: `patch-keeper` (canh lỗ hổng và bản vá thư viện). Tách khỏi `security-expert` vì nhịp khác nhau: `security-expert` soát theo từng thay đổi, `patch-keeper` chạy theo lịch. Agent không tự thức dậy — "hằng ngày" cần một thứ đánh thức: mẫu workflow `dep-audit` (chỉ báo) hoặc lịch chạy do user đặt. Vai này không tự merge và không push nhánh phát hành.

### Cùng ngày — rà lại agency-agents tại `dca2ec4`, sổ điều phối, hai vai cuối

Owner yêu cầu rà nguồn này lần nữa và đòi người điều phối theo dõi tiến độ + KPI từng vai.

| Điều đo ở nguồn | Kết quả |
|---|---|
| Số agent phần kỹ thuật / kiểm thử / bảo mật | 66 / 9 / 12 file — phần lớn theo công nghệ cụ thể (Drupal, WordPress, Solidity, visionOS…) không có ở repo của ta |
| Người điều phối | `specialized/agents-orchestrator.md`: giữ trạng thái dây chuyền, vòng dev–QA từng việc, tối đa ba lần làm lại rồi báo lên |
| Bàn giao | `strategy/coordination/handoff-templates.md`: phiếu có ngữ cảnh, sản phẩm cần, tiêu chí nghiệm thu, bằng chứng |
| KPI từng agent | chỉ là văn tả ("success metrics") trong file agent, không có sổ hay lệnh đo |

Lấy: ý người điều phối có sổ + luật ba vòng + phiếu bàn giao → `lib/team.js` và giao thức ở `docs/agent-memory/README.md`. Ta làm phần nguồn không có: sổ là file trong git ghi bằng lệnh, KPI tính bằng máy từ sổ đó.

Thêm hai vai vì số đo ở repo tiêu thụ, không vì nguồn có: `db-expert` (dự án D 1.183 migration + 811 file chạm quyền; dự án C 144 migration có sổ ghi riêng) và `mobile-dev` (dự án A, dự án B, dự án D đều có bản cài điện thoại). Không thêm: code-reviewer (trùng `verifier` + skill review), technical-writer (doc đi cùng commit là việc của mọi vai, có cổng), i18n / data-engineer / pháp lý / marketing (chỉ một repo cần hoặc không phải làm phần mềm → `vendor-manager`).

Giới hạn: KPI chỉ đúng tới mức agent chính ghi sổ đủ; đó là lời dặn, chưa có máy ép. Mười bảy vai — cảnh báo về chi phí chọn vai ở trên càng đúng hơn; `team kpi` có dòng "vai chưa được gọi lần nào" để làm căn cứ gộp.

### Cùng ngày — nạp trí nhớ từ lịch sử, đồng bộ tầng user (tuỳ chọn)

Owner muốn quét toàn bộ git để nạp bộ nhớ cho đội hình và dùng một nhân viên đã nạp ở nhiều project. Hai phần máy: `lib/seed-scan.js` (lọc ứng viên, chỉ đọc) và `ai-simple user sync` + `AI_SIMPLE_USER_REMOTE` (đóng "chỗ hở nêu tên" của v1.28.0 bằng đúng đường đã ghi: kho user là clone của một repo riêng tư).

Quyết định "chỉ trên máy" của owner KHÔNG bị đảo: mặc định giữ nguyên, remote là tuỳ chọn do user tự cấu hình ngoài tầm ghi của agent. Giới hạn đo được: `seed-scan` chỉ giàu ở repo có thói quen ghi quyết định vào tiêu đề commit (dự án A 55; dự án C 0); cụm "không còn" bị loại khỏi mẫu vì 6/6 dòng khớp ở dự án D là mô tả sửa lỗi. Ứng viên không phải mục nhớ — phân vai, viết `bỏ khi`, user duyệt PR chỉ chứa file nhớ.

### Cùng ngày — bộ nhớ logic theo lĩnh vực, bốn vai cuối (Figma, tài liệu, video, video marketing)

Owner chỉ ra bộ nhớ nạp từ lịch sử toàn là sự thật riêng từng repo, trong khi cái cần là LOGIC: "hệ loại này thì xác thực/quản trị/UI ra sao", "font Be Vietnam Pro cấm ở mọi dự án". Thêm tầng `logic/<lĩnh-vực>.md` trong kho nhớ cấp user (giao thức: `docs/agent-memory/README.md` §Bộ nhớ logic), mỗi vai đọc đúng các lĩnh vực của mình. Luật font của skill `ui-design-logic` đổi chỗ cất gu: chỉ một dự án → Anti-references; mọi dự án của user → `logic/tham-my.md` (trước đó án lệ 2026-08-13 chỉ có đường per-project).

Bốn vai cuối theo yêu cầu owner: `prototype-planner` (Figma ↔ design-spec, cây điều hướng, mật độ từng khung), `doc-writer` (HDSD + vận hành), `video-producer` (video hướng dẫn quay từ app thật — dự án A đã có dây chuyền `scripts/video-hdsd/`), `mkt-video` (video quảng cáo). "Chuyên gia test" owner nêu đã có: `qa` + `compat-qa`. Tổng 21 vai.

Giới hạn: connector Figma phải được user kết nối (phiên cloud đo ngày này: kết nối lỗi) — không có thì `prototype-planner` dừng, không vẽ từ trí nhớ. Video cần ffmpeg và giọng đọc của project; đăng lên kênh công khai luôn là việc của user.

Đổi cùng ngày: owner nói rõ "figma" là làm THEO kiểu Figma — từng màn, từng nút, luồng bấm được trên một màn hình, thông minh hơn Figma ở chỗ thể hiện luồng và nối BA với UI — và tự làm, không cần Figma. `figma-expert` đổi thành `prototype-planner`, đứng ngay sau `ba-expert` trong dây chuyền; công cụ `ai-simple flow-map` dựng trang bấm được từ file luồng JSON và kiểm luồng bằng máy. Figma chỉ còn là tham chiếu tuỳ chọn.

Vai thứ hai mươi hai, cùng ngày: `proportion-expert` (tỷ lệ, công thái học, phong thuỷ) theo yêu cầu owner. Con số do máy tính `ai-simple ty-le` ra để lặp lại được. Thứ tự ưu tiên ghi cứng trong vai: luật dễ dùng > con số user đã chốt > tỷ lệ > phong thuỷ. Phong thuỷ là lớp văn hoá/thương hiệu, không có bằng chứng về độ dễ dùng — vai phải ghi rõ điều đó mỗi lần dùng. Công thức mệnh nạp âm (giá trị Can + Chi) đối chiếu đúng 6 năm trong fixture.

### Cùng ngày — đối chiếu github/spec-kit (`be0c8d6`), không cài

Spec Kit lưu sản phẩm từng bước của một tính năng trong `specs/NNN-ten/` (spec, plan, tasks, checklist), có một "hiến pháp" cho dự án và bước `converge` lặp tới khi code khớp spec. Không có bộ nhớ theo vai, gu đi theo user, KPI hay bản mẫu bấm được. Lấy hai ý theo yêu cầu owner: hồ sơ tính năng (`lib/feature.js`) và vòng hội tụ do `verifier` ghi. Khác nguồn: hồ sơ chỉ trỏ tới spec đang sống, không chép — app-map vẫn là nguồn sự thật duy nhất. Không lấy preset/bundle/catalog: `init` + `update` đã đủ cho phạm vi của ta.

## Bổ sung 2026-12-05 (v1.32.0) — bốn vai mới, giám đốc là phiên chính

Đảo một phần câu "không thêm data-engineer / pháp lý" ở trên, vì số đo ở chủ đổi: chủ nêu thẳng khoảng trống "không ai trực giám sát, không ai trực khách", và ba repo tiêu thụ cùng có loại việc lặp lại đã thuê ngoài nhiều lần (luật 3 lần của `vendor-manager`).

| Vai | Vì sao không gộp vào vai cũ |
|---|---|
| `sre-monitor` | `devops` lo phát hành + runbook (ghi, có đường quay lui); trực giám sát là việc ĐỌC hằng ngày, khác quyền và khác nhịp. Gộp thì vai devops vừa đọc vừa được phép sửa prod |
| `cskh` | không vai nào đọc phản hồi khách; `owner-proxy` nghe CHỦ, không nghe khách. Ranh giới khác hẳn: không tự gửi, che dữ liệu cá nhân |
| `data-analyst` | số gửi khách/cơ quan (dự án C báo cáo tỉnh, dự án D KPI, dự án A premium) cần định nghĩa chỉ số + kiểm trước khi trình; `coder` viết truy vấn nhưng không chịu trách nhiệm con số |
| `privacy-officer` | `security-expert` lo lỗ hổng kỹ thuật; thu/giữ/chia dữ liệu cá nhân (CCCD ở dự án C, vị trí ở dự án A, dữ liệu trẻ em ở app gia đình) là câu hỏi mục đích + căn cứ pháp lý |

Không thêm: release-manager (trùng `devops` + `patch-keeper`), product-manager (trùng `owner-proxy` + `ba-expert`), code-reviewer (trùng `verifier`). Giám đốc KHÔNG phải file agent: subagent không gọi được subagent, nên vai điều phối chỉ có thể là phiên chính — thể hiện bằng mục trong `CLAUDE.md.template` + lệnh `/giao`, bàn `giam-doc` trong văn phòng không có template.
