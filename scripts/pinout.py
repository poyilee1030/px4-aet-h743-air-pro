#!/usr/bin/env python3
"""從 docs/pins.csv 產生給人看的腳位對照表 docs/pinout.md。

用法: python3 scripts/pinout.py            重新產生
      python3 scripts/pinout.py --check    只檢查 docs/pinout.md 是不是最新的，不改檔案
結束碼：0 = 成功或已是最新；1 = 過期了；2 = 分組和 docs/pins.csv 對不起來。
"""
import csv
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'docs/pinout.md'
GROUPS = [  # (標題, 怎麼在 PX4 裡叫它, 用途欄開頭是這些字的腳位)
    ('馬達輸出', 'PWM_MAIN 1 到 10；同一個計時器的輸出只能用同一種訊號', ['輸出 ']),
    ('數傳', 'TEL1，/dev/ttyS0', ['數傳']),
    ('GPS', 'GPS1，/dev/ttyS1', ['GPS']),
    ('遙控（ELRS、SBUS）', 'RC，/dev/ttyS2', ['遙控']),
    ('調參', 'TEL2，/dev/ttyS3，預設沒有打開', ['調參']),
    ('圖傳', 'TEL3，/dev/ttyS4，數位圖傳的字幕', ['圖傳']),
    ('外接 I2C', 'I2C 1', ['外接羅盤']),
    ('CAN', 'UAVCAN，預設沒有打開', ['CAN']),
    ('電池', 'BAT1、BAT2', ['電池']),
    ('IMU1 ICM-45686', 'SPI 1，icm45686', ['IMU1']),
    ('IMU2 BMI270', 'SPI 4，bmi270', ['IMU2']),
    ('氣壓計 SPA06-003', 'I2C 2，spa06', ['氣壓計']),
    ('儲存晶片', 'SPI 3，/dev/mmcsd0', ['SD NAND']),
    ('類比字幕晶片 AT7456E', 'SPI 2，atxxxx', ['OSD']),
    ('燈、蜂鳴器、相機切換', '', ['紅燈', '綠燈', '藍燈', '蜂鳴器', '相機']),
    ('USB 和除錯', '', ['USB', '除錯']),
    ('板子上有，但這版韌體沒有用', '', ['類比 RSSI', 'WS2812']),
]


def render(rows):
    out = ['# 腳位對照表', '',
           '> 由 `scripts/pinout.py` 從 `docs/pins.csv` 產生，不要直接改這份檔案。',
           '> 韌體真的照這張表設定腳位，這點核對過。**表和實際的電路板一不一樣，還沒有在實機上確認。**', '']
    left = list(rows)
    for title, px4, keys in GROUPS:
        mine = [r for r in left if any(r['use'].startswith(k) for k in keys)]
        if not mine:
            print(f'錯誤: 「{title}」沒有任何腳位', file=sys.stderr); sys.exit(2)
        left = [r for r in left if r not in mine]
        out += [f'## {title}', ''] + ([f'PX4 裡的名稱：{px4}', ''] if px4 else [])
        out += ['| 腳位 | 晶片功能 | 用途 | 資料來源 | 備註 |', '|---|---|---|---|---|']
        out += [f'| {r["pin"]} | {r["func"]} | {r["use"]} | {r["source"]} | {r["note"]} |' for r in mine] + ['']
    if left:
        print('錯誤: 這些腳位不知道該放哪一組: ' + '、'.join(r['pin'] for r in left), file=sys.stderr); sys.exit(2)
    return '\n'.join(out) + '\n資料來源：PR35612 是 ArduPilot 給 Air Pro 的定義（還沒合併），Air 是同系列的姊妹板，照片是外殼標示。\n'


def main():
    if sys.argv[1:] not in ([], ['--check']):
        print(__doc__, file=sys.stderr); sys.exit(2)
    text = render(list(csv.DictReader((ROOT / 'docs/pins.csv').read_text(encoding='utf-8').splitlines())))
    if not sys.argv[1:]:
        OUT.write_text(text, encoding='utf-8')
        print(f'寫好 {OUT.relative_to(ROOT)}')
    elif not OUT.is_file() or OUT.read_text(encoding='utf-8') != text:
        print('錯誤: docs/pinout.md 過期了，執行 python3 scripts/pinout.py', file=sys.stderr); sys.exit(1)


if __name__ == '__main__':
    main()
