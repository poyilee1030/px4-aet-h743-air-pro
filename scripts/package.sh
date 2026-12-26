#!/usr/bin/env bash
# 跑 verify.sh，全部檢查過才打包成可以燒的檔案。
#
# 用法: scripts/package.sh <做到第幾步>       例: scripts/package.sh 3
# 產出在 $OUT_DIR/release-step<N>/：.hex（首次燒錄）、.px4、燒錄說明、SHA256SUMS。
# 任何一項檢查沒過就停，不會留下半套檔案。結束碼 0 = 可以拿去燒；1 = 有問題。
set -euo pipefail
# shellcheck source=scripts/env.sh
source "$(dirname "${BASH_SOURCE[0]}")/env.sh"
[[ "${1:-}" =~ ^[0-9]+$ ]] || die "用法: $0 <做到第幾步>"
step="$1"
board=aeroeggtech_h743-air-pro
boot="$OUT_DIR/${board}_bootloader/${board}_bootloader"
app="$OUT_DIR/${board}_default/${board}_default"
dest="$OUT_DIR/release-step$step"
name="aet-h743-air-pro-step$step"
# 換過儲存時脈的版本，檔名要看得出來，才不會和正常版混在一起。
[[ -z "${SD_CLOCK_HZ:-}" ]] || { name+="-sd${SD_CLOCK_HZ}"; dest+="-sd${SD_CLOCK_HZ}"; }
# 燒錄說明寫死了檔名，也寫了這份韌體有哪些功能。說明還沒更新到這一步，就不該把它附上去。
grep -qF "aet-h743-air-pro-step$step.hex" "$REPO_ROOT/docs/flash-win11.md" || die "docs/flash-win11.md 還沒寫到第 $step 步，先更新說明"
rm -rf -- "$dest"

"$REPO_ROOT/scripts/verify.sh" "$step"

# 先放暫存資料夾，全部成功才換成正式的名字。
tmp="$(mktemp -d "$OUT_DIR/.release.XXXXXX")"; trap 'rm -rf -- "$tmp"' EXIT
log "合併成 .hex"
python3 "$REPO_ROOT/scripts/make_hex.py" "$boot.bin" "$app.px4" "$tmp/$name.hex"
cp -- "$app.px4" "$tmp/$name.px4"
# 說明裡寫的檔名要和真的檔名相同。燒錄前會先清空晶片，那時才發現檔名不對就太晚了。
sed "s/aet-h743-air-pro-step$step/$name/g" "$REPO_ROOT/docs/flash-win11.md" > "$tmp/flash-win11.md"
(cd "$tmp" && sha256sum "$name.hex" "$name.px4" > SHA256SUMS)
chmod 755 "$tmp"; mv -- "$tmp" "$dest"
log "完成: $dest"
