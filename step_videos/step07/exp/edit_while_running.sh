#!/bin/bash
# 重現「腳本跑到一半被改」：第一行前面多兩個字元（把它註解掉），跑到第三行時會讀到 build_main 的最後一個字母 n
cd "$(mktemp -d)"
log(){ echo "$1"; }; build_main(){ sleep 1; }; report(){ echo report-ran; }; export -f log build_main report
printf 'log "start"\nbuild_main\nreport\n' > t.sh
bash t.sh 2>&1 & p=$!
sleep 0.4; printf '# log "start"\nbuild_main\nreport\n' > t2; cat t2 > t.sh   # 原地覆寫，不換檔
wait $p
