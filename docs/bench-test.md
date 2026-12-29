# 拆槳測試說明（完整測試版韌體）

> **這份韌體還不能飛。** 第 1 到 3 節（燒錄、開機、感測器）在 2026-12-29 於一塊 Air Pro 上做過，都通過；第 4 節之後還沒做過。這份說明是拿來找問題的，不是試飛前檢查。
> 畫面和文字可能和你看到的不同，不同的地方請記下來。

## 開始之前

**兩件事沒做完，不要往下做：**

1. 照 `flash-ubuntu.md` 燒過最小韌體（`step3`），而且**真的還原過一次 ArduPilot**。
2. 晶片備份 `backup1.bin` 還在，而且另外存了一份。

**全程的規則：**

- **螺旋槳全部拆掉，放到別的房間。** 整份說明都不需要它們。
- 第 1 到 3 節只插 USB，不接電池。第 4 節才接電池，第一次要用可以限流的電源，或在電池線串一個 smoke stopper（防短路限流器）。
- 板上儲存晶片裡的 ArduPilot 飛行紀錄要留的話，先在 ArduPilot 下用 QGroundControl 的 **Onboard Logs** 下載。PX4 可能會把那顆晶片重新格式化。
- 看到「停下來的條件」就停，不要跳到下一節。
- `flash-ubuntu.md` 裡寫的 `step3` 檔案，是上一次的那一組。留在 `~/air-pro/step3`，不要刪。

**打指令的地方：** QGroundControl 的 **Analyze** → **MAVLink Console**。`param` 開頭的可以整段貼上；其他指令**一次只貼一行**，跑完再貼下一行。`listener` 印出來的內容很長，只看說明裡提到的欄位就好。

## 1. 燒錄

把這次的檔案複製到 `~/air-pro/step9`。在 repo 根目錄執行：

```bash
cp -rT .work/out/release-step9 ~/air-pro/step9
```

照 `flash-ubuntu.md` 第 1 節進 DFU，然後核對檔案，每一行都要是 `OK` 或「成功」：

```bash
cd ~/air-pro
dfu() { dfu-util -d 0483:df11 -a 0 "$@"; }
f=step9/aet-h743-air-pro-step9.bin
(cd step9 && sha256sum -c SHA256SUMS)
```

**目前板子上是最小韌體（`step3`）：** 直接寫入，**不用清空**，參數會留著。

```bash
dfu -s 0x08000000 -D "$f"
```

**目前板子上是 ArduPilot：** 改用這一行，它會先清空再寫入。ArduPilot 存參數的位置和 PX4 重疊，不清空的話 PX4 會讀到看不懂的東西。

```bash
dfu -s 0x08000000:mass-erase:force -D "$f"
```

兩種都要讀回來比對，印出「寫入正確」才算好：

```bash
rm -f check.bin
dfu -s "0x08000000:$(stat -c %s "$f")" -U check.bin
cmp "$f" check.bin && echo 寫入正確
```

拔掉 USB，**不要按 BOOT**，再插上。

**正常：** 綠燈閃大約 5 秒，之後藍燈快閃，`ttyACM` 消失一下再出現。

**停下來的條件：** 紅燈亮著、完全沒有燈，或綠燈一直閃。照 `flash-ubuntu.md` 最後的表處理。

## 2. 開機和基本設定

用 `flash-ubuntu.md` 第 5 節的方法連上 QGroundControl，然後在 MAVLink Console：

```
ver all
dmesg
```

**正常：** `ver all` 有 **AEROEGGTECH_H743_AIR_PRO** 和 `v1.17.0`。`dmesg` 裡有幾行 `command not found`（例如 `rgbled`、`px4io`）沒關係，那是這塊板子沒有的東西。把 `dmesg` 整段存下來。

**剛清空過晶片的話，** `dmesg` 還會有 `param import failed`，也會響錯誤音，因為還沒有存過參數。下面存檔、重開之後就不該再有，還有的話要回報。

**先選機架。** 不選的話，多旋翼的控制程式不會啟動，開機時會響錯誤音，`dmesg` 裡有 `No airframe file found`。選好、重開之後就不該再有。四軸 X 型是 4001，其他機型在 QGroundControl 的 **Configure** → **Airframe** 選：

```
param set SYS_AUTOSTART 4001
```

**再看有沒有羅盤。** `dmesg` 裡有 `qmc5883l #0 on I2C bus 1` 這類的行，就是接著的 GPS 模組裡有羅盤，**跳過下面這一行**。沒有的話才打：

