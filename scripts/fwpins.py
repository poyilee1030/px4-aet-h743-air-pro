#!/usr/bin/env python3
"""從編好的韌體 ELF 讀出「這個韌體會怎麼設定每一支腳」，印成 JSON。

用法: python3 scripts/fwpins.py <韌體.elf>
需要 arm-none-eabi-objdump、gdb-multiarch（setup.sh 會裝），以及 PX4 原始碼裡的腳位表。

為什麼不直接讀 board.h：原始碼寫對了，不代表編進去的是那個值（巨集被別處蓋掉、檔案沒被編到、
疊到錯的板子都會發生）。所以這裡只看最後真的會燒進晶片的東西，分兩條路讀：
  A. 反組譯，找每一次呼叫 stm32_configgpio()，追它的第一個參數是什麼常數。
  B. 用 gdb 照除錯資訊解讀資料表：SPI、I2C、序列埠、計時器、LED。
結束碼：0 = 成功；2 = 檔案或工具有問題。
"""
import json
import re
import struct
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# STM32H743 各計時器的暫存器起始位址（參考手冊 RM0433 的記憶體對照表）。
TIM_BASE = {0x40010000: 1, 0x40000000: 2, 0x40000400: 3, 0x40000800: 4, 0x40000C00: 5, 0x40001000: 6,
            0x40001400: 7, 0x40010400: 8, 0x40001800: 12, 0x40001C00: 13, 0x40002000: 14,
            0x40014000: 15, 0x40014400: 16, 0x40014800: 17}


# 直接碰計時器暫存器的函式，各屬於哪個功能。
OWNERS = ((r'^hrt_', 'HRT'), (r'^ToneAlarmInterface::', '蜂鳴器'), (r'^uavcan_stm32h7::|^TIMX_IRQHandler$', 'CAN'))  # 後者是 CAN 計時器的中斷，定義在同一個檔案


def die(msg):
    print(f'錯誤: {msg}', file=sys.stderr)
    sys.exit(2)


def run(*cmd):
    try:
        r = subprocess.run(cmd, capture_output=True, text=True)
    except FileNotFoundError:
        die(f'找不到 {cmd[0]}，先跑 scripts/setup.sh')
    if r.returncode:
        die(f'{cmd[0]} 失敗: {r.stderr.strip()[-300:]}')
    return r.stdout


def decode(cfg):
    """把 NuttX 的 32-bit 腳位設定值拆開。欄位位置照 stm32_gpio.h。"""
    mode = ('IN', 'OUT', 'ALT', 'AN')[cfg >> 18 & 3]
    return {'pin': f'P{"ABCDEFGHIJK"[cfg >> 4 & 15]}{cfg & 15}', 'mode': mode,
            'af': cfg >> 12 & 15 if mode == 'ALT' else None,
            'pull': ('', 'up', 'down', '?')[cfg >> 16 & 3],
            'init': (cfg >> 8 & 1) if mode == 'OUT' else None}


def looks_like_gpio(v):
    # 位元 20 以上沒有定義；port 只到 K。
    return 0 <= v < 1 << 20 and (v >> 4 & 15) <= 10


class Elf:
    """只取需要的部分：section 內容，用來讀 literal pool 和唯讀資料。"""

    def __init__(self, path):
        d = Path(path).read_bytes()
        if d[:4] != b'\x7fELF' or d[4] != 1 or struct.unpack_from('<H', d, 18)[0] != 40:
            die(f'{path} 不是 32-bit ARM 的 ELF')
        shoff, = struct.unpack_from('<I', d, 32)
        size, num = struct.unpack_from('<HH', d, 46)
        self.secs = []
        for i in range(num):
            _, typ, flags, addr, off, n = struct.unpack_from('<6I', d, shoff + i * size)
            if typ == 1 and flags & 2:  # PROGBITS 而且會載入
                self.secs.append((addr, d[off:off + n]))

    def word(self, addr):
        for a, b in self.secs:
            if a <= addr and addr + 4 <= a + len(b):
                return struct.unpack_from('<I', b, addr - a)[0]
        return None


