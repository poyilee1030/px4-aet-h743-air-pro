#!/usr/bin/env python3
"""核對：編好的韌體，每一支腳的設定是不是和 docs/pins.csv 一樣。

用法: python3 scripts/check_pins.py <韌體.elf> --step N       韌體做到第 N 步
      python3 scripts/check_pins.py <bootloader.elf> --bootloader
      可加 --spec <別的.csv>，用在測試

三個方向都查，少一個都會漏：
  1. 規格上該有的腳，韌體有沒有設、設得對不對
  2. 韌體動到的腳，規格上有沒有（多動一支腳可能就是短路或馬達誤動）
  3. 計時器和 DMA 有沒有兩個人搶同一個
結束碼：0 = 全部符合；1 = 有不符合；2 = 檔案或參數有問題。
"""
import argparse
import csv
import os
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import fwpins  # noqa: E402

PINMAP = 'platforms/nuttx/NuttX/nuttx/arch/arm/src/stm32h7/hardware/stm32h7x3xx_pinmap.h'
# 參數來自使用者輸入或別的模組，本來就不會是固定值，已逐一看過：
GENERIC = {'gpio_main': 'gpio 指令，腳位由使用者打',
           'stm32_gpiosetevent': '中斷腳，由呼叫者決定',
           'stm32_unconfiggpio': '把腳還原成類比輸入',
           'up_ioctl': '序列埠反相、單線等選項，腳位來自序列埠的資料表',
           'CameraInterfaceGPIO::setup()': '相機快門，腳位來自輸出設定'}


def pin_functions(px4_dir):
    """從 NuttX 的腳位表讀出 (腳, AF) 可以是哪些功能。這份表和我們的規格互相獨立，可以抓 CSV 自己抄錯。"""
    p = Path(px4_dir) / PINMAP
    if not p.is_file():
        fwpins.die(f'找不到 {p}，先跑 scripts/setup.sh')
    out = {}
    for m in re.finditer(r'^#define GPIO_(\w+?)(?:_\d)?\s+\((.*)\)', p.read_text(), re.M):
        af, port, pin = (re.search(x, m.group(2)) for x in (r'GPIO_AF(\d+)', r'GPIO_PORT([A-K])', r'GPIO_PIN(\d+)'))
        if port and pin:
            key = (f'P{port.group(1)}{pin.group(1)}', int(af.group(1)) if af else None)
            out.setdefault(key, set()).add(re.sub(r'(CH\d)(OUT|IN)$', r'\1', m.group(1)))
    return out


def load_spec(path):
    rows = list(csv.DictReader(Path(path).read_text(encoding='utf-8').splitlines()))
    seen = set()
    for r in rows:
        if r['pin'] in seen:
            fwpins.die(f'{path}: {r["pin"]} 出現兩次')
        seen.add(r['pin'])
        r['af'] = int(r['af']) if r['af'] else None
        r['init'] = int(r['init']) if r['init'] else None
        r['step'] = None if r['step'] == '-' else int(r['step'])
    return rows


def show(p):
    s = {'IN': '輸入', 'OUT': '輸出', 'AN': '類比', 'ALT': f'AF{p["af"]}'}[p['mode']]
    return s + (f'（初始 {p["init"]}）' if p['init'] is not None else '')


def sd_clock(fw):
    """回傳 (設定的上限, 實際會跑的時脈)。SPI 只能把來源時脈除以 2、4、8 … 256，所以實際值常常比上限低很多。"""
    bus = next((b['bus'] for b in fw['spi'] for d in b['devices'] if d['devid'] == 0x10000), None)
    src = {int(k): v for k, v in fw['spi_clock'].items()}.get(bus)
    if not fw['sd_limit'] or not src:
        return fw['sd_limit'], None
    return fw['sd_limit'], next((src >> n for n in range(1, 9) if src >> n <= fw['sd_limit']), src >> 8)