```
param set SYS_HAS_MAG 0
```

最後存檔、重開：

```
param save
reboot
```

`SYS_HAS_MAG 0` 是告訴 PX4「沒有羅盤」。Air Pro 板子上沒有羅盤，不改的話 PX4 會一直說找不到羅盤，也不讓解鎖。之後接了外接羅盤再改回 1。

這時候所有馬達輸出都還是「不使用」，這是預設值。

**停下來的條件：** 重開後 `param show SYS_AUTOSTART` 不是 4001，代表參數沒有存起來。

**再斷電重插 3 次。** 每次先在 QGroundControl 按 Disconnect，拔 USB，插回後等 10 秒再按 Connect（太早按，它還沒準備好，要多試幾次）。每次都要連得上，`SYS_AUTOSTART` 都要是 4001。

## 3. 感測器

### 3.1 都有找到

```
icm45686 status
bmi270 status
spa06 status
board_adc status
```

**正常：** 四個都說 running。兩顆 IMU 的 `bad register`、`bad transfer` 都是 0 events。

### 3.2 平放

板子照你要裝在飛機上的方式平放在桌上，不要動：

```
listener sensor_accel
```

會印出兩顆 IMU（`Instance 0`、`Instance 1`）。

**正常：** 兩顆的 `z` 都在 -9.3 到 -10.3，`x`、`y` 都在 -0.5 到 0.5。

兩顆的 `z` 都是**正的** 9.8，代表板子正反和 PX4 想的相反。先把板子翻面再試一次，並把「哪一面朝上才對」記下來回報。

### 3.3 方向

先弄清楚哪一邊是機頭：看外殼或電路板上有沒有箭頭。沒有的話先猜一邊，測完把「哪一邊當機頭才對」記下來。

**比較省事的做法：** 先關掉 QGroundControl（序列埠一次只能一個程式用），在 repo 根目錄執行下面這行，照提示擺板子，它會逐項判斷，也會一起做 3.4。做完就跳到 3.5。

```bash
.work/venv/bin/python scripts/bench_sensors.py --csv ~/air-pro/sensors.csv
```

USB 線不夠長、舉不到 1 公尺的話，能舉多高算多高（至少 0.5 公尺），用捲尺量，再加上 `--height 0.6` 這樣的實際高度。

**要自己打指令的話：** 每個動作都做一次，然後停住不動，打同一個指令：

```
listener sensor_accel
```

| 動作 | 兩顆都要這樣 |
|---|---|
| 機頭朝下大約 45 度 | `x` 變成大約 -7 |
| 往右傾大約 45 度（右邊低） | `y` 變成大約 -7 |

再看旋轉。打完下面的指令後，在 10 秒內把板子平放著**順時針**轉（從上面往下看）：

```
listener sensor_gyro -i 0 -n 20 -r 2
listener sensor_gyro -i 1 -n 20 -r 2
```

**正常：** 轉的時候，`z` 是正的；停住時接近 0。兩顆都要這樣。

最後看 QGroundControl 主畫面（**Fly**）右下角的姿態儀。預設是羅盤外圈的兩段弧線，不好認；在上面按右鍵，改選 **Horizontal Compass & Attitude**，左邊那顆球就是。機頭朝下，地平線往上移；往右傾，地平線變成右邊高、左邊低。它畫的是從飛機裡往外看的樣子，所以方向和板子相反才對。

**停下來的條件：** 兩顆 IMU 彼此不一樣，或怎麼換機頭、換面都對不起來，**就不要做第 4 節**，把 `x`、`y`、`z` 記下來回報。方向錯的話，馬達會往錯的方向修正。

### 3.4 氣壓計

```
listener vehicle_air_data
```

記下 `baro_alt_meter`，把板子舉高 1 公尺，等 5 秒再打一次。

**正常：** 數字增加大約 1（0.5 到 1.5 都可以），放回桌上後大致回到原值。氣壓高度放著不動也會慢慢漂，實測 12 分鐘漂了 0.7 公尺，所以要一口氣做完。整個數字突然跳幾十公尺是 GPS 定位後 PX4 自動校正，不是壞掉。

### 3.5 放 10 分鐘

放著不動 10 分鐘，再打一次 3.1 的前兩個指令，還有：

```
listener sensor_accel
top once
```

