#!/usr/bin/env python3
"""檢查 rotation.py、fwromfs.py、check_startup.py 自己可不可信。

用法: python3 tests/test_startup.py      需要先編過 holybro_kakuteh7_default 和 aeroeggtech_h743-air-pro_default
結束碼：0 = 全過；1 = 有沒過的；2 = 缺少 ELF。
"""
import csv
import os
import re
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'scripts'))
import check_startup as cs  # noqa: E402
import fwpins  # noqa: E402
import fwromfs  # noqa: E402
import rotation  # noqa: E402

WORK = Path(os.environ.get('WORK_DIR', ROOT / '.work'))
PX4 = WORK / 'px4'


def elf(target):
    p = WORK / f'out/{target}/{target}.elf'
    if not p.is_file():
        fwpins.die(f'找不到 {p}，先跑 scripts/build.sh {target}')
    return p


KAKUTE = fwromfs.Image(elf('holybro_kakuteh7_default'))
AIRPRO = fwromfs.Image(elf('aeroeggtech_h743-air-pro_default'))


class Rotation(unittest.TestCase):
    def test_known_boards(self):
        # 題目是 ArduPilot 對那塊板子寫的方向，答案是 PX4 官方在同一塊板子上用的 -R，直接從 PX4 原始碼讀。
        for r in csv.DictReader((ROOT / 'tests/rotation_cases.csv').read_text().splitlines()):
            runs = [cs.opts(a) for c, a, _ in cs.parse((PX4 / f'boards/{r["px4_board"]}/init/rc.board_sensors').read_text())
                    if c == r['sensor']]
            runs = [o for o in runs if not r['bus'] or o.get('b') == r['bus']]
            with self.subTest(board=r['px4_board'], sensor=r['sensor']):
                self.assertTrue(runs, '參考板的腳本裡找不到這顆感測器')
                for o in runs:  # 沒寫 -R 就是 0
                    self.assertEqual(rotation.to_px4(r['ap_rotation'], r['sensor'], PX4), int(o.get('R', 0)))

    def test_copying_the_number_would_be_wrong(self):
        # 最容易犯的錯：兩邊名稱相同，就直接照抄編號。
        table = {v: k for k, v in rotation.px4_table(PX4).items()}
        self.assertNotEqual(rotation.to_px4('YAW_90', 'icm45686', PX4), table['YAW_90'])

    def test_every_right_angle_name_matches_px4_lookup(self):
        # 名稱解析要和 PX4 自己那張角度表一致。
        text = (PX4 / 'src/lib/conversion/rotation.h').read_text()
        body = text[text.index('rot_lookup[ROTATION_MAX]'):]
        rows = re.findall(r'\{\s*(\d+),\s*(\d+),\s*(\d+)\s*\}', body)
        for n, name in rotation.px4_table(PX4).items():
            if n < 40:
                r, p, y = rows[n]
                self.assertTrue(rotation.same(rotation.matrix(name), rotation.matrix(f'ROLL_{r}_PITCH_{p}_YAW_{y}')), name)

    def test_every_accepted_driver_has_a_known_answer(self):
        cases = {r['sensor'] for r in csv.DictReader((ROOT / 'tests/rotation_cases.csv').read_text().splitlines())}
        self.assertEqual(rotation.FLIPPED, cases)

    def test_unknown_driver_is_not_guessed(self):
        with self.assertRaises(ValueError):
            rotation.to_px4('YAW_90', 'mpu6000', PX4)


class Romfs(unittest.TestCase):
    def test_same_files_as_the_build_tree(self):
        etc = PX4 / 'build/aeroeggtech_h743-air-pro_default/etc'
        if not etc.is_dir():
            self.skipTest('這份 PX4 最後編的不是 Air Pro')
        want = {'/' + str(p.relative_to(etc)): p.read_bytes() for p in etc.rglob('*') if p.is_file()}
        self.assertEqual(fwromfs.files(AIRPRO), want)

    def test_commands_and_params(self):
        c = fwromfs.commands(KAKUTE)
        self.assertLessEqual({'commander', 'icm42688p', 'dshot'}, c)
        self.assertNotIn('icm45686', c)
        self.assertTrue(fwromfs.has_param(KAKUTE, 'BAT1_V_DIV'))
        self.assertFalse(fwromfs.has_param(KAKUTE, 'BAT9_V_DIV'))


