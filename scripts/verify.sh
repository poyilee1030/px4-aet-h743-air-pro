#!/usr/bin/env bash
# 編譯 Air Pro 的 bootloader 和韌體，然後跑完所有不用板子就能做的檢查。
#
# 用法: scripts/verify.sh <做到第幾步>       例: scripts/verify.sh 5
# 環境變數 SD_CLOCK_HZ：儲存晶片的時脈上限，不設就用板級設定裡的 10000000。只有第 7 步以後有用。
# 檢查：腳位、開機腳本、大小與位址。產物在 $OUT_DIR，不打包（要燒的檔案由 package.sh 做）。
# 結束碼 0 = 全部符合；1 = 編譯失敗或有任何一項不對；2 = 檔案或工具有問題；124 = 編譯逾時。
set -euo pipefail
# shellcheck source=scripts/env.sh
source "$(dirname "${BASH_SOURCE[0]}")/env.sh"
[[ "${1:-}" =~ ^[0-9]+$ ]] || die "用法: $0 <做到第幾步>"
step="$1"
board=aeroeggtech_h743-air-pro
boot="$OUT_DIR/${board}_bootloader/${board}_bootloader"
app="$OUT_DIR/${board}_default/${board}_default"

"$REPO_ROOT/scripts/build.sh" "${board}_bootloader" "${board}_default"
export WORK_DIR
log "核對 bootloader 的腳位"
python3 "$REPO_ROOT/scripts/check_pins.py" "$boot.elf" --bootloader
log "核對韌體的腳位"
python3 "$REPO_ROOT/scripts/check_pins.py" "$app.elf" --step "$step" --sd-clock "${SD_CLOCK_HZ:-10000000}"
log "核對韌體的開機腳本"
python3 "$REPO_ROOT/scripts/check_startup.py" "$app.elf" --step "$step"
log "核對大小與位址"
hex="$(mktemp)"; trap 'rm -f -- "$hex"' EXIT
python3 "$REPO_ROOT/scripts/make_hex.py" "$boot.bin" "$app.px4" "$hex"
log "第 $step 步的檢查全部通過"
