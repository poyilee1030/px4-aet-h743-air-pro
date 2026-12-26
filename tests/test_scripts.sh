#!/usr/bin/env bash
# 檢查 setup.sh / build.sh 自己的行為：壞掉要停、停了不留程序、修得回來。
#
# 用法: tests/test_scripts.sh      需要先跑過 scripts/setup.sh。約 1 分鐘，不會真的編完任何韌體。
# 結束碼 0 = 全過；1 = 有一條沒過。
set -uo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/../scripts/env.sh"
fail=0
ok()  { echo "通過  $1"; }
bad() { echo "沒過  $1"; fail=1; }
expect_rc() { # 說明 預期結束碼 輸出要有的字 指令...
	# 結束碼對了但原因不對，等於沒測到，所以連訊息一起看。
	local d="$1" want="$2" msg="$3" rc=0; shift 3
	"$@" > /tmp/test_scripts.$$ 2>&1 || rc=$?
	if ((rc == want)) && grep -qF -- "$msg" /tmp/test_scripts.$$; then ok "$d"; else bad "$d（結束碼 $rc，應為 $want，訊息要有「$msg」）"; tail -5 /tmp/test_scripts.$$; fi
}
trap 'rm -f /tmp/test_scripts.$$' EXIT
# 只數這份 PX4 目錄底下的編譯程序，機器上別的 gcc 不算。
leftover() { pgrep -fc -- "$PX4_DIR/build|make -C $PX4_DIR" || true; }

expect_rc "沒給目標就停" 1 "用法" "$REPO_ROOT/scripts/build.sh"
expect_rc "目標名稱夾帶路徑就停" 1 "目標名稱不對" "$REPO_ROOT/scripts/build.sh" "../x"
expect_rc "不存在的板子要回報失敗" 1 "編譯失敗" "$REPO_ROOT/scripts/build.sh" no_such_board

# 逾時：回 124，而且 make / ninja / gcc 全部收掉。
BUILD_TIMEOUT=12 expect_rc "逾時回 124" 124 "編譯失敗" "$REPO_ROOT/scripts/build.sh" holybro_kakuteh7_default
[[ "$(leftover)" == 0 ]] && ok "逾時後沒有殘留程序" || bad "逾時後還有 $(leftover) 個程序"

# 中途被中斷。
"$REPO_ROOT/scripts/build.sh" holybro_kakuteh7_default > /dev/null 2>&1 &
pid=$!; sleep 12
[[ "$(leftover)" != 0 ]] || bad "測試前提不成立：中斷之前就沒有編譯程序"
expect_rc "編譯中再開一個會被擋下" 1 "另一個 build.sh" "$REPO_ROOT/scripts/build.sh" holybro_kakuteh7_bootloader
kill -TERM "$pid"; wait "$pid"
[[ "$(leftover)" == 0 ]] && ok "中斷後沒有殘留程序" || bad "中斷後還有 $(leftover) 個程序"

# submodule 的 commit 正確、檔案卻不見：這是下載中斷會留下的樣子。
s="$PX4_DIR/src/lib/heatshrink/heatshrink"
git -C "$s" rm -rq --cached . && find "$s" -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
[[ "$(git -C "$PX4_DIR" submodule status -- src/lib/heatshrink/heatshrink)" == " "* ]] \
	&& ok "前提：git submodule status 看不出檔案不見了" || bad "前提不成立"
expect_rc "setup.sh 補回不見的 submodule 檔案" 0 "環境就緒" "$REPO_ROOT/scripts/setup.sh"
[[ -f "$s/heatshrink_decoder.c" ]] && ok "檔案回來了" || bad "檔案沒有回來"

# PX4 不在釘住的 commit。
expect_rc "PX4 commit 不對就停" 1 "釘住的 commit" bash -c "sed 's/^PX4_COMMIT=.*/PX4_COMMIT=0000/' '$REPO_ROOT/scripts/env.sh' > '$WORK_DIR/env.sh' && sed 's/^REPO_ROOT=.*/REPO_ROOT=x/' -i '$WORK_DIR/env.sh' && cp '$REPO_ROOT/scripts/build.sh' '$WORK_DIR/build.sh' && WORK_DIR='$WORK_DIR' bash '$WORK_DIR/build.sh' holybro_kakuteh7_bootloader"
rm -f "$WORK_DIR/env.sh" "$WORK_DIR/build.sh"
exit $fail
