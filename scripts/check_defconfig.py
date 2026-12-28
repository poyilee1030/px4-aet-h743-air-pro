#!/usr/bin/env python3
"""核對：defconfig 裡寫的每一項，NuttX 真的採用了。

用法: python3 scripts/check_defconfig.py <defconfig> <編譯時產生的 .config>

NuttX 的設定有相依關係。前提不成立的項目會被直接丟掉，沒有錯誤也沒有警告，編譯照樣成功。
Step 4 就這樣中過：最小韌體沒有開任何 UART，SERIAL_TERMIOS 因此不算數，
結果 USB 認得到、卻完全沒有回應，上了真板子才發現。
結束碼：0 = 全部採用；1 = 有被丟掉或改掉的；2 = 檔案有問題。
"""
import re
import sys
from pathlib import Path


def parse(text):
    """回傳 {名稱: 值}。寫成「# CONFIG_X is not set」的，值是 None。"""
    out = {}
    for line in text.splitlines():
        if m := re.fullmatch(r'(CONFIG_\w+)=(.*)', line.strip()):
            out[m[1]] = m[2]
        elif m := re.fullmatch(r'# (CONFIG_\w+) is not set', line.strip()):
            out[m[1]] = None
    return out


def problems(want, got):
    bad = []
    for k, v in want.items():
        now = got.get(k)
        if v == now:
            continue
        if v is None:
            bad.append(f'{k}: 設定要關掉，實際是 {now}')
        elif now is None:
            bad.append(f'{k}={v}: 沒有被採用，可能少開了它需要的東西（查 NuttX 的 Kconfig）')
        else:
            bad.append(f'{k}={v}: 實際變成 {now}')
    return bad


def main():
    if len(sys.argv) != 3:
        print(f'用法: {sys.argv[0]} <defconfig> <.config>', file=sys.stderr)
        sys.exit(2)
    try:
        want, got = (parse(Path(p).read_text(encoding='utf-8')) for p in sys.argv[1:])
    except OSError as e:
        print(f'錯誤: {e}', file=sys.stderr)
        sys.exit(2)
    if not want or not got:
        print('錯誤: 讀不到任何設定，檔案給錯了嗎？', file=sys.stderr)
        sys.exit(2)
    bad = problems(want, got)
    for b in bad:
        print('不符  ' + b)
    sys.exit(bool(bad))


if __name__ == '__main__':
    main()
