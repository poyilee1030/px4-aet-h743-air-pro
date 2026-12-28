#!/usr/bin/env python3
"""檢查 check_pins.py 自己可不可信。

用法: python3 tests/test_check_pins.py     需要先編過 holybro_kakuteh7 的兩個目標和 Air Pro 的韌體（scripts/build.sh）
答案的來源不是我們自己的程式：Kakute H7 的腳位取自 ArduPilot 對同一塊板子的公開定義，
讀出來的是 PX4 編好的 ELF。兩個互不相干的專案對得起來，才能說讀法是對的。
結束碼：0 = 全過；1 = 有沒過的；2 = 缺少 ELF。
"""
import copy
import os
import subprocess
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'scripts'))
import check_pins  # noqa: E402
import fwpins  # noqa: E402

WORK = Path(os.environ.get('WORK_DIR', ROOT / '.work'))
ELF = WORK / 'out/holybro_kakuteh7_default/holybro_kakuteh7_default.elf'
BOOT = WORK / 'out/holybro_kakuteh7_bootloader/holybro_kakuteh7_bootloader.elf'
AIRPRO_ELF = WORK / 'out/aeroeggtech_h743-air-pro_default/aeroeggtech_h743-air-pro_default.elf'
for p in (ELF, BOOT, AIRPRO_ELF):
    if not p.is_file():
        fwpins.die(f'找不到 {p}，先跑 scripts/build.sh holybro_kakuteh7_bootloader holybro_kakuteh7_default aeroeggtech_h743-air-pro_default')

FUNCS = check_pins.pin_functions(WORK / 'px4')
KAKUTE = check_pins.load_spec(ROOT / 'tests/kakuteh7_pins.csv')
AIRPRO = check_pins.load_spec(ROOT / 'docs/pins.csv')
FW, FW_BOOT = fwpins.extract(ELF), fwpins.extract(BOOT)


def errors(fw=FW, spec=KAKUTE, step=8, boot=False):
    return check_pins.check(copy.deepcopy(fw), copy.deepcopy(spec), None if boot else step, boot, FUNCS)[0]


class RealFirmware(unittest.TestCase):
    def test_kakute_matches_independent_source(self):
        # 只有這四項不同，而且都查過：PX4 多設了 IMU 的資料就緒腳；RSSI 腳先當類比、又被設成輸入；
        # 只有一顆 LED，編譯器把那張表省掉了（腳位仍從 led_init 讀得到）；
        # PX4 v1.17 的 Kakute H7 在 board_on_reset 把輸出腳設成輸入，不是拉低（v1.18 才改成拉低）。
        self.assertEqual(sorted(errors()), [
            'PC5 類比 RSSI: PX4_GPIO_INIT_LIST 又把它設成 輸入',
            'PE1: SPI4 DRDY 設成 輸入，規格表沒有這支腳',
            'board_on_reset 確定會拉低的是 0 路，規格有 8 路',
            '資料表 g_ledmap 被編譯器最佳化掉，讀不到裡面的腳位'])

    def test_serial_port_dma_is_counted(self):
        # defconfig 有 CONFIG_USART2_RXDMA=y，所以 DMA2 要多算一條。
        fw = copy.deepcopy(FW)
        check_pins.check(fw, KAKUTE, 8, False, FUNCS)
        self.assertEqual(fw['dma_use'], {1: 8, 2: 3})

    def test_wrong_board_is_rejected(self):
        bad = errors(spec=AIRPRO)
        self.assertGreater(len(bad), 50)
        self.assertTrue(any(b.startswith('輸出 1: 應為 PC6 TIM8_CH1，韌體是 PB0 TIM3_CH3') for b in bad), bad)

    def test_hrt_timer_is_found(self):
        # board_config.h 寫 HRT_TIMER 4，註解卻寫 timer3；ELF 說了算。
        self.assertIn((4, 'HRT'), FW['timer_use'])

    def test_bootloader_touches_only_known_pins(self):
        pins = {p['pin'] for p in FW_BOOT['pins']}
        self.assertLessEqual({'PA11', 'PA12', 'PC2'}, pins)
        self.assertIn('PA0', pins, 'PX4 的 bootloader 會誤動 PA0，見 docs/baseline.md')


class SpecIsSane(unittest.TestCase):
    def test_airpro_functions_exist_on_chip(self):
        self.assertEqual([b for b in errors(spec=AIRPRO) if b.startswith('規格表')], [])

    def test_airpro_has_all_ten_outputs_and_no_duplicates(self):
        outs = sorted(int(r['expect'][4:]) for r in AIRPRO if r['expect'].startswith('out='))
        self.assertEqual(outs, list(range(1, 11)))


