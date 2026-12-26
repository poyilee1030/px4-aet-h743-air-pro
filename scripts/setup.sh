#!/usr/bin/env bash
# 在 Ubuntu 24.04 上重建編譯環境：系統套件、PX4 原始碼、Python 套件。
#
# 用法: scripts/setup.sh
# 可以重複執行：每一段都先用明確條件判斷「已經做好了沒」，做好了才跳過；
# 其他任何失敗都直接停下。結束碼 0 = 環境可用。
set -euo pipefail
# shellcheck source=scripts/env.sh
source "$(dirname "${BASH_SOURCE[0]}")/env.sh"

# --- 1. 系統套件 ---------------------------------------------------------
# 只裝編韌體要的，沒有裝 PX4 官方 ubuntu.sh 裡的模擬器和其他晶片的編譯器。
APT_PACKAGES=(
	build-essential cmake ninja-build git rsync
	python3 python3-venv python3-dev
	gcc-arm-none-eabi libnewlib-arm-none-eabi libstdc++-arm-none-eabi-newlib
)
missing=()
for p in "${APT_PACKAGES[@]}"; do
	# dpkg -s 對「移除但留設定檔」的套件也回 0，所以要看狀態字串。
	[[ "$(dpkg-query -W -f='${Status}' "$p" 2>/dev/null || true)" == "install ok installed" ]] || missing+=("$p")
done
if ((${#missing[@]})); then
	log "安裝系統套件: ${missing[*]}"
	SUDO=(); ((EUID == 0)) || SUDO=(sudo)
	"${SUDO[@]}" apt-get update -q
	"${SUDO[@]}" env DEBIAN_FRONTEND=noninteractive apt-get install -y -q --no-install-recommends "${missing[@]}"
else
	log "系統套件已齊"
fi

have="$(arm-none-eabi-gcc -dumpfullversion)"
[[ "$have" == "$GCC_VERSION" ]] || die "arm-none-eabi-gcc 是 $have，基線用的是 $GCC_VERSION"

# --- 2. PX4 原始碼 -------------------------------------------------------
mkdir -p "$WORK_DIR"
if [[ ! -e "$PX4_DIR" ]]; then
	log "下載 PX4 $PX4_TAG（不含 submodule）"
	git -c advice.detachedHead=false clone -q --depth 1 --branch "$PX4_TAG" "$PX4_URL" "$PX4_DIR"
fi
head="$(git -C "$PX4_DIR" rev-parse HEAD)"
[[ "$head" == "$PX4_COMMIT" ]] || die "$PX4_DIR 是 $head，應該是 $PX4_COMMIT"

mapfile -t subs < <(git -C "$PX4_DIR" config -f .gitmodules --get-regexp '\.path$' | awk '{print $2}' | grep -vE "$SKIP_SUBMODULES")
((${#subs[@]} > 0)) || die "讀不到 submodule 清單"

# 只看 `git submodule status` 不夠：下載中斷時它會顯示 commit 正確，但目錄裡一個檔案都沒有。
# 所以兩件事都要查：commit 對，而且工作目錄沒有被刪的檔案。
sub_ok() {
	local s="$1"
	[[ -e "$PX4_DIR/$s/.git" ]] || return 1
	[[ "$(git -C "$PX4_DIR" submodule status -- "$s")" == " "* ]] || return 1
	[[ -z "$(git -C "$PX4_DIR/$s" ls-files --deleted)" ]] || return 1
	# index 也可能是空的（還沒 checkout 過），所以再和 HEAD 比一次。
	git -C "$PX4_DIR/$s" diff --quiet --cached HEAD --
}
todo=()
for s in "${subs[@]}"; do sub_ok "$s" || todo+=("$s"); done
if ((${#todo[@]})); then
	log "下載 ${#todo[@]} 個 submodule"
	# --force：commit 已經對、只是檔案不見的時候，沒有它 git 會認為不用做事。
	git -C "$PX4_DIR" submodule --quiet update --init --force --recursive --depth 1 --jobs 4 -- "${todo[@]}"
	for s in "${todo[@]}"; do sub_ok "$s" || die "submodule 還是不完整: $s"; done
fi
log "PX4 原始碼完整（${#subs[@]} 個 submodule）"

# --- 3. Python 套件 ------------------------------------------------------
# requirements.lock 是實際編過的那一組版本；PX4 自己的 requirements.txt 大多沒有寫上限。
lock="$REPO_ROOT/scripts/requirements.lock"
stamp="$VENV_DIR/.lock.sha256"
want="$(sha256sum "$lock" | cut -d' ' -f1)"
if [[ "$(cat "$stamp" 2>/dev/null || true)" != "$want" ]]; then
	log "安裝 Python 套件"
	python3 -m venv --clear "$VENV_DIR"
	"$VENV_DIR/bin/python" -m pip install -q --disable-pip-version-check -r "$lock"
	# 裝完才寫戳記；中途失敗下次會整個重來。
	echo "$want" > "$stamp"
else
	log "Python 套件已齊"
fi

log "環境就緒: PX4 $PX4_TAG, gcc $GCC_VERSION, $("$VENV_DIR/bin/python" --version)"