def functions(elf_path):
    """依序產生 (函式名, [(位址, 指令, 運算元)...])。"""
    name, body = None, []
    for line in run('arm-none-eabi-objdump', '-d', '-C', '--no-show-raw-insn', elf_path).splitlines():
        m = re.match(r'^[0-9a-f]+ <(.+)>:$', line)
        if m:
            if name:
                yield name, body
            name, body = m.group(1), []
            continue
        m = re.match(r'^ *([0-9a-f]+):\s+(\S+)\s*(.*)$', line)
        if m:
            body.append((int(m.group(1), 16), m.group(2), m.group(3)))
    if name:
        yield name, body


def trace(body, elf):
    """照順序走一遍函式，記住每個暫存器目前是不是已知常數，遇到呼叫就回報。

    追不到的時候要當成「不知道」，不能猜：
      - 看不懂的指令寫到某個暫存器，就把那個暫存器清掉。
      - 兩條路匯合的地方，只留下兩條路都同意的值。迴圈的開頭看不到後面會改什麼，全部清掉。
      - 跳走之後的那一行，如果沒有人跳過來，就當成什麼都不知道。
    """
    here = {addr for addr, _, _ in body}
    jumps = {}  # 位址 → 從這裡會跳去哪
    for addr, op, args in body:
        m = re.search(r'\b([0-9a-f]+) <[^>]*>$', args.split('@')[0].strip())
        if m and (op.startswith('b') or op.startswith('cb')) and int(m.group(1), 16) in here:
            jumps[addr] = int(m.group(1), 16)
    loops = {t for src, t in jumps.items() if t <= src}
    waiting = {}  # 目標位址 → 跳過去的時候，各暫存器的值

    reg, calls, consts, touched = {}, [], [], set()
    alive = True  # 上一個指令會不會走到這裡
    for addr, op, args in body:
        if addr in loops:
            reg = {}
        elif addr in waiting:
            states = waiting[addr] + ([reg] if alive else [])
            reg = {r: v for r, v in states[0].items() if all(s.get(r, None) == v for s in states)}
        elif not alive:
            reg = {}
        alive = True

        a = [x.strip() for x in args.split('@')[0].split(',')]
        base = op.split('.')[0]
        # 讀寫暫存器：真正的位址是「基底 + 位移」。編譯器常拿 0x40000000 當共用基底，
        # 只看基底的話，TIM4（0x40000800）會被誤認成 TIM2（0x40000000）。
        m = re.search(r'\[(r\d+|ip|lr)(?:, #(\d+))?\]', args)
        if m and base[:3] in ('ldr', 'str') and reg.get(m.group(1)) is not None:
            touched.add(reg[m.group(1)] + int(m.group(2) or 0))
        dst = a[0] if re.fullmatch(r'r\d+|ip|lr', a[0]) else None

        if addr in jumps:  # 函式裡面的分支
            waiting.setdefault(jumps[addr], []).append(dict(reg))
            alive = base != 'b'
            continue
        if base in ('bl', 'b', 'blx') and '<' in args:
            m = re.search(r'<(.+?)(\+0x[0-9a-f]+)?>$', args)
            if m and not m.group(2):
                calls.append((addr, m.group(1), dict(reg)))
            alive = base != 'b'
            for r in ('r0', 'r1', 'r2', 'r3', 'ip', 'lr'):  # 呼叫後這些暫存器不保證保留
                reg.pop(r, None)
            continue
        if base in ('bx', 'tbb', 'tbh') or (base in ('pop', 'ldmia', 'ldm', 'ldr', 'mov') and re.search(r'\bpc\b[,}]?', args.split('[')[0])):
            alive = False
            continue

        m = re.search(r'(?:\(|@ )([0-9a-f]+) <', args) if base == 'ldr' and '[pc' in args else None
        if m and dst:
            reg[dst] = elf.word(int(m.group(1), 16))
        elif base in ('mov', 'movs', 'movw') and dst and re.fullmatch(r'#-?\d+', a[1]):
            reg[dst] = int(a[1][1:]) & 0xFFFFFFFF
        elif base == 'movt' and dst and reg.get(dst) is not None:
            reg[dst] = (reg[dst] & 0xFFFF) | int(a[1][1:]) << 16
        elif base in ('mov', 'movs') and dst and len(a) == 2 and a[1] in reg:  # 三個運算元的是位移，不是複製
            reg[dst] = reg[a[1]]
        elif base in ('add', 'adds', 'sub', 'subs') and dst and len(a) == 3 and a[1] in reg \
                and reg[a[1]] is not None and re.fullmatch(r'#\d+', a[2]):
            n = int(a[2][1:])
            reg[dst] = (reg[a[1]] + (n if base.startswith('add') else -n)) & 0xFFFFFFFF
        elif base in ('str', 'strb', 'strh', 'cmp', 'tst', 'push', 'stmia', 'stmdb', 'stm', 'it', 'nop'):
            pass
        elif base in ('ldmia', 'ldm', 'pop', 'ldrd'):
            for r in re.findall(r'\br\d+|ip|lr', args):
                reg.pop(r, None)
        elif dst:
            reg.pop(dst, None)
        if dst and reg.get(dst) is not None:
            consts.append(reg[dst])
    return calls, consts, touched


