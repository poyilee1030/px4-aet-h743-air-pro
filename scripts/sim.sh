#!/usr/bin/env bash
# 在電腦裡編 PX4 的模擬版，讓模擬的四軸自己起飛、停 10 秒、降落，再判斷飛得好不好。
#
# 用法: scripts/sim.sh [參數=值 ...]
#   scripts/sim.sh                                          正常飛一次
#   scripts/sim.sh PWM_MAIN_FUNC1=102 PWM_MAIN_FUNC2=101    故意把馬達 1、2 對調，應該要不合格
# 飛行紀錄在 $OUT_DIR/sim/flight.csv。第一次要編譯，約 5 分鐘；之後約 1 分鐘。
# 結束碼 0 = 飛完而且合格，也沒有殘留程序；1 = 不合格或失敗；2 = 連不上模擬器；124 = 逾時。
#
# 這裡跑的是同一份 PX4 原始碼，但不是 Air Pro 的韌體：腳位、驅動、感測器方向都沒有測到。
set -euo pipefail
# shellcheck source=scripts/env.sh
source "$(dirname "${BASH_SOURCE[0]}")/env.sh"
for a in "$@"; do [[ "$a" =~ ^[A-Z0-9_]+=-?[0-9.]+$ ]] || die "看不懂「$a」。用法: $0 [參數=值 ...]"; done
[[ -x "$VENV_DIR/bin/python" && -d "$PX4_DIR/.git" ]] || die "環境還沒建好，先跑 scripts/setup.sh"
[[ "$(git -C "$PX4_DIR" rev-parse HEAD)" == "$PX4_COMMIT" ]] || die "PX4 不在釘住的 commit（$PX4_TAG），先跑 scripts/setup.sh"
take_lock

# PX4 模擬版的編號。每個編號用不同的網路埠，用 9 比較不會撞到你自己開著的模擬器。
n=9
bin="$PX4_DIR/build/px4_sitl_default"
dir="$OUT_DIR/sim"
rm -rf -- "${dir:?}"; mkdir -p "$dir"

pgid="" flight=""
cleanup() {
	[[ -z "$flight" ]] || kill -TERM "$flight" 2>/dev/null || true
	[[ -n "$pgid" ]] || return 0
	kill -TERM -- "-$pgid" 2>/dev/null || return 0
	for _ in {1..20}; do kill -0 -- "-$pgid" 2>/dev/null || return 0; sleep 0.25; done
	kill -KILL -- "-$pgid" 2>/dev/null || true
}
trap cleanup EXIT
trap 'exit 130' INT TERM

export PATH="$VENV_DIR/bin:$PATH" VIRTUAL_ENV="$VENV_DIR" GIT_SUBMODULES_ARE_EVIL=1
unset PYTHON_EXECUTABLE
log "編譯模擬版"
# 這個目標也含 Gazebo 的橋接。電腦上剛好裝了 Gazebo 的話，它會跟著編，還要 OpenCV、還會上網抓東西。這裡用不到，關掉。
export CMAKE_ARGS="-DCMAKE_DISABLE_FIND_PACKAGE_gz-transport=ON"
setsid timeout "${BUILD_TIMEOUT:-1500}" make -C "$PX4_DIR" px4_sitl_default > "$dir/build.log" 2>&1 9>&- &
pgid=$!
rc=0; wait "$pgid" || rc=$?
cleanup; pgid=""
if ((rc != 0)); then tail -n 30 "$dir/build.log" >&2; ((rc == 124)) && exit 124; die "模擬版編譯失敗，完整紀錄: $dir/build.log"; fi

log "開始模擬"
# 每次都從空的資料夾開始，上一次改過的參數才不會留下來。
mkdir "$dir/run"
PX4_SIMULATOR=sihsim PX4_SIM_MODEL=sihsim_quadx setsid "$bin/bin/px4" -d -i "$n" -w "$dir/run" "$bin/etc" > "$dir/px4.log" 2>&1 9>&- &
pgid=$!
rc=0
timeout "${SIM_TIMEOUT:-300}" "$VENV_DIR/bin/python" "$REPO_ROOT/scripts/sim_flight.py" "$n" "$dir/flight.csv" "$@" &
# 放到背景再等，中途被中斷時才會馬上收，不用等它飛完。
flight=$!; wait "$flight" || rc=$?; flight=""
((rc != 124)) || echo "錯誤: 超過時間還沒飛完" >&2
kill -0 "$pgid" 2>/dev/null || { tail -n 20 "$dir/px4.log" >&2; echo "錯誤: 模擬的 PX4 中途結束了" >&2; ((rc != 0)) || rc=1; }
cleanup; old="$pgid"; pgid=""
! kill -0 -- "-$old" 2>/dev/null || die "模擬的程序沒有收乾淨"
log "模擬結束"
exit "$rc"
