const D7='docs/step07.html',AP='boards/aeroeggtech/h743-air-pro/';
const SPEC={
what:{t:'table',title:'晶片不動的話，少了什麼',y:250,ty:168,rh:180,cols:[[160,'什麼東西'],[680,'晶片正常'],[1230,'晶片不動']],rows:[
 {cue:'r1',cells:['參數（校正值、調參）','晶片內部 flash','不受影響'],colors:[undefined,undefined,C.ok]},
 {cue:'r2',cells:['任務、圍欄','儲存晶片','放記憶體，重開機就消失'],colors:[undefined,undefined,C.cop]},
 {cue:'r3',cells:['飛行紀錄','儲存晶片','不會存'],colors:[undefined,undefined,C.bad]}]},
words:{t:'table',title:'先認識五個詞',y:210,rh:138,cols:[[160],[560]],rows:[
 {cue:'w1',cells:['SD NAND','焊在板子上的晶片，講的是 SD 卡的語言']},
 {cue:'w2',cells:['SPI 模式','SD 卡的另一種接法：慢，但線少。這塊板子用這種']},
 {cue:'w3',cells:['掛載（mount）','接到某個資料夾才能存取。PX4 掛在 /fs/microsd']},
 {cue:'w4',cells:['ULog','PX4 的飛行紀錄檔，副檔名 .ulg']},
 {cue:'w5',cells:['任務資料','航點、電子圍欄。管它的程式叫 dataman']}]},
bootfig:{t:'fig',fig:'f1',h:700,views:[{cue:'a',box:[0,10,900,290],hl:[[14,24,442,92]]},{cue:'b',box:[0,10,900,290],hl:[[644,24,242,92]]},{cue:'c',box:[0,10,900,290],hl:[[254,194,202,92]]},{cue:'d',box:[0,10,900,290],hl:[[644,194,242,92]]},{cue:'e',box:[0,10,900,290],hl:[[644,24,242,262]]}]},
initcode:{t:'listing',kind:'code',title:AP+'src/init.c　141–146 行（節錄）',src:AP+'src/init.c@819f932',fs:23,lh:84,w:1210,lines:['	struct spi_dev_s *spi = stm32_spibus_initialize(CONFIG_NSH_MMCSDSPIPORTNO);','','	if (spi == NULL ||','mmcsd_spislotinitialize(CONFIG_NSH_MMCSDMINOR, CONFIG_NSH_MMCSDSLOTNO, spi) != OK) {','		syslog(LOG_ERR, "[boot] FAILED to set up storage on SPI%d\\n",','		led_on(LED_RED);','	}'],marks:[{cue:'l1',r:[[1,1],[4,4]],n:'打開 SPI3，登記成 SD 卡'},{cue:'l2',r:[[5,6]],n:'失敗：亮紅燈，不停'},{cue:'c',n:'晶片沒回應，也回傳 OK'},{cue:'d',n:'掛載時才會發現'}]},
run:{t:'listing',title:'三個版本，從韌體裡讀出來的時脈',src:D7,fs:24,lh:76,w:1190,lines:["$ scripts/verify.sh 7 | grep -E '儲存時脈|全部通過'",'儲存時脈: 上限 10 MHz，實際 6 MHz','[21:12:59] 第 7 步的檢查全部通過',"$ SD_CLOCK_HZ=5000000 scripts/verify.sh 7 | grep -E '儲存時脈|全部通過'",'儲存時脈: 上限 5 MHz，實際 3 MHz','[21:12:03] 第 7 步的檢查全部通過',"$ SD_CLOCK_HZ=2500000 scripts/verify.sh 7 | grep -E '儲存時脈|全部通過'",'儲存時脈: 上限 2.5 MHz，實際 1.5 MHz','[21:11:07] 第 7 步的檢查全部通過'],marks:[{cue:'l1',r:[[2,2]],n:'設 10，實際 6'},{cue:'l2',r:[[5,5],[8,8]],n:'設 5 → 3，設 2.5 → 1.5'},{cue:'q',n:'為什麼都不一樣？'}]},
rccode:{t:'listing',kind:'code',title:AP+'init/rc.board_defaults　6–11 行',src:AP+'init/rc.board_defaults@819f932',fs:25,lh:100,w:1130,lines:['# 任務和圍欄資料平常放在板上的儲存晶片。晶片沒有掛載成功時，改放記憶體','# STORAGE_AVAILABLE 是 rcS 掛載完之後設的。','if [ $STORAGE_AVAILABLE = no ]','then','	param set-default SYS_DM_BACKEND 1','fi'],marks:[{cue:'l1',r:[[2,2],[3,'$STORAGE_AVAILABLE']],n:'掛載完才知道'},{cue:'l2',r:[[3,6]],n:'失敗才改放記憶體'},{cue:'c',n:'不改的話',d:'任務程式啟動失敗\n航點也傳不上去'}]},
errs:{t:'table',title:'常見錯誤',y:250,ty:168,rh:158,cols:[[160,'症狀'],[960,'正解']],rows:[
 {cue:'e1',cells:['以為設 10 MHz 就是 10 MHz','看檢查結果的「實際」']},
 {cue:'e2',cells:['一掛不上就格式化','先試比較慢的版本'],colors:[undefined,C.bad]},
 {cue:'e3',cells:['改完 defconfig 沒有重新編譯','用 verify.sh，它會核對上限']},
 {cue:'e4',cells:['正在跑 build.sh 時改它','等跑完再改']}]},
q1:{t:'quiz',n:1,of:3,first:'f',q:'儲存晶片壞了，\n已經校正好的羅盤會不見嗎？',a:[['a1','不會，參數不在那裡','存在 MCU 內部 flash 的最後 128 KB']]},
q2:{t:'quiz',n:2,of:3,q:'上限設成 12 MHz，\n實際會是多少？',a:[['a1','96 ÷ 8 = 12，剛好可以用','比設 10 的版本（實際 6）快一倍']]},
q3:{t:'quiz',n:3,of:3,q:'為什麼任務資料\n不乾脆一直放記憶體？',a:[['a1','重開機後任務會消失','有儲存的時候，留著比較好']]}
};
