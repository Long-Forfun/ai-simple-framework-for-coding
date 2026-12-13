#!/usr/bin/env bash
# giam-sat-xuong.sh — giám sát xưởng khi PM giao >= 2 agent nền cùng lúc.
#
# PM gắn bằng công cụ Monitor: mỗi dòng stdout là MỘT cảnh báo, mở đầu bằng mã:
#   DUNG-IM    agent đứng im: transcript không đổi > GS_DUNG_IM_PHUT phút mà chưa xong
#   LAP        agent lặp vòng: cùng một lệnh >= GS_LAP lần, hoặc cùng một lỗi >= GS_LAP_LOI lần
#              trong GS_CUA_SO dòng cuối transcript
#   TRUNG-FILE hai agent đang chạy cùng sửa một file (Edit/Write/MultiEdit/NotebookEdit), kèm
#              git=doi|sach theo `git status` của repo
#   QUA-TAI    máy quá tải: load 15 phút > GS_TRAN_LOAD, hoặc quá nhiều next-server / chromium
#              headless / máy ảo (simulator iOS, emulator Android)
#   TON-TOKEN  agent tiêu quá GS_TRAN_TOKEN token quy đổi giá
#   XONG       mọi agent đã xong — giám sát tự dừng
# Dòng nào cũng có `agent=<id>` (QUA-TAI/XONG: `agent=-`). Lời nhắn khởi động đi stderr.
#
# Chỉ đo, không đọc nội dung vào ngữ cảnh của PM: đứng im đo bằng mtime của tệp đích
# symlink tasks/<agentId>.output; lặp/token/file đếm bằng awk ở đây và chỉ in con số.
#
# Dùng:
#   bash giam-sat-xuong.sh [--tasks <thư mục tasks>] [--repo <thư mục repo>] [--mot-vong] [agentId ...]
#   bash giam-sat-xuong.sh --self-test
# --tasks mặc định: /tmp/claude-<uid>/*/$CLAUDE_CODE_SESSION_ID/tasks (thư mục của phiên đang chạy).
# Liệt kê agentId thì chỉ theo dõi các agent đó; không thì theo mọi agent có transcript đổi gần đây.
#
# Ngưỡng (biến môi trường, mặc định trong ngoặc):
#   GS_VONG (120 giây/vòng) · GS_DUNG_IM_PHUT (15) · GS_LAP (5) · GS_LAP_LOI (3) · GS_CUA_SO (400 dòng)
#   GS_TRAN_LOAD (số lõi x 3) · GS_TRAN_NEXT (2) · GS_TRAN_CHROME (3) · GS_TRAN_SIM (1)
#   GS_TRAN_TOKEN (15000000; đo 13/12/2026: agent nặng thật 5–11,5 triệu)
#   GS_NHAC_LAI (900 giây giữa hai lần báo cùng một việc) · GS_BO_SAU (3 lần DUNG-IM rồi thôi theo dõi)
#   GS_STATE (thư mục trạng thái; mặc định thư mục tạm, xoá khi thoát)
# Token quy đổi giá = vào + 1,25 x ghi cache + 0,1 x đọc cache + 5 x ra (đơn vị: token vào),
# mỗi lượt gọi API tính một lần (gộp theo requestId).
#
# Tương thích: bash 3.2 (macOS) và bash 5 (Linux), awk BSD và GNU. Không mảng kết hợp.
#
# nợ: TRUNG-FILE chỉ thấy file sửa bằng Edit/Write/MultiEdit/NotebookEdit (không thấy sed -i, > trong Bash), nâng cấp khi một lần giẫm file thật lọt qua vì sửa bằng Bash
#     (cách nâng: đối chiếu `git status` giữa hai vòng với lệnh Bash của từng agent trong khoảng đó).

GS_VONG=${GS_VONG:-120}
GS_DUNG_IM_PHUT=${GS_DUNG_IM_PHUT:-15}
GS_LAP=${GS_LAP:-5}
GS_LAP_LOI=${GS_LAP_LOI:-3}
GS_CUA_SO=${GS_CUA_SO:-400}
GS_TRAN_NEXT=${GS_TRAN_NEXT:-2}
GS_TRAN_CHROME=${GS_TRAN_CHROME:-3}
GS_TRAN_SIM=${GS_TRAN_SIM:-1}
GS_TRAN_TOKEN=${GS_TRAN_TOKEN:-15000000}
GS_NHAC_LAI=${GS_NHAC_LAI:-900}
GS_BO_SAU=${GS_BO_SAU:-3}

