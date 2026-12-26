# 基線與踩坑紀錄

只在最後面追加，不改舊數字。數字和後來不一樣，正是後來改了東西的證據。

## Step 1：編譯環境與參考板（2026-12-26）

**環境：** Ubuntu 24.04.5，4 核心，15 GB RAM，gcc-arm-none-eabi 13.2.rel1，PX4 v1.18.0（`935addf1d6be`）。系統套件在這之前已經裝好，沒有在剛裝好的系統上驗過。

**對照方法：** `scripts/baseline.sh` 把四個目標各編兩次，比 `.bin` 的大小和 SHA-256。**容差是 0。** 記錄在 `docs/baseline.tsv`。`.px4` 含打包時間，每次都不同，不比。

| 目標 | .bin 大小 | 可用空間 | 用掉 |
|---|---|---|---|
| holybro_kakuteh7_bootloader | 42,128 | 128 KB | 32% |
| holybro_kakuteh7_default | 1,774,980 | 1792 KB | 96.7% |
| micoair_h743-v2_bootloader | 41,300 | 128 KB | 32% |
| micoair_h743-v2_default | 1,860,916 | 1920 KB | 94.7% |

單一韌體約 100 到 110 秒，bootloader 約 27 秒。

**踩坑：**

- **原本以為** `git submodule status` 顯示正常就代表檔案都在。下載中斷時它只看 commit，資料夾可以是空的。現在 `setup.sh` 兩件事都查。
- **原本以為** 編譯前還原一次 PX4 就夠。編 bootloader 會改寫 `boards/<板>/extras/*.bin`，後面的韌體把它包進去，大小差 256 bytes。現在每個目標都還原。
- **原本以為** 同樣的原始碼會編出同樣的 `.bin`。`ver` 指令把編譯時間編了進去；錯誤訊息把資料夾路徑編了進去，連大小都會跟著路徑長度變。現在用 `SOURCE_DATE_EPOCH` 和 `-fmacro-prefix-map` 固定，兩個不同資料夾編出來逐 byte 相同。
- **原本以為** 用環境變數 `CXXFLAGS` 可以加編譯選項。PX4 的工具鏈檔用 `FORCE` 整串蓋掉，要從 `CMAKE_PROJECT_INCLUDE` 進去。

- **原本以為** 刪掉 `build/` 就是從頭編。NuttX 的 `.o` 散在它自己的原始碼目錄，PX4 只在換目標時才清。改了設定再編同一個目標，會連結到舊的 `.o` 而且不報錯。現在 `build.sh` 每次都清。輪流編四個目標的基線看不出這個問題。
- **原本以為** 只查 PX4 直接列出的 submodule 就夠。mavlink 裡面還有 pymavlink，它空掉時 `setup.sh` 會說環境就緒。現在連內層一起查。

**腳本自己的測試：** `tests/test_scripts.sh` 21 條全過。其中 9 條是自審後補的，拿自審前的腳本跑都是紅的。故意拿掉鎖、程序清理、submodule 檔案檢查，對應的測試都會變成沒過（拿掉程序清理後，中斷時留下 9 個程序）。

**教學頁的讀者假設：** 會用 Linux 和 git、看得懂 C 和 shell，沒碰過 PX4 或 STM32。還沒跟板子主人確認。

## Step 2：腳位核對工具（2026-12-26）

**對照方法：** Kakute H7 的 ELF 對 `tests/kakuteh7_pins.csv`。那份規格取自 ArduPilot 對同一塊板子的定義，和 PX4 互相獨立。容差：只准多出三項已查明的差異（PE1 是 PX4 多設的 IMU 通知腳；PC5 先設類比又設成輸入；只有一顆 LED，那張表被編譯器省掉）。

| 韌體 | 規格 | 結果 |
|---|---|---|
| holybro_kakuteh7_default | Kakute H7 | 43 支全對，另有上面 3 項 |
| holybro_kakuteh7_default | Air Pro | 73 項不符，正確地拒絕 |
| Kakute H7，原始碼裡第 1、2 路對調後重編 | Kakute H7 | 比第一列多出 2 項：輸出 1 和輸出 2 的腳位對調 |

**參考資料逐支比對：** ArduPilot 給 Air Pro 的 56 支腳，和同系列 Air 的 56 支完全相同，外殼標示也相符。唯一不一致：電池 2 電流的類比通道，Air Pro 的參數寫 34，Air 寫 9；STM32H743 的 PB0 是 9。

**工具自己的測試：** `tests/test_check_pins.py` 36 條全過。逐一拿掉核對工具裡的規則，對應的測試都會變紅。其中 16 條是自審後補的：14 條拿自審前的程式跑是紅的，另外 2 條是對照組（本來就該綠）。

**踩坑：**

