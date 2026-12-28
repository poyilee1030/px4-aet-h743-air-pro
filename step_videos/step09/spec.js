const D9='docs/step09.html';
const SPEC={
words:{t:'table',title:'先認識四個詞',y:210,rh:170,cols:[[160],[560]],rows:[
 {cue:'w1',cells:['SITL','把飛控程式編成一般的電腦程式來跑，不用板子']},
 {cue:'w2',cells:['SIH','PX4 內建的小型模擬器：重力、推力、假的感測器讀值']},
 {cue:'w3',cells:['真值','模擬器自己知道的真實位置和姿態']},
 {cue:'w4',cells:['解鎖（arm）','允許馬達轉動。落地後要自動上鎖']}]},
simrun:{t:'listing',title:'scripts/sim.sh',src:D9,fs:28,lh:92,w:1130,lines:['[21:24:36] 編譯模擬版','[21:24:36] 開始模擬','停在空中: 高度 9.79 到 10.14 公尺，水平最多飄 1.14 公尺','全程最多傾斜 6.1 度','結果: 起飛、停留、降落都合格','[21:25:28] 模擬結束','結束碼 0'],marks:[{cue:'l1',r:[[3,'高度 9.79 到 10.14 公尺']],n:'高度很穩'},{cue:'l2',r:[[3,'水平最多飄 1.14 公尺']],n:'水平會飄'},{cue:'l3',n:'加了雜訊',d:'GPS、氣壓計'}]},
limits:{t:'listing',kind:'code',title:'scripts/sim_flight.py　20–25 行（節錄）',src:'scripts/sim_flight.py@68cafa4',fs:27,lh:104,w:1170,lines:["LIMITS = {","    'climb': 2.0,     # 停在空中時，離 ALT 最多差幾公尺","    'drift': 2.0,     # 停在空中時，水平最多飄幾公尺","    'tilt': 30.0,     # 全程最多傾斜幾度","    'ground': 0.3,    # 落地後的高度，離起飛點最多差幾公尺","}"],marks:[{cue:'l1',r:[[2,3]],n:'高度、水平：2 公尺'},{cue:'l2',r:[[4,5]],n:'傾斜 30 度、落地'}]},
swap:{t:'listing',title:'scripts/sim.sh PWM_MAIN_FUNC1=102 PWM_MAIN_FUNC2=101',src:D9,fs:28,lh:84,w:1130,lines:['[21:24:38] 編譯模擬版','[21:24:38] 開始模擬','全程最多傾斜 171.7 度','不合格  沒有飛到 10 公尺，最高只到 0.0 公尺','不合格  傾斜到 172 度','結果: 2 項不合格','[21:25:24] 模擬結束','結束碼 1'],marks:[{cue:'b',n:'馬達 1 和 2 對調'},{cue:'l1',r:[[3,4]],n:'翻過去了',d:'還沒離地'},{cue:'l2',r:[[5,6]],n:'抓得到'}]},
canfind:{t:'table',title:'check_guide.py 查得到什麼',y:250,ty:168,rh:158,cols:[[160,'內容'],[1080,'查得到嗎']],rows:[
 {cue:'l1',cells:['指令沒編進韌體、參數拼錯、機架不存在','查得到'],colors:[undefined,C.ok]},
 {cue:'l2',cells:['選項的意思寫錯','查不到'],colors:[undefined,C.bad]},
 {cue:'l3',cells:['「正常會看到什麼」寫錯','查不到：讀程式寫的'],colors:[undefined,C.bad]},
 {cue:'l4',cells:['所以說明最後','請你回報不一樣的地方'],colors:[undefined,C.cop]}]},
skip:{t:'table',title:'兩步不能跳',y:250,ty:168,rh:240,cols:[[160,'如果跳過'],[900,'會怎樣']],rows:[
 {cue:'r1',cells:['先選機架\n（SYS_AUTOSTART）','多旋翼的控制程式不會啟動，\n等於少測一大半'],colors:[undefined,C.bad]},
 {cue:'r2',cells:['沒有羅盤時\n把 SYS_HAS_MAG 改成 0','一直警告找不到羅盤，\n也不讓解鎖'],colors:[undefined,C.bad]}]},
pack:{t:'listing',title:'scripts/package.sh 9 產生的說明檔',src:D9,fs:24,lh:92,w:1190,lines:['AET-H743-AIR-PRO 測試版韌體，做到第 9 步。只編譯和核對過，不能飛。','PX4: v1.17.0 (d6f12ad1c4f70ad3230afd7d86e971421e02fef4)','編譯器: 13.2.1','檔案 | 儲存時脈上限 Hz | bootloader bytes | 韌體 bytes','aet-h743-air-pro-step9-sd2500000.hex | 2500000 | 39324 | 1548956','aet-h743-air-pro-step9-sd5000000.hex | 5000000 | 39324 | 1548956','aet-h743-air-pro-step9.hex | 10000000 | 39324 | 1548956'],marks:[{cue:'l1',r:[[5,7]],n:'只差時脈，大小相同'},{cue:'l2',n:'讀不穩就換下一個'},{cue:'l3',r:[[1,1]],n:'不能飛'}]},
err9:{t:'errata',where:'第 9 章 9.3',wrong:['這一版沒有參數可以調'],right:'SDLOG_DIRS_MAX：最多留幾個紀錄資料夾，超過就刪最舊的',why:'PX4 v1.17.0 的 src/modules/logger/util.cpp 和 module.yaml'},
logtest:{t:'listing',title:'把 check_free_space() 抽出來實測（假的 128 MB 晶片，每個資料夾 20 MB）',src:'step_videos/step09/exp/log_cleanup.txt',fs:22,lh:104,w:1180,lines:['SDLOG_DIRS_MAX=0，原本 4 個資料夾','  結果：不記錄，剩 4 個資料夾','SDLOG_DIRS_MAX=2，原本 4 個資料夾','  PX4: removing log directory d/sess100 to get more space (left=48 MiB)','  PX4: removing log directory d/sess101 to get more space (left=68 MiB)','  結果：可以記錄，剩 2 個資料夾'],marks:[{cue:'l1',r:[[1,2]],n:'預設：不刪也不記'},{cue:'l2',r:[[3,6]],n:'設 2：刪舊的，照常記錄'},{cue:'l3',n:'算個數，不算大小'}]},
errs:{t:'table',title:'常見錯誤',y:250,ty:168,rh:158,cols:[[160,'症狀'],[960,'正解']],rows:[
 {cue:'e1',cells:['模擬合格，就拿去試飛','照測試說明，在桌上一節一節做'],colors:[undefined,C.bad]},
 {cue:'e2',cells:['馬達線照 Betaflight 的順序','逐顆核對，改 PWM_MAIN_FUNC1 到 4']},
 {cue:'e3',cells:['從 ArduPilot 直接燒，沒有清空','先清空再燒']},
 {cue:'e4',cells:['改了 pins.csv，沒更新對照表','python3 scripts/pinout.py']}]},
q1:{t:'quiz',n:1,of:3,first:'f',q:'為什麼第 4 步\n不直接用完整版？',a:[['a1','功能越多，失敗時越難知道哪裡錯','最小韌體開得起來，就代表時脈、記憶體、燒錄位址都對']]},
q2:{t:'quiz',n:2,of:3,q:'模擬會飛，\n真的飛機還需要調嗎？',a:[['a1','要，模擬的重量和推力都是理想值',''],['a2','那是試飛階段的事','']]},
q3:{t:'quiz',n:3,of:3,q:'兩次編出來完全相同，\n為什麼重要？',a:[['a1','任何人都能確認，檔案就是這份原始碼編出來的','中間沒有多加東西']]}
};
