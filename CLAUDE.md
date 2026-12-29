# 給 agent 和新 session 的入口

把 PX4 v1.17.0 移植到飛蛋 AET-H743-AIR-PRO。先讀 `ROADMAP.md`（規則在第 5 節），再讀 `docs/baseline.md` 最後一段。

## 指令（都在 repo 根目錄執行）

| 要做的事 | 指令 | 時間 |
|---|---|---|
| 建環境、補齊缺的東西 | `scripts/setup.sh` | 第一次約 2 分鐘，之後約 10 秒 |
| 編譯一個目標 | `scripts/build.sh <廠商>_<板子>_default` | 約 2 分鐘 |
| 和基線比對 | `scripts/baseline.sh` | 約 9 分鐘 |
| 檢查腳本自己的行為 | `tests/test_scripts.sh` | 約 1.5 分鐘 |
| 做出可以燒的檔案（三種儲存時脈） | `scripts/package.sh <做到第幾步>` | 約 6 分鐘 |
| 做出第一次燒錄用的最小韌體 | `scripts/package_minimal.sh` | 約 1 分鐘 |
| 核對 defconfig 每一項都有被採用 | `python3 scripts/check_defconfig.py <defconfig> <.config>`（`build.sh` 會自動跑） | 1 秒 |
| 檢查上面那支工具 | `python3 tests/test_check_defconfig.py` | 1 秒 |
| 編譯並跑完所有核對 | `scripts/verify.sh <做到第幾步>`（`package.sh` 也會先跑它） | 約 2 分鐘 |
| 檢查合併檔工具 | `python3 tests/test_make_hex.py` | 1 秒 |
| 核對韌體的腳位 | `python3 scripts/check_pins.py <elf> --step <做到第幾步>`，bootloader 用 `--bootloader` | 1 秒 |
| 檢查核對工具自己 | `python3 tests/test_check_pins.py`（要先編過 holybro_kakuteh7 的兩個目標和 Air Pro 的韌體） | 1 秒 |
| 核對開機腳本 | `python3 scripts/check_startup.py <elf> --step <做到第幾步>` | 1 秒 |
| 檢查開機腳本核對工具和方向換算 | `python3 tests/test_startup.py` | 約 5 秒 |
| 模擬起飛、停留、降落 | `scripts/sim.sh [參數=值 ...]` | 第一次約 5 分鐘，之後約 1 分鐘 |
| 檢查模擬的判斷 | `python3 tests/test_sim_flight.py` | 1 秒 |
| 核對測試說明裡的指令 | `python3 scripts/check_guide.py docs/bench-test.md <elf>`（`package.sh` 會跑） | 1 秒 |
| 檢查上面那支工具 | `python3 tests/test_check_guide.py`（要先編過 Air Pro 的韌體） | 1 秒 |
| 從電腦打飛控的指令（要先接上板子、關掉 QGroundControl） | `.work/venv/bin/python scripts/nsh.py 'ver all' 'dmesg'` | 幾秒 |
| 實機檢查 IMU 方向和氣壓計 | `.work/venv/bin/python scripts/bench_sensors.py [--csv 檔]`，`--replay 檔` 不用板子 | 約 2 分鐘，要人動手 |
| 檢查上面兩支工具 | `python3 tests/test_bench_sensors.py && python3 tests/test_nsh.py` | 約 4 秒 |
| 重新產生腳位對照表 | `python3 scripts/pinout.py`，只檢查加 `--check` | 1 秒 |
| 看韌體裡的開機腳本 | `python3 scripts/fwromfs.py <elf> [檔名]` | 1 秒 |
| 產生教學頁 | `python3 scripts/build_book.py` | 1 秒 |
| 檢查教學頁 | `python3 scripts/build_book.py --check && python3 scripts/check_book.py docs` | 1 秒 |
| 做教學影片 | `step_videos/make.sh stepNN`（第一次先跑 `bash step_videos/engine/setup.sh`） | 一章 2 到 4 分鐘 |
| 寫影片時看定格圖和檢查 | `step_videos/make.sh stepNN look` | 約 1.5 分鐘 |

- `WORK_DIR`：PX4 原始碼和產物放哪裡，預設 `.work/`。
- `SD_CLOCK_HZ`：儲存晶片的時脈上限（Hz），不設就是 10000000。實際時脈是 96 MHz 除以 2 的次方，核對工具會印出來。
- `BUILD_TIMEOUT`：每個目標最多編幾秒，預設 1500。
- 版本只寫在 `scripts/env.sh`。不要在別處再寫一次。

## 慣例

- 一個 Step = 一個 branch（`step-N`）= 一個 PR，標題 `step-N: <一句話目標>`，用 merge commit 合併。
- 不 fork PX4，也不直接改 `.work/px4`：每次編譯都會還原。要改的東西放 `boards/`。
- `docs/baseline.md` 只在最後面追加，不改舊數字。
- `docs/*.html` 是產生的，要改就改 `docs/_src/`。實跑輸出錄在 `docs/_src/out/`，不准手寫。
- 每章第一行的 `rev`：PR 進行中是 `null`，合併後用一個只改 docs 的 commit 填入合併 commit。
- 對外一律寫清楚驗證程度：「只編譯過」、「實機通過」、「還沒測」。
- 改板級設定的 PR，一定要跑 `scripts/verify.sh`。規格要改就改 `docs/pins.csv` 或 `docs/startup.csv`，並寫明來源；改了 `pins.csv` 要重新產生 `docs/pinout.md`。
- 韌體多了功能或步數往前走，`docs/bench-test.md` 要跟著改（檔名也是），不然 `package.sh` 不打包。
- IMU 的方向不准照抄 ArduPilot 的名稱，要用 `scripts/rotation.py` 換算。
- 編好的韌體不進 repo（USB 用的是測試識別碼，見 ROADMAP D4）。
- defconfig 的項目前提不成立時，NuttX 會直接丟掉，不報錯。`build.sh` 現在會擋；要加例外之前，先查它的 Kconfig 少了什麼。
- `board.h` 的巨集改名不會報錯，NuttX 只會悄悄用預設值。改之前先在 NuttX 的程式裡搜尋有沒有人讀它。
- `step_videos/`：每章的旁白 `narr.py`、畫面 `spec.js` 和 `scenes.js`，`engine/` 是共用工具。`*.mp4`、`build/`、`venv/` 不進 repo。影片引用的章釘在 `narr.py` 的 `DOC=…@commit`；改章不用重做影片。做影片時發現章寫錯，記在 `step_videos/errata.md`，並在影片裡更正。
- `step_videos/engine/` 的 `core.js`、`templates.js`、`film.html` 一改，每一支影片的快取都會失效、要全部重畫。
- 腳位資料來自 ArduPilot（GPLv3）：只取事實，不複製它的程式碼或文字。

## 正在執行中的腳本不要改

bash 是邊跑邊讀檔。`baseline.sh` 跑到一半時改 `build.sh`，後半段會讀到錯位的內容。要同時改和跑，先 `git archive HEAD | tar x -C <別的資料夾>`，從那裡跑。