def check(fw, spec, step=None, bootloader=False, funcs=None, sd=None):
    bad = []
    by_pin = {r['pin']: r for r in spec}
    want = {r['pin']: r for r in spec
            if (r['boot'] == '1' if bootloader else r['step'] is not None and r['step'] <= step)}

    for r in spec:  # 規格表自己先要說得通
        names = (funcs or {}).get((r['pin'], r['af'])) if r['mode'] in ('ALT', 'AN') and r['step'] is not None else None
        if funcs and r['mode'] in ('ALT', 'AN') and r['step'] is not None and r['func'] not in (names or ()):
            bad.append(f'規格表 {r["pin"]}: 晶片的 AF{r["af"]} 是 {sorted(names or ["沒有功能"])}，不是 {r["func"]}')

    def same(p, r):
        return p['mode'] == r['mode'] and p['af'] == r['af'] and (r['init'] is None or p['init'] == r['init'])

    got = {}
    for p in fw['pins']:
        got.setdefault(p['pin'], []).append(p)
    for pin, r in want.items():
        if not any(same(p, r) for p in got.get(pin, [])):
            now = '、'.join(sorted({show(p) for p in got.get(pin, [])})) or '沒有設定'
            bad.append(f'{pin} {r["use"]}: 應為 {show(r)} {r["func"]}，韌體是 {now}')
    for pin, ps in got.items():
        for p in ps:
            r = want.get(pin)
            if r and same(p, r):
                continue
            # 蜂鳴器不發聲的時候，腳會交回一般輸出、低電位。
            if r and r['expect'] == 'tone' and p['mode'] == 'OUT' and p['init'] == 0:
                continue
            # bootloader 交棒前會把自己用過的腳還原成輸入，這是正常的。
            if r and bootloader and p['mode'] == 'IN' and p['where'] == 'board_deinit':
                continue
            if r:
                bad.append(f'{pin} {r["use"]}: {p["where"]} 又把它設成 {show(p)}')
            else:
                why = f'規格是 {by_pin[pin]["use"]}，這個版本不該動它' if pin in by_pin else '規格表沒有這支腳'
                bad.append(f'{pin}: {p["where"]} 設成 {show(p)}，{why}')

    # 腳位對了還不夠：同一支 CS 要掛在對的匯流排、配對的驅動，輸出編號和序列埠順序也要對。
    spi = {}
    for b in fw['spi']:
        for d in b['devices']:
            spi.setdefault(fwpins.decode(d['cs'])['pin'], []).append((b['bus'], d))
    for pin, r in want.items():
        kind, _, val = r['expect'].partition('=')
        if kind == 'spi':
            bus, dev = val.split(':')
            # 同一支 CS 可以掛好幾個裝置，每一個都要對。
            for b, d in spi.get(pin, [(None, {'type': 0, 'devid': 0})]):
                # SD 卡的裝置編號是 NuttX 定義的 SPIDEV_MMCSD(0)，不是 PX4 的驅動代號。
                if b != int(bus) or (d['devid'] != 0x10000 if dev == 'mmcsd' else d['type'] != int(dev, 16)):
                    bad.append(f'{pin} {r["use"]}: 應在 SPI{bus} 配 {dev}，韌體是 SPI{b} 配 {d["type"]:#x}')
        elif kind == 'i2c':
            bus, ext = val.split(':')
            if {'bus': int(bus), 'external': ext == 'ext'} not in fw['i2c']:
                bad.append(f'{pin} {r["use"]}: I2C{bus} 應標成{"外部" if ext == "ext" else "內部"}，韌體是 {fw["i2c"]}')
        elif kind == 'out':
            c = fw['channels'][int(val) - 1] if len(fw['channels']) >= int(val) else None
            now = f'{fwpins.decode(c["gpio"])["pin"]} TIM{c["tim"]}_CH{c["ch"] + 1}' if c else '沒有'
            if now != f'{pin} {r["func"]}':
                bad.append(f'輸出 {val}: 應為 {pin} {r["func"]}，韌體是 {now}')
        elif kind == 'tty':
            n = re.search(r'\d', r['func']).group()
            order = [re.search(r'g_us?art(\d)priv', x).group(1) for x in fw['uart_order']]
            if order[int(val):int(val) + 1] != [n]:
                bad.append(f'/dev/ttyS{val} 應為 {r["func"][:-3]}，韌體的順序是 {order}')
        elif kind == 'led' and not bootloader and pin not in {fwpins.decode(v)['pin'] for v in fw['led']}:
            bad.append(f'{pin} {r["use"]}: 不在 LED 表裡')
        elif kind == 'batt':
            n, what = val.split(':')
            ch, now = int(re.search(r'\d+$', r['func']).group()), fw[f'batt_{what}']
            if now[int(n) - 1:int(n)] != [ch]:
                bad.append(f'{pin} {r["use"]}: 應讀類比通道 {ch}，韌體的電池通道是 {now}')
            elif not (fw['adc_mask'] or 0) >> ch & 1:
                bad.append(f'{pin} {r["use"]}: 類比通道 {ch} 不在 board_adc 會讀的清單裡（ADC_CHANNELS）')
        elif kind == 'tone':
            tim, ch = map(int, re.fullmatch(r'TIM(\d+)_CH(\d)', r['func']).groups())
            if [tim, '蜂鳴器'] not in [list(x) for x in fw['timer_use']]:
                bad.append(f'{pin} {r["use"]}: 腳接到 TIM{tim}，但蜂鳴器程式沒有用這個計時器')
            elif fw['tone_ch'] != ch:
                bad.append(f'{pin} {r["use"]}: 腳接到通道 {ch}，但蜂鳴器程式開的是通道 {fw["tone_ch"]}')
        elif kind not in ('', 'spi', 'i2c', 'out', 'tty', 'led', 'tone', 'batt'):
            bad.append(f'規格表 {pin}: 看不懂 expect「{r["expect"]}」')
    if sd and any(r['expect'].endswith(':mmcsd') for r in want.values()) and sd_clock(fw)[0] != sd:
        bad.append(f'儲存晶片的時脈上限應為 {sd} Hz，韌體是 {sd_clock(fw)[0]}')
    outs = [r for r in want.values() if r['expect'].startswith('out=')]
    if len(fw['channels']) > len(outs):
        bad.append(f'韌體有 {len(fw["channels"])} 路輸出，規格只有 {len(outs)} 路')
    if outs:  # 開機第一件事、重開機之前，每一路輸出都要先拉低
        by = [tuple(x) for x in fw['low']['by']]
        if ('stm32_boardinitialize', 0) not in by:
            bad.append('開機時沒有先把輸出拉低：stm32_boardinitialize 的第一個呼叫不是 board_on_reset')
        if 'board_reset' not in [f for f, _ in by]:
            bad.append('重開機之前沒有把輸出拉低：board_reset 沒有呼叫 board_on_reset')
        if fw['low']['count'] != len(outs):
            bad.append(f'board_on_reset 確定會拉低的是 {fw["low"]["count"]} 路，規格有 {len(outs)} 路')
    if any(r['func'].startswith('CAN') for r in want.values()) and 'CAN' not in [w for _, w in fw['timer_use']]:
        bad.append('規格有 CAN，但找不到它用哪個計時器，衝突檢查不可信')

    users = {}
    for t, who in fw['timer_use']:
        users.setdefault(t, []).append(who)
    for t, who in users.items():
        if len(who) > 1:
            bad.append(f'TIM{t} 有兩個人用: {"、".join(who)}')
    # H7 的 DMA1、DMA2 各有 8 條通道，DMAMUX 讓任何周邊都能接到任何一條，所以只要數量不超過就行。
    # 雙向 DShot 還要另外借通道來收轉速，每個計時器先多算一條。
    dma = {1: 0, 2: 0}
    for m in [m for v in fw['spi_dma'].values() if v for m in v if m] + [m for v in fw['uart_dma'].values() for m in v] \
            + [t['dma_map_up'] for t in fw['timers'] if t['dma_map_up']] * 2:
        dma[m >> 8] = dma.get(m >> 8, 0) + 1
    fw['dma_use'] = dma
    for k, n in dma.items():
        if n > 8:
            bad.append(f'DMA{k} 需要 {n} 條通道，只有 8 條')
    if not bootloader and not any('HRT' in w for w in users.values()):
        bad.append('找不到 HRT 用哪個計時器，衝突檢查不可信')
    extra = sorted(set(fw['unknown']) - set(GENERIC))
    if extra:
        bad.append(f'這些函式會設腳位，但追不到是哪一支: {extra}')
    for x in fw['optimized_out']:
        bad.append(f'資料表 {x} 被編譯器最佳化掉，讀不到裡面的腳位')
    return list(dict.fromkeys(bad)), want, got


