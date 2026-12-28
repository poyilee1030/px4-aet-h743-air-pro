#!/usr/bin/env bash
# 重做第一次燒錄用的最小韌體（Step 3 的那份），換成現在的 PX4 版本，並補上 Step 4 在板子上找到的修正。
#
# 用法: scripts/package_minimal.sh       產出在 $OUT_DIR/release-step3/
# 現在的板級設定已經做到更後面的 step，編不出最小韌體，所以從 git 取出 Step 3 合併時的版本來改。
# 結束碼 0 = 可以拿去燒；1 = 有問題。
set -euo pipefail
# shellcheck source=scripts/env.sh
source "$(dirname "${BASH_SOURCE[0]}")/env.sh"
rev=e103a5d989c08de3dc45cbc96a30fab4aa3e77ba
b=boards/aeroeggtech/h743-air-pro
git -C "$REPO_ROOT" cat-file -e "$rev^{commit}" 2>/dev/null || die "git 歷史裡沒有 $rev。clone 時用了 --depth 的話，先跑 git fetch --unshallow"

mkdir -p "$WORK_DIR"
src="$(mktemp -d "$WORK_DIR/.minimal.XXXXXX")"; trap 'rm -rf -- "$src"' EXIT
git -C "$REPO_ROOT" archive "$rev" | tar x -C "$src"
# PX4 的版本，和 bootloader 需要的 BOOT_DELAY_ADDRESS。
cp -- "$REPO_ROOT/scripts/env.sh" "$REPO_ROOT/scripts/build.sh" "$REPO_ROOT/scripts/check_defconfig.py" "$src/scripts/"
cp -- "$REPO_ROOT/$b/src/hw_config.h" "$src/$b/src/"
# NuttX 至少要開一個 UART，USB 序列埠才能用。開數傳用的 USART1，沒有程式會去用它。
for f in bootloader nsh; do
	sed -i '/^CONFIG_STM32H7_SERIALBRK_BSDCOMPAT=y$/d' "$src/$b/nuttx-config/$f/defconfig"
done
sed -i '/^CONFIG_SERIAL_TERMIOS=y$/d; /^CONFIG_STM32H7_SERIAL_DISABLE_REORDERING=y$/d' "$src/$b/nuttx-config/bootloader/defconfig"
printf '%s\n' CONFIG_STM32H7_USART1=y CONFIG_USART1_BAUD=57600 CONFIG_USART1_RXBUFSIZE=1200 CONFIG_USART1_TXBUFSIZE=1500 >> "$src/$b/nuttx-config/nsh/defconfig"
# 規格也要承認這兩支腳，不然腳位核對不會過。
sed -i -E 's/^(PA9|PA10),(USART1_[TR]X,ALT,7,,數傳,tty=0),8,/\1,\2,3,/' "$src/docs/pins.csv"
(($(grep -cE '^PA(9|10),USART1_.*,tty=0,3,' "$src/docs/pins.csv") == 2)) || die "改不到 pins.csv 裡 USART1 的兩支腳"

WORK_DIR="$WORK_DIR" "$src/scripts/package.sh" 3
out="$OUT_DIR/release-step3"; n=aet-h743-air-pro-step3
# 那時只做 .hex，附的也是舊說明。補上 dfu-util 用的 .bin，換成現在的說明。
arm-none-eabi-objcopy -I ihex -O binary --gap-fill 0xff "$out/$n.hex" "$out/$n.bin"
rm -f -- "$out/flash-win11.md"; cp -- "$REPO_ROOT/docs/flash-ubuntu.md" "$out/"
(cd "$out" && sha256sum -- "$n".{bin,hex,px4} > SHA256SUMS)
log "最小韌體: $out"