class Tracer(unittest.TestCase):
    """直接餵幾行指令給反組譯的追蹤，看它在不確定的時候會不會亂猜。"""

    def r0(self, *lines):
        body = [(0x100 + 2 * i, *(x.split(' ', 1) + [''])[:2]) for i, x in enumerate(lines)]
        return [reg.get('r0') for _, name, reg in fwpins.trace(body, None)[0] if name == 'stm32_configgpio'][-1]

    CALL = 'bl 8000 <stm32_configgpio>'

    def test_simple_constant(self):
        self.assertEqual(self.r0('movs r0, #5', self.CALL), 5)

    def test_value_from_a_path_not_taken(self):
        self.assertIsNone(self.r0('cbz r3, 106 <f+0x6>', 'movs r0, #5', 'b.n 200 <other>', self.CALL))

    def test_paths_that_disagree(self):
        self.assertIsNone(self.r0('movs r0, #1', 'cbz r3, 106 <f+0x6>', 'movs r0, #5', self.CALL))

    def test_paths_that_agree(self):
        self.assertEqual(self.r0('movs r0, #1', 'cbz r3, 106 <f+0x6>', 'movs r2, #5', self.CALL), 1)

    def test_loop_forgets_what_the_body_may_change(self):
        self.assertIsNone(self.r0('movs r0, #1', self.CALL, 'adds r0, r4, #1', 'bne.n 102 <f+0x2>', 'b.n 102 <f+0x2>'))

    def test_shifted_move_is_not_a_copy(self):
        self.assertIsNone(self.r0('movs r1, #3', 'mov.w r0, r1, lsl #4', self.CALL))