def main():
    p = argparse.ArgumentParser(description='核對韌體的腳位設定和規格表是否相同')  # 參數不對時結束碼是 2
    p.add_argument('elf', type=Path)
    what = p.add_mutually_exclusive_group(required=True)
    what.add_argument('--step', type=int, help='韌體做到第幾步')
    what.add_argument('--bootloader', action='store_true')
    p.add_argument('--spec', type=Path, default=fwpins.ROOT / 'docs/pins.csv')
    p.add_argument('--sd-clock', type=int, metavar='HZ', help='儲存晶片的時脈上限應該是多少')
    a = p.parse_args()
    for f in (a.elf, a.spec):
        if not f.is_file():
            fwpins.die(f'找不到 {f}')
    work = Path(os.environ.get('WORK_DIR', fwpins.ROOT / '.work'))
    fw = fwpins.extract(a.elf)
    bad, want, got = check(fw, load_spec(a.spec), a.step, a.bootloader, pin_functions(work / 'px4'), a.sd_clock)
    for b in bad:
        print('不符  ' + b)
    print(f'規格要求 {len(want)} 支腳，韌體動到 {len(got)} 支，DMA 通道 {fw["dma_use"][1]}+{fw["dma_use"][2]}')
    print('計時器: ' + ('、'.join(f'TIM{t} {w}' for t, w in fw['timer_use']) or '沒有用到'))
    if a.step and sd_clock(fw)[1]:
        limit, real = sd_clock(fw)
        print(f'儲存時脈: 上限 {limit / 1e6:g} MHz，實際 {real / 1e6:g} MHz')
    print('結果: ' + (f'{len(bad)} 項不符' if bad else '全部符合'))
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()
