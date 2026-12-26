# shellcheck shell=bash
# 所有腳本共用的固定值。只被 source，不直接執行。
#
# 版本只在這裡寫一次：setup.sh 照它抓，build.sh 開工前照它驗。

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

PX4_URL="https://github.com/PX4/PX4-Autopilot.git"
PX4_TAG="v1.18.0"
# tag 可以被移動，commit 不行，所以真正比對的是這個值。
PX4_COMMIT="935addf1d6bec6e955b155494a52e7eb4b750eb3"

# apt 裡的 arm-none-eabi-gcc 版本。換了版本，韌體大小就會變，基線不能直接比。
GCC_VERSION="13.2.1"

# PX4 原始碼和 Python 環境放哪裡。預設在 repo 內（已列入 .gitignore），可用環境變數改到別處。
# 相對路徑先換成絕對：PX4 的 make 會切換目錄，相對的到那邊就找不到了。
WORK_DIR="$(realpath -m -- "${WORK_DIR:-$REPO_ROOT/.work}")"
PX4_DIR="$WORK_DIR/px4"
VENV_DIR="$WORK_DIR/venv"
OUT_DIR="$WORK_DIR/out"

# 用不到、而且會害 clone 失敗或變慢的 submodule：
#   voxl2       其中一個放在 gitlab.com，有些網路連不到；只有 ModalAI 的板子要用
#   simulation  模擬器，Step 9 才用得到
#   fuzztest    PX4 自己的模糊測試
SKIP_SUBMODULES='voxl2|^Tools/simulation|^src/modules/simulation|fuzztest'

die() { echo "錯誤: $*" >&2; exit 1; }
# setup.sh 和 build.sh 都會改 PX4 的檔案，同時只准一個在跑。鎖跟著程序走，程序結束就放開。
take_lock() {
	exec 9> "$WORK_DIR/.build.lock"
	flock -n 9 || die "另一個 setup.sh 或 build.sh 正在使用 $PX4_DIR"
}
# 一個 submodule（連同它裡面的）的檔案是不是和 commit 完全一樣。只看被追蹤的檔案，編譯產物不算。
sub_clean() {
	[[ -z "$(git -C "$PX4_DIR/$1" status --porcelain --untracked-files=no)" ]] || return 1
	git -C "$PX4_DIR/$1" submodule --quiet foreach --recursive \
		'test -z "$(git status --porcelain --untracked-files=no)"' > /dev/null 2>&1
}
check_gcc() {
	local have; have="$(arm-none-eabi-gcc -dumpfullversion)"
	[[ "$have" == "$GCC_VERSION" ]] || die "arm-none-eabi-gcc 是 $have，基線用的是 $GCC_VERSION"
}
log() { echo "[$(date +%H:%M:%S)] $*"; }
