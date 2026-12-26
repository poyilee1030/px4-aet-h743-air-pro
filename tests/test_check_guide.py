#!/usr/bin/env python3
"""檢查 check_guide.py：說明寫錯指令或參數的時候，它要抓得到。

用法: python3 tests/test_check_guide.py      需要先編過 aeroeggtech_h743-air-pro_default
"""
import os
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'scripts'))
import check_guide as cg  # noqa: E402
import fwpins  # noqa: E402
import fwromfs  # noqa: E402

T = 'aeroeggtech_h743-air-pro_default'
ELF = Path(os.environ.get('WORK_DIR', ROOT / '.work')) / f'out/{T}/{T}.elf'
if not ELF.is_file():
    fwpins.die(f'找不到 {ELF}，先跑 scripts/build.sh {T}')
IMG = fwromfs.Image(ELF)


def why(*lines, prose=''):
    return [w for _, w in cg.problems(prose + '\n```\n' + '\n'.join(lines) + '\n```\n', IMG)[0]]


class Guide(unittest.TestCase):
    def test_good(self):
        self.assertEqual(why('param set SYS_AUTOSTART 4001', 'listener sensor_accel', 'icm45686 status', 'ls /fs/microsd',
                             'mkfatfs -F 16 /dev/mmcsd0', 'gpio write D11 1', prose='看 `SYS_HAS_MAG`'), [])

    def test_unknown_command(self): self.assertEqual(why('icm42688p status'), ['韌體沒有指令 icm42688p'])
    def test_unknown_param(self): self.assertEqual(why('param set SYS_HAS_MAGG 0'), ['韌體沒有參數 SYS_HAS_MAGG'])
    def test_param_missing_its_beginning(self): self.assertEqual(why('param set HAS_MAG 0'), ['韌體沒有參數 HAS_MAG'])
    def test_unknown_topic(self): self.assertEqual(why('listener sensor_acel'), ['韌體沒有主題 sensor_acel'])
    def test_unknown_frame(self): self.assertEqual(why('param set SYS_AUTOSTART 4999'), ['韌體沒有機架 4999'])
    def test_unlisted_pin(self): self.assertEqual(why('gpio write D15 1'), ['docs/pins.csv 沒有腳位 D15'])
    def test_param_in_prose(self): self.assertEqual(why('ver all', prose='改 `COM_ARM_SDCARD`'), ['韌體沒有參數 COM_ARM_SDCARD'])

    def test_powershell_is_skipped(self):
        self.assertEqual(cg.parse('```powershell\nGet-FileHash x\n```\n```\nver all\n```')[0], [(5, 'ver all')])

    def test_empty_guide_is_not_a_pass(self): self.assertTrue(cg.problems('沒有指令', IMG)[0])


if __name__ == '__main__':
    unittest.main()