bay_gio() { if [ -n "${GS_GIA_GIO:-}" ]; then echo "$GS_GIA_GIO"; else date +%s; fi; }
mtime() { stat -c %Y "$1" 2>/dev/null || stat -f %m "$1" 2>/dev/null || echo 0; }
so_byte() { wc -c < "$1" 2>/dev/null | tr -d ' ' || echo 0; }
lon_hon() { awk -v a="$1" -v b="$2" 'BEGIN { exit !((a + 0) > (b + 0)) }'; }

so_loi() {
  if [ -n "${GS_GIA_NCPU:-}" ]; then echo "$GS_GIA_NCPU"; return; fi
  getconf _NPROCESSORS_ONLN 2>/dev/null || sysctl -n hw.ncpu 2>/dev/null || echo 4
}
load15() {
  if [ -n "${GS_GIA_LOAD15:-}" ]; then echo "$GS_GIA_LOAD15"; return; fi
  if [ -r /proc/loadavg ]; then awk '{ print $3 }' /proc/loadavg; return; fi
  sysctl -n vm.loadavg 2>/dev/null | tr -d '{}' | awk '{ print $3 }'
}
ds_tien_trinh() {
  if [ -n "${GS_GIA_PS:-}" ]; then cat "$GS_GIA_PS"; return; fi
  ps -A -o command= 2>/dev/null
}

# bao <khoá> <dòng> — in dòng cảnh báo, nhưng cùng khoá thì cách nhau ít nhất GS_NHAC_LAI giây.
bao() {
  _k=$(printf '%s' "$1" | tr -c 'A-Za-z0-9._-' '_')
  _f="$ST/bao.$_k"
  _n=$(bay_gio)
  if [ -f "$_f" ]; then
    _t=$(cat "$_f")
    [ $((_n - _t)) -lt "$GS_NHAC_LAI" ] && return 1
  fi
  echo "$_n" > "$_f"
  printf '%s\n' "$2"
  return 0
}

meta_cua() { case "$1" in *.jsonl) echo "${1%.jsonl}.meta.json" ;; *) echo "$1.meta.json" ;; esac; }
truong_meta() { # <tệp meta> <khoá> — giá trị chuỗi, bỏ dấu nháy
  [ -f "$1" ] || { echo "?"; return; }
  _v=$(grep -oE "\"$2\":\"([^\"\\\\]|\\\\.)*\"" "$1" 2>/dev/null | head -1 | sed "s/^\"$2\":\"//; s/\"\$//; s/\\\\\"//g; s/\"//g")
  [ -n "$_v" ] && echo "$_v" || echo "?"
}
da_xong() { # <transcript> — 0 nếu agent đã xong (meta finished:true, hoặc lượt cuối end_turn)
  _m=$(meta_cua "$1")
  if [ -f "$_m" ] && grep -q '"finished":true' "$_m" 2>/dev/null; then return 0; fi
  tail -n 30 "$1" 2>/dev/null | grep '"type":"assistant"' | tail -1 | grep -q '"stop_reason":"end_turn"'
}