def clip(body, elf):
    """找「超過上限就改用上限」這種寫法（cmp 之後接 movcs 或 movhi），回傳那個上限。"""
    val = {}
    for k, (_, op, args) in enumerate(body):
        a = [x.strip() for x in args.split('@')[0].split(',')]
        m = re.search(r'(?:\(|@ )([0-9a-f]+) <', args) if op.startswith('ldr') and '[pc' in args else None
        if m:
            val[a[0]] = elf.word(int(m.group(1), 16))
        elif op == 'movt':  # 高 16 位，要和前面 movw 給的低 16 位合起來
            val[a[0]] = val[a[0]] | int(a[-1][1:]) << 16 if val.get(a[0]) is not None else None
        elif op.startswith('mov') and re.fullmatch(r'#\d+', a[-1]):
            val[a[0]] = int(a[-1][1:])
        elif op.startswith('cmp') and len(a) == 2 and val.get(a[1]) is not None:
            if any(o.startswith(('movcs', 'movhi')) and [x.strip() for x in r.split(',')] == a for _, o, r in body[k + 1:k + 4]):
                return val[a[1]]
    return None


GDB = r'''
import gdb, json
def g(e):
    try: v = gdb.parse_and_eval(e)
    except gdb.error: return None
    if v.is_optimized_out: opt.append(e); return None
    return v
opt = []
def rng(v): return range(v.type.range()[1] + 1)
o = {}
v = g('px4_spi_buses')
o['spi'] = [] if v is None else [dict(bus=int(v[i]['bus']), external=bool(v[i]['is_external']),
    devices=[dict(cs=int(d['cs_gpio']), drdy=int(d['drdy_gpio']), devid=int(d['devid']), type=int(d['devtype_driver']))
             for d in (v[i]['devices'][k] for k in rng(v[i]['devices'])) if int(d['cs_gpio'])]) for i in rng(v) if int(v[i]['bus']) > 0]
v = g('px4_i2c_buses')
o['i2c'] = [] if v is None else [dict(bus=int(v[i]['bus']), external=bool(v[i]['is_external'])) for i in rng(v) if int(v[i]['bus']) > 0]
o['i2c_pins'] = {}
for n in range(1, 5):
    c = g('stm32_i2c%d_config' % n)
    if c is not None: o['i2c_pins'][n] = [int(c['scl_pin']), int(c['sda_pin'])]
o['uart'], o['uart_dma'] = {}, {}
for n in range(1, 9):
    for k in ('usart', 'uart'):
        u = g('g_%s%dpriv' % (k, n))
        if u is None: continue
        # 流量控制、RS-485 方向、DMA 這些欄位，要打開對應的設定才會存在。
        f = {x.name for x in u.type.fields()}
        o['uart'][n] = [int(u[k]) for k in ('tx_gpio', 'rx_gpio', 'rts_gpio', 'cts_gpio', 'rs485_dir_gpio') if k in f and int(u[k])]
        o['uart_dma'][n] = [int(u[k]) for k in ('rxdma_channel', 'txdma_channel') if k in f and int(u[k])]
u = g('g_uart_devs')
o['uart_order'] = [] if u is None else [str(u[i]) for i in rng(u) if int(u[i])]
t, c = g('io_timers'), g('timer_io_channels')
o['timers'] = [] if t is None else [dict(base=int(t[i]['base']), dma_map_up=int(t[i]['dshot']['dma_map_up'])) for i in rng(t) if int(t[i]['base'])]
o['channels'] = [] if c is None else [dict(gpio=int(c[i]['gpio_out']), timer=int(c[i]['timer_index']), ch=int(c[i]['timer_channel']) - 1)  # v1.17 從 1 數，v1.18 改成從 0 數
    for i in rng(c) if int(c[i]['gpio_out'])]
v = g('g_ledmap')
o['led'] = [] if v is None else [int(v[i]) for i in rng(v) if int(v[i])]
for k, sym in (('batt_v', 'DEFAULT_V_CHANNEL'), ('batt_i', 'DEFAULT_I_CHANNEL')):
    v = g(sym)
    o[k] = [] if v is None else [int(v[i]) for i in rng(v)]
o['spi_dma'] = {}
for n in range(1, 7):
    s = g('g_spi%ddev' % n)
    if s is not None:
        f = [x.name for x in s.type.fields()]
        o['spi_dma'][n] = [int(s['rxch']), int(s['txch'])] if 'rxch' in f else None
o['spi_clock'] = {}
for n in range(1, 7):
    s = g('g_spi%ddev' % n)
    if s is not None: o['spi_clock'][n] = int(s['spiclock'])
o['optimized_out'] = opt
print('@@' + json.dumps(o))
'''


