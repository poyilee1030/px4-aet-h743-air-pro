const D4='docs/step04.html';
const SPEC={
words:{t:'table',title:'先認識五個詞',y:210,rh:138,cols:[[160],[600]],rows:[
 {cue:'w1',cells:['USB 序列埠','用 USB 假裝成一條序列線，在 Linux 上叫 /dev/ttyACM0']},
 {cue:'w2',cells:['控制通道、資料通道','一條 USB 線裡分開的兩條路：報名字改設定／傳內容']},
 {cue:'w3',cells:['MAVLink','飛控和地面站之間的訊息格式，也是 PX4 裡收發它的程式']},
 {cue:'w4',cells:['defconfig','NuttX（PX4 底下的作業系統）的設定檔，一行一項']},
 {cue:'w5',cells:['termios','設定序列埠速率、格式的標準功能'],colors:[C.cop]}]},
checks:{t:'table',title:'清空之前查了五件事',y:250,ty:168,rh:128,cols:[[160,'檢查'],[640,'結果'],[1230,'排除了什麼']],rows:[
 {cue:'r1',cells:['大小','2,097,152 bytes','讀到一半就斷']},
 {cue:'r2',cells:['讀兩次','逐 byte 相同','線材或連線不穩']},
 {cue:'r3',cells:['開頭兩個數字','堆疊在 RAM、進入點在 flash','空白或被保護的晶片']},
 {cue:'r4',cells:['字串位址有人引用','約 93%；偏 1 KB 只剩 6%','區塊順序或位置錯']},
 {cue:'r5',cells:['裡面的名稱','ArduPlane V4.6.3','讀到別的東西']}]},
seen:{t:'table',title:'燒進去之後',y:250,ty:168,rh:160,cols:[[160,'看的地方'],[660,'結果']],rows:[
 {cue:'r1',cells:['讀回來比對','和檔案完全相同'],colors:[undefined,C.ok]},
 {cue:'r2',cells:['燈','前 5 秒綠燈閃，之後一顆恆亮、一顆快閃'],colors:[undefined,C.ok]},
 {cue:'r3',cells:['電腦認到的名稱','PX4 BL AET-H743-AIR-PRO → PX4 AET-H743-AIR-PRO'],colors:[undefined,C.ok]},
 {cue:'r4',cells:['送訊息過去','沒有任何回應，重開也一樣'],colors:[undefined,C.bad]}]},
guess:{t:'table',title:'猜錯過的',y:250,ty:168,rh:158,cols:[[160,'原本以為'],[1010,'查了之後']],rows:[
 {cue:'r1',cells:['MAVLink 重複上鎖，卡死了','v1.17.0 沒有重複上鎖的地方']},
 {cue:'r2',cells:['沒有供電偵測腳，驅動不肯動','驅動會自己當成有電']},
 {cue:'r3',cells:['板子收下了幾 KB 才停','那是停在 Linux 這邊']},
 {cue:'r4',cells:['和正常的板子比過設定，沒有差別','差在 UART，被我濾掉了'],colors:[undefined,C.bad]}]},
askboot:{t:'listing',title:'一問一答（節錄）',src:D4,fs:26,lh:74,w:1090,lines:['23:08:33 bootloader 出現','23:08:34 bootloader SYNC 回答 1210 佇列 0','23:08:34 bootloader 版本 回答 050000001210 佇列 0','23:08:34   -> 5','23:08:35 bootloader 板子代號 回答 cc0900001210 佇列 0','23:08:35   -> 2508','23:08:35 bootloader 韌體上限 回答 00001c001210 佇列 0','23:08:35   -> 1835008'],marks:[{cue:'b',r:[[1,1]],n:'同一套 USB 驅動'},{cue:'l1',r:[[2,'回答 1210']],n:'1210：收到，沒問題'},{cue:'l2',r:[[5,6]],n:'板子代號 2508'}]},
found:{t:'fig',fig:'f1',h:660,views:[{cue:'a',box:[0,55,900,170],hl:[[558,64,164,88]]},{cue:'b',box:[540,40,360,100],hl:[[558,64,164,88]]},{cue:'c',box:[540,40,360,100],hl:[[744,64,150,88]]}]},
caught:{t:'listing',title:'拿出錯的那版設定重編（節錄）',src:D4,fs:22,lh:96,w:1220,lines:['$ scripts/build.sh aeroeggtech_h743-air-pro_default; echo 結束碼 $?','不符  CONFIG_SERIAL_TERMIOS=y: 沒有被採用，可能少開了它需要的東西（查 NuttX 的 Kconfig）','不符  CONFIG_STM32H7_SERIALBRK_BSDCOMPAT=y: 沒有被採用','不符  CONFIG_STM32H7_SERIAL_DISABLE_REORDERING=y: 沒有被採用','錯誤: aeroeggtech_h743-air-pro_default 有設定沒有被 NuttX 採用','結束碼 1'],marks:[{cue:'a',r:[[1,1]],n:'重編出錯的那版'},{cue:'b',r:[[5,6]],n:'檢查把它擋下來'},{cue:'l1',r:[[2,2]],n:'這次的原因'},{cue:'l2',r:[[3,4]],n:'另外兩行也沒生效'}]},
cfgcode:{t:'listing',kind:'code',title:'scripts/check_defconfig.py　27–39 行（節錄）',src:'scripts/check_defconfig.py@0e81de1',fs:23,lh:60,w:1190,lines:['def problems(want, got):','    bad = []','    for k, v in want.items():','        now = got.get(k)','        if v == now:','            continue','        if v is None:',"            bad.append(f'{k}: 設定要關掉，實際是 {now}')",'        elif now is None:',"            bad.append(f'{k}={v}: 沒有被採用，可能少開了它需要的東西","    return bad"],marks:[{cue:'a',r:[[1,'got']],n:'got：最後採用的那份'},{cue:'l1',r:[[3,6]],n:'一項一項比'},{cue:'l2',r:[[9,10]],n:'寫了，卻沒有出現'},{cue:'b',n:'每次編譯都會跑',d:'馬上又抓到兩行'},{cue:'c',n:'那兩行沒有出事'}]},
fix:{t:'listing',kind:'code',title:'scripts/package_minimal.sh　25、27 行',src:'scripts/package_minimal.sh@0e81de1',fs:24,lh:120,w:1110,lines:["printf '%s\\n' CONFIG_STM32H7_USART1=y CONFIG_USART1_BAUD=57600","sed -i -E 's/^(PA9|PA10),(USART1_[TR]X,ALT,7,,數傳,tty=0),8,/\\1,\\2,3,/'"],marks:[{cue:'l1',r:[[1,'CONFIG_STM32H7_USART1=y']],n:'打開 USART1',d:'沒有程式會用它'},{cue:'l2',r:[[2,'(PA9|PA10)']],n:'規格承認這兩支腳',d:'第 8 步改成第 3 步'},{cue:'c',n:'設定和規格都要改'}]},
minimal:{t:'listing',title:'scripts/package_minimal.sh（節錄）',src:D4,fs:22,lh:64,w:1130,lines:['$ scripts/package_minimal.sh','[23:40:06] 完成 aeroeggtech_h743-air-pro_default（35 秒）','    707136  558a4ed4914e804c  aeroeggtech_h743-air-pro_default.bin','[23:40:06] 核對韌體的腳位','規格要求 7 支腳，韌體動到 7 支，DMA 通道 0+0','結果: 全部符合','[23:40:08] 合併成 .hex','韌體         0x08020000 到 0x080cca3f    707,136 bytes，用掉 38.5%'],marks:[{cue:'a',r:[[1,1]],n:'一個指令'},{cue:'b',n:'從 git 取出第 3 章',d:'補上修正再編'},{cue:'l1',r:[[5,6]],n:'7 支，全部符合'},{cue:'l2',r:[[3,'558a4ed4914e804c']],n:'板子上測過的那份'}]},
online:{t:'listing',title:'修正後，在板子上問到的（節錄）',src:D4,fs:22,lh:66,w:1200,lines:['$ ver all        # 節錄','HW arch: AEROEGGTECH_H743_AIR_PRO','PX4 version: Release 1.17.0 (17891583)','$ dmesg          # 節錄','sercon: Successfully registered the CDC/ACM serial driver','INFO  [cdcacm_autostart] Starting mavlink on /dev/ttyACM0 (SYS_USB_AUTO=2)','WARN  [health_and_arming_checks] Preflight Fail: Accel Sensor 0 missing','WARN  [health_and_arming_checks] Preflight Fail: barometer 0 missing'],marks:[{cue:'l1',r:[[2,3]],n:'版本和板子都對'},{cue:'l2',r:[[5,6]],n:'MAVLink 啟動了'},{cue:'l3',r:[[7,8]],n:'沒有感測器：正常',d:'這份沒有編進去'}]},
param:{t:'listing',title:'把 MAV_SYS_ID 改成 7，存檔，拔掉 USB',src:D4,fs:21,lh:110,w:1230,lines:['23:20:01 開始，等第 1 次拔掉','23:21:55 第 1 次：斷電 7.1 秒，bootloader 停 5.2 秒，連上（主程式出現後 1.6 秒），MAV_SYS_ID=7','23:23:02 第 2 次：斷電 9.6 秒，bootloader 停 5.2 秒，連上（主程式出現後 1.6 秒），MAV_SYS_ID=7'],marks:[{cue:'b',n:'真的拔掉，不是重開機'},{cue:'l1',r:[[2,'斷電 7.1 秒'],[2,'MAV_SYS_ID=7']],n:'第 1 次：還在'},{cue:'l2',r:[[3,'斷電 9.6 秒'],[3,'MAV_SYS_ID=7']],n:'第 2 次：還在'},{cue:'c',n:'剩下的留到 Step 10'}]},
errs:{t:'table',title:'常見錯誤',y:250,ty:168,rh:158,cols:[[160,'症狀'],[960,'正解']],rows:[
 {cue:'e1',cells:['按了 BOOT，結果照常開機','先按住，再插 USB，兩秒後放開']},
 {cue:'e2',cells:['備份讀完就直接清空','看大小、比對兩份、再複製一份']},
 {cue:'e3',cells:['寫完看到「成功」就拔線','讀回來比對，相同才算']},
 {cue:'e4',cells:['「沒作用」的設定，順手刪掉','刪完重編，比對校驗碼']}]},
q1:{t:'quiz',n:1,of:3,first:'f',q:'電腦認得到 USB 裝置，\n為什麼還不能說它正常？',a:[['a1','只證明控制通道通',''],['a2','內容走另一條路，還要有程式打開序列埠','']]},
q2:{t:'quiz',n:2,of:3,q:'為什麼去問 bootloader\n會有用？',a:[['a1','它和主程式共用硬體、線和驅動','它會回答，這三樣就一次排除，剩下的都在主程式']]},
q3:{t:'quiz',n:3,of:3,q:'編譯成功，\n設定就一定生效了嗎？',a:[['a1','不一定，前提不成立的會被丟掉','編譯照樣成功'],['a2','要看它最後產生的那一份','']]}
};
