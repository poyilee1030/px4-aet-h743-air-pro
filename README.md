# PX4 for 飛蛋 AET-H743-AIR-PRO

把 PX4 v1.18.0 移植到 AeroEggTech（飛蛋）AET-H743-AIR-PRO 飛控。這是個人移植，不是飛蛋或 PX4 官方的產品。

> **不能飛。** 目前還沒有任何 Air Pro 韌體在實機上跑過。

## 目前進度

| 項目 | 狀態 |
|---|---|
| 編譯環境可重建 | 只在一台 Ubuntu 24.04 上驗過 |
| 參考板（Kakute H7、MicoAir743 v2）編譯 | 編譯過，兩次結果相同 |
| 腳位規格表與自動核對 | 58 支腳有出處；工具用 Kakute H7 的韌體驗過 |
| Air Pro 最小韌體（燈、USB、參數） | 編譯過，腳位核對全部符合 |
| 兩顆 IMU、氣壓計、電池量測 | 編譯過，腳位和開機腳本核對符合，方向換算用 9 組已知答案驗過 |
| 10 路輸出、蜂鳴器 | 編譯過，輸出編號和計時器核對符合，開機時先拉低 |
| 板載儲存、飛行紀錄 | 編譯過，掛載失敗時會改用記憶體開機；能不能讀寫要實機才知道 |
| 遙控（ELRS）、GPS、數傳、CAN、圖傳字幕、外接羅盤 | 編譯過，55 支腳全部核對符合；還沒接過任何設備 |
| 實機 | 還沒測 |

完整規劃在 [ROADMAP.md](ROADMAP.md)，每一步的教學頁從 [docs/index.html](docs/index.html) 開始（下載後用瀏覽器開）。

## 編譯

需要 Ubuntu 24.04，約 5 GB 空間。

```bash
git clone https://github.com/poyilee1030/px4-aet-h743-air-pro
cd px4-aet-h743-air-pro
scripts/setup.sh                                  # 裝套件、下載 PX4，可重複執行
scripts/build.sh holybro_kakuteh7_bootloader      # 先編一個小的，確認環境可用
```

產物在 `.work/out/<目標>/`。

## 做出可以燒的 Air Pro 韌體

```bash
git checkout e103a5d        # 第一次燒錄用 Step 3 的最小韌體：這是它合併時的版本
scripts/package.sh 3        # 3 是「做到第 3 步」，約 2 分鐘
git checkout main
```

第 5 步以後目前只能用 `scripts/verify.sh <步數>` 編譯和核對。燒錄說明還沒寫到那裡，`package.sh` 會拒絕打包，等 Step 9。

儲存晶片要試比較慢的時脈時，前面加 `SD_CLOCK_HZ=5000000`（單位 Hz，第 7 步以後才有用）。

數字要和原始碼做到的步數相同，不同的話核對會不過，不會產生檔案。產物在 `.work/out/release-step3/`。燒錄之前一定要先備份，步驟在 [docs/flash-win11.md](docs/flash-win11.md)。

USB 識別碼用的是測試號碼，不該隨成品散布，所以這個 repo 不提供編好的檔案。

## 內容

| 路徑 | 做什麼 |
|---|---|
| `boards/` | 板級設定，編譯時疊到 PX4 上 |
| `scripts/` | 建環境、編譯、量基線、核對腳位、打包、產生教學頁 |
| `tests/` | 檢查腳本和核對工具自己的行為 |
| `docs/pins.csv` | Air Pro 每支腳接什麼，附來源 |
| `docs/startup.csv` | 開機時該啟動哪些驅動、預設參數該是多少，附來源 |
| `docs/flash-win11.md` | Win11 的備份、燒錄、還原步驟 |
| `docs/baseline.md` | 每一步量到的數字與踩過的坑，只追加 |

## 授權

BSD-3-Clause。腳位資料參考 ArduPilot 的公開定義，只取事實，沒有複製程式碼。
