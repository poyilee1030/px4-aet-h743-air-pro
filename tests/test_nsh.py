#!/usr/bin/env python3
"""檢查 nsh.py 挑序列埠和判斷「指令跑完了沒」。不需要板子。

用法: python3 tests/test_nsh.py
"""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / 'scripts'))
from nsh import find_port, finished  # noqa: E402

D = '/dev/serial/by-id/usb-'
APP, BOOT = D + 'AeroEggTech_PX4_AET-H743-AIR-PRO_0-if00', D + 'AeroEggTech_PX4_BL_AET-H743-AIR-PRO_0-if00'


class Port(unittest.TestCase):
    def test_app(self): self.assertEqual(find_port([APP]), APP)
    def test_bootloader_is_not_the_app(self): self.assertIsNone(find_port([BOOT]))
    def test_other_device(self): self.assertIsNone(find_port([D + 'FTDI_FT232R-if00', APP][:1]))
    def test_two_boards_is_unclear(self): self.assertIsNone(find_port([APP, APP + '2']))
    def test_none(self): self.assertIsNone(find_port([]))


class Finished(unittest.TestCase):
    def test_prompt(self): self.assertTrue(finished('ok\r\nnsh> \x1b[K'))
    def test_echo(self): self.assertFalse(finished('nsh> ver all\r\n'))
    def test_nothing(self): self.assertFalse(finished(''))


if __name__ == '__main__':
    unittest.main()
