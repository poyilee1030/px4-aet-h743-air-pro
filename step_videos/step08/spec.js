const D8='docs/step08.html',AP='boards/aeroeggtech/h743-air-pro/';
const SPEC={
words:{t:'table',title:'先認識五個詞',y:210,rh:138,cols:[[160],[560]],rows:[
 {cue:'w1',cells:['序列埠（UART）','一條送、一條收的通訊線']},
 {cue:'w2',cells:['ELRS、CRSF','ELRS 是遙控系統，它的接收機用 CRSF 協定和飛控講話']},
 {cue:'w3',cells:['MAVLink','飛控和 QGroundControl 之間的協定']},
 {cue:'w4',cells:['CAN','兩條線、可以串很多設備的匯流排']},
 {cue:'w5',cells:['OSD','把高度、電壓這些字疊在影像上']}]},
table:{t:'table',title:'五個插座的四個名字',y:250,ty:168,rh:128,cols:[[160,'外殼標示'],[400,'晶片'],[620,'NuttX'],[900,'PX4'],[1090,'預設在做什麼']],rows:[
 {cue:'r1',cells:['數傳','USART1','/dev/ttyS0','TEL1','MAVLink，57600']},
 {cue:'r2',cells:['GPS','USART2','/dev/ttyS1','GPS1','自動偵測 GPS']},
 {cue:'r2',cells:['遙控','USART3','/dev/ttyS2','RC','ELRS（CRSF），會回傳遙測']},
 {cue:'r3',cells:['調參','UART4','/dev/ttyS3','TEL2','沒有啟用'],colors:[undefined,undefined,undefined,undefined,C.mut]},
 {cue:'r4',cells:['圖傳','UART5','/dev/ttyS4','TEL3','MSP 協定，送字幕資料']}]},
cfg:{t:'listing',kind:'code',title:AP+'default.px4board　3–9 行',src:AP+'default.px4board@56ed7d5',fs:27,lh:92,w:1130,lines:['CONFIG_BOARD_SERIAL_GPS1="/dev/ttyS1"','CONFIG_BOARD_SERIAL_TEL1="/dev/ttyS0"','CONFIG_BOARD_SERIAL_TEL2="/dev/ttyS3"','CONFIG_BOARD_SERIAL_TEL3="/dev/ttyS4"','CONFIG_BOARD_SERIAL_RC="/dev/ttyS2"','CONFIG_BOARD_UAVCAN_INTERFACES=1','CONFIG_BOARD_UAVCAN_TIMER_OVERRIDE=6'],marks:[{cue:'l1',r:[[1,5]],n:'PX4 的名字 = NuttX 的編號'},{cue:'l2',r:[[5,'RC="/dev/ttyS2"']],n:'RC 接 ttyS2'},{cue:'l3',n:'從韌體讀順序來比對'}]},
canred:{t:'listing',title:'第一次編譯成功的韌體',src:D8,fs:23,lh:92,w:1210,lines:['$ python3 scripts/check_pins.py 第一次編譯的韌體.elf --step 8; echo 結束碼 $?','不符  PD0 CAN: 應為 AF9 CAN1_RX，韌體是 沒有設定','不符  PD1 CAN: 應為 AF9 CAN1_TX，韌體是 沒有設定','不符  PC5: PX4_GPIO_INIT_LIST 設成 類比，規格是 類比 RSSI，','規格要求 54 支腳，韌體動到 53 支，DMA 通道 6+4','結果: 3 項不符','結束碼 1'],marks:[{cue:'l1',r:[[2,3]],n:'CAN 的腳沒有設定'},{cue:'l2',n:'不會動，也不會報錯'},{cue:'l3',r:[[4,4]],n:'類比 RSSI：拿掉'}]},
cancode:{t:'listing',kind:'code',title:AP+'src/board_config.h　127–134 行',src:AP+'src/board_config.h@56ed7d5',fs:28,lh:84,w:1080,lines:['#define PX4_GPIO_INIT_LIST { \\','		PX4_ADC_GPIO, \\','		GPIO_TONE_ALARM_IDLE, \\','		GPIO_CAN1_RX, \\','		GPIO_CAN1_TX, \\','		GPIO_CAN1_SILENT, \\','		GPIO_CAMERA_SWITCH, \\','	}'],marks:[{cue:'a',r:[[1,1]],n:'開機最早就設定'},{cue:'l1',r:[[4,5]],n:'補上這兩行'},{cue:'l2',r:[[6,6]],n:'靜音腳拉低',d:'才會真的傳送'}]},
green:{t:'listing',title:'scripts/verify.sh 8（節錄）',src:D8,fs:22,lh:76,w:1190,lines:['$ scripts/verify.sh 8','[21:15:07] 核對韌體的腳位','規格要求 54 支腳，韌體動到 54 支，DMA 通道 6+4','計時器: TIM2 蜂鳴器、TIM3 HRT、TIM4 輸出、TIM5 輸出、TIM6 CAN、TIM8 輸出','儲存時脈: 上限 10 MHz，實際 6 MHz','結果: 全部符合','[21:15:10] 核對大小與位址','韌體         0x08020000 到 0x0819a29b  1,548,956 bytes，用掉 84.4%','[21:15:10] 第 8 步的檢查全部通過'],marks:[{cue:'l1',r:[[3,3],[6,6]],n:'54 支，全部符合'},{cue:'l2',r:[[4,'TIM5 輸出、TIM6 CAN']],n:'CAN 用 TIM6',d:'沒有撞到 TIM5'},{cue:'l3',r:[[8,8]],n:'用掉 84.4%'}]},
defaults:{t:'listing',kind:'code',title:AP+'init/rc.board_defaults　22–31 行（節錄）',src:AP+'init/rc.board_defaults@56ed7d5',fs:25,lh:84,w:1130,lines:['# 遙控：ELRS 用 CRSF 協定，接在 RC 這個序列埠（代號 300）','param set-default RC_CRSF_PRT_CFG 300','param set-default RC_CRSF_TEL_EN 1','','# 類比字幕預設 NTSC。','param set-default OSD_ATXXXX_CFG 1','# 數位圖傳（UART5，外殼標示的圖傳插座）','param set-default MSP_OSD_CONFIG 103'],marks:[{cue:'l1',r:[[1,2]],n:'CRSF，接在 RC（300）'},{cue:'l2',r:[[3,3]],n:'資料傳回遙控器'},{cue:'l3',r:[[5,6]],n:'類比字幕：NTSC'},{cue:'l4',r:[[7,8]],n:'圖傳：送字幕資料'},{cue:'c',n:'都可以自己改'}]},
change:{t:'table',title:'你的情況不一樣，就改這些',y:250,ty:168,rh:158,cols:[[160,'你的情況'],[760,'要改什麼']],rows:[
 {cue:'r1',cells:['換成 SBUS 接收機','RC_CRSF_PRT_CFG 改成 0，RC_SBUS_PRT_CFG 改成 300']},
 {cue:'r2',cells:['類比攝影機 PAL／不用','OSD_ATXXXX_CFG 改成 2／0']},
 {cue:'r3',cells:['接了 CAN 設備','UAVCAN_ENABLE 改成 2（感測器）或 3（加電調）']},
 {cue:'r4',cells:['切到相機 2','主控台：gpio write D11 1']}]},
uart:{t:'listing',kind:'code',title:AP+'nuttx-config/nsh/defconfig　228–236 行',src:AP+'nuttx-config/nsh/defconfig@56ed7d5',fs:27,lh:74,w:1080,lines:['CONFIG_UART4_BAUD=57600','CONFIG_UART4_RXBUFSIZE=600','CONFIG_UART4_TXBUFSIZE=1500','CONFIG_UART5_BAUD=57600','CONFIG_UART5_RXBUFSIZE=600','CONFIG_UART5_TXBUFSIZE=1500','CONFIG_USART1_BAUD=57600','CONFIG_USART1_RXBUFSIZE=1200','CONFIG_USART1_TXBUFSIZE=1500'],marks:[{cue:'a',r:[[1,3]],n:'速率、收、送'},{cue:'l1',r:[[8,8]],n:'數傳：1200',d:'這兩個是 600，照參考板設'}]},
errs:{t:'table',title:'其他常見錯誤',y:250,ty:168,rh:190,cols:[[160,'症狀'],[960,'正解']],rows:[
 {cue:'e1',cells:['接收機 SBUS，飛控 CRSF','兩邊都用 CRSF']},
 {cue:'e2',cells:['CAN 和輸出搶同一個計時器','TIMER_OVERRIDE=6']},
 {cue:'e3',cells:['改了參數沒有重開機','改完重開機']}]},
q1:{t:'quiz',n:1,of:3,first:'f',q:'把「調參」那個序列埠關掉，\n遙控會受影響嗎？',a:[['a1','不會，遙控（ttyS2）排在它前面',''],['a2','圖傳會從 ttyS4 變成 ttyS3，設定要跟著改','']]},
q2:{t:'quiz',n:2,of:3,q:'類比 RSSI，\n這台用得到嗎？',a:[['a1','用不到','ELRS 的訊號強度走 CRSF，和搖桿資料在同一條線上']]},
q3:{t:'quiz',n:3,of:3,q:'為什麼不預設\n把 CAN 打開？',a:[['a1','不知道你有沒有 CAN 設備','沒有的時候啟用，只會多花 CPU']]}
};
