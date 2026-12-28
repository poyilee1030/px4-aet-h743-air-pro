const D6='docs/step06.html',AP='boards/aeroeggtech/h743-air-pro/';
const SPEC={
words:{t:'table',title:'先認識四個詞',y:210,rh:170,cols:[[160],[600]],rows:[
 {cue:'w1',cells:['電調（ESC）','接在飛控和馬達中間，照飛控的訊號供電給馬達']},
 {cue:'w2',cells:['PWM、DShot','告訴電調「油門多大」的兩種訊號']},
 {cue:'w3',cells:['計時器、通道','產生精準脈衝的電路。一個通道接一支腳']},
 {cue:'w4',cells:['解鎖（arm）','允許馬達轉動的狀態。解鎖之前必須安靜']}]},
fig:{t:'fig',fig:'f1',h:720,views:[{cue:'a',box:[0,0,900,330]},{cue:'g1',box:[0,0,900,330],hl:[[12,38,506,74]]},{cue:'g2',box:[0,0,900,330],hl:[[12,113,506,74]]},{cue:'g3',box:[0,0,900,330],hl:[[12,188,862,74]]},{cue:'e',box:[0,0,900,330],hl:[[310,280,280,30]]}]},
code:{t:'listing',kind:'code',title:AP+'src/timer_config.cpp　45–62 行（節錄，通道表每行只留後半）',src:AP+'src/timer_config.cpp@3a983e2',fs:26,lh:60,w:1270,lines:['constexpr io_timers_t io_timers[MAX_IO_TIMERS] = {','	initIOTimer(Timer::Timer8, DMA{DMA::Index1}),','	initIOTimer(Timer::Timer4, DMA{DMA::Index1}),','	initIOTimer(Timer::Timer5, DMA{DMA::Index1}),','};','constexpr timer_io_channels_t timer_io_channels[MAX_TIMER_IO_CHANNELS] = {','{Timer::Timer8, Timer::Channel1}, {GPIO::PortC, GPIO::Pin6}),','{Timer::Timer8, Timer::Channel2}, {GPIO::PortC, GPIO::Pin7}),','{Timer::Timer8, Timer::Channel3}, {GPIO::PortC, GPIO::Pin8}),','{Timer::Timer4, Timer::Channel1}, {GPIO::PortD, GPIO::Pin12}),','{Timer::Timer4, Timer::Channel2}, {GPIO::PortD, GPIO::Pin13}),'],marks:[{cue:'l1',r:[[1,4]],n:'計時器表：3 個'},{cue:'l2',r:[[6,11]],n:'通道表：10 個'},{cue:'l3',r:[[7,11]],n:'第幾行 = 第幾路',d:'M1、M2、M3、M4…'},{cue:'l4',n:'抄錯，編譯器不會說'}]},
result:{t:'listing',title:'scripts/verify.sh 6（節錄）',src:D6,fs:24,lh:74,w:1190,lines:['$ scripts/verify.sh 6','[21:10:09] 核對韌體的腳位','規格要求 30 支腳，韌體動到 30 支，DMA 通道 6+4','計時器: TIM2 蜂鳴器、TIM3 HRT、TIM4 輸出、TIM5 輸出、TIM8 輸出','結果: 全部符合','[21:10:11] 核對韌體的開機腳本','規格要求 10 項，腳本 2 個','結果: 全部符合','[21:10:11] 第 6 步的檢查全部通過'],marks:[{cue:'l1',r:[[3,3],[5,5]],n:'30 支，全部符合'},{cue:'l2',r:[[4,4]],n:'每個計時器給了誰'},{cue:'l3',n:'沒有人在搶'}]},
resetcode:{t:'listing',kind:'code',title:AP+'src/init.c　76–90 行（節錄）',src:AP+'src/init.c@3a983e2',fs:26,lh:58,w:1130,lines:['__EXPORT void board_on_reset(int status)','{','	for (int i = 0; i < DIRECT_PWM_OUTPUT_CHANNELS; ++i) {','		px4_arch_configgpio(io_timer_channel_get_gpio_output(i));','	}','	if (status >= 0) {','		up_mdelay(100);','	}','}','__EXPORT void stm32_boardinitialize(void)','{','	board_on_reset(-1);'],marks:[{cue:'l1',r:[[3,5]],n:'一路一路拉低'},{cue:'l2',r:[[10,12]],n:'開機的第一個呼叫'},{cue:'l3',r:[[6,7]],n:'重開機：多等 100 毫秒'},{cue:'l4',n:'讓電調看到訊號停了'}]},
timers:{t:'table',title:'計時器怎麼分',y:250,ty:168,rh:158,cols:[[160,'計時器'],[560,'給誰'],[960,'為什麼是它']],rows:[
 {cue:'r1',cells:['TIM8、TIM4、TIM5','十路輸出','和 ArduPilot 的分法相同']},
 {cue:'r2',cells:['TIM2','蜂鳴器','PA15 只接得到 TIM2']},
 {cue:'r3',cells:['TIM3','PX4 的微秒計時','這塊板子沒有用到它的腳']},
 {cue:'r4',cells:['TIM6','留給 CAN','PX4 預設用 TIM5，會撞到輸出'],colors:[undefined,undefined,C.bad]}]},
cfg:{t:'listing',kind:'code',title:AP+'src/board_config.h　72–79 行（節錄）',src:AP+'src/board_config.h@3a983e2',fs:25,lh:96,w:1130,lines:['#define DIRECT_PWM_OUTPUT_CHANNELS  10','#define BOARD_NUM_IO_TIMERS         3','#define BOARD_HAS_ON_RESET          1','#define TONE_ALARM_TIMER       2','#define TONE_ALARM_CHANNEL     1','#define GPIO_TONE_ALARM_IDLE   /* PA15 */'],marks:[{cue:'l1',r:[[1,2]],n:'10 路、3 個計時器'},{cue:'l2',r:[[2,'BOARD_NUM_IO_TIMERS         3']],n:'不寫就編不過',d:'PX4 預設只留 2 個位置'},{cue:'l3',r:[[3,3]],n:'重開機前先拉低'},{cue:'l4',r:[[4,6]],n:'蜂鳴器',d:'不響時是低電位'}]},
red:{t:'listing',title:'拿 Step 5 的韌體，要求第 6 步的功能（節錄）',src:D6,fs:22,lh:66,w:1190,lines:['$ python3 scripts/check_pins.py 第5步的韌體.elf --step 6; echo 結束碼 $?','不符  PC6 輸出 1: 應為 AF3 TIM8_CH1，韌體是 沒有設定','不符  PC7 輸出 2: 應為 AF3 TIM8_CH2，韌體是 沒有設定','不符  PC8 輸出 3: 應為 AF3 TIM8_CH3，韌體是 沒有設定','不符  開機時沒有先把輸出拉低：stm32_boardinitialize 的第一個呼叫不是 board_on_reset','不符  重開機之前沒有把輸出拉低：board_reset 沒有呼叫 board_on_reset','不符  board_on_reset 確定會拉低的是 0 路，規格有 10 路','結果: 25 項不符','結束碼 1'],marks:[{cue:'l1',r:[[2,4]],n:'十路都沒設定'},{cue:'l2',r:[[5,6]],n:'沒有先拉低'},{cue:'l3',r:[[7,7]],n:'0 路，要 10 路'},{cue:'l4',r:[[8,8]],n:'25 項不符'}]},
newchk:{t:'table',title:'怎麼查',y:250,ty:168,rh:158,cols:[[160,'要查的事'],[840,'怎麼查']],rows:[
 {cue:'r1',cells:['開機第一件事是拉低','反組譯開機函式，看第一個呼叫']},
 {cue:'r2',cells:['重開機之前也拉低','重開機函式裡必須呼叫它']},
 {cue:'r3',cells:['十路都拉低','讀出迴圈跑到第幾路，要等於規格']},
 {cue:'r4',cells:['蜂鳴器','開對通道；交回一般輸出時只准低']}]},
errs:{t:'table',title:'常見錯誤',y:250,ty:168,rh:158,cols:[[160,'症狀'],[960,'正解']],rows:[
 {cue:'e1',cells:["too many initializers for …[2]",'定義 BOARD_NUM_IO_TIMERS']},
 {cue:'e2',cells:['M1–M3 用 DShot，M4 用 PWM','四軸的兩組設成相同協定']},
 {cue:'e3',cells:['同一組想要兩種協定','做不到，舵機接到另一組']},
 {cue:'e4',cells:['只試一次就裝槳','拆槳，一路一路試（Step 11）'],colors:[undefined,C.bad]}]},
q1:{t:'quiz',n:1,of:3,first:'f',q:'為什麼 M4 和 M1\n不在同一組？',a:[['a1','板子的線路決定的','M4 是 PD12，接到 TIM4；M1 是 PC6，接到 TIM8']]},
q2:{t:'quiz',n:2,of:3,q:'把通道表的第一行和第二行對調，\n會發生什麼事？',a:[['a1','編譯會過，核對工具會說話','輸出 1 應為 PC6，韌體是 PC7'],['a2','沒有核對就裝機：馬達 1 和 2 互換','']]},
q3:{t:'quiz',n:3,of:3,q:'為什麼開機的「第一件事」\n這麼重要？',a:[['a1','前面每多做一件事','輸出腳就多一段時間沒有人管']]}
};
