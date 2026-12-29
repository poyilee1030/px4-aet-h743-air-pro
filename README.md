# PX4 for 飛蛋 AET-H743-AIR-PRO

把 PX4 v1.17.0 移植到 AeroEggTech（飛蛋）AET-H743-AIR-PRO 飛控。這是個人移植，不是飛蛋或 PX4 官方的產品。

> **不能飛。** 完整測試版在一塊板子上開過機，感測器通過；馬達、飛行紀錄、遙控都還沒在實機測過。

## 目前進度

| 項目 | 狀態 |
|---|---|
| 編譯環境可重建 | 只在一台 Ubuntu 24.04 上驗過 |
| 參考板（Kakute H7、MicoAir743 v2）編譯 | 編譯過，兩次結果相同 |
| 腳位規格表與自動核對 | 58 支腳有出處；工具用 Kakute H7 的韌體驗過 |
| Air Pro 最小韌體（燈、USB、參數） | 編譯過，腳位核對全部符合 |
| 兩顆 IMU、氣壓計、電池量測 | 編譯過，腳位和開機腳本核對符合，方向換算用 10 組已知答案驗過 |
| 10 路輸出、蜂鳴器 | 編譯過，輸出編號和計時器核對符合，開機時先拉低 |
| 板載儲存、飛行紀錄 | 編譯過，掛載失敗時會改用記憶體開機；能不能讀寫要實機才知道 |
| 遙控（ELRS）、GPS、數傳、CAN、圖傳字幕、外接羅盤 | 編譯過，54 支腳全部核對符合；還沒接過任何設備 |
| 完整測試版（三種儲存時脈） | 編譯過；從空的資料夾重建，每個檔案都逐 byte 相同 |
| 飛控程式本身 | PX4 內建模擬裡，四軸自己起飛、停留、降落。**模擬的不是 Air Pro，驗不到板子** |
| 實機：備份、燒錄、開機、連線、存參數、還原 ArduPilot | **實機通過**（最小韌體，2026-12-28，一塊板子；斷電重開 2 次） |
| 實機：完整測試版開機、兩顆 IMU 的讀值和方向、氣壓計、QGroundControl 連線、參數斷電後還在 | **實機通過**（2026-12-29，一塊板子，只插 USB）。舉高的距離是目測，氣壓計的準確度沒有驗證 |
| 實機：馬達、飛行紀錄、遙控、電池量測 | 還沒測 |
| 實機：儲存晶片、GPS、外接羅盤、CAN、字幕晶片 | 開機時有掛載或找到，功能還沒測 |

完整規劃在 [ROADMAP.md](ROADMAP.md)，每一步的教學頁從 [docs/index.html](docs/index.html) 開始（下載後用瀏覽器開）。

## 編譯

需要 Ubuntu 24.04，約 5 GB 空間。

```bash
git clone https://github.com/poyilee1030/px4-aet-h743-air-pro
cd px4-aet-h743-air-pro
scripts/setup.sh                                  # 裝套件、下載 PX4，可重複執行。以前抓過別的 PX4 版本的話，先刪掉 .work/px4
scripts/build.sh holybro_kakuteh7_bootloader      # 先編一個小的，確認環境可用
```

產物在 `.work/out/<目標>/`。

## 做出可以燒的 Air Pro 韌體

```bash
scripts/package_minimal.sh  # 第一次燒錄用的最小韌體，約 1 分鐘
```

上面的版本燒過、也退回過 ArduPilot 之後，才輪到功能齊全的測試版：

```bash
scripts/package.sh 9        # 約 6 分鐘，會編出三種儲存時脈
```

數字要和原始碼做到的步數相同，不同的話核對會不過，不會產生檔案。產物在 `.work/out/release-step<N>/`。

- 第一次燒錄之前一定要先備份：[docs/flash-ubuntu.md](docs/flash-ubuntu.md)
- 測試版怎麼在桌上測：[docs/bench-test.md](docs/bench-test.md)
- 每支腳接到哪裡：[docs/pinout.md](docs/pinout.md)

## 在電腦裡模擬飛一次

```bash
scripts/sim.sh              # 第一次約 5 分鐘，之後約 1 分鐘
```

用的是同一份 PX4 原始碼和它內建的模擬器，不需要圖形介面。它會自己飛完、判斷合不合格、收掉程序。

USB 識別碼用的是測試號碼，不該隨成品散布，所以這個 repo 不提供編好的檔案。

## 內容

| 路徑 | 做什麼 |
|---|---|
| `boards/` | 板級設定，編譯時疊到 PX4 上 |
| `scripts/` | 建環境、編譯、量基線、核對腳位、打包、模擬飛行、產生教學頁 |
| `tests/` | 檢查腳本和核對工具自己的行為 |
| `docs/pins.csv` | Air Pro 每支腳接什麼，附來源 |
| `docs/startup.csv` | 開機時該啟動哪些驅動、預設參數該是多少，附來源 |
| `docs/flash-ubuntu.md` | Ubuntu 的備份、燒錄、還原步驟 |
| `docs/bench-test.md` | 測試版的拆槳測試步驟，指令都和韌體核對過 |
| `docs/pinout.md` | 給人看的腳位對照表，由 `docs/pins.csv` 產生 |
| `docs/baseline.md` | 每一步量到的數字與踩過的坑，只追加 |
| `step_videos/` | 十章教學影片的原始檔：旁白、畫面、製作工具 |

## 教學影片

每章一支，7 到 13 分鐘，中文旁白加字幕。影片檔不放進 repo，要自己做：

```bash
bash step_videos/engine/setup.sh    # 第一次。缺什麼會列出來（ffmpeg、node、Chrome、中文字型）
step_videos/make.sh step01          # 一章約 2 到 4 分鐘，做好在 step_videos/step01/step01_complete.mp4
```

旁白用 edge-tts 合成，文字會送到微軟的服務，要連網。

## 授權

BSD-3-Clause。腳位資料參考 ArduPilot 的公開定義，只取事實，沒有複製程式碼。