**正常：** `bad register`、`bad transfer` 還是 0 events，兩顆的 `error_count` 和 3.2 那次一樣。`top once` 的 idle 還有 20% 以上。

## 4. 馬達輸出，拆槳

**再確認一次：螺旋槳已經拆掉。** 機架要固定好，手和線不要靠近馬達。

> 每次插電後的前 5 秒是 bootloader，那時馬達訊號腳還沒有設定，等於空接。大部分電調沒收到訊號就不會轉，但沒有在你的電調上試過。所以接電池時，手先離開馬達。

### 4.1 只插 USB，先設定

**選電調的訊號種類。** 三個參數各管一組輸出，同一組只能用同一種：

| 參數 | 管哪幾個輸出 |
|---|---|
| `PWM_MAIN_TIM0` | 1、2、3 |
| `PWM_MAIN_TIM1` | 4、5、6 |
| `PWM_MAIN_TIM2` | 7、8、9、10 |

**先看你的馬達接在哪幾個輸出。** 這份說明以輸出 1 到 4 為例。這塊板子原本的 ArduPlane 參數（`SERVO7` 到 `SERVO10`）顯示四顆馬達接在**輸出 7 到 10**。線不改的話，下面的 `PWM_MAIN_FUNC1` 到 `PWM_MAIN_FUNC4` 全部換成 `PWM_MAIN_FUNC7` 到 `PWM_MAIN_FUNC10`，`dshot status` 要看的是 Channel 6 到 9。

一般的多旋翼電調先用 DShot300（數值 `-4`）：

```
param set PWM_MAIN_TIM0 -4
param set PWM_MAIN_TIM1 -4
param set PWM_MAIN_TIM2 -4
param set PWM_MAIN_FUNC1 101
param set PWM_MAIN_FUNC2 102
param set PWM_MAIN_FUNC3 103
param set PWM_MAIN_FUNC4 104
param save
reboot
```

101 是「馬達 1」，102 是「馬達 2」，以此類推。重開後：

```
dshot status
```

**正常：** `Channel Configuration` 的 Channel 0 到 3 分別是 func 101 到 104，其他都是 0。（這裡從 0 開始數，Channel 0 就是輸出 1。）

### 4.2 接電池

1. 拔掉 USB。
2. 電池線串好限流器，接上電池。
3. **正常：** 限流器沒有動作，馬達沒有轉，電調發出開機音。
4. 再插上 USB，連 QGroundControl。

**馬上拔電池的條件：** 限流器動作、有東西發燙、冒煙、有味道，或馬達自己轉了。

### 4.3 每顆馬達

一次一顆，轉 2 秒就自己停：

```
actuator_test set -m 1 -v 0.1 -t 2
```

**等它停了**，再把 `-m 1` 改成 2、3、4 各打一次。一次貼好幾行的話，馬達會一起轉，就分不出來了。

0.1 不會轉的話，改成 0.15 再試。不要超過 0.2。

**正常：** 每次只有一顆動。位置和轉向照這張表，都是從上面往下看：

| 馬達 | 位置 | 轉向 |
|---|---|---|
| 1 | 右前 | 逆時針 |
| 2 | 左後 | 逆時針 |
| 3 | 左前 | 順時針 |
| 4 | 右後 | 順時針 |

這是四軸 X 的編號，和 ArduPilot 相同，**和 Betaflight 不同**。照 Betaflight 接的線，順序要改：

- **位置不對：** 不用動線，把 `PWM_MAIN_FUNC1` 到 `PWM_MAIN_FUNC4` 的數字對調。例如打馬達 1 卻是左後在轉，而左後的線接在輸出 1，就把 `PWM_MAIN_FUNC1` 改成 102。
- **轉向不對：** 拔掉電池，把那顆馬達三條線的任兩條對調，或在電調的設定軟體裡改方向。

改完打 `param save` 和 `reboot`，從 4.3 重做一次，四顆都對才算過。

### 4.4 其他輸出（要用到再測）

1 到 10 都要確認的話，拿一顆電調的訊號線輪流接。DShot 只在開機時設定有指定馬達的輸出，所以先全部指定好，再重開。

**馬達接在輸出 7 到 10 的話，不要貼下面的步驟 1 和最後的清除。** 它們會把你的四顆馬達蓋掉、再清空，之後 4.5 就測不到東西。改用這一組，只動輸出 1 到 6：

