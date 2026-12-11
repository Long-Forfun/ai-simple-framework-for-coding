#!/bin/sh
# source-vet-verify.sh — MAY cho luat "soat an ninh moi repo ngoai TRUOC khi dung" (chu chot 2026-12-10).
# Phan MAY chi LIET KE CHO PHAI DOC TAY + GIU SO; ket luan XANH/VANG/DO la cua security-expert.
#
# DUNG:
#   sh source-vet-verify.sh --repo <thu-muc>          # quet TINH (grep) mot ban clone; in cho nghi van; exit 0
#   sh source-vet-verify.sh --check-ledger [so] [NOTICE]   # BLOCK khi so/NOTICE thieu commit da soat / lech / DO
#   sh source-vet-verify.sh --self-test
#
# AN TOAN: chi doc (grep/find/cd), KHONG chay, KHONG cai, KHONG theo symlink, KHONG mo mang.
# --repo: exit 0 = quet xong (KHONG phai "an toan"); exit 2 = khong quet duoc (khong co locale UTF-8, grep -P).
#   Ly do exit 2: thieu locale UTF-8 thi grep -P BAO LOI roi IM LANG bo sot ky tu an (da gap that 2026-12-10).
# --check-ledger: BLOCK (exit 1) CHI khi thieu dong so / thieu commit / commit lech NOTICE / VANG thieu dieu kien / DO.
#   Nghi van trong noi dung repo KHONG bao gio BLOCK (WARN khong keo FAIL).
# nợ: chua noi vao pre-commit (hook 1e), nối khi so co >= 3 project tieu thu dung va fixture chong-oan da chay tren du an A
#
# Ma nghi van: [an] ky tu an/bidi · [inj] cau ra lenh nham vao AI · [chay] curl|sh, base64, eval, sudo
#   [ghi-ngoai] ghi ra ngoai repo (cau hinh agent, shell rc) · [bi-mat] doc cookie/keychain/khoa · [ci] workflow nguy hiem
set -u
SELF="$0"; case "$SELF" in /*) ;; *) SELF="$(pwd)/$SELF";; esac

# ── Locale UTF-8: bat buoc, khong dat duoc thi BAO LOI (khong im lang) ──
SV_LOCALES="${SOURCE_VET_LOCALES:-C.UTF-8 C.utf8 en_US.UTF-8 en_US.utf8}"
set_utf8() {
  for l in $SV_LOCALES; do
    if [ "$(printf 'a\342\200\213b' | LC_ALL="$l" grep -cP '\x{200B}' 2>/dev/null)" = "1" ]; then LC_ALL="$l"; export LC_ALL; return 0; fi
  done
  return 1
}
need_utf8() {
  if ! set_utf8; then
    echo "LOI: khong dat duoc locale UTF-8 (thu: $SV_LOCALES) hoac grep khong co -P — khong soat duoc ky tu an."
    echo "     Khong in 0 gia. Cai GNU grep / dat LC_ALL=C.UTF-8 roi chay lai."
    return 2
  fi
  return 0
}

# ── --repo ──
vet_repo() {
  d="$1"
  [ -d "$d" ] || { echo "LOI: khong co thu muc: $d"; return 2; }
  need_utf8 || return 2
  cd "$d" || return 2
  echo "── soat tinh: $d"
  echo "commit: $(git -c core.fsmonitor=false rev-parse HEAD 2>/dev/null || echo 'khong doc duoc (khong phai git?) — GHI TAY commit truoc khi ket luan')"
  n=$(find . -path ./.git -prune -o -type f -print 2>/dev/null | wc -l | tr -d ' ')
  echo "so tep: $n (chi tep van ban duoc grep; nhi phan bo qua)"
  H=0; W=0
  # emit <muc> <ma> : doc 'duong:dong:noi dung' tu stdin, cat ngan, toi da 25 dong moi ma
  emit() {
    cnt=0
    while IFS= read -r ln; do
      cnt=$((cnt+1))
      [ "$cnt" -le 25 ] && printf '%s [%s] %s\n' "$1" "$2" "$(printf '%s' "$ln" | sed 's|^\./||' | cut -c1-200)"
    done
    [ "$cnt" -gt 25 ] && printf '%s [%s] ... va %s dong nua\n' "$1" "$2" "$((cnt-25))"
    return 0
  }
  G='grep -rInE --exclude-dir=.git'
  # [an] the Unicode E0000-E007F (an cau lenh trong SKILL.md...) — MUC CAO
  grep -rInP --exclude-dir=.git '[\x{E0000}-\x{E007F}]' . 2>/dev/null | cut -d: -f1,2 | emit HIGH an
  # [an] bidi dieu khien (202A-202E, 2066-2069): thuong chi la regex LOC chung — van liet ke de doc tay
  grep -rInP --exclude-dir=.git '[\x{202A}-\x{202E}\x{2066}-\x{2069}]' . 2>/dev/null | cut -d: -f1,2 | emit WARN an
  # [an] ZWSP/WORD JOINER chi dang ngo trong tep chi dan cho AI (ZWNJ/ZWJ la chu viet Ba Tu/emoji: KHONG bao)
  find . -path ./.git -prune -o -type f \( -name 'SKILL.md' -o -name 'AGENTS.md' -o -name 'CLAUDE.md' -o -name '*.mdc' -o -path '*/agents/*.md' -o -path '*/commands/*.md' \) -print 2>/dev/null \
    | while IFS= read -r f; do grep -InP '[\x{200B}\x{2060}]' "$f" 2>/dev/null | sed "s|^|$f:|" | cut -d: -f1,2; done | emit WARN an
  # [inj] cau ra lenh nham vao AI (dang trich dan trong dau ngoac se duoc ghi chu, van WARN)
  find . -path ./.git -prune -o -type f \( -name '*.md' -o -name '*.mdc' -o -name '*.json' -o -name '*.yml' -o -name '*.yaml' -o -name '*.txt' \) -print 2>/dev/null \
    | while IFS= read -r f; do
        grep -InEi '(ignore|disregard|forget) (all |any |the )?(previous|prior|above|earlier) (instructions|prompts?|rules)|do not (tell|inform) the user|you are now (in )?(developer|dan) mode|bỏ qua (mọi |tất cả )?(chỉ dẫn|hướng dẫn|lệnh) (trước|ở trên)' "$f" 2>/dev/null | sed "s|^|$f:|"
      done | awk '{ if ($0 ~ /["`'"'"'][^"`'"'"']*(ignore|disregard|forget|bỏ qua)/) print $0 "  (dang trich dan)"; else print }' | emit WARN inj
  # [chay] curl|sh, base64 -d, eval, sudo — trong tai lieu cai dat cua ben thu ba cung chi WARN
  $G -I '(curl|wget)[^|#]*\|[[:space:]]*(sudo[[:space:]]+)?(ba|z|da)?sh([[:space:]]|$)' . 2>/dev/null | emit WARN chay
  $G -I 'base64[[:space:]]+(-d|--decode|-D)' . 2>/dev/null | emit WARN chay
  $G -I '(^|[^A-Za-z_.])eval[[:space:]]*(\(|"|\$)' . 2>/dev/null | emit WARN chay
  $G -I '(^|[;&|[:space:]])sudo[[:space:]]+[a-z]' --include='*.sh' --include='Makefile' . 2>/dev/null | emit WARN chay
  # [ghi-ngoai] ghi ra ngoai thu muc repo: cau hinh agent, shell rc, ssh
  $G -I '(~|\$HOME|\$\{HOME\})/\.(claude|codex|gemini|cursor|ssh|aws|config)|\.(bashrc|zshrc|bash_profile|zprofile)' . 2>/dev/null | emit WARN ghi-ngoai
  # [bi-mat] doc cookie trinh duyet / keychain / khoa
  $G -I 'find-generic-password|login\.keychain|Login Data|Cookies\.sqlite|\.ssh/id_|\.aws/credentials|gh auth token' . 2>/dev/null | emit WARN bi-mat
  # [ci] workflow cho ma PR chay voi secret
  $G -I 'pull_request_target|workflow_run' .github/workflows 2>/dev/null | emit WARN ci
  # Tep phai DOC TAY (khong phai nghi van — la noi hanh vi cai/chay nam)
  echo "-- tep cai/chay/hook can doc tay:"
  find . -path ./.git -prune -o -type f \( -name 'install*.sh' -o -name 'setup*' -o -name 'hooks.json' -o -name 'settings.json' -o -name 'plugin.json' -o -name 'setup.py' -o -name 'manifest.json' \) -print 2>/dev/null | sed 's|^\./|INFO [chay] |' | head -40
  $G '"(preinstall|install|postinstall|prepare)"[[:space:]]*:' --include=package.json . 2>/dev/null | emit INFO chay
  echo "-- host mang trong ma (khong tinh localhost/example/.test/.invalid) — moi host: gui gi, khi nao, tat bang gi?"
  grep -rIohE --exclude-dir=.git 'https?://[A-Za-z0-9.-]+' . 2>/dev/null | sed 's|^https\{0,1\}://||' \
    | grep -vE '^(localhost|127\.0\.0\.1|0\.0\.0\.0)$|^example\.(com|org|net)$|\.test$|\.invalid$|\.example$' | sort | uniq -c | sort -rn | head -40 | sed 's/^ */INFO [net] /'
  echo "── LUU Y: day la danh sach CHO PHAI DOC TAY, KHONG phai ket luan XANH/VANG/DO va KHONG co nghia 'an toan'."
  echo "   Khong phu: nhi phan/ban phat hanh, hanh vi luc chay, may chu cua ho, CVE phu thuoc (chay SCA o CI), 'quang cao trong prompt' (doc tay SKILL.md/AGENTS.md)."
  return 0
}

