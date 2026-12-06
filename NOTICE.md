# NOTICE — nguồn ý tưởng đã nội hoá / Idea provenance

> Repo này KHÔNG chứa code hay văn bản sao chép từ các dự án dưới đây. Các luật liên quan là
> **ý tưởng được viết lại hoàn toàn** bằng tiếng Việt, theo cấu trúc và tiêu chí riêng của ai-simple,
> qua hội đồng phản biện 2026-08-13/14 (docs/adr/002). Mỗi luật nội hoá mang mã nguồn-ý-tưởng
> (`PT-*` / `HM-*` / `IMP-*` / `AG-*`) + dòng "ép bởi <enforcer>"; `scripts/rule-enforcer-gate.js` kiểm
> enforcer đó có thật.
>
> QUY TẮC CỦA FILE NÀY: ghi **commit** đối chiếu — CẤM ghi version string hay bất kỳ con số
> đếm-được nào của thượng nguồn (số gate/rule/command). Lý do đo được: số gate tự khai của một
> nguồn từng đi 70 → 57 → 58 trong 48 giờ, và tại đúng commit đối chiếu, hai file trong cùng cây
> ghi hai con số khác nhau. Ta đếm gate của ta.

| Mã | Dự án | License | Commit đối chiếu (ngày) | Ý tưởng đã nội hoá (viết lại — vị trí trong repo) |
|---|---|---|---|---|
| `PT-*` | Ponytail — github.com/DietrichGebert/ponytail | MIT | `2ed6c52` (2026-08-07) | Thang quyết định chống over-engineering, guardrails không-được-lười, marker nợ có điều kiện nâng cấp → `methodology/15`, `templates/CLAUDE.md.template` §Quy tắc viết code, hook 1f |
| `HM-*` | Hallmark — github.com/Nutlope/hallmark | MIT | `13ac0ec` (2026-08-06) | Gate anti-slop phổ quát (metric bịa, fake chrome, focus, contrast-cặp, nested card, caps-leading...) → `skills/ui-design-logic` 06 §2 + 02/03/04, hook 1d |
| `IMP-*` | Impeccable — github.com/pbakaus/impeccable | Apache-2.0 | `ddd23b18` (2026-08-13) | Ý "token ngoài hệ đã khai" (gate type-ramp), semantic HTML, browser surfaces, mode theo mục tiêu người xem (enum Type), motion chỉ transform/opacity → hook 1d + `ui-design-logic` 01 §7, 04 §3/§4b/§6 |
| `AG-*` | The Agency — github.com/msitarzewski/agency-agents | MIT | `8ae6164` (2026-11-08); đọc lại tại `dca2ec4` (2026-12-05, v1.32.0) cho `AG-sre`, `AG-data-privacy-officer`, `AG-privacy-engineer`, `AG-product-feedback-synthesizer`, `AG-data-visualization-engineer`, `AG-minimal-change-engineer`, `AG-mobile-release-engineer`, `AG-i18n-engineer` → vai `sre-monitor`/`privacy-officer`/`cskh`/`data-analyst` + mục "Kỹ năng bổ sung" của `coder`/`mobile-dev`/`frontend-dev` (viết lại, không chép); đọc tại `dca2ec4` (2026-12-03) cho `AG-orchestrator`: ý "người điều phối giữ trạng thái dây chuyền, làm lại tối đa ba lần rồi báo lên" + ý "phiếu bàn giao" → `lib/team.js`, `docs/agent-memory/README.md` §Điều phối | Ý "mỗi vai chuyên gia một file agent", ý "người thẩm định mặc định chưa đạt, đòi bằng chứng", ý "agent mang trí nhớ qua phiên" → `templates/*-expert.agent.md.template`, `templates/verifier.agent.md.template`, `templates/agent-memory-README.md.template`; ép bởi `skills/ai-simple-product-dev/agent-memory-verify.sh`. Phần KHÔNG lấy và lý do: `docs/adr/004` |
| `KW-*` | Knowledge Work Plugins — github.com/anthropics/knowledge-work-plugins | Apache-2.0 | `93a4bd1` (2026-12-03; đọc lại cùng hash 2026-12-05, v1.32.0: `KW-deploy-checklist`, `KW-incident-response`, `KW-testing-strategy`, `KW-tech-debt`, `KW-write-spec`, `KW-kb-article`, `KW-ticket-triage`, `KW-draft-response`, `KW-customer-research`, `KW-validate-data`, `KW-analyze`, `KW-compliance-check` → mục "Kỹ năng bổ sung" của `devops`/`qa`/`patch-keeper`/`ba-expert`/`doc-writer` và bốn vai mới; chỉ ý, viết lại tiếng Việt) | Ý "tổ chức theo phòng ban như một công ty" → đội hình cố định + dây chuyền giao việc trong `templates/CLAUDE.md.template`; ý "bộ nhớ giải mã cách nói riêng: không biết thì hỏi một lần rồi nhớ" (`KW-memory`) → `tu-rieng.md` tầng user, giao thức ở `docs/agent-memory/README.md`. KHÔNG lấy nội dung skill (danh mục chung của nghề, không có cổng máy) |
| `SK-*` | Spec Kit — github.com/github/spec-kit | MIT | `be0c8d6` (2026-12-04) | Ý "mỗi tính năng một thư mục lưu sản phẩm từng bước" + ý "vòng hội tụ: so code với spec, thêm việc còn thiếu tới khi đủ" → `lib/feature.js`, `verifier` §Vòng hội tụ. Khác nguồn: hồ sơ chỉ trỏ tới spec đang sống trong app-map (không chép), việc còn thiếu do người thẩm định độc lập ghi |
| `FCL-*` | Flutter Component Library (Zee Palm) — fluttercomponentlibrary.com | sản phẩm thương mại, không chép | quan sát trang công khai 2026-12-05 | Chỉ ý tưởng nguyên tắc nhìn được từ ảnh trình bày: một điểm nhìn chính mỗi màn, lưới thẻ số đều, một màu nhấn, ảnh và dữ liệu như thật, đổi bố cục theo khổ, thử ở 4 khổ điện thoại → `skills/ui-design-logic/references/09-lam-cho-dep.md`; cấu tạo và lý lẽ 26 component gộp từ 54 bộ mẫu → `references/10-bo-component.md` + `assets/bo-component.html` (viết lại, không tên sản phẩm). Không dùng mã, ảnh hay tài sản nào của họ |
| `ADS-*` | Apple Design Skill — github.com/dickwu/apple-design-skill | MIT (phần tác giả; trang HIG chép kèm là văn bản của Apple, KHÔNG dùng) | `f3379ac` (2026-12-04) | Cách tổ chức một lần soát: hai vai giữ chuẩn/giữ cá tính, chốt luận điểm màn, tám câu lọc, năm lăng kính có mức nặng, khuôn báo cáo với xếp loại suy từ nhãn, nạp 8–12 file + trích `file › mục`, chế độ làm lại kiểu xưởng (token trước, tự hỏi có phải mặc định), nhận diện ba vẻ khuôn mẫu, bảng lời khuyên đã cũ → `skills/ui-design-logic/references/11-soat-thiet-ke.md` (viết lại, áp mọi nền, không chép văn bản) |
| `VS-*` | video-agent-skills (github.com/Melvynx/video-agent-skills) · claude-shorts (github.com/AgriciDaniel/claude-shorts) · openshorts (github.com/mutonby/openshorts) | MIT | `e431aef` / `a369fad` / `896a0bf` (2026-12-06) | Cách làm video ngắn giữ chân: soi video mẫu bằng đo (khung hình, điểm cắt, phụ đề, nhịp), viết 3 câu mở đầu từ khuôn khác nhau rồi chọn 1, thân theo loại, nhịp dòng/giây, kết bằng lời mời hoặc vòng lặp, cổng chống kịch bản chung chung/không riêng/số bịa, đa dạng trong tuần; claude-shorts và openshorts chỉ là công cụ dựng đề xuất, không cài → `templates/mkt-video.agent.md.template` (viết lại bằng tiếng Việt, không chép văn bản) |
| `PC-*` | Paperclip — github.com/paperclipai/paperclip | MIT | `74e11dd` (2026-12-05) | Ý "mục tiêu đi kèm việc" (goal ancestry), khoá một người nhận một việc (atomic checkout), ngân sách/trần theo agent → hook `lib/team.js` (`muc_tieu`, `trung_phien`, `vuot_tran`) + `/giao`; bản của ta là cờ trong sổ, không chặn, đo lượt/thời gian chứ không đo token. Không dùng mã, giao diện hay máy chủ của họ |

Nghĩa vụ license (thực dụng, không phải tư vấn pháp lý): MIT/Apache-2.0 ràng buộc việc phân phối
**code/văn bản** của họ — repo này không phân phối thứ đó; file NOTICE này tồn tại vì minh bạch
nguồn ý tưởng là đúng tinh thần cả hai license và vì chính ta cần tra lại khi luật gây tranh cãi.
Copy-check (so bản viết lại với corpus nguồn, ngưỡng trùng <15 từ liên tiếp) chạy tay trước mỗi
lần phát hành có đụng luật nội hoá — kết quả ghi vào docs/adr/002.

Nhịp soát: mỗi quý (`/audit`), so các commit trên với HEAD thượng nguồn — ra đúng 1 dòng kết luận
"có/không ý tưởng mới đáng nội hoá tiếp", không diff chi tiết. Ta chấp nhận tụt sau upstream
(họ commit hàng trăm lần/quý) — đổi lấy việc làm chủ 100% luật đang chạy.
