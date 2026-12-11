#!/bin/sh
# design-verify.sh — CỔNG MÁY cho ui-design-logic (anh em với ba-flow-logic/ba-verify.sh
# và ui-ux-triage/triage-verify.sh). Bịt mắt xích yếu: design là skill duy nhất chưa có gate.
# Cơ giới hoá luật "DESIGN-SPEC chưa đủ = chưa được code UI" (skill §pipeline + ref 01 §7 + 07).
#
# PHẠM VI: lint DESIGN-SPEC (oracle GIAO DIỆN), KHÔNG lint code UI.
#   Check px/màu hard-code ở CODE thuộc pre-commit hook của project (ref 07 §5) — cố tình KHÔNG
#   lặp ở đây để tránh "2 cơ chế cùng việc = drift đôi" (chính luật 07 §5 cảnh báo).
#
# BLOCK (exit 1) khi design-spec:
#   - thiếu frontmatter coupling: Load khi / covers / last_verified / ttl_days  (07 §1)
#   - thiếu section "Thang người dùng" (user ladder)  — luật vàng "không design cho user chung chung"
#   - thiếu section "Screen map"  — bảng trung tâm của spec (01 §5)
#   - có heading Screen map nhưng KHÔNG có bảng / bảng 0 dòng dữ liệu  (màn hình rỗng = chưa design)
#   - header Screen map thiếu cột bắt buộc: Vào từ / đến để làm gì / Step tiếp theo / Primary  (01 §4-5)
#   - thiếu section "Ma trận trạng thái" (state matrix)  — màn hình thiếu trạng thái = design một nửa (01 §4)
#   - (v1.37.0) Screen map ĐÃ có ít nhất 1 dòng màn mà thiếu section "Ma trận thao tác" hoặc bảng
#     của nó thiếu cột Chạm / Nhấn giữ / Chuột / Bấm phải / Phím (05 §3b)
#   - (v1.39.0) bảng có cột "Bớt được" mà ô = 0, hoặc menu khai trong bảng đó chỉ gồm Mở/Mở thẻ mới/Chép liên kết (05 §3b)
# WARN (không chặn): (v1.39.0) ô Bấm phải trống/"—"/"mặc định" trần; ô Nhấn giữ/Bấm phải "menu: …" chỉ mục liên kết;
#   có menu riêng mà chưa có bảng "Bớt được"; (v1.37.0) nút Sửa/Xoá/Gạch/Xem rải trên từng thẻ mà không ghi lý do (03 §7); thiếu Action→Expectation; thiếu nhắc tới platform/mobile (3 design con, 05);
#   thiếu Flows; chưa thấy bằng chứng screenshot QA (06) — runtime, không đọc được chắc trên đĩa.
#
# DÙNG:
#   sh design-verify.sh            # lint mọi design-spec trong docs/app-map + root DESIGN-SPEC.md
#   sh design-verify.sh --staged   # lint NỘI DUNG ĐÃ STAGE (git show :file) — cho pre-commit
#   sh design-verify.sh --self-test
#
# WIRE VÀO PRE-COMMIT: từ hook template v1.8.0, mục 1d2 TỰ GỌI file này qua junction
#   .claude/skills/ui-design-logic/ (do `ai-simple init` tạo) — không cần wire tay nữa.
#   Project KHÔNG dùng ai-simple: thêm tay vào pre-commit của bạn:
#   if ! sh .claude/skills/ui-design-logic/design-verify.sh --staged; then FAIL=1; fi
# (qua junction → bản global mới nhất; KHÔNG copy thư mục → tránh drift, bài học ai-simple #08/#10.)

set -u
APP_MAP_DIR="${APP_MAP_DIR:-docs/app-map}"
MODE="${1:-all}"

# Vùng frontmatter = từ đầu file tới HEADING `## ` đầu tiên (max 30 dòng) — không kẹt ở head -8.
frontmatter_region() { awk 'NR<=30 && /^## /{exit} NR<=30{print}' "$1"; }

# Body 1 section: các dòng SAU heading `## ...<pat>...` tới heading `## ` kế tiếp (rỗng nếu không có).
sec_of() {
  start=$(grep -niE "^##[^#].*($2)" "$1" 2>/dev/null | head -1 | cut -d: -f1)
  [ -z "$start" ] && return 1
  awk -v s="$start" 'NR>s { if(/^##[^#]/) exit; print }' "$1"
}
has_section() { grep -qiE "^##[^#].*($2)" "$1" 2>/dev/null; }

