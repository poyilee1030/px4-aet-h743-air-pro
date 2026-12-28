const D3='docs/step03.html', AP='boards/aeroeggtech/h743-air-pro/';
const SPEC={
words:{t:'table',title:'先認識五個詞',y:210,rh:138,cols:[[160],[600]],rows:[
 {cue:'w1',cells:['DFU','晶片原廠燒死在晶片裡的燒錄模式，按住 BOOT 上電就會進去']},
 {cue:'w2',cells:['.hex','每一行都帶著位址的燒錄檔']},
 {cue:'w3',cells:['flash 區塊（sector）','一次只能擦掉一整塊。16 塊，每塊 128 KB，編號 0 到 15']},
 {cue:'w4',cells:['VID、PID','USB 裝置報給電腦的廠商編號、產品編號']},
 {cue:'w5',cells:['參數','PX4 的設定值，關機後要記得']}]},
diag:{t:'table',title:'最小韌體：看到什麼，能推論什麼',y:250,ty:168,rh:128,cols:[[160,'看到什麼'],[960,'能推論什麼']],rows:[
 {cue:'r1',cells:['完全沒有燈','bootloader 沒跑，或燈的極性猜反了']},
 {cue:'r2',cells:['綠燈一直閃，藍燈不閃','bootloader 正常，韌體沒跑起來']},
 {cue:'r3',cells:['綠燈閃、藍燈快閃，看不到序列埠','韌體在跑，問題在 USB']},
 {cue:'r4',cells:['紅燈亮著','參數區或當機紀錄出錯，細節在 dmesg']},
 {cue:'r5',cells:['都正常，但參數重開就忘','問題在 flash 的參數區']}]},
pkg:{t:'listing',title:'scripts/package.sh 3（節錄）',src:D3,fs:22,lh:50,w:1130,lines:['$ scripts/package.sh 3','[20:56:22] 開始 aeroeggtech_h743-air-pro_bootloader','[20:56:39] 完成 aeroeggtech_h743-air-pro_bootloader（17 秒）','[20:56:39] 開始 aeroeggtech_h743-air-pro_default','[20:57:14] 完成 aeroeggtech_h743-air-pro_default（35 秒）','[20:57:14] 核對 bootloader 的腳位','規格要求 4 支腳，韌體動到 4 支，DMA 通道 0+0','結果: 全部符合','[20:57:15] 核對韌體的腳位','規格要求 5 支腳，韌體動到 5 支，DMA 通道 0+0','結果: 全部符合','[20:57:16] 合併成 .hex','bootloader 0x08000000 到 0x08009993     39,316 bytes，用掉 30.0%','韌體         0x08020000 到 0x080cc117    704,792 bytes，用掉 38.4%'],marks:[{cue:'a',r:[[1,1]],n:'做到第 3 步'},{cue:'b',r:[[2,5]],n:'編譯兩個程式'},{cue:'c',r:[[6,6],[9,9]],n:'核對腳位'},{cue:'d',r:[[7,8],[10,11]],n:'4 支、5 支',d:'全部符合'},{cue:'e',r:[[12,14]],n:'合併，附上位址'}]},
pkgcode:{t:'listing',kind:'code',title:'scripts/package.sh　23–36 行（節錄）',src:'scripts/package.sh@e103a5d',fs:23,lh:62,w:1180,lines:['python3 "$REPO_ROOT/scripts/check_pins.py" "$boot.elf" --bootloader','python3 "$REPO_ROOT/scripts/check_pins.py" "$app.elf" --step "$step"','','tmp="$(mktemp -d "$OUT_DIR/.release.XXXXXX")"; trap \'rm -rf -- "$tmp"\' EXIT','python3 "$REPO_ROOT/scripts/make_hex.py" "$boot.bin" "$app.px4" "$tmp/$name.hex"','cp -- "$app.px4" "$tmp/$name.px4"','(cd "$tmp" && sha256sum "$name.hex" "$name.px4" > SHA256SUMS)','chmod 755 "$tmp"; mv -- "$tmp" "$dest"'],marks:[{cue:'l1',r:[[1,2]],n:'先核對'},{cue:'l2',r:[[4,'mktemp -d'],[5,7]],n:'放暫存資料夾'},{cue:'l3',r:[[8,'mv -- "$tmp" "$dest"']],n:'成功才搬過去'},{cue:'l4',r:[[4,'trap \'rm -rf -- "$tmp"\' EXIT']],n:'失敗會自己清掉'}]},
noguard:{t:'listing',title:'拿掉保護的 bootloader',src:D3,fs:22,lh:84,w:1220,lines:['$ python3 scripts/check_pins.py 拿掉保護的bootloader.elf --bootloader; echo 結束碼 $?','不符  PA10: arm_usbinitialize 設成 AF10，規格是 數傳，這個版本不該動它','不符  PA0: bootloader_main 設成 輸入，規格是 輸出 7，這個版本不該動它','規格要求 4 支腳，韌體動到 6 支，DMA 通道 0+0','結果: 2 項不符','結束碼 1'],marks:[{cue:'b',r:[[1,'拿掉保護的bootloader.elf']],n:'故意拿掉保護'},{cue:'l1',r:[[2,2]],n:'PA10：數傳接收'},{cue:'l2',r:[[3,3]],n:'PA0：第 7 路輸出'},{cue:'c',r:[[4,5]],n:'多動 2 支',d:'加回保護就全部符合'}]},
hwcode:{t:'listing',kind:'code',title:AP+'src/hw_config.h　57、60 行',src:AP+'src/hw_config.h@e103a5d',fs:22,lh:150,w:1210,lines:['#define BOARD_USB_VBUS_SENSE_DISABLED  1','#define GPIO_OTGFS_VBUS                (GPIO_INPUT|GPIO_FLOAT|GPIO_PORTA|GPIO_PIN11)'],marks:[{cue:'l1',r:[[1,1]],n:'沒有偵測腳'},{cue:'l1b',n:'誤設 PA0 的程式不編進去'},{cue:'l2',r:[[2,'GPIO_OTGFS_VBUS']],n:'離開時一定會動一支腳'},{cue:'l3',r:[[2,'GPIO_PORTA|GPIO_PIN11']],n:'給它 PA11（USB D-）',d:'本來就要放開'},{cue:'l4',n:'關掉 USB 的 ID 腳',d:'CONFIG_OTG_ID_GPIO_\nDISABLE=y\n寫在兩份 defconfig'}]},
bootfig:{t:'fig',fig:'f1',h:740,views:[{cue:'a',box:[0,20,900,230]},{cue:'b',box:[0,20,900,230],hl:[[14,34,342,176]]},{cue:'c',box:[0,20,900,230],hl:[[384,34,222,108]]},{cue:'d',box:[0,20,900,230],hl:[[634,34,252,108]]},{cue:'e',box:[0,20,900,230],hl:[[634,160,252,50]]},{cue:'f',box:[0,20,900,230],hl:[[14,220,256,24]]}]},
initcode:{t:'listing',kind:'code',title:AP+'src/init.c　95–106 行（節錄）',src:AP+'src/init.c@e103a5d',fs:25,lh:68,w:1130,lines:['	static sector_descriptor_t params_sector_map[] = {','		{15, 128 * 1024, 0x081E0000},','		{0, 0, 0},','	};','','	int result = parameter_flashfs_init(params_sector_map, NULL, 0);','','	if (result != OK) {','		syslog(LOG_ERR, "[boot] FAILED to init params in FLASH %d\\n", result);','		led_on(LED_RED);'],marks:[{cue:'l1',r:[[2,'{15, 128 * 1024, 0x081E0000}']],n:'第 15 塊，128 KB',d:'從 0x081E0000 開始'},{cue:'l2',r:[[8,10]],n:'失敗就亮紅燈'},{cue:'c',n:'ArduPilot 的內容看不懂'},{cue:'d',n:'第一次要整顆清空'}]},
whyhex:{t:'table',title:'兩個檔案，三種做法',y:250,ty:168,rh:180,cols:[[160,'做法'],[620,'這裡的情況']],rows:[
 {cue:'r1',cells:['分兩次燒','要自己填兩個位址，填錯其中一個就開不了機']},
 {cue:'r2',cells:['合併成 .bin','沒有位址，兩段中間的空隙也要補滿']},
 {cue:'r3',cells:['合併成 .hex','每行自帶位址，燒錄軟體不用再問'],colors:[undefined,C.ok]}]},
hexcode:{t:'listing',kind:'code',title:'scripts/make_hex.py　35–40 行',src:'scripts/make_hex.py@e103a5d',fs:23,lh:96,w:1210,lines:["    stack, entry = struct.unpack_from('<II', data)",'    if not any(a < stack <= b for a, b in RAM):',"        bad.append(f'{name} 的堆疊 {stack:#010x} 不在 RAM 裡')",'    if not (entry & 1 and lo <= entry < min(hi, lo + len(data))):',"        bad.append(f'{name} 的進入點 {entry:#010x} 不在自己的範圍內，可能燒到錯的位址')"],marks:[{cue:'l1',r:[[1,1]],n:'前兩個數字'},{cue:'l2',r:[[2,3]],n:'堆疊要在 RAM'},{cue:'l3',r:[[4,5]],n:'進入點在自己裡面'},{cue:'l4',n:'給錯板子',d:'看板子代號 2508'}]},
hextest:{t:'listing',title:'9 條測試',src:D3,fs:30,lh:88,w:1080,lines:['$ python3 tests/test_make_hex.py','.........','Ran 9 tests in 0.403s','OK'],marks:[{cue:'b',n:'用 objcopy 解回來',d:'逐 byte 比對'},{cue:'c',r:[[2,4]],n:'9 條都過'},{cue:'d',n:'不要自己驗自己'}]},
errs:{t:'table',title:'常見錯誤',y:250,ty:168,rh:128,cols:[[160,'症狀'],[960,'正解']],rows:[
 {cue:'e1',cells:['改了 defconfig，結果沒變','用 scripts/build.sh 編']},
 {cue:'e2',cells:['在 board.h 改名稱，設定沒生效','到 NuttX 裡搜尋，確認有人讀它']},
 {cue:'e3',cells:["is not a member of 'px4::params'",'把定義那個參數的模組也加進來']},
 {cue:'e4',cells:['燒錄失敗，連備份也重做','備份只做一次，設成唯讀'],colors:[undefined,C.bad]},
 {cue:'e5',cells:['備份讀不出來，就解除讀取保護','停下來，先問'],colors:[undefined,C.bad]}]},
q1:{t:'quiz',n:1,of:3,first:'f',q:'藍燈快閃，\n代表韌體壞掉了嗎？',a:[['a1','不是，代表「還不能解鎖」',''],['a2','沒有感測器，本來就不能解鎖。能閃，證明系統在跑','']]},
q2:{t:'quiz',n:2,of:3,q:'這份韌體如果完全開不了機，\n怎麼救？',a:[['a1','按住 BOOT 上電，進 DFU，把備份燒回去','DFU 寫在晶片裡，燒錄動不到它']]},
q3:{t:'quiz',n:3,of:3,q:'核對腳位時，為什麼要告訴工具\n「做到第 3 步」？',a:[['a1','第 3 步只該用到 5 支腳','其他的多動一支，就算錯']]}
};
