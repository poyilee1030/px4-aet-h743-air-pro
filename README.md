# PX4 for 飛蛋 AET-H743-AIR-PRO

把 PX4 v1.17.0 移植到 AeroEggTech（飛蛋）AET-H743-AIR-PRO 飛控。這是個人移植，不是飛蛋或 PX4 官方的產品。

> **不能飛。** 目前還沒有任何 Air Pro 韌體在實機上跑過。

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
| 實機 | 還沒測 |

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
git checkout e103a5d        # 第一次燒錄用 Step 3 的最小韌體：這是它合併時的版本
# 那時用的是 PX4 v1.18.0，這兩個檔案換成現在的，才會編出 v1.17.0
git checkout main -- scripts/env.sh boards/aeroeggtech/h743-air-pro/src/hw_config.h
scripts/package.sh 3        # 3 是「做到第 3 步」，約 2 分鐘
git checkout main
# 那時只做 .hex，轉成 dfu-util 用的 .bin，並更新校驗碼。附的 flash-win11.md 是舊的，不要照它做
(cd .work/out/release-step3 && arm-none-eabi-objcopy -I ihex -O binary --gap-fill 0xff aet-h743-air-pro-step3.{hex,bin} && sha256sum *.bin *.hex *.px4 > SHA256SUMS)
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

## 授權

BSD-3-Clause。腳位資料參考 ArduPilot 的公開定義，只取事實，沒有複製程式碼。
