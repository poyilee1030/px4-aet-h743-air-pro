#!/usr/bin/env python3
"""檢查 make_hex.py：產生的 .hex 對不對，壞的輸入會不會被擋下。

用法: python3 tests/test_make_hex.py
.hex 的答案由 arm-none-eabi-objcopy 解回來比，不用自己寫的程式驗自己。
"""
import base64
import json
import struct
import subprocess
import sys
import tempfile
import unittest
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'scripts'))
import make_hex  # noqa: E402


def program(size, base, stack=0x24010000, entry=None):
    # 內容用固定的假資料，長度故意不是 16 的倍數。
    return struct.pack('<II', stack, base + 0x201 if entry is None else entry) + (bytes(range(251)) * (size // 251 + 1))[:size - 8]


def px4(app, board=2508):
    return json.dumps({'board_id': board, 'image': base64.b64encode(zlib.compress(app)).decode()})


BOOT, APP = program(39593, 0x08000000), program(200003, 0x08020000)


class MakeHex(unittest.TestCase):
    def test_objcopy_reads_back_the_same_bytes(self):
        bad, text, _ = make_hex.merge(BOOT, px4(APP))
        self.assertEqual(bad, [])
        with tempfile.TemporaryDirectory() as d:
            h, b = Path(d, 'a.hex'), Path(d, 'a.bin')
            h.write_text(text)
            subprocess.run(['arm-none-eabi-objcopy', '-I', 'ihex', '-O', 'binary', '--gap-fill', '0xFF', h, b], check=True)
            self.assertEqual(b.read_bytes(), BOOT.ljust(0x20000, b'\xff') + APP.ljust(200032, b'\xff'))
            out = subprocess.run(['arm-none-eabi-objdump', '-h', h], check=True, capture_output=True, text=True).stdout
        self.assertIn('08000000', out)
        self.assertIn('08020000', out)

    def test_bin_has_the_same_content_as_hex(self):
        # .bin 沒有位址，整塊從 0x08000000 燒起，所以中間的空隙和結尾都要補好。拿 objcopy 從 .hex 轉出來的比。
        with tempfile.TemporaryDirectory() as d:
            Path(d, 'b').write_bytes(BOOT); Path(d, 'p').write_text(px4(APP)); h, b, want = (Path(d, x) for x in ('o.hex', 'o.bin', 'w.bin'))
            subprocess.run([sys.executable, ROOT / 'scripts/make_hex.py', Path(d, 'b'), Path(d, 'p'), h, b], check=True, capture_output=True)
            subprocess.run(['arm-none-eabi-objcopy', '-I', 'ihex', '-O', 'binary', '--gap-fill', '0xFF', h, want], check=True)
            self.assertEqual(b.read_bytes(), want.read_bytes())

    def rejected(self, word, boot=BOOT, app=APP, board=2508):
        bad = make_hex.merge(boot, px4(app, board))[0]
        self.assertTrue(any(word in b for b in bad), bad)

    def test_limits_match_the_board_files(self):
        b = ROOT / 'boards/aeroeggtech/h743-air-pro'
        proto = json.loads((b / 'firmware.prototype').read_text())
        self.assertEqual(proto['board_id'], make_hex.BOARD_ID)
        self.assertEqual(proto['image_maxsize'], make_hex.APP[1] - make_hex.APP[0])
        self.assertIn(f'{{15, 128 * 1024, {make_hex.APP[1]:#010X}}}'.replace('0X', '0x'), (b / 'src/init.c').read_text())

    def test_firmware_reaching_the_parameter_sector(self):
        self.rejected('超過', app=program(0x1C0001, 0x08020000))

    def test_firmware_exactly_full_is_fine(self):
        self.assertEqual(make_hex.merge(BOOT, px4(program(0x1C0000, 0x08020000)))[0], [])

    def test_bootloader_too_big(self):
        self.rejected('超過', boot=program(0x20001, 0x08000000))

    def test_other_board(self):
        self.rejected('板子代號', board=1054)

    def test_swapped_files(self):
        self.rejected('進入點', boot=APP)
        self.rejected('進入點', app=BOOT)

    def test_garbage(self):
        self.rejected('堆疊', app=b'\xff' * 1000)
        self.rejected('不是完整的程式', boot=b'')

    def test_nothing_written_when_rejected(self):
        with tempfile.TemporaryDirectory() as d:
            Path(d, 'b').write_bytes(BOOT); Path(d, 'p').write_text(px4(APP, 1)); out, raw = Path(d, 'o.hex'), Path(d, 'o.bin')
            r = subprocess.run([sys.executable, ROOT / 'scripts/make_hex.py', Path(d, 'b'), Path(d, 'p'), out, raw], capture_output=True)
            self.assertEqual((r.returncode, out.exists(), raw.exists()), (1, False, False))


if __name__ == '__main__':
    unittest.main()
