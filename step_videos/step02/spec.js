const D2='docs/step02.html';
const SPEC={
why:{t:'table',title:'會怎麼錯，肉眼看得出來嗎',y:250,ty:168,rh:160,cols:[[160,'會怎麼錯'],[1160,'看原始碼看得出來嗎']],rows:[
 {cue:'r1',cells:['抄錯一個字：PB10 寫成 PB1','看得出來，但有 58 支腳']},
 {cue:'r2',cells:['名稱對，功能編號是別顆晶片的','很難']},
 {cue:'r3',cells:['兩個功能搶同一個計時器，寫在兩個檔案','很難']},
 {cue:'r4',cells:['PX4 共用的程式自己多動了一支腳','看不出來：不在你的檔案裡'],colors:[undefined,C.bad]}]},
words:{t:'table',title:'先認識六個詞',y:200,rh:120,cols:[[160],[560]],rows:[
 {cue:'w1',cells:['PA4、PE11','第幾組（A 到 E）、組裡的第幾支（0 到 15）']},
 {cue:'w2',cells:['AF','同一支腳可以接到不同功能，用 0 到 15 選']},
 {cue:'w3',cells:['SPI、I2C','晶片和感測器通訊的兩種線路']},
 {cue:'w4',cells:['計時器（TIM）','會自己數數的電路，馬達訊號靠它產生']},
 {cue:'w5',cells:['DMA','不經過 CPU 直接搬資料，通道數量有限']},
 {cue:'w6',cells:['反組譯','把機器碼翻回人看得懂的 CPU 指令']}]},
csv:{t:'listing',kind:'code',title:'docs/pins.csv（節錄）',src:'docs/pins.csv@5a666f7',fs:25,lh:84,w:1130,lines:['pin,func,mode,af,init,use,expect,step,boot,source,note','PA11,OTGFS_DM,ALT,10,,USB D-,,3,1,PR35612+Air,','PE3,GPIO,OUT,,1,綠燈,led,3,1,PR35612+Air,','PA4,GPIO,OUT,,1,IMU1 ICM-45686 CS,spi=1:0x34,5,0,','PE11,GPIO,OUT,,1,IMU2 BMI270 CS,spi=4:0x37,5,0,','PB10,I2C2_SCL,ALT,4,,氣壓計,i2c=2:int,5,0,PR35612+Air,'],marks:[{cue:'a',r:[[1,1]],n:'一支腳一列',d:'功能、模式、AF、初始電位…'},{cue:'g',r:[[3,'PE3,GPIO,OUT,,1,綠燈']],n:'PE3：綠燈',d:'輸出，一開始是 1'},{cue:'i',r:[[5,'PE11,GPIO,OUT,,1,IMU2 BMI270 CS,spi=4:0x37']],n:'PE11：IMU2 的 CS',d:'SPI4，配代號 0x37 的驅動'},{cue:'s',r:[[5,',5,0,']],n:'第 5 步才會用到'},{cue:'s2',n:'太早動到也算錯'}]},
src:{t:'table',title:'腳位從哪裡來',y:250,ty:168,rh:150,cols:[[160,'來源'],[900,'說了什麼']],rows:[
 {cue:'r1',cells:['ArduPilot 給 Air Pro 的定義','56 支腳全部。還沒有合併']},
 {cue:'r2',cells:['ArduPilot 給同系列 Air 的定義','已經合併。56 支腳，逐支相同']},
 {cue:'r3',cells:['外殼照片　／　電路圖','標示相符　／　沒有找到']},
 {cue:'r4',cells:['授權','ArduPilot 是 GPLv3，這裡是 BSD：只取事實']}]},
run1:{t:'listing',title:'Kakute H7 的韌體，對照 Kakute H7 自己的規格',src:D2,fs:23,lh:66,w:1180,lines:['$ python3 scripts/check_pins.py $elf --step 8 --spec tests/kakuteh7_pins.csv','不符  PE1: SPI4 DRDY 設成 輸入，規格表沒有這支腳','不符  PC5 類比 RSSI: PX4_GPIO_INIT_LIST 又把它設成 輸入','不符  資料表 g_ledmap 被編譯器最佳化掉，讀不到裡面的腳位','規格要求 43 支腳，韌體動到 44 支，DMA 通道 8+3','計時器: TIM2 輸出、TIM3 輸出、TIM4 HRT、TIM5 輸出、TIM8 輸出','結果: 3 項不符'],marks:[{cue:'n',r:[[5,'規格要求 43 支腳'],[7,7]],n:'43 支全部對上',d:'另外多出 3 項'},{cue:'m1',r:[[2,2]],n:'多一支通知腳'},{cue:'m2',r:[[3,3]],n:'先類比，又變輸入'},{cue:'m3',r:[[4,4]],n:'一顆燈，表被省掉'},{cue:'e',n:'由人決定接不接受',d:'工具不會自己放行'}]},
run2:{t:'listing',title:'同一份韌體，改拿 Air Pro 的規格（節錄）',src:D2,fs:25,lh:84,w:1100,lines:['不符  PB10 氣壓計: 應為 AF4 I2C2_SCL，韌體是 AF1','不符  PB11 氣壓計: 應為 AF4 I2C2_SDA，韌體是 沒有設定','不符  PC6 輸出 1: 應為 AF3 TIM8_CH1，韌體是 AF7','不符  PC6 輸出 1: UART6 又把它設成 AF7','不符  輸出 1: 應為 PC6 TIM8_CH1，韌體是 PB0 TIM3_CH3','結果: 73 項不符'],marks:[{cue:'n',r:[[6,6]],n:'73 項不符',d:'正確地拒絕'},{cue:'l',r:[[5,5]],n:'第 1 路輸出在別支腳',d:'規格 PC6，韌體 PB0'}]},
dirs:{t:'fig',fig:'f1',h:760,views:[{cue:'a',box:[0,0,900,300]},{cue:'d1',box:[0,0,900,300],hl:[[360,36,140,24]]},{cue:'d2',box:[0,0,900,300],hl:[[375,134,150,24]]},{cue:'d3',box:[0,0,900,300],hl:[[362,216,136,24]]},{cue:'d4',box:[0,0,900,300],hl:[[704,268,152,24]]}]},
code1:{t:'listing',kind:'code',title:'scripts/check_pins.py　82–97 行（節錄）',src:'scripts/check_pins.py@5a666f7',fs:23,lh:62,w:1160,lines:['for pin, r in want.items():','    if not any(same(p, r) for p in got.get(pin, [])):',"        bad.append(f'{pin} {r[\"use\"]}: 應為 {show(r)} {r[\"func\"]}，",'','for pin, ps in got.items():','    for p in ps:','        r = want.get(pin)','        if r and same(p, r):','            continue',"        bad.append(f'{pin}: {p[\"where\"]} 設成 {show(p)}，{why}')"],marks:[{cue:'l1',r:[[1,3]],n:'從規格出發',d:'該有的，有沒有設對'},{cue:'l2',r:[[5,9]],n:'從韌體出發',d:'多動的，規格上有沒有'},{cue:'l3',r:[[10,'{p["where"]}']],n:'誰設的也寫出來'}]},
out:{t:'listing',title:'python3 scripts/fwpins.py $elf | head -12',src:D2,fs:28,lh:62,w:900,lines:['{',' "pins": [','  {','   "pin": "PA4",','   "mode": "OUT",','   "af": null,','   "pull": "",','   "init": 1,','   "where": "SPI1 CS"','  },'],marks:[{cue:'b',r:[[3,10]],n:'一支腳一筆'},{cue:'c',r:[[4,5],[8,8]],n:'PA4，輸出，初始是 1'},{cue:'d',r:[[9,9]],n:'where：誰設的',d:'SPI1 的 CS'}]},
ways:{t:'table',title:'設定藏在兩種地方',y:250,ty:168,rh:200,cols:[[160,''],[480,'寫在資料表裡'],[1140,'寫在程式裡']],rows:[
 {cue:'t',cells:['例子','SPI、I2C、序列埠\n馬達輸出、LED','USB、CAN、蜂鳴器']},
 {cue:'p2',cells:['怎麼讀','請 gdb 照除錯資訊\n把陣列印出來','反組譯，找每一次設定腳位的\n呼叫，往回追它的參數']},
 {cue:'u',cells:['追不到時','列為不符','列為「追不到」，不猜']}]},
hrt:{t:'listing',title:'hrt_init() 裡的兩行指令（節錄）',src:D2,fs:29,lh:140,w:1130,lines:[' 815bb48: mov.w r3, #1073741824 @ 0x40000000',' 815bb54: str.w r2, [r3, #2048] @ 0x800'],marks:[{cue:'b',n:'設定寫 4，註解寫 timer3',d:'只好看韌體怎麼說'},{cue:'l1',r:[[1,'#1073741824 @ 0x40000000']],n:'0x40000000 是 TIM2'},{cue:'l1b',n:'還不能下結論'},{cue:'l2',r:[[2,'[r3, #2048]']],n:'要再加 2048',d:'0x40000000 + 0x800'}]},
mergecode:{t:'listing',kind:'code',title:'scripts/fwpins.py　119–127 行',src:'scripts/fwpins.py@5a666f7',fs:25,lh:68,w:1130,lines:['for addr, op, args in body:','    if addr in loops:','        reg = {}','    elif addr in waiting:','        states = waiting[addr] + ([reg] if alive else [])','        reg = {r: v for r, v in states[0].items()','               if all(s.get(r, None) == v for s in states)}','    elif not alive:','        reg = {}','    alive = True'],marks:[{cue:'l1',r:[[2,3]],n:'迴圈開頭：全部清掉'},{cue:'l2',r:[[4,7]],n:'匯合處',d:'每條路都同意才留'},{cue:'l3',n:'自審時才發現',d:'先寫假指令當考題\n確認舊版會答錯'}]},
swap:{t:'listing',title:'把第 1、2 路輸出對調，重編後再比',src:D2,fs:25,lh:86,w:1130,lines:['不符  PE1: SPI4 DRDY 設成 輸入，規格表沒有這支腳','不符  PC5 類比 RSSI: PX4_GPIO_INIT_LIST 又把它設成 輸入','不符  輸出 1: 應為 PB0 TIM3_CH3，韌體是 PB1 TIM3_CH4','不符  輸出 2: 應為 PB1 TIM3_CH4，韌體是 PB0 TIM3_CH3','不符  資料表 g_ledmap 被編譯器最佳化掉，讀不到裡面的腳位','結果: 5 項不符'],marks:[{cue:'o',r:[[1,2],[5,5]],n:'原本的 3 項還在'},{cue:'n',r:[[3,4]],n:'多出 2 項',d:'正好是對調的兩路'}]},
errs:{t:'table',title:'常見錯誤',y:250,ty:168,rh:164,cols:[[160,'症狀'],[900,'正解']],rows:[
 {cue:'e1',cells:['找不到 gdb-multiarch','重跑 scripts/setup.sh']},
 {cue:'e2',cells:['忘了加 --step','要告訴它這份韌體做到第幾步']},
 {cue:'e3',cells:['規格表和程式一起改','改規格要有來源，寫進 source 欄']},
 {cue:'e4',cells:['全部符合，就以為會動','焊接、極性、方向要在實機上看']}]},
q1:{t:'quiz',n:1,of:3,first:'f',q:'為什麼不直接檢查\n原始碼裡寫的腳位？',a:[['a1','那只能證明「寫了什麼」','被別處蓋掉、檔案沒編到、共用程式多動一支腳，都看不出來']]},
q2:{t:'quiz',n:2,of:3,q:'規格表為什麼要寫\n「第幾步才會用到」？',a:[['a1','下一章的韌體只該碰 USB 和燈',''],['a2','動到馬達腳，設得完全正確也要算錯','']]},
q3:{t:'quiz',n:3,of:3,q:'工具追不到某支腳的設定，\n為什麼不略過就好？',a:[['a1','略過等於說「沒問題」',''],['a2','列出是哪個函式，人看過才放進已知清單','']]}
};