class CheckStartup(unittest.TestCase):
    SPEC = cs.load_spec(ROOT / 'docs/startup.csv')
    GOOD = {'sensors': 'board_adc start\nicm45686 -s -b 1 -R 10 start\nbmi270 -s -b 4 -R 10 start\nspa06 -I -b 2 -a 0x76 start\n',
            'defaults': 'param set-default BAT2_SOURCE 0\nparam set-default SYS_DM_BACKEND 1\n'
                        + ''.join(f'param set-default BAT{n}_V_DIV 11.0\nparam set-default BAT{n}_A_PER_V 40\n' for n in '12')}
    CMDS = {'board_adc', 'icm45686', 'bmi270', 'spa06'}

    def run_check(self, old='', new='', where='sensors', cmds=CMDS, has=lambda n: True, step=5):
        s = dict(self.GOOD)
        if old:
            self.assertIn(old, s[where])
            s[where] = s[where].replace(old, new)
        else:
            s[where] += new
        spec = [r for r in self.SPEC if r['step'] <= 5]
        return cs.check(s, cmds, has, spec, step, PX4)[0]

    def one(self, bad, *words):
        self.assertTrue(any(all(w in b for w in words) for b in bad), bad)

    def test_good_is_clean(self):
        self.assertEqual(self.run_check(), [])

    def test_wrong_rotation(self):
        self.one(self.run_check('-b 1 -R 10', '-b 1 -R 2'), 'icm45686', '-R 10', '-R 2')

    def test_wrong_bus(self):
        self.one(self.run_check('-b 4', '-b 1'), 'bmi270', '-b 4')

    def test_wrong_i2c_address(self):
        self.one(self.run_check('0x76', '0x77'), 'spa06', '0x76')

    def test_not_started(self):
        self.one(self.run_check('bmi270 -s -b 4 -R 10 start\n', ''), 'bmi270', '沒有執行')

    def test_driver_not_compiled_in(self):
        self.one(self.run_check(cmds=self.CMDS - {'spa06'}), 'spa06', '沒有編進')

    def test_extra_command(self):
        self.one(self.run_check(new='mpu6000 -s start\n', cmds=self.CMDS | {'mpu6000'}), '多執行了', 'mpu6000')

    def test_same_driver_started_twice(self):
        self.one(self.run_check(new='bmi270 -s -b 4 -R 10 start\n'), '多執行了', 'bmi270')

    def test_conditional_start_is_not_a_start(self):
        # 放在 if 裡的驅動不一定會啟動，不能算符合。
        self.one(self.run_check('bmi270 -s -b 4 -R 10 start\n', 'if param compare X 1\nthen\nbmi270 -s -b 4 -R 10 start\nfi\n'),
                 'bmi270', '不一定會執行')

    def test_condition_on_a_command(self):
        # 字幕晶片只有在參數不是 0 的時候才啟動。
        spec = [r for r in self.SPEC if r['name'] == 'atxxxx']
        def run(text):
            return cs.check({'extras': text}, {'atxxxx'}, lambda n: True, spec, 8, PX4)[0]
        good = 'if ! param compare OSD_ATXXXX_CFG 0\nthen\n\tatxxxx -s -b 2 start\nfi\n'
        self.assertEqual(run(good), [])
        self.one(run('atxxxx -s -b 2 start\n'), 'atxxxx', '一定會啟動')
        self.one(run(good.replace('CFG 0', 'CFG 1')), 'atxxxx', 'CFG 1')

    def test_supply_breaker_is_rejected(self):
        # 這個開關在 PX4 v1.18 會連低電壓警告一起關掉。
        self.one(self.run_check(new='param set-default CBRK_SUPPLY_CHK 894281\n', where='defaults'), 'CBRK_SUPPLY_CHK')

    def test_wrong_parameter_value(self):
        self.one(self.run_check('BAT1_V_DIV 11.0', 'BAT1_V_DIV 21.12', 'defaults'), 'BAT1_V_DIV', '21.12')

    def test_parameter_missing_from_firmware(self):
        self.one(self.run_check(has=lambda n: n != 'BAT2_V_DIV'), 'BAT2_V_DIV', '沒有這個參數')

    def test_extra_parameter(self):
        self.one(self.run_check(new='param set-default MAV_TYPE 2\n', where='defaults'), '多設了', 'MAV_TYPE')

    def test_param_set_would_override_the_user(self):
        self.one(self.run_check(new='param set BAT1_N_CELLS 4\n', where='defaults'), '蓋掉使用者')

    def test_later_steps_are_not_allowed_yet(self):
        # 規格上屬於第 5 步的事，第 3 步的韌體就做了，要算多做。
        self.one(self.run_check(step=3), '多執行了', 'icm45686')

    def test_commands_inside_if_are_seen(self):
        got = cs.parse('if ! mpu6000 -R 6 -s start\nthen\n\ticm42688p -R 6 -s start\nfi\n')
        self.assertEqual([(c, i) for c, _, i in got], [('mpu6000', ''), ('icm42688p', '! mpu6000 -R 6 -s start')])
        got = cs.parse('if [ $A = no ]\nthen\n\tx start\nelse\n\ty start\nfi\nz start\n')
        self.assertEqual([(c, w) for c, _, w in got], [('x', '[ $A = no ]'), ('y', '不是（[ $A = no ]）'), ('z', '')])

    def test_condition_must_match_the_spec(self):
        # 第 7 步起，任務資料只有在儲存晶片掛載失敗時才放記憶體。
        line = 'param set-default SYS_DM_BACKEND 1\n'
        def run(new):
            s = dict(self.GOOD, defaults=self.GOOD['defaults'].replace(line, new))
            spec = [r for r in self.SPEC if r['step'] <= 5 or r['name'] == 'SYS_DM_BACKEND']
            return cs.check(s, self.CMDS, lambda n: True, spec, 7, PX4)[0]
        self.assertEqual(run('if [ $STORAGE_AVAILABLE = no ]\nthen\n' + line + 'fi\n'), [])
        self.one(run('if [ $STORAGE_AVAILABLE = yes ]\nthen\n' + line + 'fi\n'), 'SYS_DM_BACKEND', '= yes')
        self.one(run('if [ $STORAGE_AVAILABLE = no ]\nthen\nelse\n' + line + 'fi\n'), 'SYS_DM_BACKEND', '不是')
        self.one(run(line), 'SYS_DM_BACKEND', '一定會設')


if __name__ == '__main__':
    unittest.main()