lint_one() {
  f="$1"; label="${2:-$1}"; [ -f "$f" ] || return 0
  echo "── lint $label"
  rc=0; ROWS=''   # reset: bien global, khong de ro ri giua cac spec
  FM=$(frontmatter_region "$f")
  echo "$FM" | grep -qiE 'load (khi|when)' || { echo "  BLOCK: thieu 'Load khi/Load when' (frontmatter coupling, 07 §1)"; rc=1; }
  echo "$FM" | grep -qiE '^covers:'        || { echo "  BLOCK: thieu 'covers:' (07 §1 — design-spec la doc de muc nhat, phai co coupling map)"; rc=1; }
  echo "$FM" | grep -qiE '^last_verified:' || { echo "  BLOCK: thieu 'last_verified:'"; rc=1; }
  echo "$FM" | grep -qiE '^ttl_days:'      || { echo "  BLOCK: thieu 'ttl_days:'"; rc=1; }

  # Thang người dùng — luật vàng: không design cho "user chung chung".
  has_section "$f" 'thang người dùng|thang nguoi dung|user ladder' \
    || { echo "  BLOCK: thieu section 'Thang nguoi dung' -> design cho user chung chung (cam, 01 §1)"; rc=1; }

  # Ma trận trạng thái — màn hình thiếu trạng thái = design một nửa.
  has_section "$f" 'ma trận trạng thái|ma tran trang thai|state matrix' \
    || { echo "  BLOCK: thieu section 'Ma tran trang thai' -> man hinh chua dinh nghia trang thai (01 §4)"; rc=1; }

  # Screen map — bảng trung tâm.
  SM=$(sec_of "$f" 'screen map|bản đồ màn hình|ban do man hinh|sơ đồ màn hình')
  if [ $? -ne 0 ] || [ -z "$SM" ]; then
    echo "  BLOCK: thieu section 'Screen map' -> chua liet ke man hinh (01 §5)"; rc=1
  else
    TBL=$(echo "$SM" | grep '^[[:space:]]*|')
    HDR=$(echo "$TBL" | head -1)
    if [ -z "$HDR" ]; then
      echo "  BLOCK: Screen map khong co bang | ... | -> man hinh chua duoc liet ke dang bang"; rc=1
    else
      # cột bắt buộc trên header (01 §4-5): vào từ / đến để làm gì / step tiếp theo / primary action
      # Alias RỘNG theo khái niệm, không bắt đúng từng chữ — BLOCK oan project dogfood vì header
      # viết "Step tiếp mong muốn" thay vì "Step tiếp theo" là FP của cổng, không phải lỗi spec
      # (hội đồng 2026-08-13). Khi thêm alias: thêm cả fixture ở --self-test.
      echo "$HDR" | grep -qiE 'vào từ|vao tu|entry' || { echo "  BLOCK: Screen map thieu cot 'Vao tu' (entry point, 01 §4)"; rc=1; }
      echo "$HDR" | grep -qiE 'làm gì|lam gi|đến để|den de|goal|mục đích|muc dich' || { echo "  BLOCK: Screen map thieu cot 'den de lam gi' (user goal, 01 §4)"; rc=1; }
      echo "$HDR" | grep -qiE 'tiếp theo|tiep theo|step tiếp|step tiep|tiếp mong muốn|tiep mong muon|next step' || { echo "  BLOCK: Screen map thieu cot 'Step tiep theo' (desired next step, 01 §4)"; rc=1; }
      echo "$HDR" | grep -qiE 'primary|hành động chính|hanh dong chinh' || { echo "  BLOCK: Screen map thieu cot 'Primary action' (1 man = 1 primary, 01 §5)"; rc=1; }
      # v1.29.0 — cột Điểm nhìn chính (09 §1): WARN, KHÔNG BLOCK — mọi spec viết trước v1.29 đều thiếu cột này.
      echo "$HDR" | grep -qiE 'điểm nhìn|Điểm nhìn|diem nhin|tiêu điểm|Tiêu điểm|tieu diem|hero|focal' || echo "  WARN: Screen map chua co cot 'Diem nhin chinh' (moi man dung mot khoi chinh, 09 §1)"
      # đếm dòng dữ liệu: bỏ header (dòng 1) + bỏ dòng separator (chỉ | - : space)
      ROWS=$(echo "$TBL" | awk 'NR==1{next} { t=$0; gsub(/[ \t|:-]/,"",t); if(t!="") print }')
      if [ -z "$ROWS" ]; then
        echo "  BLOCK: Screen map co header nhung 0 dong man hinh -> spec rong"; rc=1
      fi
      # Cột Type (nếu có) = ENUM đúng 3 giá trị: product | read | marketing-public (01 §7).
      # Giá trị lạ -> BLOCK: enum là cơ chế phân giải luật theo loại màn, gõ sai là luật áp sai.
      TCOL=$(echo "$HDR" | awk -F'|' '{for(i=1;i<=NF;i++){t=$i; gsub(/^[ \t]+|[ \t]+$/,"",t); if(tolower(t)=="type") print i}}' | head -1)
      if [ -n "$TCOL" ]; then
        BADTYPE=$(echo "$TBL" | awk -F'|' -v c="$TCOL" 'NR==1{next} { t=$0; gsub(/[ \t|:-]/,"",t); if(t=="") next; v=$c; gsub(/^[ \t]+|[ \t]+$/,"",v); if(v!="" && v!="product" && v!="read" && v!="marketing-public") print v }' | sort -u)
        if [ -n "$BADTYPE" ]; then
          echo "  BLOCK: cot Type co gia tri ngoai enum (product|read|marketing-public): $(echo "$BADTYPE" | tr '\n' ' ')(01 §7)"; rc=1
        fi
      fi
    fi
  fi

  # v1.37.0 — Ma trận thao tác (05 §3b). CHỈ soi khi Screen map đã có dòng màn: spec mới ở mức khung dây
  # (chưa có dòng màn) đã bị BLOCK bởi luật Screen map rỗng, không chồng thêm lỗi thứ hai.
  # Cột nhận alias rộng (tiếng Việt có dấu/không dấu/Anh) — thêm alias thì thêm fixture ở --self-test.
  if [ -n "${ROWS:-}" ]; then
    OPS=$(sec_of "$f" 'ma trận thao tác|ma tran thao tac|operation matrix|interaction matrix')
    if [ $? -ne 0 ] || [ -z "$OPS" ]; then
      echo "  BLOCK: thieu section 'Ma tran thao tac' -> man hinh chi tinh mot cu bam trai (Cham/Chuot/Phim, 05 §3b)"; rc=1
    else
      OHDR=$(echo "$OPS" | grep -m1 '^[[:space:]]*|')
      if [ -z "$OHDR" ]; then
        echo "  BLOCK: 'Ma tran thao tac' khong co bang | ... | (05 §3b)"; rc=1
      else
        echo "$OHDR" | grep -qiE 'chạm|cham|touch|tap' || { echo "  BLOCK: Ma tran thao tac thieu cot 'Cham' (05 §3b)"; rc=1; }
        echo "$OHDR" | grep -qiE 'chuột|chuot|mouse|bấm trái|bam trai|left.?click' || { echo "  BLOCK: Ma tran thao tac thieu cot 'Chuot' (bam trai/dup/re/keo tha, 05 §3b)"; rc=1; }
        echo "$OHDR" | grep -qiE 'phím|phim|keyboard|key' || { echo "  BLOCK: Ma tran thao tac thieu cot 'Phim' (05 §3b)"; rc=1; }
        echo "$OHDR" | grep -qiE 'bấm phải|bam phai|right.?click|context.?menu' || { echo "  BLOCK: Ma tran thao tac thieu cot 'Bam phai' (PC phai co menu ngu canh, 05 §3b)"; rc=1; }
        echo "$OHDR" | grep -qiE 'nhấn giữ|nhan giu|long.?press|press.?and.?hold' || { echo "  BLOCK: Ma tran thao tac thieu cot 'Nhan giu' (cam ung phai co menu ngu canh, 05 §3b)"; rc=1; }
        # v1.39.0: o Bam phai trong / "—" tran / "mặc định" tran -> chi WARN (luat v1.37 "khong de trong" sinh menu
        # vo dung — mac dinh la hanh vi goc cua trinh duyet/HDH). Ghi "mac dinh, <ly do>" thi im.
        EMPTYRC=$(echo "$OPS" | awk -F'|' '
          n && !/^[[:space:]]*\|/ { exit }   # chi bang dau tien (bang "Bot duoc" o muc con khong phai ma tran)
          /^[[:space:]]*\|/ { n++
            if (n==1) { for (i=1;i<=NF;i++) if (tolower($i) ~ /bấm phải|bam phai|right.?click|context.?menu/) c=i; next }
            t=$0; gsub(/[ \t|:-]/,"",t); if (t=="" || !c) next
            v=tolower($c); gsub(/^[ \t]+|[ \t]+$/,"",v); w=v; gsub(/[—–-]/,"",w); gsub(/[ \t.,]/,"",w)
            if (c && (w=="" || w=="mặcđịnh" || w=="macdinh" || w=="default")) bad++ }
          END { print bad+0 }')
        [ "${EMPTYRC:-0}" -gt 0 ] 2>/dev/null && echo "  WARN: Ma tran thao tac co $EMPTYRC o 'Bam phai' trong / '—' / 'mac dinh' tran -> ghi 'mac dinh, <ly do>' (khong dung menu rieng chi de o khoi trong, 05 §3b)"
      fi
    fi
  fi

  # v1.39.0 — "menu phai co ich" + chong nghi thuc (05 §3b, 03 §7 muc 6). Chu so huu che 2026-12-11: menu nhan giu
  # chi gom Mo / Mo the moi / Chep lien ket / lap lien ket da thay -> khong bot click nao, con cuop menu goc cua HDH.
  #   BLOCK (do chac): bang co cot 'Bot duoc' ma o = 0 / so am; bang do khai menu cua mot doi tuong chi gom muc lien ket.
  #   WARN  (chu tu do): o Nhan giu/Bam phai ghi "menu: ..." chi gom muc lien ket; co menu rieng ma chua co bang 'Bot duoc'.
  if [ -n "${ROWS:-}" ]; then
    MC=$(awk -F'|' -v OPSRE='^##[^#].*(ma trận thao tác|ma tran thao tac|operation matrix|interaction matrix)' '
      function trim(x) { gsub(/^[ \t`"*]+|[ \t`"*.]+$/,"",x); return x }
      function islink(x,  y) { y=tolower(x); gsub(/\([^)]*\)/,"",y); y=trim(y)
        sub(/^(mục|muc|menu ngữ cảnh|menu ngu canh|menu)[ \t]*:?[ \t]*/,"",y); y=trim(y)
        return (y ~ /^(mở|mo|open|mở chi tiết|mo chi tiet|mở liên kết|mo lien ket|open link|open in new tab|copy link|copy url)$/ \
             || y ~ /^mở (trong |ở )?(thẻ|tab|cửa sổ|trang) mới$/ || y ~ /^mo (trong |o )?(the|tab|cua so|trang) moi$/ \
             || y ~ /^(sao )?(chép|chep) (liên kết|lien ket|đường dẫn|duong dan|link|url)$/) }
      function alllink(cell,  k,parts,i,m,ok) { cell=tolower(cell); k=index(cell,":"); if (cell !~ /menu/ || k==0) return 0
        cell=substr(cell,k+1); m=split(cell,parts,/\/|,|;|·/); ok=0
        for (i=1;i<=m;i++) { if (trim(parts[i])=="") continue; if (!islink(parts[i])) return 0; ok++ }
        return ok>0 }
      /^```/ { fence=!fence; next }  fence { next }
      /^##[^#]/ { inops = (tolower($0) ~ OPSRE) }
      !/^[[:space:]]*\|/ { hdr=0; next }
      { t=$0; gsub(/[ \t|:-]/,"",t); if (t=="") next }
      !hdr { hdr=1; sc=pc=oc=lp=rc=0
        for (i=2;i<=NF;i++) { h=tolower($i)
          if (!oc && trim(h)!="") oc=i
          if (h ~ /bớt được|bot duoc|saved|tiết kiệm|tiet kiem/) sc=i
          else if (!pc && h ~ /mục|muc|đường|duong|path|item/ && h !~ /nhìn thấy|nhin thay|visible|click/) pc=i
          if (h ~ /nhấn giữ|nhan giu|long.?press/) lp=i
          if (h ~ /bấm phải|bam phai|right.?click/) rc=i }
        if (sc) hassaved=1; next }
      sc { v=trim(tolower($sc)); if (v ~ /^(0|-[0-9]+|−[0-9]+)( *(click|chạm|cham|thao tác|thao tac|lần|lan))?$/) { zero++; zl=zl "\n    " $0 }
           if (pc) { p=tolower($pc); o=trim($oc)
             if (p ~ /menu|⋯|\.\.\./ || islink(p)) { mn[o]++; if (islink(p)) lk[o]++ } } }
      inops && (lp || rc) { for (j=1;j<=2;j++) { cidx=(j==1?lp:rc); if (!cidx) continue; c=tolower($cidx)
          if (alllink(c)) { wl++; wll=wll "\n    " trim($oc) ": " trim($cidx) }
          if (c ~ /menu/ && c !~ /mặc định|mac dinh|default|trình duyệt|trinh duyet|hđh|hdh|hệ điều hành|he dieu hanh|native|browser|không có menu|khong co menu/) custom++ } }
      END { for (o in mn) if (mn[o]>0 && lk[o]==mn[o]) { lb++; lbl=lbl " " o }
        if (zero) print "BLOCK: bang Bot duoc co " zero " duong bot 0 click -> GO duong do, khong giu cho du ma tran (05 §3b):" zl
        if (lb) print "BLOCK: menu rieng chi gom Mo/Mo the moi/Chep lien ket (doi tuong:" lbl ") -> de menu goc cua trinh duyet/HDH, khong dung menu (05 §3b)"
        if (wl) print "WARN: o Nhan giu/Bam phai khai menu chi gom muc lien ket -> menu vo dung, de \"mac dinh\" (05 §3b):" wll
        if (custom && !hassaved) print "WARN: co menu rieng (nhan giu/bam phai) ma chua co bang \"Duong tat — bot duoc gi\" cot \"Bot duoc\" -> moi muc phai bot >= 1 thao tac hoac la viec rieng (05 §3b)" }
    ' "$f")
    if [ -n "$MC" ]; then
      echo "$MC" | sed 's/^\([A-Z]\)/  \1/'
      echo "$MC" | grep -q '^BLOCK' && rc=1
    fi
  fi

  # v1.37.0 — WARN (không BLOCK): nút Sửa/Xoá/Gạch/Xem rải trên thẻ (03 §7). Soi mục Ma trận thao tác + khối ```.
  # Dòng nào có lý do (không hoàn tác / không gắn được vào đối tượng / lý do:) thì được. Nút Gửi, Duyệt lô... không bị soi.
  SCAN=$( { sec_of "$f" 'ma trận thao tác|ma tran thao tac|operation matrix|interaction matrix'; awk '/^```/{c=!c; next} c' "$f"; } 2>/dev/null )
  RAIN=$(echo "$SCAN" | grep -iE '(\[ *(Sửa|Sua|Xoá|Xóa|Xoa|Gạch|Gach|Xem)[^]]*\]|nút +"?(Sửa|Sua|Xoá|Xóa|Xoa|Gạch|Gach|Xem)|button +"?(Edit|Delete|Remove|View))' | grep -viE 'lý do|ly do|không hoàn tác|khong hoan tac|không thể hoàn tác|không gắn được|khong gan duoc|irreversible|cannot be undone|reason:' | head -3)
  [ -n "$RAIN" ] && { echo "  WARN: nut Sua/Xoa/Gach/Xem tren tung the ma khong ghi ly do -> gan vao doi tuong (cham the/cham chu/menu ⋯), tru khi khong hoan tac duoc (03 §7):"; echo "$RAIN" | sed 's/^/    /'; }

  # WARN — không chặn (spec nhỏ cho task nhỏ vẫn hợp lệ, nhưng nhắc):
  has_section "$f" 'action.*expectation|hành động.*kỳ vọng|hanh dong.*ky vong' \
    || echo "  WARN: thieu 'Action -> Expectation' (moi hanh dong chinh nen co ky vong, 01 §4)"
  grep -qiE 'mobile|tablet|desktop|platform|ios|android|viewport|responsive' "$f" \
    || echo "  WARN: spec khong nhac platform/mobile -> 3 design con chua duoc xet (05)"
  has_section "$f" 'flow' \
    || echo "  WARN: thieu section 'Flows' (flow map — duong user di, 01 §3)"
  grep -qiE 'screenshot|qa|nghiệm thu|nghiem thu|\.png|\.jpg' "$f" \
    || echo "  WARN: chua thay bang chung screenshot QA (man hinh chua co anh 3 viewport = chua xong, 06)"
  # Contract 08: màn marketing-public đã build thì phải có mục Ngôn ngữ hình (08 §3;
  # nhận cả tên cũ 'Visual fingerprint' — spec viết trước v1.9.0 không bị bắt oan)
  if grep -qi 'marketing-public' "$f" && ! grep -qiE 'ngôn ngữ hình|ngon ngu hinh|visual.?fingerprint' "$f"; then
    echo "  WARN: co man 'marketing-public' nhung thieu muc 'Ngon ngu hinh' (contract 08 §3)"
  fi

  # v1.26.0 (ADR 003) — MỌI spec, chỉ WARN (không chặn oan spec cũ):
  NRV=$(grep -ciE 're-verified' "$f" 2>/dev/null); NRV=${NRV:-0}
  [ "$NRV" -gt 20 ] 2>/dev/null && echo "  WARN: $NRV comment 're-verified' -> design-spec dang thanh nhat ky (G9): ghi TRANG THAI HIEN TAI, lich su de git"
  # v1.26.0 — spec FORMAT 2 (opt-in qua dấu template mới) → BLOCK nếu thiếu mục chống-đoán-mò:
  if grep -q 'spec-format: 2' "$f" 2>/dev/null; then
    has_section "$f" 'điều hướng|Điều hướng|dieu huong|navigation' \
      || { echo "  BLOCK: spec-format 2 thieu section 'Dieu huong' (Back lam gi / duong ve, G13)"; rc=1; }
    has_section "$f" 'sổ đã chốt|so da chot|Sổ đã chốt' \
      || { echo "  BLOCK: spec-format 2 thieu section 'So da chot' (chong hong lai quyet dinh chu du an, G9)"; rc=1; }
    SMH=$(sec_of "$f" 'screen map' | grep -m1 '^|')
    echo "$SMH" | grep -qiE 'mẫu tham chiếu|mau tham chieu|tham chiếu|reference' \
      || { echo "  BLOCK: spec-format 2: Screen map thieu cot 'Mau tham chieu' (app quen + chep gi, G5)"; rc=1; }
  fi

  return $rc
}

if [ "$MODE" = "--self-test" ]; then
  RC=0; T=$(mktemp -d) || exit 1
  FM='> Load khi: task chạm UI\ncovers: src/app\nlast_verified: 2026-01-01\nttl_days: 90\n'
  LADDER='## Thang người dùng\n| Loại user | Muốn thấy gì | Truyền tải | Action tiếp |\n|---|---|---|---|\n| Public | demo | x | Đăng ký |\n'
  OPS='## Ma trận thao tác\n| Đối tượng | Hành động | Chạm | Nhấn giữ | Chuột | Bấm phải | Phím |\n|---|---|---|---|---|---|---|\n| Thẻ tàu | Menu | chạm mở | menu ngữ cảnh | bấm trái mở | cùng menu | Shift+F10 |\n'
  STATE0='## Ma trận trạng thái\n| Màn hình | Chưa login | Trống | Lỗi |\n|---|---|---|---|\n| Dashboard | redirect | onboarding | retry |\n'
  STATE="${STATE0}${OPS}"
  SMHDR='## Screen map\n| # | Màn hình | Vào từ | User đến để làm gì | Step tiếp theo mong muốn | Primary action | Widget | Density |\n|---|---|---|---|---|---|---|---|\n'
  SMROW='| 1 | Dashboard | login | Nắm tình hình | xử lý cảnh báo | + Tạo đơn | metric | M |\n'

  # 1) spec hợp lệ đầy đủ → KHÔNG bị BLOCK
  printf "# DESIGN-SPEC x\n${FM}${LADDER}${SMHDR}${SMROW}${STATE}## Action → Expectation\n| Tạo | thấy detail |\n## Flows\nx\nmobile: bottom tabs\nscreenshot ok\n" > "$T/ok.md"
  R=$(lint_one "$T/ok.md")
  echo "$R" | grep -q BLOCK && { echo "FAIL: spec hop le bi BLOCK oan:"; echo "$R"; RC=1; } || echo "PASS: spec hop le qua het"

  # 2) thiếu Screen map → BLOCK
  printf "# x\n${FM}${LADDER}${STATE}" > "$T/no-sm.md"
  R=$(lint_one "$T/no-sm.md"); echo "$R" | grep -q "thieu section 'Screen map'" && echo "PASS: bat thieu Screen map" || { echo "FAIL: thieu Screen map LOT"; RC=1; }

  # 3) Screen map có header nhưng 0 dòng dữ liệu → BLOCK
  printf "# x\n${FM}${LADDER}${SMHDR}${STATE}" > "$T/empty-sm.md"
  R=$(lint_one "$T/empty-sm.md"); echo "$R" | grep -q "0 dong man hinh" && echo "PASS: bat Screen map 0 dong" || { echo "FAIL: Screen map rong LOT"; RC=1; }

  # 4) header Screen map thiếu cột 'Step tiếp theo' → BLOCK
  SMHDR_BAD='## Screen map\n| # | Màn hình | Vào từ | User đến để làm gì | Primary action | Density |\n|---|---|---|---|---|---|\n'
  printf "# x\n${FM}${LADDER}${SMHDR_BAD}${SMROW}${STATE}" > "$T/bad-col.md"
  R=$(lint_one "$T/bad-col.md"); echo "$R" | grep -q "thieu cot 'Step tiep theo'" && echo "PASS: bat thieu cot Step tiep theo" || { echo "FAIL: thieu cot LOT"; RC=1; }

  # 5) thiếu Ma trận trạng thái → BLOCK
  printf "# x\n${FM}${LADDER}${SMHDR}${SMROW}" > "$T/no-state.md"
  R=$(lint_one "$T/no-state.md"); echo "$R" | grep -q "thieu section 'Ma tran trang thai'" && echo "PASS: bat thieu state matrix" || { echo "FAIL: state matrix LOT"; RC=1; }

  # 6) thiếu frontmatter covers → BLOCK
  printf "# x\n> Load khi: t\nlast_verified: 2026-01-01\nttl_days: 90\n${LADDER}${SMHDR}${SMROW}${STATE}" > "$T/no-covers.md"
  R=$(lint_one "$T/no-covers.md"); echo "$R" | grep -q "thieu 'covers:'" && echo "PASS: bat thieu covers" || { echo "FAIL: thieu covers LOT"; RC=1; }

  # 7) thiếu Thang người dùng → BLOCK
  printf "# x\n${FM}${SMHDR}${SMROW}${STATE}" > "$T/no-ladder.md"
  R=$(lint_one "$T/no-ladder.md"); echo "$R" | grep -q "thieu section 'Thang nguoi dung'" && echo "PASS: bat thieu user ladder" || { echo "FAIL: user ladder LOT"; RC=1; }

  # 8) WARN không được lên BLOCK: spec đủ phần cứng nhưng thiếu Action/Flows/platform → chỉ WARN
  printf "# x\n${FM}${LADDER}${SMHDR}${SMROW}${STATE}" > "$T/warn-only.md"
  R=$(lint_one "$T/warn-only.md")
  if echo "$R" | grep -q BLOCK; then echo "FAIL: phan tuy chon thieu lai len BLOCK:"; echo "$R"; RC=1
  else echo "$R" | grep -q WARN && echo "PASS: thieu phan tuy chon -> chi WARN, khong chan" || { echo "FAIL: khong WARN gi"; RC=1; }; fi

  # 9) marketing-public không có Visual fingerprint → WARN (không BLOCK); có đủ thì im
  printf "# x\n${FM}${LADDER}${SMHDR}${SMROW}| 2 | Landing | marketing-public | seo | đọc | Đăng ký | hero | S |\n${STATE}" > "$T/mkt.md"
  R=$(lint_one "$T/mkt.md")
  if echo "$R" | grep -q "thieu muc 'Ngon ngu hinh'"; then
    echo "$R" | grep -q BLOCK && { echo "FAIL: WARN Ngon ngu hinh keo theo BLOCK oan"; RC=1; } || echo "PASS: marketing-public thieu 'Ngon ngu hinh' -> chi WARN"
  else echo "FAIL: marketing-public thieu 'Ngon ngu hinh' khong WARN"; RC=1; fi

  # 10) alias cột: header kiểu dự án A ("User đến để" / "Step tiếp mong muốn" / "Primary") → KHÔNG BLOCK oan
  SMHDR_FF='## Screen map\n| # | Màn | Vào từ | User đến để | Step tiếp mong muốn | Primary | Density |\n|---|---|---|---|---|---|---|\n'
  SMROW_FF='| 1 | Trang chủ | dock, login | Coi việc cần làm | chạm việc khẩn | (không) | M |\n'
  printf "# x\n${FM}${LADDER}${SMHDR_FF}${SMROW_FF}${STATE}" > "$T/alias.md"
  R=$(lint_one "$T/alias.md")
  echo "$R" | grep -q "BLOCK" && { echo "FAIL: header alias hop le (kieu dự án A) van bi BLOCK:"; echo "$R"; RC=1; } || echo "PASS: alias cot — header 'Step tiep mong muon' qua, het FP dogfood"

  # 11) enum Type: gia tri la ('landing') -> BLOCK; 3 gia tri hop le -> qua; khong co cot Type -> khong soi
  SMHDR_T='## Screen map\n| # | Màn | Type | Vào từ | User đến để làm gì | Step tiếp theo | Primary |\n|---|---|---|---|---|---|---|\n'
  printf "# x\n${FM}${LADDER}${SMHDR_T}| 1 | X | landing | nav | xem | xong | Tạo |\n${STATE}" > "$T/type-bad.md"
  R=$(lint_one "$T/type-bad.md")
  echo "$R" | grep -q "ngoai enum" && echo "PASS: enum Type — 'landing' bi BLOCK (phai la marketing-public)" || { echo "FAIL: enum Type khong bat gia tri la"; RC=1; }
  printf "# x\n${FM}${LADDER}${SMHDR_T}| 1 | X | product | nav | xem | xong | Tạo |\n| 2 | Y | read | nav | đọc | xong | (không) |\n| 3 | Z | marketing-public | seo | đọc | Đăng ký | CTA |\nNgôn ngữ hình: có\n${STATE}" > "$T/type-ok.md"
  R=$(lint_one "$T/type-ok.md")
  echo "$R" | grep -q "ngoai enum" && { echo "FAIL: enum Type bat oan gia tri hop le:"; echo "$R"; RC=1; } || echo "PASS: enum Type — product/read/marketing-public deu qua"

  # v1.26.0 (ADR 003): spec-format 2 opt-in. Fixture chong-oan: spec cu khong dau -> khong BLOCK boi luat moi.
  SMHDR2='## Screen map\n| # | Màn | Vào từ | User đến để làm gì | Step tiếp theo | Primary | Mẫu tham chiếu |\n|---|---|---|---|---|---|---|\n| 1 | Feed | dock | đọc | đăng bài | Đăng | Facebook: feed |\n'
  NAV='## Điều hướng\n| Màn | Back | Về gốc | Phá huỷ |\n|---|---|---|---|\n| Feed | không có | dock | — |\n'
  SO='## Sổ đã chốt\n| Ngày | Lời | Luật | Canh |\n|---|---|---|---|\n'
  printf "# x\n${FM}<!-- spec-format: 2 -->\n${LADDER}${SMHDR2}${STATE}${NAV}${SO}mobile screenshot\n" > "$T/v2ok.md"
  R=$(lint_one "$T/v2ok.md"); echo "$R" | grep -q BLOCK && { echo "FAIL: design-spec format 2 hop le bi BLOCK oan:"; echo "$R"; RC=1; } || echo "PASS: design-spec format 2 hop le qua"
  printf "# x\n${FM}<!-- spec-format: 2 -->\n${LADDER}${SMHDR}${SMROW}${STATE}\n" > "$T/v2bad.md"
  R=$(lint_one "$T/v2bad.md")
  { echo "$R" | grep -q "thieu section 'Dieu huong'" && echo "$R" | grep -q "thieu section 'So da chot'" && echo "$R" | grep -q "thieu cot 'Mau tham chieu'"; } \
    && echo "PASS: format 2 thieu Dieu huong/So da chot/Mau tham chieu -> BLOCK" || { echo "FAIL: format 2 thieu muc LOT"; echo "$R"; RC=1; }
  RV=''; i=0; while [ $i -lt 21 ]; do RV="${RV}<!-- re-verified $i -->\n"; i=$((i+1)); done
  printf "# x\n${FM}${RV}${LADDER}${SMHDR}${SMROW}${STATE}mobile screenshot\n" > "$T/oldlog.md"
  R=$(lint_one "$T/oldlog.md")
  if echo "$R" | grep -q BLOCK; then echo "FAIL: design-spec CU bi BLOCK oan boi luat moi:"; echo "$R"; RC=1
  else echo "$R" | grep -q "21 comment 're-verified'" && echo "PASS: design-spec cu -> chi WARN nhat ky, khong BLOCK" || { echo "FAIL: WARN nhat ky LOT"; RC=1; }; fi

  # v1.11.0 (Lo an toan so 1): mktemp fail tren nhanh --staged (production-facing) PHAI exit 1.
  SELFV="$0"; case "$SELFV" in /*|[A-Za-z]:*) ;; *) SELFV="$(pwd)/$SELFV";; esac
  TS9=$(mktemp -d) || exit 1
  mkdir -p "$TS9/stub" "$TS9/r/docs/app-map"
  printf '#!/bin/sh\nexit 1\n' > "$TS9/stub/mktemp"; chmod +x "$TS9/stub/mktemp"
  ( cd "$TS9/r" && git init -q . && git config user.email t@t.t && git config user.name t \
    && printf 'noi dung sai\n' > docs/app-map/design-spec-x.md && git add -A ) >/dev/null 2>&1
  ( cd "$TS9/r" && PATH="$TS9/stub:$PATH" sh "$SELFV" --staged ) >/dev/null 2>&1; RC9=$?
  [ "$RC9" -ne 0 ] && echo "PASS: mktemp fail nhanh --staged -> exit $RC9 (fail-fast, khong PASS gia)" || { echo "FAIL: mktemp fail nhanh --staged van PASS gia"; RC=1; }
  rm -rf "$TS9"
  # v1.29.0 — cot Diem nhin chinh: spec thieu cot -> WARN khong BLOCK; co cot -> het WARN
  SMHDR2='## Screen map\n| # | Màn hình | Vào từ | User đến để làm gì | Step tiếp theo mong muốn | Primary action | Điểm nhìn chính |\n|---|---|---|---|---|---|---|\n| 1 | Dashboard | login | Nắm tình hình | xử lý cảnh báo | + Tạo đơn | số đơn chờ |\n'
  printf "# DESIGN-SPEC x\n${FM}${LADDER}${SMHDR}${SMROW}${STATE}" > "$T/dn0.md"
  R2=$(lint_one "$T/dn0.md"); echo "$R2" | grep -q "Diem nhin chinh" && ! echo "$R2" | grep -q BLOCK && echo "PASS: spec thieu cot Diem nhin chinh -> WARN, khong BLOCK (chong-oan)" || { echo "FAIL: cot Diem nhin chinh sai muc: $R2"; RC=1; }
  printf "# DESIGN-SPEC x\n${FM}${LADDER}${SMHDR2}${STATE}" > "$T/dn.md"
  R2=$(lint_one "$T/dn.md"); echo "$R2" | grep -q "Diem nhin chinh" && { echo "FAIL: co cot ma van WARN: $R2"; RC=1; } || echo "PASS: co cot Diem nhin chinh -> khong WARN"
  # v1.37.0 — Ma tran thao tac (05 §3b). Fixture BLOCK + 4 fixture chong BLOCK oan.
  printf "# x\n${FM}${LADDER}${SMHDR}${SMROW}${STATE0}" > "$T/no-ops.md"
  R=$(lint_one "$T/no-ops.md"); echo "$R" | grep -q "thieu section 'Ma tran thao tac'" && echo "PASS: bat spec co man ma thieu Ma tran thao tac" || { echo "FAIL: thieu Ma tran thao tac LOT"; RC=1; }
  OPS_BAD='## Ma trận thao tác\n| Đối tượng | Hành động | Chạm |\n|---|---|---|\n| Thẻ | Mở | chạm |\n'
  printf "# x\n${FM}${LADDER}${SMHDR}${SMROW}${STATE0}${OPS_BAD}" > "$T/ops-bad.md"
  R=$(lint_one "$T/ops-bad.md"); { echo "$R" | grep -q "thieu cot 'Chuot'" && echo "$R" | grep -q "thieu cot 'Phim'"; } && echo "PASS: bang thao tac thieu cot Chuot/Phim -> BLOCK" || { echo "FAIL: bang thieu cot LOT"; RC=1; }
  # v1.37.0 (b) — bang thieu cot Bam phai / Nhan giu -> BLOCK; o Bam phai trong hoac "—" tran -> BLOCK; header Right-click/Long-press qua
  OPS_NR='## Ma trận thao tác\n| Đối tượng | Chạm | Nhấn giữ | Chuột | Phím |\n|---|---|---|---|---|\n| Thẻ | chạm | menu | bấm | Enter |\n'
  printf "# x\n${FM}${LADDER}${SMHDR}${SMROW}${STATE0}${OPS_NR}" > "$T/ops-nr.md"
  R=$(lint_one "$T/ops-nr.md"); echo "$R" | grep -q "thieu cot 'Bam phai'" && echo "PASS: bang thieu cot Bam phai -> BLOCK" || { echo "FAIL: thieu cot Bam phai LOT: $R"; RC=1; }
  OPS_NL='## Ma trận thao tác\n| Đối tượng | Chạm | Chuột | Bấm phải | Phím |\n|---|---|---|---|---|\n| Thẻ | chạm | bấm | menu | Enter |\n'
  printf "# x\n${FM}${LADDER}${SMHDR}${SMROW}${STATE0}${OPS_NL}" > "$T/ops-nl.md"
  R=$(lint_one "$T/ops-nl.md"); echo "$R" | grep -q "thieu cot 'Nhan giu'" && echo "PASS: bang thieu cot Nhan giu -> BLOCK" || { echo "FAIL: thieu cot Nhan giu LOT: $R"; RC=1; }
  OPS_EMP='## Ma trận thao tác\n| Đối tượng | Chạm | Nhấn giữ | Chuột | Bấm phải | Phím |\n|---|---|---|---|---|---|\n| Thẻ | chạm | menu | bấm | — | Enter |\n| Dòng | chạm | menu | bấm |  | Enter |\n'
  printf "# x\n${FM}${LADDER}${SMHDR}${SMROW}${STATE0}${OPS_EMP}" > "$T/ops-emp.md"
  R=$(lint_one "$T/ops-emp.md"); { echo "$R" | grep -q "WARN: Ma tran thao tac co 2 o 'Bam phai'" && ! echo "$R" | grep -q BLOCK; } && echo "PASS: o Bam phai trong / '—' tran -> chi WARN (v1.39.0: mac dinh la hanh vi goc, khong BLOCK)" || { echo "FAIL: o Bam phai trong sai muc: $R"; RC=1; }
  # v1.39.0 — "menu phai co ich" (05 §3b). Fixture duong + chong oan.
  OPSH='## Ma trận thao tác\n| Đối tượng | Hành động | Chạm | Nhấn giữ | Chuột | Bấm phải | Phím |\n|---|---|---|---|---|---|---|\n'
  SAVH='### Đường tắt — bớt được gì\n| Đối tượng | Đường (mục menu / cử chỉ) | Việc | Đường nhìn thấy làm cùng việc | Click đường nhìn thấy | Click đường này | Bớt được |\n|---|---|---|---|---|---|---|\n'
  # (d1) o mac dinh co ly do, khong menu rieng -> sach: khong BLOCK, khong WARN menu/Bam phai
  printf "# x\n${FM}${LADDER}${SMHDR}${SMROW}${STATE0}${OPSH}| Ô danh mục | Mở | chạm | mặc định, menu liên kết của HĐH | bấm | mặc định, menu liên kết của trình duyệt | Enter |\n" > "$T/m-def.md"
  R=$(lint_one "$T/m-def.md"); { echo "$R" | grep -qE "BLOCK|menu rieng|menu chi gom|o 'Bam phai'"; } && { echo "FAIL: o 'mac dinh, ly do' bi bat oan: $R"; RC=1; } || echo "PASS: o Nhan giu/Bam phai 'mac dinh, ly do' -> sach (chong oan)"
  # (d2) 'mac dinh' tran -> WARN, khong BLOCK
  printf "# x\n${FM}${LADDER}${SMHDR}${SMROW}${STATE0}${OPSH}| Ô danh mục | Mở | chạm | mặc định | bấm | mặc định | Enter |\n" > "$T/m-def0.md"
  R=$(lint_one "$T/m-def0.md"); { echo "$R" | grep -q "WARN: Ma tran thao tac co 1 o 'Bam phai'" && ! echo "$R" | grep -q BLOCK; } && echo "PASS: 'mac dinh' tran -> WARN ghi ly do, khong BLOCK" || { echo "FAIL: 'mac dinh' tran sai muc: $R"; RC=1; }
  # (d3) bang Bot duoc co o = 0 -> BLOCK
  printf "# x\n${FM}${LADDER}${SMHDR}${SMROW}${STATE0}${OPSH}| Ô danh mục | Mở | chạm | menu ngữ cảnh | bấm | cùng menu | Enter |\n${SAVH}| Ô danh mục | menu: Nhiệm vụ | xem nhiệm vụ | liên kết Nhiệm vụ trên ô | 1 | 2 | 0 |\n| Ô danh mục | menu: Ghim | ghim | không có | — | 2 | việc riêng |\n" > "$T/m-zero.md"
  R=$(lint_one "$T/m-zero.md"); echo "$R" | grep -q "BLOCK: bang Bot duoc co 1 duong bot 0" && echo "PASS: duong qua menu bot 0 click -> BLOCK" || { echo "FAIL: Bot duoc = 0 LOT: $R"; RC=1; }
  # (d4) menu khai trong bang chi gom Mo / Mo the moi / Chep lien ket -> BLOCK
  printf "# x\n${FM}${LADDER}${SMHDR}${SMROW}${STATE0}${OPSH}| Ô danh mục | Mở | chạm | menu ngữ cảnh | bấm | cùng menu | Enter |\n${SAVH}| Ô danh mục | menu: Mở | mở | chạm ô | 1 | 2 | 1 |\n| Ô danh mục | menu: Mở thẻ mới | mở thẻ mới | Ctrl+bấm | 1 | 2 | 1 |\n| Ô danh mục | menu: Chép liên kết | chép | — | 3 | 2 | 1 |\n" > "$T/m-link.md"
  R=$(lint_one "$T/m-link.md"); echo "$R" | grep -q "BLOCK: menu rieng chi gom" && echo "PASS: menu rieng chi gom Mo/Mo the moi/Chep lien ket -> BLOCK (du ghi Bot duoc 1)" || { echo "FAIL: menu chi lien ket LOT: $R"; RC=1; }
  # (d5) o Nhan giu tu do "menu: Mo / Chep lien ket" -> WARN; co bang thi het WARN 'chua co bang'
  printf "# x\n${FM}${LADDER}${SMHDR}${SMROW}${STATE0}${OPSH}| Ô danh mục | Mở | chạm | menu: Mở / Mở thẻ mới / Chép liên kết | bấm | cùng menu | Enter |\n" > "$T/m-free.md"
  R=$(lint_one "$T/m-free.md"); { echo "$R" | grep -q "WARN: o Nhan giu/Bam phai khai menu chi gom muc lien ket" && echo "$R" | grep -q "chua co bang" && ! echo "$R" | grep -q BLOCK; } && echo "PASS: o tu do 'menu: Mo / Mo the moi / Chep lien ket' -> WARN, khong BLOCK" || { echo "FAIL: o tu do menu lien ket LOT: $R"; RC=1; }
  # (d6) chong oan: menu co ich (Ghim + Chep lien ket, Bot duoc 1/2/10/viec rieng); bang trong khoi ``` khong bi doc
  BT='```'
  printf "# x\n${FM}${LADDER}${SMHDR}${SMROW}${STATE0}${OPSH}| Dòng việc | Ghim | chạm mở | menu: Ghim / Chép liên kết | bấm | cùng menu | P |\n${SAVH}| Dòng việc | menu: Ghim | ghim | mở chi tiết → ⋯ → Ghim | 3 | 2 | 1 |\n| Dòng việc | menu: Chép liên kết | chép | mở → chép thanh địa chỉ | 3 | 2 | 1 |\n| Dòng việc | menu: Giao lại | giao | không có | — | 2 | việc riêng |\n| Bảng | kéo thả | đổi thứ tự | nút lên/xuống | 12 | 1 | 10 |\n${BT}\n| Đối tượng | Đường | Bớt được |\n|---|---|---|\n| Mẫu | menu: Mở | 0 |\n${BT}\n" > "$T/m-ok.md"
  R=$(lint_one "$T/m-ok.md"); { echo "$R" | grep -qE "BLOCK|menu chi gom|chua co bang|o .Bam phai."; } && { echo "FAIL: menu co ich bi bat oan: $R"; RC=1; } || echo "PASS: menu co ich (Ghim + Chep lien ket, Bot duoc 1/10/viec rieng) + bang trong khoi code -> sach (chong oan)"
  OPS_RWHY='## Ma trận thao tác\n| Object | Touch | Long-press | Mouse | Right-click | Keyboard |\n|---|---|---|---|---|---|\n| Chart | pinch | — | drag | —, ban do khong co menu | + / - |\n'
  printf "# x\n${FM}${LADDER}${SMHDR}${SMROW}${STATE0}${OPS_RWHY}" > "$T/ops-rwhy.md"
  R=$(lint_one "$T/ops-rwhy.md"); echo "$R" | grep -q BLOCK && { echo "FAIL: Right-click '—' co ly do bi BLOCK oan: $R"; RC=1; } || echo "PASS: Right-click '—' kem ly do + header tieng Anh -> khong BLOCK (chong oan)"
  # chong oan 1: spec moi o muc khung day (Screen map chua co dong man) -> khong bi them loi Ma tran thao tac
  printf "# x\n${FM}${LADDER}${SMHDR}${STATE0}" > "$T/wire.md"
  R=$(lint_one "$T/wire.md"); echo "$R" | grep -q "Ma tran thao tac" && { echo "FAIL: spec khung day (0 dong man) bi BLOCK oan Ma tran thao tac:"; echo "$R"; RC=1; } || echo "PASS: spec khung day chua toi muc man -> khong BLOCK Ma tran thao tac (chong oan)"
  # chong oan 2: alias cot tieng Anh + khong dau
  OPS_EN='## Ma trận thao tác\n| Object | Action | Touch | Long-press | Mouse | Right-click | Keyboard |\n|---|---|---|---|---|---|---|\n| Card | Open | tap | context menu | click | same menu | Enter |\n'
  printf "# x\n${FM}${LADDER}${SMHDR}${SMROW}${STATE0}${OPS_EN}" > "$T/ops-en.md"
  R=$(lint_one "$T/ops-en.md"); echo "$R" | grep -q "BLOCK" && { echo "FAIL: header Touch/Mouse/Keyboard bi BLOCK oan:"; echo "$R"; RC=1; } || echo "PASS: alias cot Touch/Mouse/Keyboard qua"
  OPS_ND='## Ma tran thao tac\n| Doi tuong | Hanh dong | Cham | Nhan giu | Chuot | Bam phai | Phim |\n|---|---|---|---|---|---|---|\n| The | Mo | cham | menu | bam | cung menu | Enter |\n'
  printf "# x\n${FM}${LADDER}${SMHDR}${SMROW}${STATE0}${OPS_ND}" > "$T/ops-nd.md"
  R=$(lint_one "$T/ops-nd.md"); echo "$R" | grep -q "BLOCK" && { echo "FAIL: heading/cot khong dau bi BLOCK oan:"; echo "$R"; RC=1; } || echo "PASS: heading va cot khong dau qua"
  # v1.37.0 — nut rai tren the (03 §7): WARN, khong BLOCK
  OPS_BTN='## Ma trận thao tác\n| Đối tượng | Hành động | Chạm | Nhấn giữ | Chuột | Bấm phải | Phím |\n|---|---|---|---|---|---|---|\n| Thẻ | Sửa tên | nút Sửa trên mỗi thẻ | menu | nút Sửa | cùng menu | Enter |\n| Thẻ | Xem | nút "Xem bản tin" | menu | bấm | cùng menu | Enter |\n'
  printf "# x\n${FM}${LADDER}${SMHDR}${SMROW}${STATE0}${OPS_BTN}" > "$T/btn.md"
  R=$(lint_one "$T/btn.md"); { echo "$R" | grep -q "WARN: nut Sua/Xoa" && ! echo "$R" | grep -q BLOCK; } && echo "PASS: nut Sua/Xem rai tren the -> WARN, khong BLOCK" || { echo "FAIL: nut rai khong bi WARN dung: $R"; RC=1; }
  # chong oan: nut Gui/Duyet lo hop le; nut Xoa co ly do khong hoan tac; chu thuong khong phai nut
  OPS_OK='## Ma trận thao tác\n| Đối tượng | Hành động | Chạm | Nhấn giữ | Chuột | Bấm phải | Phím |\n|---|---|---|---|---|---|---|\n| Lô | Gửi | nút Gửi | —, không có | nút Gửi | —, không có menu | Ctrl+Enter |\n| Lô | Duyệt lô | nút Duyệt lô | menu | nút Duyệt lô | cùng menu | Enter |\n| Hồ sơ | Xoá vĩnh viễn | nút Xoá (lý do: không hoàn tác được) | menu | nút Xoá | cùng menu | Delete |\n| Thẻ | Mở | chạm cả thẻ | menu | bấm; xem nhanh khi rê | cùng menu | Enter |\n'
  printf "# x\n${FM}${LADDER}${SMHDR}${SMROW}${STATE0}${OPS_OK}" > "$T/btn-ok.md"
  R=$(lint_one "$T/btn-ok.md"); echo "$R" | grep -q "WARN: nut Sua/Xoa" && { echo "FAIL: nut hop le bi WARN oan:"; echo "$R"; RC=1; } || echo "PASS: nut Gui/Duyet lo + nut Xoa co ly do khong hoan tac -> khong WARN (chong oan)"
  # chong oan 3: tai lieu KHONG phai design-spec (README app-map, thieu moi thu) o --staged -> khong lint, exit 0
  TS10=$(mktemp -d) || exit 1
  SELF10="$0"; case "$SELF10" in /*|[A-Za-z]:*) ;; *) SELF10="$(pwd)/$SELF10";; esac
  mkdir -p "$TS10/docs/app-map"
  ( cd "$TS10" && git init -q . && git config user.email t@t.t && git config user.name t \
    && printf '# Index\n| Man | x |\n|---|---|\n| a | b |\n' > docs/app-map/README.md && git add -A ) >/dev/null 2>&1
  ( cd "$TS10" && sh "$SELF10" --staged ) >/dev/null 2>&1; RC10=$?
  [ "$RC10" -eq 0 ] && echo "PASS: tai lieu khong phai design-spec (README) -> khong bi lint, exit 0 (chong oan)" || { echo "FAIL: tai lieu khong phai design-spec bi BLOCK oan (exit $RC10)"; RC=1; }
  rm -rf "$TS10"
  rm -rf "$T"
  [ "$RC" -eq 0 ] && echo "design-verify self-test: ALL PASS" || echo "design-verify self-test: CO FAIL"
  exit $RC
fi

if [ "$MODE" = "--staged" ]; then
  FILES=$(git -c core.quotepath=false diff --cached --name-only --diff-filter=ACMR 2>/dev/null | grep -iE '(design-spec.*\.md|DESIGN-SPEC\.md)$' || true)
  [ -z "$FILES" ] && { echo "design-verify: khong co design-spec staged -> skip (exit 0)"; exit 0; }
  FAIL=0; TMP=$(mktemp) || exit 1
  # Wave 2a [ENFORCED]: while-read thay for-word-split — ten file co DAU CACH/tieng Viet khong bi SKIP
  # im lang; git show fail -> BLOCK fail-closed.
  while IFS= read -r f; do
    [ -n "$f" ] || continue
    if ! git show ":$f" > "$TMP" 2>/dev/null; then echo "  BLOCK: khong doc duoc noi dung staged cua '$f'"; FAIL=1; continue; fi
    lint_one "$TMP" "$f" || FAIL=1
  done <<EOF_STAGED
$FILES
EOF_STAGED
  rm -f "$TMP"
  [ "$FAIL" -eq 1 ] && { echo "design-verify: FAIL -> design-spec staged thieu phan bat buoc, KHONG cho commit"; exit 1; }
  echo "design-verify: PASS"; exit 0
fi

FILES=$(find "$APP_MAP_DIR" -maxdepth 2 -name '*.md' 2>/dev/null | grep -iE 'design-spec' || true)
[ -f DESIGN-SPEC.md ] && FILES="$FILES
DESIGN-SPEC.md"
FILES=$(echo "$FILES" | grep -v '^$' || true)
[ -z "$FILES" ] && { echo "design-verify: khong thay design-spec (mode=$MODE) -> skip (exit 0)"; exit 0; }
FAIL=0
while IFS= read -r f; do
  [ -n "$f" ] || continue
  lint_one "$f" || FAIL=1
done <<EOF_ALL
$FILES
EOF_ALL
[ "$FAIL" -eq 1 ] && { echo "design-verify: FAIL -> design-spec thieu phan bat buoc, KHONG cho qua"; exit 1; }
echo "design-verify: PASS"
exit 0
