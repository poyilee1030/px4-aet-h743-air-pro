#!/usr/bin/env bash
# 一章寫好之後：檢查 → 渲染（同時跑語音辨識核對）→ 驗成品 → 抽圖。用法（在 step_videos/ 執行）：./make.sh step02
set -euo pipefail
cd "$(dirname "$0")/engine"; PY=../venv/bin/python; c="$1"; b="../$c/build"; mkdir -p "$b"
$PY figs.py "$c" > /dev/null; $PY tts.py "$c" | tail -2
# 兩項檢查互不相干，一起跑；有一項不過就停
$PY check_src.py "$c" > "$b/src.log" 2>&1 & p1=$!
$PY shoot.py "$c" audit > "$b/audit.log" 2>&1 & p2=$!
r=0; wait $p1 || r=1; wait $p2 || r=1; cat "$b/src.log" "$b/audit.log"; [ $r = 0 ]
# 語音辨識只讀聲音檔，和渲染互不相干
$PY asr_check.py "$c" > "$b/asr.log" 2>&1 & p3=$!
$PY shoot.py "$c" film
wait $p3 || { echo "語音辨識失敗"; tail -5 "$b/asr.log"; exit 1; }
grep -v 全部相符 "$b/asr.log" || true
$PY check.py "$c" > "$b/check.log" 2>&1 & p4=$!
$PY sheets_mp4.py "$c"; wait $p4 || { cat "$b/check.log"; exit 1; }
cat "$b/check.log"; ls -l ../"$c"/*.mp4