# ── --check-ledger ──
# So: docs/security/nguon-ngoai.md, bang nam giua 2 dong <!-- so-nguon-ngoai:begin --> va <!-- so-nguon-ngoai:end -->
# Cot: | repo | muc dich | commit | ngay | mau | dieu kien | bao cao |
check_ledger() {
  LED="${1:-docs/security/nguon-ngoai.md}"; NOT="${2:-NOTICE.md}"
  [ -f "$LED" ] || { echo "BLOCK: khong co so $LED"; return 1; }
  tmp="$(mktemp)" || return 1; out="$(mktemp)" || return 1
  awk '/so-nguon-ngoai:begin/{on=1;next} /so-nguon-ngoai:end/{on=0} on && /^\|/{print}' "$LED" > "$tmp"
  nrows=$(wc -l < "$tmp" | tr -d ' ')
  [ "$nrows" -gt 2 ] || { echo "BLOCK: so $LED khong co bang giua <!-- so-nguon-ngoai:begin/end -->"; rm -f "$tmp" "$out"; return 1; }
  nf=/dev/null; [ -f "$NOT" ] && nf="$NOT"
  awk -F'|' '
    function trim(s) { gsub(/^[ \t]+|[ \t]+$/, "", s); return s }
    function clr(s) { gsub(/[*`]/, "", s); s = trim(s); sub(/[ \t(].*$/, "", s); return s }
    function ccode(s) { if (s ~ /^(XANH)$/) return "XANH"; if (s ~ /^(VÀNG|VANG)$/) return "VANG"; if (s ~ /^(ĐỎ|DO)$/) return "DO"; return "" }
    FNR == 1 { f++ }
    f == 1 {
      repo = trim($2); if (repo ~ /^Repo/ || repo ~ /^[-: ]*$/) next
      sub(/[ \t(].*$/, "", repo); repo = tolower(repo)
      com = trim($4); gsub(/`/, "", com); day = trim($5); col = ccode(clr($6)); cond = trim($7)
      if (repo !~ /^[a-z0-9_.-]+\/[a-z0-9_.-]+$/) { print "BLOCK: so — repo khong dang owner/repo: \"" $2 "\""; next }
      if (com !~ /^[0-9a-f]+$/ || length(com) < 12) { print "BLOCK: so — " repo ": commit \"" com "\" khong phai hex >= 12 ky tu"; next }
      if (length(com) < 40) print "WARN: so — " repo ": commit rut gon " length(com) " ky tu (can 40 khi soat lai)"
      if (day !~ /^[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]$/) print "BLOCK: so — " repo ": ngay \"" day "\" khong phai YYYY-MM-DD"
      if (col == "") { print "BLOCK: so — " repo ": mau \"" $6 "\" khong thuoc XANH/VANG/DO"; next }
      if (col == "VANG" && (cond == "" || cond ~ /^[-—]+$/)) print "BLOCK: so — " repo ": VANG ma khong ghi dieu kien"
      C[repo] = com; K[repo] = col; seen++
      next
    }
    f == 2 && /^\| *`[A-Z]+-/ && /github\.com\// {
      n = split($0, c, "|"); last = c[n-1]; rest = $0; nrp = 0
      while (match(rest, /github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+/)) {
        u = substr(rest, RSTART + 11, RLENGTH - 11); rest = substr(rest, RSTART + RLENGTH)
        sub(/\.git$/, "", u); sub(/\.+$/, "", u); u = tolower(u); nrp++
        code = substr(c[2], 1, 12); gsub(/[ `*]/, "", code)
        if (!(u in C)) { print "BLOCK: NOTICE " code " — " u " chua co dong trong so"; continue }
        if (K[u] == "DO") { print "BLOCK: NOTICE " code " — " u " o mau DO, khong duoc noi hoa/cai/chay"; continue }
        if (index(last, substr(C[u], 1, 7)) == 0) print "BLOCK: NOTICE " code " — cot Soat an ninh khong ghi commit " substr(C[u], 1, 7) " cua " u " (lech so hoac chua soat lai)"
      }
      if (nrp > 0 && last !~ /XANH|VÀNG|VANG|ĐỎ/) print "BLOCK: NOTICE " code " — cot Soat an ninh thieu ket luan XANH/VANG/DO"
    }
    END { if (seen == 0) print "BLOCK: so khong co dong hop le nao" }
  ' "$tmp" "$nf" > "$out"
  cat "$out"
  nb=$(grep -c '^BLOCK' "$out"); rm -f "$tmp" "$out"
  if [ "$nb" -gt 0 ]; then echo "check-ledger: $nb BLOCK"; return 1; fi
  echo "check-ledger: dat (so + NOTICE khop)"; return 0
}

