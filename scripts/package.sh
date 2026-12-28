#!/usr/bin/env bash
# 把要拿去燒的檔案、說明和校驗碼放進同一個資料夾。每個版本都先跑完 verify.sh 才會放進去。
#
# 用法: scripts/package.sh <做到第幾步>       例: scripts/package.sh 9
# 產出在 $OUT_DIR/release-step<N>/：三種儲存時脈的 .bin（dfu-util 用）和 .hex（STM32CubeProgrammer 用）、說明、腳位對照表、BUILD-INFO.txt、SHA256SUMS。
# 任何一項檢查沒過就停，不會留下半套檔案。結束碼 0 = 可以拿去燒；1 = 有問題。
set -euo pipefail
# shellcheck source=scripts/env.sh
source "$(dirname "${BASH_SOURCE[0]}")/env.sh"
[[ "${1:-}" =~ ^[0-9]+$ ]] || die "用法: $0 <做到第幾步>"
[[ -z "${SD_CLOCK_HZ:-}" ]] || die "不用設 SD_CLOCK_HZ，這裡會自己做三種時脈的版本"
step="$1"
board=aeroeggtech_h743-air-pro
boot="$OUT_DIR/${board}_bootloader/${board}_bootloader"
app="$OUT_DIR/${board}_default/${board}_default"
dest="$OUT_DIR/release-step$step"
name="aet-h743-air-pro-step$step"
docs=(bench-test.md flash-ubuntu.md pinout.md)
# 說明寫死了檔名，也寫了這份韌體有哪些功能。說明還沒更新到這一步，就不該把它附上去。
grep -qF "$name.bin" "$REPO_ROOT/docs/bench-test.md" || die "docs/bench-test.md 還沒寫到第 $step 步，先更新說明"
python3 "$REPO_ROOT/scripts/pinout.py" --check || die "腳位對照表要重新產生"
rm -rf -- "$dest"

# 先放暫存資料夾，全部成功才換成正式的名字。
mkdir -p "$OUT_DIR"   # 剛建好的環境還沒有編過任何東西
tmp="$(mktemp -d "$OUT_DIR/.release.XXXXXX")"; trap 'rm -rf -- "$tmp"' EXIT
{
	echo "AET-H743-AIR-PRO 測試版韌體，做到第 $step 步。只編譯和核對過，不能飛。"
	echo "PX4: $PX4_TAG ($PX4_COMMIT)"
	echo "本 repo: $(git -C "$REPO_ROOT" describe --always --dirty --abbrev=40 2>/dev/null || echo 不明)"
	echo "編譯器: $(arm-none-eabi-gcc -dumpfullversion)"
	echo
	echo "檔案 | 儲存時脈上限 Hz | bootloader bytes | 韌體 bytes"
} > "$tmp/BUILD-INFO.txt"
# 正常版放最後：編譯的產物資料夾只有一個，最後留在那裡的才會是正常版。
for hz in 2500000 5000000 10000000; do
	# 正常版的檔名不加時脈，換過時脈的要看得出來，才不會混在一起。
	out="$name"; ((hz == 10000000)) || out+="-sd$hz"
	log "儲存時脈上限 $hz Hz"
	SD_CLOCK_HZ="$hz" "$REPO_ROOT/scripts/verify.sh" "$step"
	python3 "$REPO_ROOT/scripts/check_guide.py" "$REPO_ROOT/docs/bench-test.md" "$app.elf"
	python3 "$REPO_ROOT/scripts/make_hex.py" "$boot.bin" "$app.px4" "$tmp/$out.hex" "$tmp/$out.bin"
	echo "$out.hex | $hz | $(stat -c %s "$boot.bin") | $(stat -c %s "$app.bin")" >> "$tmp/BUILD-INFO.txt"
	grep -qF "$out.bin" "$REPO_ROOT/docs/bench-test.md" || die "docs/bench-test.md 沒有提到 $out.bin"
done
for d in "${docs[@]}"; do cp -- "$REPO_ROOT/docs/$d" "$tmp/"; done
(cd "$tmp" && sha256sum -- *.bin *.hex > SHA256SUMS)
chmod 755 "$tmp"; mv -- "$tmp" "$dest"
log "完成: $dest"
cat "$dest/BUILD-INFO.txt"
