#!/usr/bin/env bash
# 一章寫好之後：檢查 → 渲染 → 語音辨識核對 → 驗成品 → 抽圖。在 step_videos/ 執行：
#   ./make.sh step02         全部做完
#   ./make.sh step02 look    只做檢查、每一場的定格圖和語音辨識（寫的時候用）
set -euo pipefail
cd "$(dirname "$0")/engine"; PY=../venv/bin/python; c="$1"; b="../$c/build"; mkdir -p "$b"
$PY figs.py "$c" > /dev/null; $PY tts.py "$c" | tail -2
# 兩項檢查互不相干，一起跑；有一項不過就停
$PY check_src.py "$c" > "$b/src.log" 2>&1 & p1=$!
$PY shoot.py "$c" audit > "$b/audit.log" 2>&1 & p2=$!
r=0; wait $p1 || r=1; wait $p2 || r=1; cat "$b/src.log" "$b/audit.log"; [ $r = 0 ] || [ "${2:-}" = look ]
if [ "${2:-}" = look ]; then
	$PY asr_check.py "$c" > "$b/asr.log" 2>&1 && sha256sum < "$b/voice.wav" > "$b/asr.sum" & p3=$!
	rm -f "$b"/sheet*.jpg; $PY shoot.py "$c" sheet; ls "$b"/sheet*.jpg; wait $p3 || { echo "語音辨識失敗"; tail -5 "$b/asr.log"; }
	grep -v 全部相符 "$b/asr.log" || true; exit $r
fi
$PY shoot.py "$c" film
# 語音辨識和渲染都吃滿 CPU，不同時跑。這份聲音已經辨識過（look 已經跑過）就不重跑
v="$(sha256sum < "$b/voice.wav")"
if [ "$(cat "$b/asr.sum" 2>/dev/null)" != "$v" ]; then
	$PY asr_check.py "$c" > "$b/asr.log" 2>&1 || { echo "語音辨識失敗"; tail -5 "$b/asr.log"; exit 1; }
	echo "$v" > "$b/asr.sum"
fi
grep -v 全部相符 "$b/asr.log" || true
$PY check.py "$c" > "$b/check.log" 2>&1 & p4=$!
$PY sheets_mp4.py "$c"; wait $p4 || { cat "$b/check.log"; exit 1; }
cat "$b/check.log"; ls -l ../"$c"/*.mp4