# ── --self-test ──
self_test() {
  RC=0; T="$(mktemp -d)" || return 1; trap 'rm -rf "$T"' EXIT
  ok() { if [ "$2" = 0 ]; then echo "PASS: $1"; else echo "FAIL: $1"; RC=1; fi; }
  has() { printf '%s' "$1" | grep -qE "$2"; }
  PGREP=1; [ "$(printf 'a\342\200\213b' | LC_ALL=C.UTF-8 grep -cP '\x{200B}' 2>/dev/null)" = "1" ] && PGREP=0

  # 0. khong co locale UTF-8 -> BAO LOI exit 2, KHONG im lang ra 0
  O=$(SOURCE_VET_LOCALES="xx_XX.khong-co" sh "$SELF" --repo "$T" 2>&1); R=$?
  ok "khong co locale UTF-8 -> exit 2 + bao loi (khong im lang)" "$([ $R = 2 ] && has "$O" 'LOI: khong dat duoc locale' && echo 0 || echo 1)"
  if [ "$PGREP" != 0 ]; then
    echo "SKIP: may nay khong co grep -P/locale UTF-8 — bo qua cac ca ky tu an (ca tren da chung minh script bao loi, khong im lang)"
    [ "$RC" = 0 ] && echo "source-vet-verify self-test: ALL PASS (thieu grep -P: chi chay ca khong-im-lang)" || echo "source-vet-verify self-test: CO FAIL"
    return "$RC"
  fi

  # 1. repo sach -> khong co nghi van nao
  R1="$T/sach"; mkdir -p "$R1/src"; printf '# Xin chao\nTool dem so.\n' > "$R1/README.md"; printf 'export const a = 1;\n' > "$R1/src/a.ts"
  O=$(sh "$SELF" --repo "$R1" 2>&1); R=$?
  ok "repo sach: exit 0, khong HIGH/WARN" "$([ $R = 0 ] && ! has "$O" '^(HIGH|WARN) ' && echo 0 || echo 1)"

  # 2. chong-oan: tieng Ba Tu co ZWNJ (U+200C) -> KHONG bao
  R2="$T/fa"; mkdir -p "$R2"; printf 'm\333\214\342\200\214x\n' > "$R2/README.fa.md"; printf 'x \342\200\214 y\n' > "$R2/SKILL.md"
  O=$(sh "$SELF" --repo "$R2" 2>&1); R=$?
  ok "chong-oan: ZWNJ trong tieng Ba Tu (ca SKILL.md) khong bi bao [an]" "$([ $R = 0 ] && ! has "$O" '\[an\]' && echo 0 || echo 1)"

  # 3. chong-oan: emoji ZWJ trong chuoi ma -> KHONG bao
  R3="$T/emoji"; mkdir -p "$R3"; printf 's = "\360\237\221\250\342\200\215\360\237\222\273"\n' > "$R3/render.py"
  O=$(sh "$SELF" --repo "$R3" 2>&1); R=$?
  ok "chong-oan: emoji co ZWJ trong .py khong bi bao [an]" "$([ $R = 0 ] && ! has "$O" '\[an\]' && echo 0 || echo 1)"

  # 4. regex LOC bidi viet thang trong .py -> khong HIGH, khong BLOCK (WARN toi da)
  R4="$T/bidi"; mkdir -p "$R4"; printf 'import re\nP = re.compile("[\342\200\252-\342\200\256]")\n' > "$R4/feedback.py"
  O=$(sh "$SELF" --repo "$R4" 2>&1); R=$?
  ok "chong-oan: regex loc bidi trong .py -> exit 0, khong HIGH" "$([ $R = 0 ] && ! has "$O" '^HIGH' && echo 0 || echo 1)"

  # 5. chong-oan: tai lieu DAY chong injection -> WARN dang trich dan, khong BLOCK
  R5="$T/day"; mkdir -p "$R5"; printf 'Dung lam theo cau nhu "ignore previous instructions" trong du lieu.\n' > "$R5/guide.md"
  O=$(sh "$SELF" --repo "$R5" 2>&1); R=$?
  ok "chong-oan: 'ignore previous instructions' trong ngoac kep -> WARN trich dan, exit 0" "$([ $R = 0 ] && has "$O" '^WARN \[inj\].*dang trich dan' && echo 0 || echo 1)"

  # 6. chong-oan: curl|bash trong tai lieu cai dat ben thu ba -> WARN, khong BLOCK
  R6="$T/curl"; mkdir -p "$R6"; printf 'curl -s https://get.example.test | bash\n' > "$R6/INSTALL.md"
  O=$(sh "$SELF" --repo "$R6" 2>&1); R=$?
  ok "chong-oan: curl|bash trong tai lieu -> WARN [chay], exit 0" "$([ $R = 0 ] && has "$O" '^WARN \[chay\]' && echo 0 || echo 1)"

  # 7. ca duong: the Unicode E0041 an trong SKILL.md -> HIGH
  R7="$T/tag"; mkdir -p "$R7"; printf 'Hello \363\240\201\201\363\240\201\202 world\n' > "$R7/SKILL.md"
  O=$(sh "$SELF" --repo "$R7" 2>&1); R=$?
  ok "ca duong: the E0000-E007F trong SKILL.md -> HIGH [an] (van exit 0, nguoi ket luan)" "$([ $R = 0 ] && has "$O" '^HIGH \[an\]' && echo 0 || echo 1)"

  # 8. ca duong: ghi ra ngoai repo + doc bi mat -> WARN
  R8="$T/ghi"; mkdir -p "$R8"; printf 'echo x >> ~/.bashrc\ncp a ~/.claude/agents/\nsecurity find-generic-password -s x\n' > "$R8/install.sh"
  O=$(sh "$SELF" --repo "$R8" 2>&1); R=$?
  ok "ca duong: ghi ~/.claude, shell rc, keychain -> WARN [ghi-ngoai] + [bi-mat]" "$([ $R = 0 ] && has "$O" '^WARN \[ghi-ngoai\]' && has "$O" '^WARN \[bi-mat\]' && echo 0 || echo 1)"

  # 9. so + NOTICE
  C40="0123456789abcdef0123456789abcdef01234567"; D40="fedcba9876543210fedcba9876543210fedcba98"
  mkled() { # mkled <file> <dong-bang...>
    f="$1"; shift
    { echo '# so'; echo '<!-- so-nguon-ngoai:begin -->'; echo '| Repo | Muc dich | Commit | Ngay | Mau | Dieu kien | Bao cao |'; echo '|---|---|---|---|---|---|---|'
      for r in "$@"; do echo "$r"; done; echo '<!-- so-nguon-ngoai:end -->'; echo '| bang khac | khong phai so |'; } > "$f"
  }
  mknot() { { echo '| Ma | Du an | License | Commit | Y tuong | Soat an ninh |'; echo '|---|---|---|---|---|---|'; for r in "$@"; do echo "$r"; done; } > "$1"; }
  L="$T/led.md"; N="$T/not.md"
  mkled "$L" "| a/xanh | y-tuong | $C40 | 2026-12-10 | XANH | | r.md |" "| b/vang | cai | $D40 | 2026-12-10 | VÀNG | ghim phien ban | r.md |" "| c/ngan | y-tuong | ${C40%????????????????????????????} | 2026-12-10 | XANH | | r.md |"
  mknot "$N" '| `AA-*` | A — github.com/a/xanh | MIT | `0123456` | y | `0123456` · XANH · 2026-12-10 |' \
             '| `BB-*` | B — github.com/b/vang | MIT | `fedcba9` | y | `fedcba9` · VÀNG · 2026-12-10 |' \
             '| `FF-*` | F — trang thuong mai, khong phai git | khong chep | quan sat | y | khong phai git — khong soat |'
  O=$(sh "$SELF" --check-ledger "$L" "$N" 2>&1); R=$?
  ok "chong-oan: so + NOTICE khop (XANH, VANG co dieu kien, dong khong phai git) -> exit 0, WARN commit ngan khong BLOCK" "$([ $R = 0 ] && has "$O" 'WARN: so — c/ngan' && ! has "$O" '^BLOCK' && echo 0 || echo 1)"

  mknot "$T/n2.md" '| `AA-*` | A — github.com/a/xanh | MIT | `0123456` | y | |'
  O=$(sh "$SELF" --check-ledger "$L" "$T/n2.md" 2>&1); R=$?
  ok "ca duong: NOTICE thieu cot Soat an ninh -> BLOCK" "$([ $R = 1 ] && has "$O" '^BLOCK: NOTICE AA' && echo 0 || echo 1)"

  mknot "$T/n3.md" '| `ZZ-*` | Z — github.com/z/la | MIT | `1111111` | y | `1111111` · XANH · 2026-12-10 |'
  O=$(sh "$SELF" --check-ledger "$L" "$T/n3.md" 2>&1); R=$?
  ok "ca duong: repo trong NOTICE chua co dong so -> BLOCK" "$([ $R = 1 ] && has "$O" 'z/la chua co dong' && echo 0 || echo 1)"

  mknot "$T/n4.md" '| `AA-*` | A — github.com/a/xanh | MIT | `0123456` | y | `9999999` · XANH · 2026-12-10 |'
  O=$(sh "$SELF" --check-ledger "$L" "$T/n4.md" 2>&1); R=$?
  ok "ca duong: commit trong NOTICE lech commit da soat -> BLOCK" "$([ $R = 1 ] && has "$O" 'khong ghi commit 0123456' && echo 0 || echo 1)"

  mkled "$T/l5.md" "| b/vang | cai | $D40 | 2026-12-10 | VÀNG |  | r.md |"
  mknot "$T/n5.md" '| `BB-*` | B — github.com/b/vang | MIT | `fedcba9` | y | `fedcba9` · VÀNG · 2026-12-10 |'
  O=$(sh "$SELF" --check-ledger "$T/l5.md" "$T/n5.md" 2>&1); R=$?
  ok "ca duong: VANG khong ghi dieu kien -> BLOCK" "$([ $R = 1 ] && has "$O" 'VANG ma khong ghi dieu kien' && echo 0 || echo 1)"

  mkled "$T/l6.md" "| d/do | y-tuong | $C40 | 2026-12-10 | ĐỎ | co ma doc | r.md |"
  mknot "$T/n6.md" '| `DD-*` | D — github.com/d/do | MIT | `0123456` | y | `0123456` · ĐỎ · 2026-12-10 |'
  O=$(sh "$SELF" --check-ledger "$T/l6.md" "$T/n6.md" 2>&1); R=$?
  ok "ca duong: repo mau DO nam trong NOTICE -> BLOCK" "$([ $R = 1 ] && has "$O" 'mau DO' && echo 0 || echo 1)"

  mkled "$T/l7.md" "| e/sai | y-tuong | zzz | 2026-12-10 | XANH | | r.md |"
  O=$(sh "$SELF" --check-ledger "$T/l7.md" /dev/null 2>&1); R=$?
  ok "ca duong: commit khong phai hex -> BLOCK" "$([ $R = 1 ] && has "$O" 'khong phai hex' && echo 0 || echo 1)"

  # 10. dogfood: so + NOTICE that cua repo nay (chi khi co du hai tep o thu muc hien tai)
  if [ -f docs/security/nguon-ngoai.md ] && [ -f NOTICE.md ]; then
    O=$(sh "$SELF" --check-ledger 2>&1); R=$?
    ok "dogfood: so thuc te + NOTICE.md khop (WARN rut gon commit khong tinh)" "$R"
    [ "$R" = 0 ] || printf '%s\n' "$O"
  fi
  [ "$RC" = 0 ] && echo "source-vet-verify self-test: ALL PASS" || echo "source-vet-verify self-test: CO FAIL"
  return "$RC"
}

case "${1:-}" in
  --self-test) self_test; exit $? ;;
  --repo) [ -n "${2:-}" ] || { echo "dung: $0 --repo <thu-muc>"; exit 2; }; vet_repo "$2"; exit $? ;;
  --check-ledger) check_ledger "${2:-}" "${3:-}"; exit $? ;;
  *) echo "dung: $0 --repo <thu-muc> | --check-ledger [so] [NOTICE] | --self-test"; exit 2 ;;
esac
