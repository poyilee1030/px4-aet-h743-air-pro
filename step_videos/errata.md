# 教學章勘誤

做影片時逐句查證發現的。影片裡已經更正，書也改了。影片引用的是改之前的版本（`narr.py` 的 `DOC` 釘在 `989dc52`）。

| 章節 | 原句 | 為什麼錯 | 正確 | 根據 | 已改 |
|---|---|---|---|---|---|
| 1.3 圖 1.2 | ② 上鎖：同時只准一個 build，第 33 行 | 圖在講 `build.sh`，但 `build.sh` 第 33 行是註解。這是另一個檔的行號 | `scripts/env.sh` 第 33 行（`build.sh` 第 18 行呼叫它） | `git show c6bfce6:scripts/env.sh` | 是 |
| 6.6 自我測驗第 2 題 | 「把 timer_config.cpp 的第一行和第二行對調」 | 說得不清楚。檔案裡有兩張表，前兩行是計時器表；對調那兩行，輸出編號不會變 | 要對調的是通道表 `timer_io_channels[]` 的前兩行，答案（PC6 變 PC7）才成立 | `timer_config.cpp@3a983e2` 45–62 行 | 是 |
| 9.3「讀程式又發現一個」 | 「這一版沒有參數可以調」 | v1.17.0 有 `SDLOG_DIRS_MAX`：超過這個數目的紀錄資料夾，開機時會先刪最舊的。把 `check_free_space()` 抽出來實測，設 0 時不刪也不記，設 2 時刪掉兩個、照常記錄 | 有 `SDLOG_DIRS_MAX` 可以用。它算的是資料夾的個數，不是大小，所以記錄之前還是要看剩多少。`docs/bench-test.md` 的「要自己清」和 `docs/baseline.md` 也是同一個說法 | `src/modules/logger/util.cpp`、`module.yaml`（v1.17.0）；`step_videos/step09/exp/log_cleanup.sh` | 是 |
| 9.4 常見錯誤第 2 格 | 「馬達線照原本 Betaflight 的順序」 | 這塊板子出廠是 ArduPlane，不是 Betaflight，「原本」不對 | 「馬達線照 Betaflight 的順序接」 | `docs/baseline.md` 的 Step 4；`docs/bench-test.md` 4.3 | 是 |