```
param set PWM_MAIN_FUNC1 105
param set PWM_MAIN_FUNC2 106
param set PWM_MAIN_FUNC3 107
param set PWM_MAIN_FUNC4 108
param set PWM_MAIN_FUNC5 109
param set PWM_MAIN_FUNC6 110
param save
reboot
```

貼的時候先拔電池，只留 USB。每次換訊號線也一樣：拔電池、移線、接電池，等電調開機音結束再打指令。輸出 1 到 6 依序用 `-m 5` 到 `-m 10` 測。測完把 `PWM_MAIN_FUNC1` 到 `PWM_MAIN_FUNC6` 設回 0，存檔、重開。

**馬達接在輸出 1 到 4 的話，照下面做：**

1. 拔電池，USB 留著，打：

```
param set PWM_MAIN_FUNC5 105
param set PWM_MAIN_FUNC6 106
param set PWM_MAIN_FUNC7 107
param set PWM_MAIN_FUNC8 108
param set PWM_MAIN_FUNC9 109
param set PWM_MAIN_FUNC10 110
param save
reboot
```

2. 把訊號線移到輸出 5，接回電池，等電調開機音結束，打：

```
actuator_test set -m 5 -v 0.1 -t 2
```

3. 6 到 10 一樣：拔電池、移線、接電池，把 `-m 5` 的數字換掉。

測完把 5 到 10 設回 0：

```
param set PWM_MAIN_FUNC5 0
param set PWM_MAIN_FUNC6 0
param set PWM_MAIN_FUNC7 0
param set PWM_MAIN_FUNC8 0
param set PWM_MAIN_FUNC9 0
param set PWM_MAIN_FUNC10 0
param save
reboot
```

### 4.5 重開 10 次

**開始之前先確認馬達還在：** `dshot status` 裡，你的四個輸出要是 func 101 到 104。都是 0 的話，這一節測了也沒有意義。

1. **先拔掉 USB。** USB 插著的話飛控不會斷電，等於沒測到開機那一刻。
2. 拔插電池 5 次，每次等 15 秒。
3. 插上 USB 連線，電池留著，用 `reboot` 重開 5 次。

**正常：** 10 次裡，沒有一顆馬達自己轉或抖動。**有任何一次就停**，記下是插電那一刻、前 5 秒，還是之後。

### 4.6 PWM 也測一次

`PWM_MAIN_TIM0`、`PWM_MAIN_TIM1`、`PWM_MAIN_TIM2` 都改成 400，存檔、重開，重做 4.3。電調可能要先校正行程才會轉。測完改回 -4。

## 5. 儲存和飛行紀錄

```
df -h
ls /fs/microsd
sd_bench -r 5 -v
```

**正常：** `df -h` 有 `/fs/microsd` 這一行，總容量大約 128 MB。`sd_bench` 跑完沒有 `failed`，`Avg` 高於 150 KB/s。

### 找不到 `/fs/microsd`

PX4 開機時只會試著格式化成 FAT32，這顆 128 MB 的晶片太小，算起來會失敗。手動格式化成 FAT16，**裡面的東西會全部消失**：

```
mkfatfs -F 16 /dev/mmcsd0
reboot
```

還是找不到，或 `sd_bench` 出現錯誤，就換比較慢的版本。照第 1 節寫入，把 `f=` 換成下面的檔名，**不用清空**，先試 3 MHz，不行再試 1.5 MHz：

| 檔案 | 儲存晶片實際的時脈 |
|---|---|
| `aet-h743-air-pro-step9.bin` | 6 MHz |
| `aet-h743-air-pro-step9-sd5000000.bin` | 3 MHz |
| `aet-h743-air-pro-step9-sd2500000.bin` | 1.5 MHz |

三個都不行，先停在這裡回報。PX4 沒有這顆晶片也能開機，但不會有飛行紀錄。

### 記錄 10 分鐘

**先確認空間夠。** `df -h` 裡 `/fs/microsd` 的可用空間要有 100 MB 以上。不夠的話，先把要留的紀錄抓下來，再到 QGroundControl 的 **Onboard Logs** 按 **Erase All**。

這個版本的 PX4 **剩不到 50 MiB 就不記錄**，會說 `Not logging, storage is almost full`；要剩不到整顆的 10% 才會自己刪舊的。所以存了大約 70 MB 之後，它既不刪也不記，要自己清。（也可以把參數 `SDLOG_DIRS_MAX` 設成最多要留幾個紀錄資料夾，重開機後，超過的會從最舊的開始刪。它只算個數，不看大小，所以還是要看可用空間。這個做法只讀過程式、在電腦上測過，沒有在板子上試過。）

