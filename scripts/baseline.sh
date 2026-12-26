#!/usr/bin/env bash
# 編譯基線：把沒改過的參考板各編兩次，確認工具鏈本身可靠、結果可重現。
#
# 用法: scripts/baseline.sh            和 docs/baseline.tsv 比對
#       scripts/baseline.sh --record   把這次的結果寫成新的 docs/baseline.tsv
# 比什麼：.bin 的大小與 SHA-256。同一個 PX4 commit、同一版編譯器，兩者都應該完全相同，容差是 0。
# 結束碼 0 = 相同；1 = 不同或編譯失敗。
set -euo pipefail
# shellcheck source=scripts/env.sh
source "$(dirname "${BASH_SOURCE[0]}")/env.sh"

# 兩塊都是 STM32H743。kakuteh7 的 SD 走 SPI、參數存內部 flash，和 Air Pro 要用的做法相同；
# micoair 的腳位配置和 IMU 組合接近 Air Pro。
TARGETS=(
	holybro_kakuteh7_bootloader holybro_kakuteh7_default
	micoair_h743-v2_bootloader micoair_h743-v2_default
)
mode="${1:-check}"
[[ "$mode" == check || "$mode" == --record ]] || die "用法: $0 [--record]"
recorded="$REPO_ROOT/docs/baseline.tsv"

measure() {
	local t f
	for t in "${TARGETS[@]}"; do
		f="$OUT_DIR/$t/$t.bin"
		printf '%s\t%d\t%s\n' "$t" "$(stat -c %s "$f")" "$(sha256sum "$f" | cut -d' ' -f1)"
	done
}
tmp="$(mktemp -d)"
# 被中斷時把訊號轉給 build.sh，等它收完編譯程序再走。bash 不會自己轉。
child=""
cleanup() {
	if [[ -n "$child" ]]; then kill -TERM "$child" 2>/dev/null || true; wait "$child" 2>/dev/null || true; fi
	rm -rf -- "$tmp"
}
trap cleanup EXIT
trap 'exit 130' INT TERM
for round in 1 2; do
	log "第 $round 輪"
	"$REPO_ROOT/scripts/build.sh" "${TARGETS[@]}" &
	child=$!
	wait "$child"
	child=""
	measure > "$tmp/$round.tsv"
done
diff -u "$tmp/1.tsv" "$tmp/2.tsv" || die "同樣的輸入編兩次，結果不同，基線不能用"
if [[ "$mode" == --record ]]; then
	cp -- "$tmp/1.tsv" "$recorded"; log "已寫入 $recorded"
else
	[[ -f "$recorded" ]] || die "還沒有基線，先跑 $0 --record"
	diff -u "$recorded" "$tmp/1.tsv" || die "和記錄的基線不同"
	log "和基線完全相同"
fi