def tables(elf_path):
    out = run('gdb-multiarch', '-nx', '-batch', '-ex', 'python exec(' + repr(GDB) + ')', str(elf_path))
    line = [x for x in out.splitlines() if x.startswith('@@')]
    if not line:
        die('gdb 沒有讀到資料表，ELF 可能沒有除錯資訊')
    return json.loads(line[0][2:])


def extract(elf_path):
    elf, t = Elf(elf_path), tables(elf_path)
    pins, unknown, timers = [], set(), []

    def add(cfg, where):
        d = decode(cfg)
        d['where'] = where
        pins.append(d)

    for b in t['spi']:
        for d in b['devices']:
            add(d['cs'], f'SPI{b["bus"]} CS')
            if d['drdy']:
                add(d['drdy'], f'SPI{b["bus"]} DRDY')
    for n, (scl, sda) in t['i2c_pins'].items():
        add(scl, f'I2C{n}'); add(sda, f'I2C{n}')
    for n, ps in t['uart'].items():
        for p in ps:
            add(p, f'UART{n}')
    for i, c in enumerate(t['channels'], 1):
        add(c['gpio'], f'輸出 {i}')
    for v in t['led']:
        add(v, 'LED')

    # 已經由上面的資料表涵蓋的函式：它們的參數來自變數，追不到常數是正常的。
    covered = re.compile(r'up_setup|up_shutdown|up_attach|stm32_i2c|stm32_spi\dselect|io_timer|led_init|phy_set_led|spi_|'
                         r'px4_gpio_init|board_on_reset|dshot|up_set_|up_rs485|board_control_spi|stm32_spiinitialize')
    t['tone_ch'] = None  # 蜂鳴器程式打開的是計時器的第幾個通道
    t['low'] = {'count': 0, 'by': []}  # 「輸出拉低」做幾支腳、誰會呼叫它
    t['sd_limit'] = None  # 儲存晶片的時脈上限（Hz）
    t['adc_mask'] = None  # board_adc 真的會去讀的類比通道，一個位元代表一個通道
    for name, body in functions(elf_path):
        calls, consts, touched = trace(body, elf)
        if name.startswith('mmcsd_') and t['sd_limit'] is None:
            t['sd_limit'] = clip(body, elf)
        if name.startswith('ToneAlarmInterface::'):  # 開通道的寫法：讀 CCER（位移 32）、設一個位元、寫回去
            text = '\n'.join(f'{op} {a.split("@")[0].strip()}' for _, op, a in body)
            m = re.search(r'orr\S* (\w+), \w+, #(\d+)\nstr\S* \1, \[\w+, #32\]', text)
            if m:
                t['tone_ch'] = (int(m.group(2)).bit_length() - 1) // 4 + 1
        if name == 'board_on_reset':
            # 一定要是「問出這一路的腳，原封不動拿去設定，跑到第 N 路為止」。看到別的寫法就當成沒有拉低。
            text = '\n'.join(f'{op} {a.split("@")[0].strip()}' for _, op, a in body)
            m = re.search(r'bl \w+ <io_timer_channel_get_gpio_output>\nbl \w+ <stm32_configgpio>\ncmp \w+, #(\d+)\nbne', text)
            t['low']['count'] = int(m.group(1)) if m else 0
        # 開機時要是第一件事，所以記下它是第幾個呼叫。
        t['low']['by'] += [[name, k] for k, (_, c, _) in enumerate(calls) if c == 'board_on_reset']
        for _, callee, reg in calls:
            if callee.startswith('ADC::ADC('):
                t['adc_mask'] = reg.get('r2')
            if callee == 'stm32_configgpio':
                v = reg.get('r0')
                if v is not None and looks_like_gpio(v):
                    add(v, name)
                elif not covered.search(name):
                    unknown.add(name)
            elif callee == 'px4_gpio_init':
                # PX4_GPIO_INIT_LIST：陣列放在唯讀區，先整塊複製到堆疊再傳進去。個數在 r1。
                n = reg.get('r1')
                src = [c for c in consts if 0x08000000 <= c < 0x08200000 and elf.word(c) is not None
                       and n and all(looks_like_gpio(elf.word(c + 4 * k) or -1) for k in range(n))]
                if len(src) != 1:
                    die(f'{name}: 找不到 PX4_GPIO_INIT_LIST（候選 {len(src)} 個）')
                for k in range(n):
                    add(elf.word(src[0] + 4 * k), 'PX4_GPIO_INIT_LIST')
        used = {TIM_BASE[c & ~0x3FF] for c in touched if c & ~0x3FF in TIM_BASE}
        if used and not re.search(r'io_timer|up_pwm|dshot', name):  # 馬達輸出由資料表涵蓋
            for pat, owner in OWNERS:
                if re.search(pat, name):
                    break
            else:
                owner = name  # 不認得的也要列出來，才看得到衝突
            timers += [(t_, owner) for t_ in used]
    timers += [(TIM_BASE.get(x['base'], 0), '輸出') for x in t['timers']]
    t['timer_use'] = sorted(set(timers))
    for c in t['channels']:
        c['tim'] = TIM_BASE.get(t['timers'][c['timer']]['base'], 0)
    return {'pins': pins, 'unknown': sorted(unknown), **t}


if __name__ == '__main__':
    if len(sys.argv) != 2 or not Path(sys.argv[1]).is_file():
        die(f'用法: {sys.argv[0]} <韌體.elf>')
    print(json.dumps(extract(sys.argv[1]), ensure_ascii=False, indent=1))