```
logger on
logger status
```

等 10 分鐘：

```
logger status
logger off
```

**正常：** 第二次的 `dropouts` 是 0。

PX4 不會限制檔案大小，寫滿為止。`avg` 超過 130 KiB/s 的話，10 分鐘可能把晶片寫滿；記下數字，改成記錄 5 分鐘。

**抓下來、清掉之後，再開始下一次記錄。**

用 QGroundControl 的 **Analyze** → **Onboard Logs** 抓下來，用 [PlotJuggler](https://plotjuggler.io/) 打開，看得到資料、長度大約 10 分鐘就算過。（上傳到 logs.px4.io 也可以看，但別人可能看得到，裡面會有 GPS 位置。）

最後重新上電 5 次（USB 和電池都拔掉才算），每次都打 `df -h`，每次都要看得到 `/fs/microsd`。

## 6. 周邊

### 6.1 ELRS 接收機（一定要測）

接在標示「遙控」的插座：飛控的 TX 接接收機的 RX，飛控的 RX 接接收機的 TX，加上 5V 和 GND。遙控器先開機，接收機的燈要恆亮。

```
crsf_rc status
listener input_rc
```

**正常：** `Valid known packet CRCs` 一直增加，`Invalid CRCs` 幾乎不動。`rc_lost` 是 False，`values` 會跟著搖桿變。

到 QGroundControl 的 **Configure** → **Radio** 做校正，每個通道的方向和行程都要對。

**接著關掉遙控器**，等 2 秒，再打一次 `listener input_rc`。

**正常：** `rc_lost` 變成 True，QGroundControl 說失去遙控訊號。**如果還是 False，以後就絕對不能飛**：飛機不知道自己失控了。

SBUS 接收機要改兩個參數再重開：`RC_CRSF_PRT_CFG` 改成 0，`RC_SBUS_PRT_CFG` 改成 300。

### 6.2 電池電壓

接著電池，用電表量電池插頭：

```
listener battery_status
```

看 `voltage_v`。和電表差超過 2% 的話，到 QGroundControl 的 **Configure** → **Power** 輸入電表的數字，讓它算新的 `BAT1_V_DIV`。電流也要用電流表校正，預設值只是起點。順便設好電池的節數 `BAT1_N_CELLS`。

### 6.3 蜂鳴器、相機切換

```
tune_control play -t 2
gpio write D11 1
gpio write D11 0
```

**正常：** 第一行有聲音。後兩行會切換兩個相機的畫面（要接類比相機才看得到）。

### 6.4 手上有才測

| 項目 | 接哪裡 | 要先設定（改完重開） | 指令 | 正常 |
|---|---|---|---|---|
| GPS | GPS 插座 | 不用 | `gps status` | `status: OK`，到窗邊幾分鐘後定位 |
| 外接羅盤 | GPS 插座的 SDA、SCL | `SYS_HAS_MAG` 改成 1 | `listener sensor_mag` | 有數字，轉動時會變 |
| 數傳 | 數傳插座 | 不用（57600） | 無 | QGroundControl 從數傳連得上 |
| 數位圖傳字幕 | 圖傳插座 | 不用 | `msp_osd status` | `successful sends` 一直增加，畫面有字 |
| 類比圖傳字幕 | 相機、圖傳 | PAL 相機把 `OSD_ATXXXX_CFG` 改成 2 | `atxxxx status` | running，畫面有字 |
| CAN | CAN 插座 | `UAVCAN_ENABLE` 改成 2 | `uavcan status` | 看得到設備的 node |

沒有做的功能：類比 RSSI、WS2812 燈帶。「調參」插座預設沒有打開。

## 7. 請回報這些

1. 每一節是「過」「沒過」還是「沒測」，停在哪一步
2. 第 2 節的 `dmesg` 全文
3. 3.2 和 3.3 的 `x`、`y`、`z`，兩顆都要；還有板子哪一面朝上
4. 4.3 改完之後四個輸出各是幾號，4.5 有沒有馬達自己動
5. `sd_bench` 的 `Avg`，和第二次 `logger status` 的全文
6. 關掉遙控器之後的 `rc_lost`
7. 和這份說明不一樣的地方

**全部都過，也還不代表可以飛。** 那只表示可以開始討論試飛前還要做什麼。

退回 ArduPilot：`flash-ubuntu.md` 第 7 節。
