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