- **原本以為** 暫存器裡是 `0x40000000` 就代表 TIM2。編譯器拿它當共用起點，再加位移 `0x800` 去寫 TIM4。要算「基底加位移」。
- **原本以為** 反組譯照順序往下讀就能追到參數。遇到分支時，會把另一條路上的數字當成答案。現在兩條路匯合只留都同意的值，其他當成不知道。
- **原本以為** DMA 只有 SPI 和 DShot 會用。序列埠也可以開 DMA，Kakute H7 的 USART2 就占了一條。
- **原本以為** PX4 共用的 bootloader 不會碰板子沒提到的腳。它想設定 USB 電源偵測腳，卻只留下上下拉那幾個位元，實際設定到 PA0。PA0 在 Air Pro 是第 7 路輸出。定義 `BOARD_USB_VBUS_SENSE_DISABLED` 可以跳過，Step 3 要做。
- **原本以為** 沒用到的功能就不會動腳。沒有關掉 USB OTG 的 ID 偵測時，PA10 會被設成 USB 功能，而 PA10 在 Air Pro 是數傳的接收腳。`CONFIG_OTG_ID_GPIO_DISABLE=y` 可以關掉，bootloader 和韌體都要設。

## Step 3：bootloader 與最小韌體（2026-12-26）

**對照方法：** `scripts/package.sh 3`。腳位對 `docs/pins.csv`（`--bootloader` 和 `--step 3`），容差 0。合併檔用 `arm-none-eabi-objcopy` 解回來逐 byte 比對。

| 產物 | 大小 | 上限 | 用掉 | 腳位 |
|---|---|---|---|---|
| bootloader | 39,608 | 131,072 | 30.2% | 4 支，全部符合 |
| 最小韌體 | 720,728 | 1,835,008 | 39.3% | 5 支，全部符合 |

**反證：** 拿掉 `BOARD_USB_VBUS_SENSE_DISABLED` 和 `CONFIG_OTG_ID_GPIO_DISABLE` 重編，核對工具報出 PA0 和 PA10 被誤動。加回去就全部符合。

**只編譯過，沒有上過實機。** 燈的極性、時脈、USB、BOOT 鈕的按法都是照資料推論。

**踩坑：**

- **原本以為** 最小韌體只要列想要的模組。commander 會用到 navigator 和 sensors 定義的參數，少了就編不過（`'GF_ACTION' is not a member of 'px4::params'`）。
- **原本以為** `board.h` 的巨集寫錯名字會報錯。`STM32_RCC_D3CCIPR_ADCSEL` 沒有人讀，NuttX 認的是 `STM32_RCC_D3CCIPR_ADCSRC`，寫錯只會悄悄用預設的 ADC 時脈。PX4 的 micoair_h743-v2 也是這樣寫。
- **原本以為** 開機錯誤亮紅燈就夠了。同一顆燈也設成「CPU 過載」燈的話，commander 會一直把它關掉，錯誤只閃一下。現在紅燈只給開機錯誤用。
- **原本以為** 備份讀兩次、比對相同就安全。晶片清空之後重做備份，兩次也會相同，而且會蓋掉真正的備份。說明改成只備份一次、設唯讀，並檢查不是空的。
- **原本以為** 任務資料（dataman）沒有 SD 卡就會自己改放記憶體。預設仍會去開 SD 卡上的檔案，所以在 `rc.board_defaults` 設 `SYS_DM_BACKEND 1`。Step 7 啟用儲存後要改回來。

## Step 5：IMU、氣壓計、電池量測（2026-12-26）

**對照方法：** `scripts/verify.sh 5`。腳位對 `docs/pins.csv`，開機腳本對 `docs/startup.csv`，容差 0。開機腳本是從 `.elf` 解出來的那一份，不是 repo 裡的原始檔。

| 產物 | 大小 | 上限 | 用掉 | 腳位 | 開機腳本 |
|---|---|---|---|---|---|
| bootloader | 39,608 | 131,072 | 30.2% | 4 支，全部符合 | 沒有 |
| 韌體 | @@SIZE@@ | 1,835,008 | @@PCT@@ | 19 支，全部符合 | 10 項，全部符合 |

**方向換算：** 9 組已知答案（6 塊參考板、6 種 IMU）全部相同。題目是 ArduPilot 對那塊板子寫的方向，答案從 PX4 官方的開機腳本讀。

**只編譯過，沒有上過實機。** 方向換算對，不代表 ArduPilot 那份定義本身是對的；電池 2 的電流比例沒有來源，是猜的。

**踩坑：**

- **原本以為** PX4 和 ArduPilot 的方向名稱相同，可以照抄。PX4 的 IMU 驅動先把 y、z 變號再旋轉，所以 `YAW_90` 要寫成 `ROLL_180_YAW_90`（編號 10，不是 2）。
- **原本以為** `CBRK_SUPPLY_CHK` 只關掉 5V 電源檢查，Step 3 照著其他板子設了。PX4 v1.18.0 的電池檢查一開頭也看這個參數，關掉之後低電壓警告和保護都不會動作。現在不設它，改用 `BOARD_ADC_USB_CONNECTED` 略過量不到的 5V。
- **原本以為** 兩組電池都設了比例就會回報。`BAT2_SOURCE` 預設是停用。
- **原本以為** 每種 IMU 都差同一個旋轉。MPU6000 的驅動處理座標的方式不同，換算工具只接受逐一查過的驅動。
- **原本以為** CROMFS 裡一個資料夾的最後一個檔案，「下一個」會寫 0。PX4 編出來的會指到上一層的下一個，照文件讀會把所有檔案放進同一個資料夾。
- **原本以為** `package.sh 3` 以後隨時都能重做第 3 步的檔案。核對工具要求腳位剛好等於那一步，原始碼往前走之後就不會過。要先切回那一步合併時的 commit。
