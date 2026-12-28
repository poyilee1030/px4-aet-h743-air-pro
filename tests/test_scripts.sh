#!/usr/bin/env bash
# 檢查 setup.sh / build.sh 自己的行為：壞掉要停、停了不留程序、修得回來。
#
# 用法: tests/test_scripts.sh      需要先跑過 scripts/setup.sh。約 1.5 分鐘，不會真的編完任何韌體。
# 結束碼 0 = 全過；1 = 有一條沒過。
set -uo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/../scripts/env.sh"
# 後面會故意弄壞 PX4 那份原始碼再修。它不存在的話，git 會往上找，變成改到這個 repo。
[[ -d "$PX4_DIR/.git" ]] || die "$PX4_DIR 還沒有 PX4，先跑 scripts/setup.sh"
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
expect_rc "儲存時脈不是數字就停" 1 "SD_CLOCK_HZ 要是正整數" env SD_CLOCK_HZ=5MHz "$REPO_ROOT/scripts/build.sh" no_such_board
mkdir -p "$OUT_DIR/no_such_board"; touch "$OUT_DIR/no_such_board/no_such_board.px4"
expect_rc "不存在的板子要回報失敗" 1 "編譯失敗" "$REPO_ROOT/scripts/build.sh" no_such_board
[[ ! -e "$OUT_DIR/no_such_board/no_such_board.px4" ]] && ok "失敗後沒有留下上次的韌體" || bad "失敗後還留著上次的韌體"
rm -rf -- "${OUT_DIR:?}/no_such_board"

# 燒錄說明是第 3 步的，拿去配別的韌體會讓人燒錯檔案。
expect_rc "說明沒寫到的步驟不打包" 1 "先更新說明" "$REPO_ROOT/scripts/package.sh" 99
expect_rc "打包時不能自己指定時脈" 1 "不用設 SD_CLOCK_HZ" env SD_CLOCK_HZ=5000000 "$REPO_ROOT/scripts/package.sh" 9
expect_rc "模擬的參數寫錯就停" 1 "看不懂" "$REPO_ROOT/scripts/sim.sh" PWM_MAIN_FUNC1

# WORK_DIR 給相對路徑，要換成絕對。
got="$(cd "$(dirname "$WORK_DIR")" && WORK_DIR="$(basename "$WORK_DIR")" bash -c "source '$REPO_ROOT/scripts/env.sh'; echo \"\$PX4_DIR\"")"
[[ "$got" == "$PX4_DIR" ]] && ok "WORK_DIR 可以給相對路徑" || bad "WORK_DIR 給相對路徑時得到 $got"

# PATH 前面多了一個版本不對的編譯器。
fake="$(mktemp -d)"; printf '#!/bin/sh\necho 9.9.9\n' > "$fake/arm-none-eabi-gcc"; chmod +x "$fake/arm-none-eabi-gcc"
expect_rc "編譯器版本不對就停" 1 "arm-none-eabi-gcc 是 9.9.9" env PATH="$fake:$PATH" "$REPO_ROOT/scripts/build.sh" no_such_board
rm -rf -- "$fake"

# 逾時：回 124，而且 make / ninja / gcc 全部收掉。
# 同一次順便看兩件事：上次同一個目標留下的 NuttX .o 有沒有清掉；使用者自己開著的 venv 有沒有被誤用。
stale="$PX4_DIR/platforms/nuttx/NuttX/nuttx/sched/test_scripts_stale.o"
mkdir -p "$PX4_DIR/build"; echo holybro_kakuteh7_default > "$PX4_DIR/build/.last_target"; touch "$stale"
BUILD_TIMEOUT=12 VIRTUAL_ENV=/no/such/venv expect_rc "逾時回 124" 124 "編譯失敗" "$REPO_ROOT/scripts/build.sh" holybro_kakuteh7_default
[[ ! -e "$stale" ]] && ok "重編同一個目標會清掉舊的 .o" || bad "舊的 .o 還在"
rm -f -- "$stale"
py="$(sed -n 's/^PYTHON_EXECUTABLE:[A-Z]*=//p' "$PX4_DIR/build/holybro_kakuteh7_default/CMakeCache.txt" 2>/dev/null)"
[[ "${py%/*}" == "$VENV_DIR/bin" ]] && ok "用的是 setup.sh 建的 Python" || bad "Python 用到「$py」"
[[ "$(leftover)" == 0 ]] && ok "逾時後沒有殘留程序" || bad "逾時後還有 $(leftover) 個程序"

