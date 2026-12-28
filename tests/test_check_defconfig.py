#!/usr/bin/env python3
"""檢查 check_defconfig.py：設定檔寫了、NuttX 卻沒採用的，要報出來。

用法: python3 tests/test_check_defconfig.py
結束碼：0 = 全過；1 = 有沒過的。
"""
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def run(want, got):
    with tempfile.TemporaryDirectory() as d:
        a, b = Path(d, 'defconfig'), Path(d, '.config')
        a.write_text(want)
        if got is not None:
            b.write_text(got)
        r = subprocess.run([sys.executable, ROOT / 'scripts/check_defconfig.py', a, b], capture_output=True, text=True)
    return r.returncode, r.stdout + r.stderr


class CheckDefconfig(unittest.TestCase):
    def test_the_one_that_silenced_usb(self):
        # Step 4 真的發生過：沒有開任何 UART，這一行就不算數，USB 序列埠因此完全沒有回應。
        rc, out = run('CONFIG_CDCACM=y\nCONFIG_SERIAL_TERMIOS=y\n', 'CONFIG_CDCACM=y\n# CONFIG_16550_UART is not set\n')
        self.assertEqual(rc, 1)
        self.assertIn('CONFIG_SERIAL_TERMIOS=y', out)
        self.assertNotIn('CONFIG_CDCACM', out)

    def test_all_kept(self):
        self.assertEqual(run('# 註解\n\nCONFIG_A=y\nCONFIG_B="x y"\n', 'CONFIG_B="x y"\nCONFIG_A=y\nCONFIG_C=3\n')[0], 0)

    def test_value_replaced(self):
        rc, out = run('CONFIG_SIZE=600\n', 'CONFIG_SIZE=256\n')
        self.assertEqual(rc, 1)
        self.assertIn('256', out)

    def test_asked_to_be_off_but_is_on(self):
        rc, out = run('# CONFIG_A is not set\n', 'CONFIG_A=y\n')
        self.assertEqual(rc, 1)
        self.assertIn('CONFIG_A', out)

    def test_asked_to_be_off_and_unavailable_is_fine(self):
        self.assertEqual(run('# CONFIG_A is not set\nCONFIG_B=y\n', 'CONFIG_B=y\n')[0], 0)

    def test_missing_or_empty_is_not_a_pass(self):
        # Python 自己找不到腳本時也回 2，所以連訊息一起看。
        for want, got in (('CONFIG_A=y\n', None), ('', 'CONFIG_A=y\n')):
            rc, out = run(want, got)
            self.assertEqual(rc, 2)
            self.assertIn('錯誤:', out)


if __name__ == '__main__':
    unittest.main()
