const D5='docs/step05.html',AP='boards/aeroeggtech/h743-air-pro/';
const SPEC={
why:{t:'table',title:'寫錯了，編譯器說什麼',y:250,ty:168,rh:150,cols:[[160,'寫錯什麼'],[860,'編譯'],[1080,'開機後']],rows:[
 {cue:'r1',cells:['方向編號','通過','看起來正常，起飛才出事'],colors:[undefined,C.ok,C.bad]},
 {cue:'r2',cells:['腳本裡的匯流排編號','通過','那顆感測器不見了'],colors:[undefined,C.ok]},
 {cue:'r3',cells:['忘了把驅動編進去','通過','印一行找不到指令，繼續開機'],colors:[undefined,C.ok]},
 {cue:'r4',cells:['參數名稱拼錯','通過','印一行警告，用預設值'],colors:[undefined,C.ok]}]},
words:{t:'table',title:'先認識五個詞',y:210,rh:138,cols:[[160],[600]],rows:[
 {cue:'w1',cells:['IMU','陀螺儀 + 加速度計：轉動的速度、受力的方向。板上有兩顆']},
 {cue:'w2',cells:['roll、pitch、yaw','繞前後軸、左右軸、上下軸的轉動']},
 {cue:'w3',cells:['氣壓計','量氣壓，換算成高度。板上是 SPA06-003']},
 {cue:'w4',cells:['ADC（類比轉數位）','把電壓變成數字的電路。每支類比腳對應一個通道編號']},
 {cue:'w5',cells:['開機腳本','韌體裡附的文字檔，開機時逐行執行']}]},
run:{t:'listing',title:'換算',src:D5,fs:30,lh:100,w:1130,lines:['$ python3 scripts/rotation.py icm45686 YAW_90','-R 10  （ROTATION_ROLL_180_YAW_90）','$ python3 scripts/rotation.py icm45686 ROLL_180_YAW_90','-R 2  （ROTATION_YAW_90）'],marks:[{cue:'l1',r:[[1,'YAW_90'],[2,2]],n:'YAW_90 → 10',d:'Air Pro 兩顆都是'},{cue:'l2',r:[[3,'ROLL_180_YAW_90'],[4,4]],n:'反過來才是 2'}]},
rotcode:{t:'listing',kind:'code',title:'scripts/rotation.py　52–60 行（節錄）',src:'scripts/rotation.py@bba7850',fs:24,lh:78,w:1180,lines:['def to_px4(ap_name, driver, px4_dir):','    if driver not in FLIPPED:',"        raise ValueError(f'{driver} 的驅動沒有查過座標軸，不能換算')","    want = matmul(matrix(ap_name), matrix('ROLL_180'))",'    for n, name in sorted(px4_table(px4_dir).items()):',"        if '68' not in name and same(matrix(name), want):",'            return n'],marks:[{cue:'l1',r:[[4,"matmul(matrix(ap_name), matrix('ROLL_180'))"]],n:'乘上 180 度的翻轉'},{cue:'l2',r:[[5,7]],n:'找出是哪個編號'},{cue:'l3',r:[[2,3]],n:'沒查過就拒絕'},{cue:'l4',n:'例外：MPU6000',d:'驅動處理座標的方式不同'}]},
cases:{t:'listing',kind:'code',title:'tests/rotation_cases.csv（節錄）',src:'tests/rotation_cases.csv',fs:26,lh:72,w:1130,lines:['px4_board,sensor,bus,ap_rotation,ap_source','cubepilot/cubeorangeplus,icm45686,1,ROLL_180_YAW_135,CubeOrangePlus','px4/fmu-v6x,icm45686,1,YAW_90,Pixhawk6X（HOLYBRO_6X_REV8）','micoair/h743-v2,bmi270,3,ROLL_180,MicoAir743v2','holybro/kakuteh7v2,bmi270,,ROLL_180,KakuteH7v2','holybro/kakuteh7,icm42688p,,ROLL_180_YAW_270,KakuteH7','matek/h743,icm42688p,1,YAW_180,MatekH743','matek/h743,icm42605,4,YAW_270,MatekH743'],marks:[{cue:'a',r:[[1,1]],n:'九組 → 十組'},{cue:'l1',r:[[3,'px4/fmu-v6x,icm45686'],[4,'micoair/h743-v2,bmi270']],n:'和 Air Pro 同樣的 IMU'},{cue:'b',r:[[3,'YAW_90']],n:'題目 YAW_90，答案 10',d:'和我們完全相同'},{cue:'c',n:'十題全部答對',d:'答案從 PX4 原始碼讀'}]},
red:{t:'listing',title:'拿第 3 章的最小韌體，要求第 5 步的功能（節錄）',src:D5,fs:23,lh:66,w:1150,lines:['$ python3 scripts/check_startup.py 第3步的韌體.elf --step 5; echo 結束碼 $?','不符  board_adc: 應為「start」，韌體是「沒有執行」','不符  icm45686: 應為「-s -b 1 -R 10 start」，韌體是「沒有執行」','不符  bmi270: 應為「-s -b 4 -R 10 start」，韌體是「沒有執行」','不符  spa06: 應為「-I -b 2 -a 0x76 start」，韌體是「沒有執行」','不符  BAT1_V_DIV: 應設成 11.0，腳本裡沒有','不符  BAT1_V_DIV: 韌體裡沒有這個參數，設了也沒有用','結果: 14 項不符','結束碼 1'],marks:[{cue:'l1',r:[[2,5]],n:'四個驅動都沒執行'},{cue:'l2',r:[[6,7]],n:'參數沒設，也不存在'},{cue:'l3',r:[[8,9]],n:'14 項不符',d:'先看到紅的'}]},
green:{t:'listing',title:'scripts/verify.sh 5（節錄）',src:D5,fs:23,lh:62,w:1130,lines:['$ scripts/verify.sh 5','[21:09:13] 核對韌體的腳位','規格要求 19 支腳，韌體動到 19 支，DMA 通道 0+4','結果: 全部符合','[21:09:14] 核對韌體的開機腳本','規格要求 10 項，腳本 2 個','結果: 全部符合','[21:09:14] 核對大小與位址','韌體         0x08020000 到 0x080d7313    750,356 bytes，用掉 40.9%','[21:09:15] 第 5 步的檢查全部通過'],marks:[{cue:'a',r:[[1,1]],n:'編譯 + 所有檢查'},{cue:'l1',r:[[2,4]],n:'19 支腳，全部符合'},{cue:'l2',r:[[5,7]],n:'開機腳本 10 項'},{cue:'l3',r:[[8,9]],n:'用掉 40.9%'}]},
spec5:{t:'listing',kind:'code',title:'docs/startup.csv（節錄）',src:'docs/startup.csv@bba7850',fs:25,lh:74,w:1130,lines:['step,script,name,expect,source,note','5,sensors,board_adc,start,PX4,電池電壓電流由它讀','5,sensors,icm45686,spi=1 ap=YAW_90,PR35612,IMU1','5,sensors,bmi270,spi=4 ap=YAW_90,PR35612,IMU2','5,sensors,spa06,i2c=2:0x76,PR35612+Air,氣壓計','5,defaults,BAT1_V_DIV,11.0,PR35612,分壓比；要用電表校正','5,defaults,BAT2_SOURCE,0,PX4,第二組電池預設是停用的','5,defaults,BAT2_A_PER_V,40.0,推論,'],marks:[{cue:'a',r:[[1,1]],n:'第幾步、哪個腳本、該是什麼'},{cue:'l1',r:[[3,'ap=YAW_90'],[4,'ap=YAW_90']],n:'只寫原文',d:'編號由程式換算'},{cue:'l1b',n:'不手抄，就不會抄錯'},{cue:'l2',r:[[8,'推論']],n:'沒有資料就寫推論'}]},
script:{t:'listing',title:'從韌體裡解出來的 rc.board_sensors',src:D5,fs:32,lh:110,w:1000,lines:['board_adc start','icm45686 -s -b 1 -R 10 start','bmi270 -s -b 4 -R 10 start','spa06 -I -b 2 -a 0x76 start'],marks:[{cue:'b',r:[[1,4]],n:'電池、兩顆 IMU、氣壓計'},{cue:'l1',r:[[2,'-s -b 1 -R 10']],n:'-s -b 1 -R 10',d:'內部 SPI、第 1 條、方向 10'},{cue:'l2',r:[[4,'-I -b 2 -a 0x76']],n:'-I -b 2 -a 0x76',d:'內部 I2C、第 2 條、位址'}]},
spi:{t:'listing',kind:'code',title:AP+'src/spi.cpp　46–53 行',src:AP+'src/spi.cpp@bba7850',fs:24,lh:74,w:1180,lines:['constexpr px4_spi_bus_t px4_spi_buses[SPI_BUS_MAX_BUS_ITEMS] = {','	initSPIBus(SPI::Bus::SPI1, {','		initSPIDevice(DRV_IMU_DEVTYPE_ICM45686, SPI::CS{GPIO::PortA, GPIO::Pin4}),','	}),','	initSPIBus(SPI::Bus::SPI4, {','		initSPIDevice(DRV_IMU_DEVTYPE_BMI270, SPI::CS{GPIO::PortE, GPIO::Pin11}),','	}),','};'],marks:[{cue:'l1',r:[[2,3]],n:'第 1 條：PA4'},{cue:'l2',r:[[5,6]],n:'第 4 條：PE11'},{cue:'c',n:'對不上：找不到裝置'}]},
adc:{t:'listing',kind:'code',title:AP+'src/board_config.h　79–88 行（節錄）',src:AP+'src/board_config.h@bba7850',fs:24,lh:84,w:1130,lines:['	/* PC0 */  GPIO_ADC123_INP10, \\','	/* PC1 */  GPIO_ADC123_INP11, \\','	/* PC4 */  GPIO_ADC12_INP4,   \\','	/* PB0 */  GPIO_ADC12_INP9','#define ADC_BATTERY1_VOLTAGE_CHANNEL   10  /* PC0 */','#define ADC_BATTERY1_CURRENT_CHANNEL   11  /* PC1 */','#define ADC_BATTERY2_VOLTAGE_CHANNEL   4   /* PC4 */','#define ADC_BATTERY2_CURRENT_CHANNEL   9   /* PB0。'],marks:[{cue:'a',r:[[1,4]],n:'四支類比腳'},{cue:'l1',r:[[5,8]],n:'通道由晶片決定'},{cue:'l2',r:[[4,'INP9'],[8,'9   /* PB0']],n:'PB0 是 9，不是 34'},{cue:'c',n:'工具會自己查'}]},
trust:{t:'table',title:'電池的數字，可以信幾分',y:250,ty:168,rh:180,cols:[[160,'數字'],[760,'來源'],[1280,'可信程度']],rows:[
 {cue:'r1',cells:['電壓分壓 11 倍','ArduPilot 的定義','要用電表校正']},
 {cue:'r2',cells:['第一組電流 40 A/V','ArduPilot 的定義','要用電流表校正']},
 {cue:'r3',cells:['第二組電流 40 A/V','沒有資料，填一樣的','猜的'],colors:[undefined,undefined,C.bad]}]},
errs:{t:'table',title:'常見錯誤',y:250,ty:168,rh:158,cols:[[160,'症狀'],[960,'正解']],rows:[
 {cue:'e1',cells:['照抄 ArduPilot 的方向名稱','用 rotation.py 換算，上板再用手轉']},
 {cue:'e2',cells:['改了腳本，忘了改 default.px4board','check_startup.py 會說沒編進去']},
 {cue:'e3',cells:['用 param set 寫預設值','一律用 param set-default']},
 {cue:'e4',cells:['implicit declaration of px4_gpio_init','引入 gpio.h 和 px4_macros.h']}]},
q1:{t:'quiz',n:1,of:3,first:'f',q:'把 -R 10 改成 -R 2，\n會發生什麼事？',a:[['a1','編譯不會有任何抱怨',''],['a2','check_startup.py：應為 -R 10，韌體是 -R 2','']]},
q2:{t:'quiz',n:2,of:3,q:'為什麼考題，\n要挑兩邊都支援的板子？',a:[['a1','因為答案不是我們給的',''],['a2','自己的答案驗自己的規則，等於沒驗','']]},
q3:{t:'quiz',n:3,of:3,q:'兩顆 IMU 的方向一樣，\n可以只驗一顆嗎？',a:[['a1','不行：不同廠商的晶片，不同的驅動','要各自看過驅動怎麼處理座標，考題裡也各有一塊板子']]}
};