# Đọc phần MỚI của transcript từ byte đã đọc lần trước; chỉ dòng trọn (dòng đang ghi dở để vòng sau).
# In: "F<TAB>đường dẫn" cho mỗi file sửa bằng công cụ, cuối cùng "S<TAB>byte-đã-dùng<TAB>requestId-cuối<TAB>token-tăng".
AWK_DOC_MOI='
function xu_ly(s,   r, u, i, p, q, rest, k) {
  if (index(s, "\"usage\":{\"input_tokens\":")) {
    r = ""
    if (match(s, /"requestId":"[^"]*"/)) r = substr(s, RSTART, RLENGTH)
    if (!(r != "" && r == cuoi)) {
      cuoi = r
      u = substr(s, index(s, "\"usage\":{"))
      split("input_tokens cache_creation_input_tokens cache_read_input_tokens output_tokens", k, " ")
      for (i = 1; i <= 4; i++) {
        v[i] = 0
        p = index(u, "\"" k[i] "\":")
        if (p) { q = substr(u, p + length(k[i]) + 3); v[i] = q + 0 }
      }
      tok += v[1] + 1.25 * v[2] + 0.1 * v[3] + 5 * v[4]
    }
  }
  if (index(s, "\"type\":\"tool_use\"")) {
    rest = s
    while (match(rest, /"name":"(Edit|Write|MultiEdit|NotebookEdit)","input":/)) {
      rest = substr(rest, RSTART + RLENGTH)
      if (match(rest, /"(file_path|notebook_path)":"[^"]*"/)) {
        p = substr(rest, RSTART, RLENGTH)
        sub(/^"[a-z_]*":"/, "", p); sub(/"$/, "", p)
        sub(/.*\/\.claude\/worktrees\/[^\/]*\//, "", p)
        if (goc != "" && index(p, goc "/") == 1) p = substr(p, length(goc) + 2)
        else if (goc2 != "" && index(p, goc2 "/") == 1) p = substr(p, length(goc2) + 2)
        print "F\t" p
      }
    }
  }
}
BEGIN { cuoi = req0; tok = 0; dung = 0; co = 0; tong = 0 }
{ if (co) { xu_ly(truoc); dung += length(truoc) + 1 } truoc = $0; co = 1; tong += length($0) + 1 }
END {
  if (co && tong <= N) { xu_ly(truoc); dung += length(truoc) + 1 }
  printf "S\t%d\t%s\t%.0f\n", dung, cuoi, tok
}'

# Cửa sổ cuối transcript: lệnh lặp nhiều nhất + lỗi lặp nhiều nhất. In "tên-công-cụ<TAB>số-lần<TAB>số-lỗi-giống".
AWK_LAP='
index($0, "\"type\":\"tool_use\"") {
  rest = $0
  while (match(rest, /"name":"[^"]*","input":/)) {
    ten = substr(rest, RSTART + 8, RLENGTH - 8); sub(/","input":$/, "", ten)
    sig = substr(rest, RSTART, RLENGTH + 160)
    rest = substr(rest, RSTART + RLENGTH)
    c[sig]++; t[sig] = ten
  }
}
index($0, "\"is_error\":true") {
  p = index($0, "\"tool_result\"")
  if (p) e[substr($0, p, 120)]++
}
END {
  mc = 0; mt = "-"; me = 0
  for (s in c) if (c[s] > mc) { mc = c[s]; mt = t[s] }
  for (s in e) if (e[s] > me) me = e[s]
  printf "%s\t%d\t%d\n", mt, mc, me
}'

xu_ly_agent() { # <id> <transcript>
  _id=$1; _tx=$2
  _m=$(meta_cua "$_tx")
  _vai=$(truong_meta "$_m" agentType)
  _off=0; _req=""; _tok=0
  [ -f "$ST/$_id.off" ] && _off=$(cat "$ST/$_id.off")
  [ -f "$ST/$_id.req" ] && _req=$(cat "$ST/$_id.req")
  [ -f "$ST/$_id.tok" ] && _tok=$(cat "$ST/$_id.tok")
  _size=$(so_byte "$_tx")
  [ "$_size" -lt "$_off" ] && { _off=0; _tok=0; _req=""; : > "$ST/$_id.files"; }
  if [ "$_size" -gt "$_off" ]; then
    _n=$((_size - _off))
    tail -c +$((_off + 1)) "$_tx" | head -c "$_n" \
      | LC_ALL=C awk -v N="$_n" -v req0="$_req" -v goc="$GOC" -v goc2="$GOC_THAT" "$AWK_DOC_MOI" > "$ST/$_id.moi"
    grep '^F	' "$ST/$_id.moi" | cut -f2 >> "$ST/$_id.files"
    _s=$(grep '^S	' "$ST/$_id.moi" | tail -1)
    _dung=$(printf '%s' "$_s" | cut -f2); _req=$(printf '%s' "$_s" | cut -f3); _them=$(printf '%s' "$_s" | cut -f4)
    _off=$((_off + ${_dung:-0}))
    _tok=$(awk -v a="$_tok" -v b="${_them:-0}" 'BEGIN { printf "%.0f", a + b }')
    echo "$_off" > "$ST/$_id.off"; echo "$_req" > "$ST/$_id.req"; echo "$_tok" > "$ST/$_id.tok"
  fi
  [ -f "$ST/$_id.files" ] || : > "$ST/$_id.files"

  if da_xong "$_tx"; then rm -f "$ST/$_id.chay"; return 0; fi
  : > "$ST/$_id.chay"
  DANG_CHAY=$((DANG_CHAY + 1))

  # (1) đứng im
  _tuoi=$(( ($(bay_gio) - $(mtime "$_tx")) / 60 ))
  if [ "$_tuoi" -ge "$GS_DUNG_IM_PHUT" ]; then
    _lan=0; [ -f "$ST/$_id.dungim" ] && _lan=$(cat "$ST/$_id.dungim")
    if [ "$_lan" -lt "$GS_BO_SAU" ]; then
      _viec=$(truong_meta "$_m" description | tr -d '"')
      if bao "DUNG-IM.$_id" "DUNG-IM agent=$_id vai=$_vai phut=$_tuoi viec=\"$_viec\""; then
        _lan=$((_lan + 1)); echo "$_lan" > "$ST/$_id.dungim"
        [ "$_lan" -ge "$GS_BO_SAU" ] && echo "$_id" >> "$ST/bo-theo-doi"
      fi
    fi
  else
    rm -f "$ST/$_id.dungim"
  fi

  # (2) lặp vòng
  _l=$(tail -n "$GS_CUA_SO" "$_tx" 2>/dev/null | LC_ALL=C awk "$AWK_LAP")
  _ten=$(printf '%s' "$_l" | cut -f1); _lc=$(printf '%s' "$_l" | cut -f2); _le=$(printf '%s' "$_l" | cut -f3)
  if [ "${_lc:-0}" -ge "$GS_LAP" ]; then
    bao "LAP.$_id" "LAP agent=$_id vai=$_vai lenh=$_ten lan=$_lc cua-so=$GS_CUA_SO"
  fi
  if [ "${_le:-0}" -ge "$GS_LAP_LOI" ]; then
    bao "LAP-LOI.$_id" "LAP agent=$_id vai=$_vai loi-giong-nhau lan=$_le cua-so=$GS_CUA_SO"
  fi

  # (5) token
  if lon_hon "$_tok" "$GS_TRAN_TOKEN"; then
    bao "TON-TOKEN.$_id" "TON-TOKEN agent=$_id vai=$_vai quy-doi=$_tok tran=$GS_TRAN_TOKEN"
  fi
  return 0
}

kiem_trung_file() {
  : > "$ST/trung.in"
  for _c in "$ST"/*.chay; do
    [ -f "$_c" ] || continue
    _id=$(basename "$_c" .chay)
    [ -s "$ST/$_id.files" ] && sort -u "$ST/$_id.files" | sed "s|^|$_id	|" >> "$ST/trung.in"
  done
  [ -s "$ST/trung.in" ] || return 0
  _dirty=""
  if [ -n "$GOC" ]; then _dirty=$(git -C "$GOC" status --porcelain 2>/dev/null | cut -c4-); fi
  sort -t '	' -k2,2 -k1,1 "$ST/trung.in" | awk -F '\t' '
    { if ($2 != f) { if (n >= 2) print f "\t" ids; f = $2; ids = $1; n = 1 } else if (index("," ids ",", "," $1 ",") == 0) { ids = ids "," $1; n++ } }
    END { if (n >= 2) print f "\t" ids }' > "$ST/trung.out"
  while IFS='	' read -r _file _ids; do
    [ -n "$_file" ] || continue
    _git="?"
    if [ -n "$GOC" ]; then
      if printf '%s\n' "$_dirty" | grep -qxF "$_file"; then _git=doi; else _git=sach; fi
    fi
    bao "TRUNG-FILE.$_file" "TRUNG-FILE agent=$_ids file=$_file git=$_git"
  done < "$ST/trung.out"
}

kiem_may() {
  _ncpu=$(so_loi)
  _tran=${GS_TRAN_LOAD:-$((_ncpu * 3))}
  _l15=$(load15); _l15=${_l15:-0}
  _ps=$(ds_tien_trinh)
  _next=$(printf '%s\n' "$_ps" | grep -c 'next-server')
  _chrome=$(printf '%s\n' "$_ps" | grep -i 'chrom' | grep -- '--headless' | grep -vc -- '--type=')
  _sim=$(printf '%s\n' "$_ps" | grep -cE '(^|/)launchd_sim( |$)|qemu-system')
  _vuot=""
  lon_hon "$_l15" "$_tran" && _vuot="${_vuot},load15"
  [ "$_next" -gt "$GS_TRAN_NEXT" ] && _vuot="${_vuot},next-server"
  [ "$_chrome" -gt "$GS_TRAN_CHROME" ] && _vuot="${_vuot},chromium"
  [ "$_sim" -gt "$GS_TRAN_SIM" ] && _vuot="${_vuot},simulator"
  if [ -n "$_vuot" ]; then
    bao "QUA-TAI" "QUA-TAI agent=- vuot=${_vuot#,} load15=$_l15 tran=$_tran next-server=$_next chromium=$_chrome simulator=$_sim"
  fi
}

vong() {
  DANG_CHAY=0
  for _o in "$TASKS"/*.output; do
    [ -L "$_o" ] || continue
    _id=$(basename "$_o" .output)
    if [ -n "$CHI_ID" ]; then case " $CHI_ID " in *" $_id "*) ;; *) continue ;; esac; fi
    [ -f "$ST/bo-theo-doi" ] && grep -qxF "$_id" "$ST/bo-theo-doi" && continue
    _tx=$(readlink "$_o")
    case "$_tx" in /*) ;; *) _tx="$(dirname "$_o")/$_tx" ;; esac
    [ -f "$_tx" ] || continue
    if [ -z "$CHI_ID" ] && [ ! -f "$ST/$_id.off" ]; then
      # agent cũ của phiên (transcript im từ trước khi giám sát bật) thì bỏ qua
      [ "$(mtime "$_tx")" -lt $((BAT_DAU - GS_DUNG_IM_PHUT * 120)) ] && continue
    fi
    xu_ly_agent "$_id" "$_tx"
  done
  kiem_trung_file
  kiem_may
  if [ "$DANG_CHAY" -gt 0 ]; then
    : > "$ST/tung-chay"; echo 0 > "$ST/vong-rong"
  elif [ -f "$ST/tung-chay" ]; then
    _r=$(( $(cat "$ST/vong-rong" 2>/dev/null || echo 0) + 1 )); echo "$_r" > "$ST/vong-rong"
    if [ "$_r" -ge 2 ]; then echo "XONG agent=- khong-con-agent-dang-chay giam-sat-dung"; return 1; fi
  fi
  return 0
}

chay() {
  TASKS=""; GOC=""; MOT_VONG=0; CHI_ID=""
  while [ $# -gt 0 ]; do
    case "$1" in
      --tasks) TASKS=$2; shift 2 ;;
      --repo) GOC=$2; shift 2 ;;
      --mot-vong) MOT_VONG=1; shift ;;
      -h|--help) sed -n '2,40p' "$0"; return 0 ;;
      -*) echo "giam-sat-xuong: không hiểu $1 (xem --help)" >&2; return 2 ;;
      *) CHI_ID="$CHI_ID $1"; shift ;;
    esac
  done
  if [ -z "$TASKS" ]; then
    [ -n "${CLAUDE_CODE_SESSION_ID:-}" ] && for _d in /tmp/claude-"$(id -u)"/*/"$CLAUDE_CODE_SESSION_ID"/tasks; do [ -d "$_d" ] && TASKS=$_d; done
  fi
  if [ -z "$TASKS" ] || [ ! -d "$TASKS" ]; then
    echo "giam-sat-xuong: không thấy thư mục tasks — truyền --tasks <thư mục chứa <agentId>.output>" >&2
    return 2
  fi
  [ -n "$GOC" ] || GOC=$(git rev-parse --show-toplevel 2>/dev/null)
  GOC=${GOC%/}; GOC_THAT=""
  [ -n "$GOC" ] && GOC_THAT=$(cd "$GOC" 2>/dev/null && pwd -P)
  if [ -n "${GS_STATE:-}" ]; then ST=$GS_STATE; mkdir -p "$ST"
  else ST=$(mktemp -d "${TMPDIR:-/tmp}/giam-sat-xuong.XXXXXX") || return 2; trap 'rm -rf "${ST:?}"' EXIT; fi
  BAT_DAU=$(bay_gio)
  echo "giam-sat-xuong: theo dõi $TASKS (repo ${GOC:-không}), vòng ${GS_VONG}s" >&2
  while :; do
    vong || return 0
    [ "$MOT_VONG" = 1 ] && return 0
    sleep "$GS_VONG"
  done
}

# ---------------------------------------------------------------- self-test (dữ liệu giả)
self_test() {
  T=$(mktemp -d "${TMPDIR:-/tmp}/gs-test.XXXXXX") || exit 1
  trap 'rm -rf "${T:?}"' EXIT
  DAT=0; HONG=0
  ok() { DAT=$((DAT + 1)); echo "PASS $1"; }
  hong() { HONG=$((HONG + 1)); echo "FAIL $1"; [ -n "${2:-}" ] && printf '%s\n' "$2" | sed 's/^/     /'; }
  co() { if printf '%s\n' "$2" | grep -q -- "$3"; then ok "$1"; else hong "$1" "$2"; fi; }
  khong() { if printf '%s\n' "$2" | grep -q -- "$3"; then hong "$1" "$2"; else ok "$1"; fi; }

  R="$T/repo"; mkdir -p "$R/src" "$T/tasks" "$T/sub"
  git -C "$R" init -q 2>/dev/null; printf 'a\n' > "$R/src/a.ts"; printf 'b\n' > "$R/src/b.ts"
  git -C "$R" add -A >/dev/null 2>&1
  git -C "$R" -c user.email=t@t -c user.name=t commit -qm init >/dev/null 2>&1
  printf 'a2\n' > "$R/src/a.ts"
  RR=$(cd "$R" && pwd -P)

  dong_lenh() { # <n> <lệnh> — n dòng tool_use Bash giống nhau
    _i=0; while [ "$_i" -lt "$1" ]; do
      printf '{"type":"assistant","requestId":"req_l%s","message":{"content":[{"type":"tool_use","id":"toolu_%s","name":"Bash","input":{"command":"%s"}}],"stop_reason":"tool_use"}}\n' "$_i" "$_i" "$2"
      _i=$((_i + 1)); done
  }
  dong_sua() { # <id dụng cụ> <đường dẫn>
    printf '{"type":"assistant","requestId":"req_s%s","message":{"content":[{"type":"tool_use","id":"toolu_s%s","name":"Edit","input":{"file_path":"%s","old_string":"x","new_string":"y"}}],"stop_reason":"tool_use"}}\n' "$1" "$1" "$2"
  }
  dong_dung() { # <requestId> <output_tokens>
    printf '{"type":"assistant","requestId":"%s","message":{"content":[{"type":"text","text":"x"}],"stop_reason":"tool_use","usage":{"input_tokens":0,"cache_creation_input_tokens":0,"cache_read_input_tokens":0,"output_tokens":%s,"iterations":[{"output_tokens":%s}]}}}\n' "$1" "$2" "$2"
  }
  dong_loi() { printf '{"type":"user","message":{"content":[{"tool_use_id":"toolu_e%s","type":"tool_result","content":"Exit code 1 npm ERR! missing script: build","is_error":true}]}}\n' "$1"; }
  dong_xong() { printf '{"type":"assistant","requestId":"req_x","message":{"content":[{"type":"text","text":"xong"}],"stop_reason":"end_turn"}}\n'; }
  agent() { # <id> <vai> — tạo transcript + meta + symlink giống Claude Code
    : > "$T/sub/agent-$1.jsonl"
    printf '{"agentType":"%s","description":"việc \\"thử\\" %s","finished":false}' "$2" "$1" > "$T/sub/agent-$1.meta.json"
    ln -s "$T/sub/agent-$1.jsonl" "$T/tasks/$1.output"
  }

  # a1: đứng im (chạy, lệnh khác nhau) · a2: đã xong (meta finished) · a3: lặp lệnh 6 lần
  # a4: lỗi giống nhau 3 lần · a5, a6: cùng sửa src/a.ts · a7: xong, cũng sửa src/a.ts · a8: chỉ sửa src/b.ts
  agent a1 coder; dong_lenh 1 "ls" >> "$T/sub/agent-a1.jsonl"; dong_lenh 1 "pwd" >> "$T/sub/agent-a1.jsonl"
  agent a2 qa; dong_lenh 1 "ls" >> "$T/sub/agent-a2.jsonl"; sed 's/"finished":false/"finished":true/' "$T/sub/agent-a2.meta.json" > "$T/m" && mv "$T/m" "$T/sub/agent-a2.meta.json"
  agent a3 frontend-dev; dong_lenh 6 "sleep 30; tail -5 build.log" >> "$T/sub/agent-a3.jsonl"
  agent a4 coder; for i in 1 2 3; do dong_loi "$i"; done >> "$T/sub/agent-a4.jsonl"
  agent a5 frontend-dev; dong_sua 5 "$RR/src/a.ts" >> "$T/sub/agent-a5.jsonl"
  agent a6 ui-expert; dong_sua 6 "/khac/.claude/worktrees/wt1/src/a.ts" >> "$T/sub/agent-a6.jsonl"
  agent a7 coder; { dong_sua 7 "$RR/src/a.ts"; dong_xong; } >> "$T/sub/agent-a7.jsonl"
  agent a8 optimizer; dong_sua 8 "$RR/src/b.ts" >> "$T/sub/agent-a8.jsonl"
  printf 'bash output thường, không phải symlink\n' > "$T/tasks/bxyz.output"

  BAY=$(date +%s)
  GIA_MUON=$((BAY + 20 * 60))
  : > "$T/ps-nhe"
  chay1() { GS_STATE="$T/st-$1" GS_GIA_LOAD15=1 GS_GIA_NCPU=8 GS_GIA_PS="$T/ps-nhe" "$BASH" "$0" --tasks "$T/tasks" --repo "$R" --mot-vong 2>/dev/null; }

  OUT=$(GS_GIA_GIO=$GIA_MUON chay1 v1)
  co    "DUNG-IM: agent chạy, transcript im 20 phút > 15" "$OUT" '^DUNG-IM agent=a1 vai=coder phut=20 viec="việc thử a1"'
  khong "DUNG-IM: agent đã xong (meta finished) không báo" "$OUT" 'agent=a2'
  khong "DUNG-IM: agent xong bằng end_turn không báo" "$OUT" 'DUNG-IM agent=a7'
  co    "LAP: cùng lệnh 6 lần >= 5" "$OUT" '^LAP agent=a3 vai=frontend-dev lenh=Bash lan=6'
  khong "LAP: hai lệnh khác nhau không báo" "$OUT" '^LAP agent=a1'
  co    "LAP: cùng lỗi 3 lần" "$OUT" '^LAP agent=a4 vai=coder loi-giong-nhau lan=3'
  co    "TRUNG-FILE: hai agent đang chạy sửa src/a.ts (một ở worktree), git=doi" "$OUT" '^TRUNG-FILE agent=a5,a6 file=src/a.ts git=doi'
  khong "TRUNG-FILE: agent đã xong (a7) không tính" "$OUT" 'a7'
  khong "TRUNG-FILE: file chỉ một agent sửa (src/b.ts) không báo" "$OUT" 'src/b.ts'
  khong "TRUNG-FILE: tệp .output thường (không symlink) bị bỏ qua" "$OUT" 'bxyz'
  khong "QUA-TAI: máy nhẹ không báo" "$OUT" 'QUA-TAI'
  khong "TON-TOKEN: dưới trần không báo" "$OUT" 'TON-TOKEN'

  OUT=$(chay1 v2)
  khong "DUNG-IM: transcript vừa đổi (0 phút) không báo" "$OUT" 'DUNG-IM'

  OUT=$(GS_GIA_GIO=$((BAY + 120 * 60)) chay1 v3)
  khong "Agent cũ của phiên (im 120 phút trước khi bật) không theo dõi" "$OUT" 'DUNG-IM'
  OUT=$(GS_GIA_GIO=$((BAY + 120 * 60)) GS_STATE="$T/st-v3b" GS_GIA_LOAD15=1 GS_GIA_NCPU=8 GS_GIA_PS="$T/ps-nhe" "$BASH" "$0" --tasks "$T/tasks" --repo "$R" --mot-vong a1 2>/dev/null)
  co    "Liệt kê agentId thì theo dõi cả agent im lâu" "$OUT" '^DUNG-IM agent=a1 .*phut=120'

  # nhắc lại: cùng trạng thái, vòng thứ hai trong GS_NHAC_LAI không in lại; sau GS_BO_SAU lần thì thôi
  OUT=$(GS_GIA_GIO=$GIA_MUON chay1 v1)
  khong "Chống ồn: cùng cảnh báo trong 15 phút không in lại" "$OUT" 'DUNG-IM'
  for i in 1 2 3; do OUT=$(GS_GIA_GIO=$((GIA_MUON + i * 1000)) GS_STATE="$T/st-bo" GS_GIA_LOAD15=1 GS_GIA_NCPU=8 GS_GIA_PS="$T/ps-nhe" "$BASH" "$0" --tasks "$T/tasks" --mot-vong a1 2>/dev/null); done
  OUT=$(GS_GIA_GIO=$((GIA_MUON + 4000)) GS_STATE="$T/st-bo" GS_GIA_LOAD15=1 GS_GIA_NCPU=8 GS_GIA_PS="$T/ps-nhe" "$BASH" "$0" --tasks "$T/tasks" --mot-vong a1 2>/dev/null)
  khong "DUNG-IM báo đủ 3 lần thì thôi theo dõi" "$OUT" 'DUNG-IM'

  # token: gộp theo requestId, đọc tăng dần, dòng ghi dở để vòng sau
  agent t1 coder; { dong_dung req_A 150; dong_dung req_A 150; } >> "$T/sub/agent-t1.jsonl"
  agent t2 coder; { dong_dung req_B 150; dong_dung req_C 150; } >> "$T/sub/agent-t2.jsonl"
  chay_tok() { GS_STATE="$T/st-tok" GS_TRAN_TOKEN=1000 GS_GIA_LOAD15=1 GS_GIA_NCPU=8 GS_GIA_PS="$T/ps-nhe" "$BASH" "$0" --tasks "$T/tasks" --mot-vong t1 t2 2>/dev/null; }
  OUT=$(chay_tok)
  co    "TON-TOKEN: 2 lượt x 150 ra x 5 = 1500 > 1000" "$OUT" '^TON-TOKEN agent=t2 vai=coder quy-doi=1500 tran=1000'
  khong "TON-TOKEN: hai dòng cùng requestId tính một lần (750)" "$OUT" 'agent=t1'
  OUT=$(chay_tok)
  khong "TON-TOKEN: vòng hai không cộng lại phần đã đọc" "$OUT" 'agent=t1'
  dong_dung req_D 30 | tr -d '\n' >> "$T/sub/agent-t1.jsonl"
  chay_tok >/dev/null
  co "Đọc tăng dần: dòng ghi dở chưa tính (vẫn 750)" "$(cat "$T/st-tok/t1.tok")" '^750$'
  printf '\n' >> "$T/sub/agent-t1.jsonl"
  chay_tok >/dev/null
  co "Đọc tăng dần: dòng ghi xong tính đúng một lần (900)" "$(cat "$T/st-tok/t1.tok")" '^900$'

  # máy quá tải (dữ liệu ps giả)
  cat > "$T/ps-nang" <<'EOF'
next-server (v16.0.1)
next-server (v16.0.1)
next-server (v16.0.1)
/Applications/Chromium.app/Contents/MacOS/Chromium --headless=new --remote-debugging-port=9222
/Applications/Chromium.app/Contents/MacOS/Chromium Helper --type=renderer --headless=new
/Library/Developer/CoreSimulator/launchd_sim /x
/Library/Developer/CoreSimulator/launchd_sim /y
EOF
  OUT=$(GS_STATE="$T/st-may" GS_GIA_LOAD15=50 GS_GIA_NCPU=14 GS_GIA_PS="$T/ps-nang" "$BASH" "$0" --tasks "$T/tasks" --mot-vong khongco 2>/dev/null)
  co "QUA-TAI: load15 50 > 42 (14 lõi x 3), 3 next-server, 2 simulator" "$OUT" '^QUA-TAI agent=- vuot=load15,next-server,simulator load15=50 tran=42 next-server=3 chromium=1 simulator=2'
  OUT=$(GS_STATE="$T/st-may2" GS_TRAN_LOAD=60 GS_GIA_LOAD15=50 GS_GIA_NCPU=14 GS_GIA_PS="$T/ps-nhe" "$BASH" "$0" --tasks "$T/tasks" --mot-vong khongco 2>/dev/null)
  khong "QUA-TAI: GS_TRAN_LOAD=60 thì load 50 không báo; tiến trình renderer --type= không đếm" "$OUT" 'QUA-TAI'

  # XONG: từng có agent chạy, rồi hai vòng liền không còn ai
  agent x1 qa; dong_lenh 1 "ls" >> "$T/sub/agent-x1.jsonl"
  chay_x() { GS_STATE="$T/st-x" GS_GIA_LOAD15=1 GS_GIA_NCPU=8 GS_GIA_PS="$T/ps-nhe" "$BASH" "$0" --tasks "$T/tasks" --mot-vong x1 2>/dev/null; }
  chay_x >/dev/null
  dong_xong >> "$T/sub/agent-x1.jsonl"
  OUT=$(chay_x); khong "XONG: vòng rỗng đầu tiên chưa dừng" "$OUT" 'XONG'
  OUT=$(chay_x); co "XONG: hai vòng rỗng thì báo dừng" "$OUT" '^XONG agent=-'

  OUT=$(CLAUDE_CODE_SESSION_ID=khong-co-phien-nay "$BASH" "$0" --mot-vong 2>&1); RC=$?
  if [ "$RC" = 2 ] && printf '%s' "$OUT" | grep -q 'không thấy thư mục tasks'; then ok "Thiếu thư mục tasks: thoát 2, báo stderr"; else hong "Thiếu thư mục tasks" "$OUT rc=$RC"; fi

  echo "giam-sat-xuong --self-test: $DAT PASS, $HONG FAIL"
  [ "$HONG" = 0 ]
}

if [ "${1:-}" = "--self-test" ]; then self_test; exit $?; fi
chay "$@"
