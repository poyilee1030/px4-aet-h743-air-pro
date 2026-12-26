#!/usr/bin/env python3
"""從編好的韌體 ELF 讀出開機腳本，還有這個韌體認得哪些指令和參數。

用法: python3 scripts/fwromfs.py <韌體.elf>                列出裡面的檔案和指令
      python3 scripts/fwromfs.py <韌體.elf> <檔名結尾>     印出那個檔案，例如 rc.board_sensors

PX4 把開機腳本壓縮後放進韌體，叫 CROMFS。這裡照 NuttX 的格式解開，看的是真的會被執行的那一份：
原始碼裡的註解已經被拿掉，沒被編進去的檔案也不會出現。
結束碼：0 = 成功；2 = 檔案有問題。
"""
import struct
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import fwpins  # noqa: E402

DIR, LINK, FILE = 0x4000, 0xA000, 0x8000


class Image:
    """一塊連續的記憶體內容，用符號名稱從 ELF 找出來。"""

    def __init__(self, elf_path):
        self.elf = fwpins.Elf(elf_path)
        self.syms, self.params = {}, None
        self.names = set()   # 所有符號的名字，包括沒有大小的
        for line in fwpins.run('arm-none-eabi-nm', '-S', str(elf_path)).splitlines():
            f = line.split()
            self.names.add(f[-1])
            if len(f) == 4:
                self.syms[f[3]] = (int(f[0], 16), int(f[1], 16))

    def symbol(self, name):
        if name not in self.syms:
            fwpins.die(f'ELF 裡沒有 {name}')
        addr, size = self.syms[name]
        for a, b in self.elf.secs:
            if a <= addr and addr + size <= a + len(b):
                return b[addr - a:addr - a + size]
        fwpins.die(f'{name} 不在會燒進晶片的區段裡')

    def cstr(self, addr):
        for a, b in self.elf.secs:
            if a <= addr < a + len(b):
                return b[addr - a:b.index(b'\0', addr - a)].decode()
        fwpins.die(f'位址 {addr:#x} 不在會燒進晶片的區段裡')


def lzf(src, size):
    """解開一段 LZF：控制碼小於 32 是「照抄 n+1 個 byte」，其他是「往回 d 個 byte，複製 n+2 個」。"""
    out, i = bytearray(), 0
    while i < len(src):
        c = src[i]; i += 1
        if c < 32:
            out += src[i:i + c + 1]; i += c + 1
            continue
        n = c >> 5
        if n == 7:
            n += src[i]; i += 1
        back = ((c & 31) << 8 | src[i]) + 1; i += 1
        for _ in range(n + 2):
            out.append(out[-back])
    if len(out) != size:
        fwpins.die('CROMFS 解開的長度不對')
    return bytes(out)


def files(img):
    """回傳 {路徑: 內容}。"""
    d = img.symbol('g_cromfs_image')
    out, seen = {}, set()

    def content(off, size):
        data = b''
        while len(data) < size:
            if d[off:off + 2] != b'ZV':
                fwpins.die('CROMFS 的資料區塊開頭不對')
            if d[off + 2] == 0:
                n, = struct.unpack_from('>H', d, off + 3)
                data += d[off + 5:off + 5 + n]; off += 5 + n
            else:
                c, u = struct.unpack_from('>HH', d, off + 3)
                data += lzf(d[off + 7:off + 7 + c], u); off += 7 + c
        return data[:size]

    def walk(off, path, end):
        # 照格式，最後一個檔案的「下一個」該是 0；PX4 編出來的卻會指到上一層的下一個，所以碰到 end 就停。
        while off and off != end:
            mode, _, name, size, peer, u = struct.unpack_from('<HHIIII', d, off)
            name = d[name:d.index(b'\0', name)].decode()
            if mode & 0xF000 == DIR and name not in ('.', '..') and u not in seen:
                seen.add(u)
                walk(u, f'{path}/{name}', peer)
            elif mode & 0xF000 == FILE:
                out[f'{path}/{name}'] = content(u, size) if size else b''
            off = peer

    walk(struct.unpack_from('<I', d, 8)[0], '', len(d))
    return out


def commands(img):
    """韌體認得的指令。PX4 的每個驅動和模組都是一個指令，沒編進去就不在這裡。"""
    d = img.symbol('g_builtins')
    names = [img.cstr(p) for p, *_ in struct.iter_unpack('<IIII', d) if p]
    return set(names)


def has_param(img, name):
    """韌體的參數表裡有沒有這個名字。每一項是 8 bytes：名稱的位址，加上預設值。"""
    if img.params is None:
        d = img.symbol('_ZN3px4L10parametersE')
        img.params = {img.cstr(p) for p, _ in struct.iter_unpack('<II', d)}
    return name in img.params


def script(img, tail):
    found = [(p, c) for p, c in files(img).items() if p.endswith('/' + tail)]
    return found[0][1].decode() if found else None


if __name__ == '__main__':
    if len(sys.argv) not in (2, 3) or not Path(sys.argv[1]).is_file():
        fwpins.die(f'用法: {sys.argv[0]} <韌體.elf> [檔名結尾]')
    im = Image(sys.argv[1])
    if len(sys.argv) == 3:
        text = script(im, sys.argv[2])
        if text is None:
            fwpins.die(f'韌體裡沒有 {sys.argv[2]}')
        print(text, end='')
    else:
        for path, body in sorted(files(im).items()):
            print(f'{len(body):7d}  {path}')
        print('指令: ' + ' '.join(sorted(commands(im))))
