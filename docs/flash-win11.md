# 在 Windows 11 上燒錄最小韌體

> **這份韌體不能飛，也沒有馬達輸出。** 它只用來確認三件事：燒得進去、開得了機、退得回 ArduPilot。
> 這份說明還沒有人在實體的 Air Pro 上照著做過，畫面和文字可能和你看到的不同。不同的地方請記下來。

## 開始之前

- **拆掉所有螺旋槳。不接電池、不接電調，全程只插 USB。**
- 一條能傳資料的 USB 線（只能充電的不行）。
- 裝好 [STM32CubeProgrammer](https://www.st.com/en/development-tools/stm32cubeprog.html) 和 [QGroundControl](https://qgroundcontrol.com/)。
- 把 `aet-h743-air-pro-step3.hex` 和 `SHA256SUMS` 放在 `C:\px4`。`.px4` 這次用不到，留著就好。
- 板上儲存的 ArduPilot 飛行紀錄要留的話，先用 Mission Planner 下載。這份韌體不會碰它，但之後的版本可能會格式化。
- 用 Mission Planner 另存一份參數檔，多一層保險。

## 1. 進入 DFU 模式

DFU 是晶片原廠內建的燒錄模式，寫在晶片裡，燒壞韌體也不會不見。所以下面任何一步失敗，都可以回到這裡重來。

**重來的時候跳過第 2 節。** 備份只在第一次做；晶片清空之後再「備份」，存到的是空的。

1. 拔掉 USB。
2. 按住板子上的 **BOOT** 鈕不放，插上 USB，兩秒後放開。
3. 開啟裝置管理員，應該看到 **STM32 BOOTLOADER** 或 **DFU in FS Mode**。

（按 BOOT 的做法來自同系列 Air 的說明，Air Pro 還沒實際確認。）

## 2. 備份整顆晶片，讀兩次（只做一次）

開 PowerShell，一段一段貼上。**每次重開 PowerShell 視窗，都要先貼這一段：**

```powershell
cd C:\px4
$cli = "C:\Program Files\STMicroelectronics\STM32Cube\STM32CubeProgrammer\bin\STM32_Programmer_CLI.exe"
& $cli --list
```

清單裡要有一個 USB 裝置，通常叫 `USB1`。不是的話，把下面的 `usb1` 換掉。

```powershell
if (Test-Path backup1.bin) { "已經有備份了，不要再備份，直接到第 3 節" } else { & $cli -c port=usb1 --upload 0x08000000 0x200000 backup1.bin }
```

拔掉 USB，重做一次第 1 節進 DFU，再讀第二次：

```powershell
if (Test-Path backup2.bin) { "已經有備份了，不要再備份，直接到第 3 節" } else { & $cli -c port=usb1 --upload 0x08000000 0x200000 backup2.bin }
```

檢查：

```powershell
Get-FileHash backup1.bin, backup2.bin | Format-List
(Get-Item backup1.bin).Length
"{0:X8}" -f [BitConverter]::ToUInt32([IO.File]::ReadAllBytes("C:\px4\backup1.bin"), 0)
```

- 兩個 Hash 要完全相同。
- 大小要是 `2097152`。
- 最後一行不能是 `FFFFFFFF`，那代表讀到的是空的晶片。

**不符合，或讀取時出現錯誤，就停在這裡，不要往下做。** 特別是畫面提到 `readout protection`（讀取保護）時：**不要按解除保護**，解除的同時會清空整顆晶片，原廠韌體就拿不回來了。

（只有一種情況可以重讀：讀到一半斷線，而且你**還沒做過第 3 節**。刪掉那個讀壞的檔，再讀一次。）

都符合的話，記下 Hash、把備份設成唯讀，再複製一份到別的地方（隨身碟或雲端）：

```powershell
(Get-FileHash backup1.bin).Hash | Out-File backup1-hash.txt
Set-ItemProperty backup1.bin IsReadOnly $true
Set-ItemProperty backup2.bin IsReadOnly $true
```

它是回到 ArduPilot 的唯一保證。

## 3. 清空，燒錄

先確認要燒的檔案沒有壞。這一步過了才清空：

```powershell
(Get-FileHash aet-h743-air-pro-step3.hex).Hash
Get-Content SHA256SUMS
```

第一行要和 `SHA256SUMS` 裡 `.hex` 那一行相同（大小寫不同沒關係）。

清空會刪掉晶片裡的 ArduPilot 和它的參數。ArduPilot 存參數的位置和 PX4 重疊，所以一定要全清。

```powershell
& $cli -c port=usb1 -e all
& $cli -c port=usb1 -w aet-h743-air-pro-step3.hex -v
```

最後要看到驗證成功（`verified successfully`）。

## 4. 開機

拔掉 USB，**不要按 BOOT**，再插上。照順序應該看到：

| 時間 | 燈 | 裝置管理員的「連接埠」 |
|---|---|---|
| 前 5 秒左右 | 綠燈閃 | 出現一個 COM 埠（bootloader） |
| 之後 | 綠燈停，藍燈快閃 | COM 埠消失一下再出現（PX4） |

兩次的 COM 號碼可能相同。藍燈快閃是「還不能解鎖」。這份韌體沒有感測器，一定是這樣。**紅燈亮著**代表開機時有錯，請把第 5 節的 `dmesg` 存下來。

燈的亮滅可能剛好相反：板子上的 LED 極性是推論來的，還沒實際看過。

## 5. 用 QGroundControl 連線

這塊板子沒有專屬的 USB 識別碼，QGroundControl **不會自動連上**，要手動加一次：

1. 左上角圖示 → **Application Settings** → **Comm Links** → **Add**。
2. Type 選 **Serial**，Serial Port 選藍燈開始快閃之後看到的那個 COM 埠，Baud Rate 選 115200。
3. 儲存後按 **Connect**。

連上後會有很多「感測器不見了」的警告，這是正常的。

到 **Analyze Tools** → **MAVLink Console**，輸入下面兩行，把結果存下來：

```
ver all
dmesg
```

`ver all` 裡要看到 `AEROEGGTECH_H743_AIR_PRO` 和 `v1.17.0`。

`dmesg` 裡有 `param import failed` 是正常的：晶片剛清空，還沒有存過參數，這個版本的 PX4 會當成讀取失敗。做完第 6 節就不該再出現，**還出現的話要回報**。

## 6. 測試參數會不會記住

在 MAVLink Console：

```
param set MAV_SYS_ID 7
param save
reboot
```

重新連線後輸入 `param show MAV_SYS_ID`，要是 7。拔插 USB 三次，每次都要是 7。

## 7. 還原 ArduPilot

請真的做一次，確認退得回去。進 DFU（第 1 節），**跳過第 2 節**，先確認備份沒有壞：

```powershell
(Get-FileHash backup1.bin).Hash
Get-Content backup1-hash.txt
```

兩行相同才繼續：

```powershell
& $cli -c port=usb1 -e all
& $cli -c port=usb1 -w backup1.bin 0x08000000 -v
```

拔掉重插，用 Mission Planner 連線，確認參數還在。確認之後要回到 PX4：重新進 DFU（第 1 節），跳過第 2 節，做第 3 節。

## 遇到問題

| 看到什麼 | 怎麼做 |
|---|---|
| 裝置管理員沒有 DFU 裝置 | 換 USB 線、換直接連主機板的 USB 孔，再試一次按 BOOT |
| `--list` 是空的，裝置管理員有未知裝置 | 重裝 STM32CubeProgrammer，它會附驅動程式 |
| 備份讀不出來 | 停下。不要清空，不要解除讀取保護 |
| 清空之後，燒錄失敗 | 板子沒有壞。重新進 DFU，跳過第 2 節，再做一次第 3 節 |
| 燒錄成功，但完全沒有燈、沒有 COM 埠 | 重新燒一次；還是一樣就照第 7 節還原，回報 |
| 紅燈亮著 | 韌體有跑，但開機時有錯。存下 `dmesg`，回報 |
| 只有綠燈一直閃，或一直重新開機 | bootloader 正常，韌體沒跑起來。如果之前是好的，可能是存參數時斷電，參數區壞了：進 DFU（第 1 節），跳過第 2 節，**先清空再燒**（第 3 節），參數會不見。只重燒、不清空沒有用。還是一樣就回報 |
| QGroundControl 選了埠卻連不上 | 可能連得太早，連到 bootloader。插上後等 10 秒再連 |

## 請回報這些

1. `backup1.bin` 和 `backup2.bin` 的 Hash 是否相同
2. 開機時每個燈的顏色和順序（錄一段影片最清楚）
3. `ver all` 和 `dmesg` 的文字
4. 參數測試、還原 ArduPilot 有沒有成功
5. 和這份說明不一樣的地方
