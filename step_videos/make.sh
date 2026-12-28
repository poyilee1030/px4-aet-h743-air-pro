#!/usr/bin/env bash
# 做一章的影片：合成旁白 → 檢查 → 渲染 → 語音辨識核對 → 驗成品 → 抽圖。
#   ./make.sh step02         全部做完。任何一項檢查不過就停，結束碼 1
#   ./make.sh step02 look    只做檢查、每一場的定格圖和語音辨識（寫的時候用，不過也會把圖做完）
# 語音辨識的結果只列出來給人看，不會擋：它常把念對的英文聽錯。
set -euo pipefail
cd "$(dirname "$0")/engine"; c="${1:?用法: make.sh stepNN [look]}"; mode="${2:-}"; b="../$c/build"; mkdir -p "$b"
PY=../venv/bin/python; if [ ! -x "$PY" ]; then PY=../venv/Scripts/python.exe; export PYTHONUTF8=1; fi   # 後者是 Windows
[ -x "$PY" ] || { echo "還沒有 venv，先跑 bash step_videos/engine/setup.sh"; exit 1; }

# 語音辨識很慢，只跑念法和上次不同的場，結果併進 asr.log；其他場留著上次的結果
asr() {
	local s; s="$($PY - "$c" "$b" <<'P'
import sys,json,importlib.util as u
c,b=sys.argv[1:]; p=u.spec_from_file_location('narr',f'../{c}/narr.py'); m=u.module_from_spec(p); sys.dont_write_bytecode=True; p.loader.exec_module(m)
now={s[0]:json.dumps(s[2],ensure_ascii=False) for _,L in m.PARTS for s in L}
try: old=json.load(open(b+'/asr.json',encoding='utf-8'))
except Exception: old={}
print(*[k for k in now if old.get(k,[None])[0]!=now[k]]); json.dump(now,open(b+'/asr.now','w',encoding='utf-8'),ensure_ascii=False)
P
)" || return 1
	if [ -n "$s" ]; then
		# shellcheck disable=SC2086
		$PY asr_check.py "$c" $s > "$b/asr.new" 2>&1 || { tail -5 "$b/asr.new"; return 1; }
	else : > "$b/asr.new"; fi
	$PY - "$b" <<'P'
import sys,json,re
b=sys.argv[1]; now=json.load(open(b+'/asr.now',encoding='utf-8'))
try: old=json.load(open(b+'/asr.json',encoding='utf-8'))
except Exception: old={}
new={m[1]:m[0] for m in re.finditer(r'^\[(\w+)\].*$',open(b+'/asr.new',encoding='utf-8').read(),re.M)}
r={k:[now[k],new.get(k) or old[k][1]] for k in now}
json.dump(r,open(b+'/asr.json','w',encoding='utf-8'),ensure_ascii=False)
open(b+'/asr.log','w',encoding='utf-8').write('\n'.join(v[1] for v in r.values())+'\n')
P
}
show_asr() { echo "語音辨識對不上的（多半是英文，看一眼）："; grep -v 全部相符 "$b/asr.log" || echo "沒有"; }

r=0
$PY figs.py "$c" > /dev/null; $PY tts.py "$c" > "$b/tts.log" 2>&1 || { cat "$b/tts.log"; exit 1; }
cat "$b/tts.log"; if grep -q '^WARN' "$b/tts.log"; then echo "字幕和語音的字數不合，後面的字幕會跑掉"; r=1; fi
# 兩項檢查互不相干，一起跑
$PY check_src.py "$c" > "$b/src.log" 2>&1 & p1=$!
$PY shoot.py "$c" audit > "$b/audit.log" 2>&1 & p2=$!
wait $p1 || r=1; wait $p2 || r=1; cat "$b/src.log" "$b/audit.log"
if [ "$mode" = look ]; then
	asr & p3=$!
	rm -f "$b"/sheet*.jpg; $PY shoot.py "$c" sheet || r=1; ls "$b"/sheet*.jpg || r=1
	if wait $p3; then show_asr; else echo "語音辨識失敗"; r=1; fi
	exit $r
fi
[ $r = 0 ] || { echo "檢查沒過，不渲染"; exit 1; }
$PY shoot.py "$c" film
# 語音辨識和渲染都吃滿 CPU，不同時跑
asr || { echo "語音辨識失敗"; exit 1; }; show_asr
$PY check.py "$c" > "$b/check.log" 2>&1 & p4=$!
$PY sheets_mp4.py "$c"; wait $p4 || r=1; cat "$b/check.log"; ls -l ../"$c"/*.mp4
exit $r
