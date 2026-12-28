#!/usr/bin/env python3
"""把 bootloader 和韌體合併成一個檔案，一次燒完。

用法: python3 scripts/make_hex.py <bootloader.bin> <韌體.px4> <輸出.hex> [輸出.bin]

為什麼要合併：全新的板子上兩個都沒有，分兩次燒要自己填兩個位址，填錯就要從頭來。
.hex 檔每一段都帶著自己的位址，給 STM32CubeProgrammer 用。
.bin 沒有位址，內容相同，中間補滿 0xFF，整塊從 0x08000000 燒起，給 dfu-util 用。
合併之前先檢查，有一項不對就不產生檔案：
  - 兩段都放得下、不重疊，也沒有碰到最後 128 KB 的參數區
  - 兩段開頭都像是真的程式（堆疊在 RAM 裡，進入點在自己的範圍內）
  - .px4 裡的板子代號是 2508，免得把別塊板子的韌體燒進來
結束碼：0 = 成功；1 = 檢查沒過；2 = 用法或檔案有問題。
"""
import base64
import json
import struct
import sys
import zlib
from pathlib import Path

BOARD_ID = 2508
BOOT = (0x08000000, 0x08020000)    # 第 0 塊
APP = (0x08020000, 0x081E0000)     # 第 1 到 14 塊；第 15 塊是參數
# STM32H743 上可以放堆疊的記憶體：DTCM、AXI SRAM、SRAM1 到 SRAM3
RAM = ((0x20000000, 0x20020000), (0x24000000, 0x24080000), (0x30000000, 0x30048000))


def problems(name, data, lo, hi):
    """回傳這一段的問題，沒有就是空的。"""
    if len(data) < 8:
        return [f'{name} 只有 {len(data)} bytes，不是完整的程式']
    bad = []
    if len(data) > hi - lo:
        bad.append(f'{name} 有 {len(data)} bytes，超過可用的 {hi - lo}')
    # ARM 開機時讀前兩個字：堆疊頂端，和第一個要執行的位址（最低位元是 1，代表 Thumb 指令）。
    stack, entry = struct.unpack_from('<II', data)
    if not any(a < stack <= b for a, b in RAM):
        bad.append(f'{name} 的堆疊 {stack:#010x} 不在 RAM 裡')
    if not (entry & 1 and lo <= entry < min(hi, lo + len(data))):
        bad.append(f'{name} 的進入點 {entry:#010x} 不在自己的範圍內，可能燒到錯的位址')
    return bad


def hex_lines(addr, data):
    """Intel HEX：每行 16 bytes；位址的高 16 位元變了就先插一行 04。

    STM32H7 的 flash 一次要寫滿 32 bytes，所以結尾先用 0xFF（等於沒寫過）補滿，不依賴燒錄軟體自己補。
    """
    data = data.ljust(-(-len(data) // 32) * 32, b'\xff')
    def rec(typ, off, body):
        b = bytes([len(body), off >> 8, off & 255, typ]) + body
        return f':{b.hex().upper()}{-sum(b) & 255:02X}'
    high = None
    for i in range(0, len(data), 16):
        a = addr + i
        if a >> 16 != high:
            high = a >> 16
            yield rec(4, 0, struct.pack('>H', high))
        yield rec(0, a & 0xFFFF, data[i:i + 16])


def app_of(px4):
    return zlib.decompress(base64.b64decode(json.loads(px4)['image']))


def raw(boot, app):
    """整塊的內容，從 BOOT[0] 開始。結尾同樣補滿 32 bytes，理由見 hex_lines。"""
    return boot.ljust(APP[0] - BOOT[0], b'\xff') + app.ljust(-(-len(app) // 32) * 32, b'\xff')


def merge(boot, px4):
    """回傳 (問題清單, .hex 內容, 韌體大小)。"""
    meta = json.loads(px4)
    app = app_of(px4)
    bad = problems('bootloader', boot, *BOOT) + problems('韌體', app, *APP)
    if meta.get('board_id') != BOARD_ID:
        bad.append(f'韌體的板子代號是 {meta.get("board_id")}，不是 {BOARD_ID}')
    lines = [*hex_lines(BOOT[0], boot), *hex_lines(APP[0], app), ':00000001FF']
    return bad, '\n'.join(lines) + '\n', len(app)


def main():
    if len(sys.argv) not in (4, 5):
        print('用法: make_hex.py <bootloader.bin> <韌體.px4> <輸出.hex> [輸出.bin]', file=sys.stderr)
        sys.exit(2)
    try:
        boot, px4 = Path(sys.argv[1]).read_bytes(), Path(sys.argv[2]).read_text()
        bad, text, n = merge(boot, px4)
    except (OSError, ValueError, KeyError, zlib.error) as e:
        print(f'錯誤: 讀不懂輸入檔: {e}', file=sys.stderr)
        sys.exit(2)
    for b in bad:
        print('不對  ' + b, file=sys.stderr)
    if bad:
        sys.exit(1)
    Path(sys.argv[3]).write_text(text)
    if len(sys.argv) == 5:
        Path(sys.argv[4]).write_bytes(raw(boot, app_of(px4)))
    for name, (lo, hi), size in (('bootloader', BOOT, len(boot)), ('韌體', APP, n)):
        print(f'{name:<10} {lo:#010x} 到 {lo + size - 1:#010x}  {size:>9,} bytes，用掉 {size / (hi - lo):.1%}')
    print(f'參數區      {APP[1]:#010x} 之後沒有寫入任何東西')


if __name__ == '__main__':
    main()
