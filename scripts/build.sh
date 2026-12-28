#!/usr/bin/env bash
# 把本 repo 的 boards/ 疊到 PX4 上，編譯一個或多個目標。
#
# 用法: scripts/build.sh <目標>...        例: scripts/build.sh holybro_kakuteh7_default
# 每個目標都從空的 build 目錄開始編，產物放到 $OUT_DIR/<目標>/，最後印出大小與 SHA-256。
# 環境變數 SD_CLOCK_HZ：改掉 Air Pro 儲存晶片的時脈上限（Hz）再編，用來準備比較慢的版本。
# 結束碼 0 = 全部編成；1 = 有任何一個失敗；124 = 逾時（BUILD_TIMEOUT 秒，預設 1500）。
set -euo pipefail
# shellcheck source=scripts/env.sh
source "$(dirname "${BASH_SOURCE[0]}")/env.sh"

(($# > 0)) || die "用法: $0 <目標>..."
[[ -x "$VENV_DIR/bin/python" && -d "$PX4_DIR/.git" ]] || die "環境還沒建好，先跑 scripts/setup.sh"
[[ "$(git -C "$PX4_DIR" rev-parse HEAD)" == "$PX4_COMMIT" ]] || die "PX4 不在釘住的 commit（$PX4_TAG），先跑 scripts/setup.sh"

[[ -z "${SD_CLOCK_HZ:-}" || "$SD_CLOCK_HZ" =~ ^[1-9][0-9]+$ ]] || die "SD_CLOCK_HZ 要是正整數（Hz）"

check_gcc

# 兩個一起跑會互相覆寫疊上去的板級設定，所以先拿鎖。
take_lock

# make 會生出 cmake、ninja 和一堆 gcc。用 setsid 讓它們自成一個 process group，
# 離開時（正常、失敗、Ctrl-C 都算）對整個 group 送訊號，才不會留下孤兒。
pgid=""
cleanup() {
	[[ -n "$pgid" ]] || return 0
	kill -TERM -- "-$pgid" 2>/dev/null || return 0
	for _ in {1..20}; do kill -0 -- "-$pgid" 2>/dev/null || return 0; sleep 0.25; done
	kill -KILL -- "-$pgid" 2>/dev/null || true
}
trap cleanup EXIT
trap 'exit 130' INT TERM

# 還原 PX4 自己的檔案，再把本 repo 的 boards/ 疊上去。
# 每個目標都要重做一次：編 bootloader 會改寫 boards/<板>/extras/*.bin，而韌體會把那個檔包進去。
# 只在開頭還原一次的話，「先編 bootloader 再編韌體」和「只編韌體」會得到大小不同的韌體。
# 用 reset --hard 而不是 checkout：後者救不回已經 git add 的改動。
restore_px4() {
	git -C "$PX4_DIR" reset -q --hard
	git -C "$PX4_DIR" clean -q -fd
}
prepare_tree() {
	restore_px4
	rsync -a "$REPO_ROOT/boards/" "$PX4_DIR/boards/"
	# 只改疊上去的那一份，repo 裡的不動。找不到剛好一行就停，免得以為改了其實沒改。
	if [[ -n "${SD_CLOCK_HZ:-}" ]]; then
		local f="$PX4_DIR/boards/aeroeggtech/h743-air-pro/nuttx-config/nsh/defconfig"
		(($(grep -c '^CONFIG_MMCSD_SPICLOCK=' "$f") == 1)) || die "defconfig 裡沒有剛好一行 CONFIG_MMCSD_SPICLOCK"
		sed -i "s/^CONFIG_MMCSD_SPICLOCK=.*/CONFIG_MMCSD_SPICLOCK=$SD_CLOCK_HZ/" "$f"
	fi
}

# restore_px4 管不到 submodule 裡面。有人在那裡改過東西就停下，不替他丟掉。
while read -r s; do
	[[ -e "$PX4_DIR/$s/.git" ]] || continue
	sub_clean "$s" || die "submodule $s 的檔案被改過或不完整，跑 scripts/setup.sh 還原"
done < <(git -C "$PX4_DIR" config -f .gitmodules --get-regexp '\.path$' | awk '{print $2}' | grep -vE "$SKIP_SUBMODULES")

export PATH="$VENV_DIR/bin:$PATH"
# PX4 的 Makefile 會優先用這兩個變數指的 Python。使用者自己開著別的 venv 時，會編到別組套件。
export VIRTUAL_ENV="$VENV_DIR"
unset PYTHON_EXECUTABLE
# submodule 由 setup.sh 負責，不讓 PX4 在編譯途中自己上網抓。
export GIT_SUBMODULES_ARE_EVIL=1
# ccache 會讓「重編一次」變成「拿上次的結果」，量基線時不准用。
export CCACHE_DISABLE=1
# PX4 的 ver 指令用 __DATE__ 和 __TIME__ 把編譯時間編進韌體，同樣的原始碼每次都會得到不同的 .bin。
# gcc 看到這個變數就改用它的時間，這裡固定成 PX4 那個 commit 的時間。
# 代價：在飛控上打 ver all，看到的是這個時間，不是實際編譯時間。
SOURCE_DATE_EPOCH="$(git -C "$PX4_DIR" log -1 --format=%ct)"
export SOURCE_DATE_EPOCH
# 有些錯誤訊息用 __FILE__ 印出檔名，會把這台電腦的完整路徑編進韌體，換個資料夾就得到不同的 .bin。
# reproducible.cmake 叫 gcc 把開頭的路徑換成固定的 /px4。
# 用 CFLAGS 傳沒有用：PX4 的工具鏈設定會把整串編譯選項強制蓋掉。
export CMAKE_ARGS="-DCMAKE_PROJECT_INCLUDE=$REPO_ROOT/scripts/reproducible.cmake"

for target in "$@"; do
	[[ "$target" =~ ^[A-Za-z0-9_-]+$ ]] || die "目標名稱不對: $target"
	b="$PX4_DIR/build/$target"
	rm -rf -- "$b"
	# NuttX 的 .o 不在 build/ 裡，而是散在它自己的原始碼目錄。PX4 只在「這次的目標和上次不同」時清掉它們，
	# 所以改了設定再編同一個目標，會連結到舊的 .o。刪掉這個紀錄，讓它每次都清。
	rm -f -- "$PX4_DIR/build/.last_target"
	# 先丟掉上次的產物。不然這次編失敗，資料夾裡還留著舊韌體，看起來像剛編好的。
	rm -rf -- "${OUT_DIR:?}/$target"
	mkdir -p "$OUT_DIR/$target"
	logf="$OUT_DIR/$target/build.log"
	prepare_tree
	log "開始 $target"
	t0=$SECONDS
	setsid timeout "${BUILD_TIMEOUT:-1500}" make -C "$PX4_DIR" "$target" > "$logf" 2>&1 9>&- &
	pgid=$!
	rc=0; wait "$pgid" || rc=$?
	cleanup; pgid=""
	if ((rc != 0)); then
		tail -n 30 "$logf" >&2
		echo "錯誤: $target 編譯失敗（結束碼 $rc），完整紀錄: $logf" >&2
		((rc == 124)) && exit 124
		exit 1
	fi
	# NuttX 會悄悄丟掉前提不成立的設定，編譯照樣成功。只查這個 repo 自己的板子，PX4 官方的板子不歸我們管。
	label="${target##*_}"; board="${target%_*}"
	cfg="boards/${board/_//}/nuttx-config/$([[ "$label" == bootloader ]] && echo bootloader || echo nsh)/defconfig"
	if [[ -f "$REPO_ROOT/$cfg" ]]; then
		python3 "$REPO_ROOT/scripts/check_defconfig.py" "$PX4_DIR/$cfg" "$b/NuttX/nuttx/.config" >&2 || die "$target 有設定沒有被 NuttX 採用"
	fi
	n=0
	for f in "$b/$target".{elf,bin,px4}; do
		[[ -f "$f" ]] || continue
		cp -- "$f" "$OUT_DIR/$target/"; n=$((n + 1))
	done
	# elf、bin、px4 三個都要有。make 回 0 但少檔，代表目標名稱或打包步驟有問題。
	((n == 3)) || die "$target 說編好了，但找不到產物"
	log "完成 $target（$((SECONDS - t0)) 秒）"
	(cd "$OUT_DIR/$target" && for f in "$target".{bin,px4}; do
		[[ -f "$f" ]] && printf '%10d  %s  %s\n' "$(stat -c %s "$f")" "$(sha256sum "$f" | cut -c1-16)" "$f"
	done; true)
done
restore_px4