# 中途被中斷。
"$REPO_ROOT/scripts/build.sh" holybro_kakuteh7_default > /dev/null 2>&1 &
pid=$!; sleep 12
[[ "$(leftover)" != 0 ]] || bad "測試前提不成立：中斷之前就沒有編譯程序"
expect_rc "編譯中再開一個會被擋下" 1 "正在使用" "$REPO_ROOT/scripts/build.sh" holybro_kakuteh7_bootloader
expect_rc "編譯中跑 setup.sh 會被擋下" 1 "正在使用" "$REPO_ROOT/scripts/setup.sh"
kill -TERM "$pid"; wait "$pid"
[[ "$(leftover)" == 0 ]] && ok "中斷後沒有殘留程序" || bad "中斷後還有 $(leftover) 個程序"

# baseline.sh 是在 build.sh 外面再包一層，中斷它也要收乾淨。
"$REPO_ROOT/scripts/baseline.sh" > /dev/null 2>&1 &
pid=$!; sleep 10
[[ "$(leftover)" != 0 ]] || bad "測試前提不成立：中斷 baseline.sh 之前就沒有編譯程序"
kill -TERM "$pid"; wait "$pid"
[[ "$(leftover)" == 0 ]] && ok "中斷 baseline.sh 後沒有殘留程序" || { bad "中斷 baseline.sh 後還有 $(leftover) 個程序"; pkill -TERM -f -- "$REPO_ROOT/scripts/build.sh"; sleep 6; }

# 有人直接改了 submodule 裡的檔案。
echo "// test" >> "$PX4_DIR/platforms/nuttx/NuttX/nuttx/sched/init/nx_start.c"
expect_rc "submodule 被改過就不編" 1 "被改過或不完整" "$REPO_ROOT/scripts/build.sh" no_such_board
git -C "$PX4_DIR/platforms/nuttx/NuttX/nuttx" checkout -q -- sched/init/nx_start.c

# submodule 的 commit 正確、檔案卻不見：這是下載中斷會留下的樣子。
s="$PX4_DIR/src/lib/heatshrink/heatshrink"
git -C "$s" rm -rq --cached . && find "$s" -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
[[ "$(git -C "$PX4_DIR" submodule status -- src/lib/heatshrink/heatshrink)" == " "* ]] \
	&& ok "前提：git submodule status 看不出檔案不見了" || bad "前提不成立"
expect_rc "setup.sh 補回不見的 submodule 檔案" 0 "環境就緒" "$REPO_ROOT/scripts/setup.sh"
[[ -f "$s/heatshrink_decoder.c" ]] && ok "檔案回來了" || bad "檔案沒有回來"

# 同一件事發生在 submodule 裡面的 submodule。
s="$PX4_DIR/src/modules/mavlink/mavlink"
git -C "$s" submodule --quiet deinit -f pymavlink
[[ ! -e "$s/pymavlink/setup.py" ]] || bad "測試前提不成立：pymavlink 還在"
expect_rc "setup.sh 補回內層的 submodule" 0 "環境就緒" "$REPO_ROOT/scripts/setup.sh"
[[ -e "$s/pymavlink/setup.py" ]] && ok "內層檔案回來了" || { bad "內層檔案沒有回來"; git -C "$s" submodule --quiet update --init --depth 1; }

# 板級設定寫了、NuttX 卻沒採用，編譯不能算成功。用一份 repo 的副本，不動原本的。
copy="$(mktemp -d)"; cp -r "$REPO_ROOT/scripts" "$REPO_ROOT/boards" "$copy/"
echo 'CONFIG_16550_UART0=y' >> "$copy/boards/aeroeggtech/h743-air-pro/nuttx-config/bootloader/defconfig"
expect_rc "設定被 NuttX 悄悄丟掉要報錯" 1 "CONFIG_16550_UART0=y" env WORK_DIR="$WORK_DIR" "$copy/scripts/build.sh" aeroeggtech_h743-air-pro_bootloader
rm -rf -- "$copy"

# PX4 不在釘住的 commit。
expect_rc "PX4 commit 不對就停" 1 "釘住的 commit" bash -c "sed 's/^PX4_COMMIT=.*/PX4_COMMIT=0000/' '$REPO_ROOT/scripts/env.sh' > '$WORK_DIR/env.sh' && sed 's/^REPO_ROOT=.*/REPO_ROOT=x/' -i '$WORK_DIR/env.sh' && cp '$REPO_ROOT/scripts/build.sh' '$WORK_DIR/build.sh' && WORK_DIR='$WORK_DIR' bash '$WORK_DIR/build.sh' holybro_kakuteh7_bootloader"
expect_rc "setup.sh 遇到別的版本，要說怎麼辦" 1 "再跑一次" bash -c "cp '$REPO_ROOT/scripts/setup.sh' '$WORK_DIR/setup.sh' && WORK_DIR='$WORK_DIR' bash '$WORK_DIR/setup.sh'"
rm -f "$WORK_DIR/env.sh" "$WORK_DIR/build.sh" "$WORK_DIR/setup.sh"
exit $fail
