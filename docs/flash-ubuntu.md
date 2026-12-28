# 在 Ubuntu 上燒錄最小韌體

> **這份韌體不能飛，也沒有馬達輸出。** 它只用來確認三件事：燒得進去、開得了機、退得回 ArduPilot。
> 備份、燒錄、開機、還原在 2026-12-28 於一塊 Air Pro 上做過一次，都成功。用 QGroundControl 連線（第 5 節）還沒試過，那天是用程式連的。

## 開始之前

- **拆掉所有螺旋槳。不接電池、不接電調，全程只插 USB。**
- 一條能傳資料的 USB 線（只能充電的不行），**插主機背面的孔**，不要經過 Hub。那天插前面板時，ArduPilot 完全連不上，換到背面就好了。
- 裝燒錄工具，並讓自己可以開序列埠。第二行要**登出再登入**才會生效：

```bash
sudo apt-get install -y dfu-util
sudo usermod -aG dialout "$USER"
```

- 裝 [QGroundControl v5.1.5](https://github.com/mavlink/qgroundcontrol/releases/tag/v5.1.5) 的 Linux x86_64 AppImage。需要的套件：

```bash
sudo apt-get install -y libfuse2 libxcb-xinerama0 libxkbcommon-x11-0 libxcb-cursor0
chmod +x QGroundControl-x86_64.AppImage
```

- 趁板子還是 ArduPilot，用 QGroundControl 連上，做兩件事：
  - **Vehicle Configuration** → **Parameters** → **Tools** → **Save to file...**，另存一份參數檔，多一層保險。
  - 板上儲存的飛行紀錄要留的話，在 **Analyze Tools** → **Onboard Logs** 下載。這份韌體不會碰它，但之後的版本可能會格式化。

## 準備檔案

備份和要燒的檔案都放在 `~/air-pro`，不要放在 repo 的 `.work` 裡，那個資料夾隨時可能被清掉。在 repo 根目錄執行（第一行要先跑過 `scripts/setup.sh`，約 1 分鐘）：

```bash
scripts/package_minimal.sh
mkdir -p ~/air-pro
cp -rT .work/out/release-step3 ~/air-pro/step3
```

**之後每次重開終端機，都要先貼這一段：**

```bash
cd ~/air-pro
dfu() { dfu-util -d 0483:df11 -a 0 "$@"; }
```

`dfu` 是縮寫：只對 ST 晶片的 DFU 模式、只對內部 flash 動作。

## 1. 進入 DFU 模式

DFU 是晶片原廠內建的燒錄模式，寫在晶片裡，燒壞韌體也不會不見。所以下面任何一步失敗，都可以回到這裡重來。

**重來的時候跳過第 2 節。** 備份只在第一次做；晶片清空之後再「備份」，存到的是空的。

1. 拔掉 USB。
2. 按住板子上的 **BOOT** 鈕不放，插上 USB，兩秒後放開。
3. 執行：

```bash
dfu-util -l
```

要看到 `Found DFU: [0483:df11]`，而且 `alt=0` 那一行的名稱是 `@Internal Flash` 開頭、有 `0x08000000`。

**BOOT 是板子上的一顆小按鈕**，不是電腦的按鍵。沒按好的話板子只會照常開機，拔掉重來就好。

## 2. 備份整顆晶片，讀兩次（只做一次）

```bash
dfu -s 0x08000000:0x200000 -U backup1.bin
```

拔掉 USB，重做一次第 1 節進 DFU，再讀第二次：

```bash
dfu -s 0x08000000:0x200000 -U backup2.bin
```

說檔案已經存在（`File exists`）的話，代表你備份過了。**不要刪掉它重讀**，直接到第 3 節。

檢查：

```bash
stat -c '%s %n' backup1.bin backup2.bin
cmp backup1.bin backup2.bin && echo 兩份相同
od -An -tx4 -N4 backup1.bin
```

- 兩個大小都要是 `2097152`。`dfu-util` 讀到一半斷掉，也可能說自己成功，所以一定要看。
- 要印出「兩份相同」。
- 最後一行不能是 `ffffffff`，那代表讀到的是空的晶片。

**不符合，或讀取時出現錯誤，就停在這裡，不要往下做。** 讀不出來有可能是晶片開了讀取保護。**絕對不要用 `unprotect`**，它會清空整顆晶片，原廠韌體就拿不回來了。

（只有一種情況可以重讀：讀到一半斷線，而且你**還沒做過第 3 節**。刪掉那個讀壞的檔，再讀一次。）

都符合的話，記下校驗碼、把備份設成唯讀：

```bash
sha256sum backup1.bin > backup1.sha256
chmod a-w backup1.bin backup2.bin backup1.sha256
```

**再複製一份 `backup1.bin` 到別的地方**（隨身碟或雲端）。它是回到 ArduPilot 的唯一保證。

## 3. 清空，燒錄

先確認要燒的檔案沒有壞，每一行都要是 `OK` 或「成功」。這一步過了才往下：

```bash
(cd step3 && sha256sum -c SHA256SUMS)
```

下面第二行會**先清空整顆晶片，再寫入**，約 2 分鐘。清空會刪掉 ArduPilot 和它的參數。ArduPilot 存參數的位置和 PX4 重疊，所以一定要全清。

```bash
f=step3/aet-h743-air-pro-step3.bin
dfu -s 0x08000000:mass-erase:force -D "$f"
```

要看到 `File downloaded successfully`。中間說沒有 DFU suffix 的警告是正常的。

`dfu-util` 寫完不會自己檢查，所以讀回來比對：

```bash
rm -f check.bin
dfu -s "0x08000000:$(stat -c %s "$f")" -U check.bin
cmp "$f" check.bin && echo 寫入正確
```

**沒有印出「寫入正確」，就重新進 DFU，再做一次這一節。**

## 4. 開機

另外開一個終端機，看板子什麼時候出現（按 Ctrl+C 結束）：

```bash
watch -n 0.5 'ls -l /dev/serial/by-id/ 2>/dev/null'
```

拔掉 USB，**不要按 BOOT**，再插上。照順序應該看到：

| 時間 | 燈 | 序列埠 |
|---|---|---|
| 前 5 秒左右 | 綠燈閃 | 出現一個 `ttyACM`（bootloader） |
| 之後 | 綠燈恆亮，藍燈快閃 | 消失一下再出現（PX4） |

兩次的號碼可能相同。藍燈快閃是「還不能解鎖」。這份韌體沒有感測器，一定是這樣。兩顆燈靠得很近，分不出誰亮誰閃沒關係，**有一顆在快閃**就代表 PX4 在跑。**紅燈亮著**代表開機時有錯，請把第 5 節的 `dmesg` 存下來。

## 5. 用 QGroundControl 連線

這塊板子沒有專屬的 USB 識別碼，QGroundControl **不會自動連上**，要手動加一次：

1. 左上角圖示 → **Application Settings** → **Comm Links** → **Add**。
2. Type 選 **Serial**，Serial Port 選藍燈開始快閃之後看到的那個 `ttyACM`，Baud Rate 選 115200。
3. 儲存後按 **Connect**。

連上後會有很多「感測器不見了」的警告，這是正常的。主控台裡很多行 `param 65535 invalid` 也是：最小韌體沒有編進那些參數所屬的功能。

到 **Analyze Tools** → **MAVLink Console**，輸入下面兩行，把結果存下來：

```
ver all
dmesg
```

這裡的 `dmesg` 是**飛控的**，要打在 MAVLink Console，不是 Ubuntu 的終端機。

`ver all` 裡要看到 `AEROEGGTECH_H743_AIR_PRO` 和 `v1.17.0`。

`dmesg` 裡可能有 `param import failed`，這是正常的：晶片剛清空，還沒有存過參數，這個版本的 PX4 會當成讀取失敗。做完第 6 節就不該再出現，**還出現的話要回報**。

## 6. 測試參數會不會記住

在 MAVLink Console：

```
param set MAV_SYS_ID 7
param save
reboot
```

**`param save` 之後等兩秒，不要馬上拔 USB。** 存參數時斷電，有機會讓參數區壞掉。

重新連線後輸入 `param show MAV_SYS_ID`，要是 7。拔插 USB 三次，每次都要是 7。

**更新韌體不用再按 BOOT。** 這塊板子有了 PX4 的 bootloader 之後，可以走 USB 直接更新，約 20 秒，參數會留著。在 repo 根目錄貼上，再把 USB 拔掉重插（不要按 BOOT）：

```bash
until p=$(ls /dev/serial/by-id/*PX4_BL* 2>/dev/null); do sleep 0.1; done
.work/venv/bin/python .work/px4/Tools/px_uploader.py --port "$p" .work/out/release-step3/aet-h743-air-pro-step3.px4
```

## 7. 還原 ArduPilot

請真的做一次，確認退得回去。進 DFU（第 1 節），**跳過第 2 節**，先確認備份沒有壞：

```bash
sha256sum -c backup1.sha256
```

是 `OK` 或「成功」才繼續。清空、寫回備份、讀回來比對。寫滿 2 MB 約 4 分鐘，中途不要拔：

```bash
dfu -s 0x08000000:mass-erase:force -D backup1.bin
rm -f check.bin
dfu -s 0x08000000:0x200000 -U check.bin
cmp backup1.bin check.bin && echo 還原正確
```

拔掉重插，用 QGroundControl 連線，確認是 ArduPilot、參數還在。和原本的參數檔比，陀螺儀校正值、溫度、氣壓、累計時間這幾個每次開機都會變，不同是正常的。確認之後要回到 PX4：重新進 DFU（第 1 節），跳過第 2 節，做第 3 節。

## 遇到問題

| 看到什麼 | 怎麼做 |
|---|---|
| `dfu-util -l` 沒有 `Found DFU` | 換 USB 線、換直接連主機板的 USB 孔，再試一次按 BOOT |
| 說 `Cannot open DFU device`（權限不足） | 拔掉重插，重新進 DFU。還是不行就登出再登入 |
| 備份讀不出來 | 停下。不要清空，不要用 `unprotect` |
| 清空之後，燒錄失敗 | 板子沒有壞。重新進 DFU，跳過第 2 節，再做一次第 3 節 |
| 燒錄成功，但完全沒有燈、沒有 `ttyACM` | 重新燒一次；還是一樣就照第 7 節還原，回報 |
| 紅燈亮著 | 韌體有跑，但開機時有錯。存下 `dmesg`，回報 |
| 只有綠燈一直閃，或一直重新開機 | bootloader 正常，韌體沒跑起來。如果之前是好的，可能是存參數時斷電，參數區壞了：進 DFU（第 1 節），跳過第 2 節，**先清空再燒**（第 3 節），參數會不見。只重燒、不清空沒有用。還是一樣就回報 |
| QGroundControl 說沒有權限開序列埠 | `id -nG` 裡要有 `dialout`。沒有的話，登出再登入 |
| QGroundControl 選了埠卻連不上 | 可能連得太早，連到 bootloader。插上後等 10 秒再連 |

## 請回報這些

1. `backup1.bin` 和 `backup2.bin` 是否相同
2. 開機時每個燈的顏色和順序（錄一段影片最清楚）
3. `ver all` 和飛控的 `dmesg` 的文字
4. 參數測試、還原 ArduPilot 有沒有成功
5. 和這份說明不一樣的地方