class CatchesMistakes(unittest.TestCase):
    """從一份已知正確的結果出發，每次弄壞一件事，都要多出對應的錯誤。"""
    base = set(errors())

    def new(self, fw=FW, spec=KAKUTE):
        return sorted(set(errors(fw, spec)) - self.base)

    def fw(self):
        return copy.deepcopy(FW)

    def one(self, found, *words):
        self.assertTrue(any(all(w in b for w in words) for b in found), found)

    def test_swapped_motor_outputs(self):
        f = self.fw(); f['channels'][0], f['channels'][1] = f['channels'][1], f['channels'][0]
        self.one(self.new(f), '輸出 1', 'PB0')

    def test_wrong_alternate_function(self):
        f = self.fw()
        for p in f['pins']:
            if p['pin'] == 'PA6': p['af'] = 6
        self.one(self.new(f), 'PA6', 'AF6')

    def test_missing_pin(self):
        f = self.fw(); f['pins'] = [p for p in f['pins'] if p['pin'] != 'PB7']
        self.one(self.new(f), 'PB7', '沒有設定')

    def test_unexpected_pin(self):
        f = self.fw(); f['pins'].append({'pin': 'PD15', 'mode': 'OUT', 'af': None, 'pull': '', 'init': 1, 'where': 'x'})
        self.one(self.new(f), 'PD15', '規格表沒有這支腳')

    def test_chip_select_starts_low(self):
        f = self.fw()
        for p in f['pins']:
            if p['pin'] == 'PB12': p['init'] = 0
        self.one(self.new(f), 'PB12', '初始 0')

    def test_two_users_of_one_timer(self):
        f = self.fw(); f['timer_use'] = f['timer_use'] + [(5, 'CAN')]
        self.one(self.new(f), 'TIM5', 'CAN')

    def test_too_many_dma_channels(self):
        f = self.fw(); f['spi_dma']['1'] = [256 + 37, 256 + 38]
        self.one(self.new(f), 'DMA1', '10 條')

    def test_untraceable_pin_setup(self):
        f = self.fw(); f['unknown'] = f['unknown'] + ['new_driver']
        self.one(self.new(f), 'new_driver')

    def test_chip_select_on_wrong_bus(self):
        f = self.fw(); f['spi'][0]['bus'], f['spi'][1]['bus'] = f['spi'][1]['bus'], f['spi'][0]['bus']
        self.one(self.new(f), 'PB12', '應在 SPI2')

    def test_chip_select_with_wrong_driver(self):
        f = self.fw(); f['spi'][1]['devices'][0]['type'] = 0x34
        self.one(self.new(f), 'PB12', '0x34')

    def test_i2c_marked_internal(self):
        f = self.fw(); f['i2c'][0]['external'] = False
        self.one(self.new(f), 'PB6', '外部')

    def test_led_missing_from_table(self):
        s = copy.deepcopy(KAKUTE)
        for r in s:
            if r['pin'] == 'PC2': r['expect'] = 'led'
        self.one(self.new(spec=s), 'PC2', 'LED 表')

    def test_serial_port_order(self):
        f = self.fw(); f['uart_order'] = f['uart_order'][1:]
        self.one(self.new(f), '/dev/ttyS0')

    def test_unreadable_table(self):
        f = self.fw(); f['optimized_out'] = f['optimized_out'] + ['io_timers']
        self.one(self.new(f), 'io_timers')

    def test_untraceable_pin_in_bootloader(self):
        f = copy.deepcopy(FW_BOOT); f['unknown'] = ['mystery']
        self.assertTrue(any('mystery' in b for b in errors(f, boot=True)))

    def test_flow_control_pin_of_a_serial_port(self):
        # 讀出來的每一支序列埠腳都要當成「動到的腳」，不只 TX 和 RX。
        t = fwpins.tables(ELF); t['uart']['3'].append(0x7000 | 2 << 18 | 3 << 4 | 12)  # PD12 當 USART3_RTS
        old, fwpins.tables = fwpins.tables, lambda _: t
        try:
            f = fwpins.extract(ELF)
        finally:
            fwpins.tables = old
        self.one(self.new(f), 'PD12')

    def test_unknown_function_using_a_motor_timer(self):
        real = fwpins.functions
        # 0x40000C00 是 TIM5，Kakute H7 拿它輸出馬達訊號。
        extra = ('PWMIN::timer_init()', [(0x100, 'mov.w', 'r3, #1073744896'), (0x104, 'str', 'r2, [r3, #0]')])
        fwpins.functions = lambda e: [*real(e), extra]
        try:
            f = fwpins.extract(ELF)
        finally:
            fwpins.functions = real
        self.one(self.new(f), 'TIM5', 'PWMIN::timer_init()')

    def tone_board(self, timer, ch=1):
        f, s = self.fw(), copy.deepcopy(KAKUTE)
        f['pins'].append({'pin': 'PA15', 'mode': 'ALT', 'af': 1, 'pull': '', 'init': None, 'where': 'x'})
        f['timer_use'] = [x for x in f['timer_use'] if x[0] != 2] + [(timer, '蜂鳴器')]
        f['tone_ch'] = ch
        s.append({'pin': 'PA15', 'func': 'TIM2_CH1', 'mode': 'ALT', 'af': 1, 'init': None, 'use': '蜂鳴器',
                  'expect': 'tone', 'step': 6, 'boot': '0'})
        return [b for b in self.new(f, s) if '蜂鳴器' in b]

    def test_buzzer_on_the_wrong_timer(self):
        self.assertEqual(self.tone_board(2), [])
        self.one(self.tone_board(12), 'PA15', '沒有用這個計時器')
        self.one(self.tone_board(2, ch=2), 'PA15', '開的是通道 2')

    def test_buzzer_idles_low(self):
        # 不發聲時，PX4 會把蜂鳴器的腳交回一般輸出。低電位可以，高電位會讓蜂鳴器一直通電。
        f, s = self.fw(), copy.deepcopy(KAKUTE)
        f['timer_use'] = [x for x in f['timer_use'] if x[0] != 2] + [(2, '蜂鳴器')]
        f['tone_ch'] = 1
        s.append({'pin': 'PA15', 'func': 'TIM2_CH1', 'mode': 'ALT', 'af': 1, 'init': None, 'use': '蜂鳴器',
                  'expect': 'tone', 'step': 6, 'boot': '0'})
        f['pins'] += [{'pin': 'PA15', 'mode': 'ALT', 'af': 1, 'pull': '', 'init': None, 'where': 'x'},
                      {'pin': 'PA15', 'mode': 'OUT', 'af': None, 'pull': '', 'init': 0, 'where': 'x'}]
        self.assertEqual([b for b in self.new(f, s) if 'PA15' in b], [])
        f['pins'][-1]['init'] = 1
        self.one(self.new(f, s), 'PA15', '初始 1')

    def test_outputs_are_low_before_anything_else(self):
        # Kakute H7 這兩個地方都有呼叫 board_on_reset，但設成輸入，不是拉低，所以拉低的是 0 路。
        self.assertEqual(FW['low'], {'count': 0, 'by': [['stm32_boardinitialize', 0], ['board_reset', 1]]})
        # 0 路也可能是工具壞了、什麼都沒讀到。所以再讀一份真的有拉低的韌體。
        self.assertEqual(fwpins.extract(AIRPRO_ELF)['low'], {'count': 10, 'by': [['stm32_boardinitialize', 0], ['board_reset', 1]]})
        f = self.fw(); f['low']['by'] = [['stm32_boardinitialize', 2], ['board_reset', 1]]
        self.one(self.new(f), '開機時沒有先把輸出拉低')
        f = self.fw(); f['low']['by'] = [['stm32_boardinitialize', 0]]
        self.one(self.new(f), '重開機之前沒有把輸出拉低')
        f = self.fw(); f['low']['count'] = 6
        self.one(self.new(f), '確定會拉低的是 6 路')
        f = self.fw(); f['low']['by'].append(['stm32_boardinitialize', 4])  # 多呼叫一次沒有關係
        self.assertEqual([b for b in self.new(f) if '拉低' in b], [])

    def test_storage_limit_in_two_halves(self):
        # 同一個常數，編譯器可能從記憶體讀，也可能分兩次塞進暫存器。
        tail = [(8, 'cmp', 'r1, r3'), (10, 'it', 'cs'), (12, 'movcs', 'r1, r3')]
        self.assertEqual(fwpins.clip([(0, 'movw', 'r3, #38528'), (4, 'movt', 'r3, #152')] + tail, None), 10_000_000)
        self.assertEqual(fwpins.clip([(0, 'mov.w', 'r3, #400')] + tail, None), 400)
        self.assertIsNone(fwpins.clip([(4, 'movt', 'r3, #152')] + tail, None))

    def test_storage_clock(self):
        # 來源 96 MHz 只能除以 2 的次方，所以上限 10 MHz 實際跑 6 MHz。
        f = self.fw()
        f['spi'] = [{'bus': 3, 'external': False, 'devices': [{'cs': 0, 'drdy': 0, 'devid': 0x10000, 'type': 0}]}]
        f['spi_clock'] = {'3': 96_000_000}
        for limit, real in ((10_000_000, 6_000_000), (5_000_000, 3_000_000), (2_500_000, 1_500_000), (12_000_000, 12_000_000)):
            f['sd_limit'] = limit
            self.assertEqual(check_pins.sd_clock(f), (limit, real))

    def test_too_many_outputs(self):
        f = self.fw(); f['channels'].append(dict(f['channels'][0]))
        self.one(self.new(f), '9 路輸出')

    def test_battery_reads_the_wrong_channel(self):
        s = copy.deepcopy(KAKUTE)
        for r in s:
            if r['pin'] == 'PC0': r['expect'] = 'batt=1:v'
        self.assertEqual(self.new(spec=s), [])  # Kakute H7 的電池電壓確實是 PC0、通道 10
        f = self.fw(); f['batt_v'] = [4]
        self.one(self.new(f, s), 'PC0', '通道 10')
        f = self.fw(); f['adc_mask'] &= ~(1 << 10)  # 電池程式要讀第 10 通道，但沒有人去量它
        self.one(self.new(f, s), 'PC0', 'ADC_CHANNELS')

    def test_can_timer_not_found(self):
        s = copy.deepcopy(KAKUTE)
        for r in s:
            if r['pin'] == 'PB3': r['func'] = 'CAN1_RX'
        self.one(self.new(spec=s), '找不到它用哪個計時器')

    def test_unknown_expect_keyword(self):
        s = copy.deepcopy(KAKUTE)
        for r in s:
            if r['pin'] == 'PB12': r['expect'] = 'spl=2:0x6b'
        self.one(self.new(spec=s), '看不懂 expect')

    def test_second_device_on_the_same_chip_select(self):
        f = self.fw(); d = f['spi'][1]['devices']
        d.insert(0, dict(d[0], type=0x34))
        self.one(self.new(f), 'PB12', '0x34')

    def test_bad_arguments_are_not_a_mismatch(self):
        for extra in (['--step', 'abc'], ['--spec'], [], ['--step', '3', '--bootloader']):
            r = subprocess.run([sys.executable, ROOT / 'scripts/check_pins.py', ELF, *extra], capture_output=True)
            self.assertEqual(r.returncode, 2, extra)

    def test_wrong_function_in_spec(self):
        s = copy.deepcopy(KAKUTE)
        for r in s:
            if r['pin'] == 'PB3': r['func'] = 'SPI1_SCK'
        self.one(self.new(spec=s), '規格表 PB3')


if __name__ == '__main__':
    unittest.main()
