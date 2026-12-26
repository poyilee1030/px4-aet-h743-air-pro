#!/usr/bin/env python3
"""核對：韌體開機時真正會執行的板級腳本，是不是和 docs/startup.csv 一樣。

用法: python3 scripts/check_startup.py <韌體.elf> --step N

腳位對了，不代表感測器會動：驅動可能沒有啟動、掛錯匯流排、方向錯了，或根本沒編進去。
這些寫錯都不會有編譯錯誤，開機時也只是印一行「找不到指令」。所以從 .elf 把腳本解出來逐行比：
  1. 規格上該執行的，有沒有執行、參數對不對
  2. 腳本多做的事，規格上有沒有。放在 if 裡的，條件也要和規格相同
  3. 用到的指令和參數，韌體裡是不是真的有
IMU 的方向不寫死編號：規格寫 ArduPilot 的方向，由 rotation.py 換算成 PX4 的 -R。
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
import fwromfs  # noqa: E402
import rotation  # noqa: E402

# PX4 給整個 STM32H7 系列共用的，不是這塊板子的。
SHARED = {'rc.board_arch_defaults'}
SCRIPTS = {'defaults': 'rc.board_defaults', 'sensors': 'rc.board_sensors', 'extras': 'rc.board_extras',
           'mavlink': 'rc.board_mavlink'}


PARAM = re.compile(r'[A-Z0-9_]+')  # 參數全大寫，指令全小寫


def load_spec(path):
    rows = list(csv.DictReader(Path(path).read_text(encoding='utf-8').splitlines()))
    for r in rows:
        r['step'] = int(r['step'])
        r['until'] = int(r['until'] or 999)
        if r['script'] not in SCRIPTS:
            fwpins.die(f'{path}: 沒有「{r["script"]}」這種腳本')
    return rows


def parse(text):
    """回傳 [(指令, [參數...], 條件)]。條件是外面那層 if 寫的判斷式，不在 if 裡就是空字串。"""
    out, conds = [], []
    for line in (text or '').splitlines():
        words = re.sub(r'\s+#.*$', '', line.strip()).split()
        cond = ' 而且 '.join(conds)
        if words[:1] == ['if']:
            conds.append(' '.join(words[1:]))
        elif words[:1] == ['else'] and conds:
            conds[-1] = cond = f'不是（{conds[-1]}）'
        elif words[:1] == ['fi'] and conds:
            conds.pop()
        while words and words[0] in ('if', 'then', 'else', '!'):
            words = words[1:]
        if words and not words[0].startswith('#') and words[0] not in ('fi', '['):  # 「[」是判斷式，不是指令
            out.append((words[0], words[1:], cond))
    return out


def opts(args):
    """把 -s -b 1 -R 10 start 拆成 {'s': True, 'b': '1', 'R': '10', '': ['start']}。"""
    d, rest, i = {}, [], 0
    while i < len(args):
        a = args[i]
        if re.fullmatch(r'-[A-Za-z]', a):
            if i + 1 < len(args) and re.fullmatch(r'\d+|0x[0-9a-fA-F]+', args[i + 1]):
                d[a[1]] = args[i + 1]; i += 1
            else:
                d[a[1]] = True
        else:
            rest.append(a)
        i += 1
    d[''] = rest
    return d


def expected_args(name, expect, px4_dir):
    """把規格的寫法換成應該出現的選項。"""
    kv = dict(re.findall(r'(\w+)=(\S+)', expect))
    if not kv:
        return opts(expect.split())
    want = {'': ['start']}
    if 'spi' in kv:
        want.update(s=True, b=kv.pop('spi'))
    if 'i2c' in kv:
        bus, addr = kv.pop('i2c').split(':')
        # 板子上的（內部）匯流排用 -I，外接插座用 -X；在這塊板子上 I2C2 是內部。
        want.update({'I' if bus == '2' else 'X': True, 'b': bus, 'a': addr})
    if 'ap' in kv:
        want['R'] = str(rotation.to_px4(kv.pop('ap'), name, px4_dir))
    if kv:
        raise ValueError(f'看不懂 {" ".join(kv)}')
    return want


def number(s):
    try:
        return float(int(s, 0))
    except ValueError:
        return float(s)


def check(scripts, commands, has_param, spec, step, px4_dir):
    """scripts: {'defaults': 內容...}；commands: 韌體認得的指令；has_param: 查參數在不在。"""
    bad = []
    want = [r for r in spec if r['step'] <= step <= r['until']]
    params, started = {}, {}
    for kind, text in scripts.items():
        for cmd, args, cond in parse(text):
            # 規格沒有寫條件的，都是「一定要做」。放在條件裡就可能不做。
            name = args[1] if cmd == 'param' and len(args) > 1 else cmd
            if cond and not any(r['name'] == name and r['when'] == cond for r in want):
                bad.append(f'{SCRIPTS[kind]}: 「{cmd} {" ".join(args)}」放在 if 裡面，不一定會執行')
            if cmd == 'param' and args[:1] == ['set-default'] and len(args) == 3:
                if args[1] in params:
                    bad.append(f'{args[1]} 設了兩次')
                params[args[1]] = (kind, args[2], cond)
            elif cmd == 'param' and args[:1] != ['compare'] and args[:1] != ['greater']:
                bad.append(f'{SCRIPTS[kind]}: 「param {" ".join(args)}」不是 set-default，會蓋掉使用者的設定')
            elif cmd != 'param':
                started.setdefault(cmd, []).append((kind, args, cond))
                if cmd not in commands:
                    bad.append(f'{SCRIPTS[kind]}: 會執行 {cmd}，但它沒有編進這個韌體')

    for r in want:
        name = r['name']
        if PARAM.fullmatch(name):
            kind, val, cond = params.pop(name, (None, None, ''))
            if kind is None:
                bad.append(f'{name}: 應設成 {r["expect"]}，腳本裡沒有')
            elif kind != r['script'] or number(val) != number(r['expect']):
                bad.append(f'{name}: 應在 {SCRIPTS[r["script"]]} 設成 {r["expect"]}，韌體在 {SCRIPTS[kind]} 設成 {val}')
            if kind and cond != r['when']:
                bad.append(f'{name}: 應該{"在「" + r["when"] + "」時才設" if r["when"] else "一定要設"}，韌體{"在「" + cond + "」時才設" if cond else "一定會設"}')
            if not has_param(name):
                bad.append(f'{name}: 韌體裡沒有這個參數，設了也沒有用')
            continue
        try:
            args = expected_args(name, r['expect'], px4_dir)
        except ValueError as e:
            bad.append(f'規格表 {name}: {e}')
            continue
        runs = started.get(name, [])
        hit = [x for x in runs if x[0] == r['script'] and opts(x[1]) == args]
        if hit:
            runs.remove(hit[0])
            if hit[0][2] != r['when']:
                bad.append(f'{name}: 應該{"在「" + r["when"] + "」時才啟動" if r["when"] else "一定要啟動"}，韌體{"在「" + hit[0][2] + "」時才啟動" if hit[0][2] else "一定會啟動"}')
        else:
            show = ' '.join(('-' + k + ('' if v is True else ' ' + v)) for k, v in args.items() if k) + ' ' + ' '.join(args[''])
            now = '；'.join(' '.join(a) for _, a, _ in runs) or '沒有執行'
            bad.append(f'{name}: 應為「{show.strip()}」，韌體是「{now}」')
            if len(runs) == 1:
                runs.clear()  # 已經報過一次，不再當成多出來的
    for name, runs in started.items():
        for kind, args, _ in runs:
            bad.append(f'{SCRIPTS[kind]}: 多執行了「{name} {" ".join(args)}」，規格表沒有')
    for name, (kind, val, _) in params.items():
        bad.append(f'{SCRIPTS[kind]}: 多設了 {name}={val}，規格表沒有')
    return bad, want


def main():
    p = argparse.ArgumentParser(description='核對開機腳本和規格表是否相同')
    p.add_argument('elf', type=Path)
    p.add_argument('--step', type=int, required=True, help='韌體做到第幾步')
    p.add_argument('--spec', type=Path, default=fwpins.ROOT / 'docs/startup.csv')
    a = p.parse_args()
    for f in (a.elf, a.spec):
        if not f.is_file():
            fwpins.die(f'找不到 {f}')
    px4 = Path(os.environ.get('WORK_DIR', fwpins.ROOT / '.work')) / 'px4'
    im = fwromfs.Image(a.elf)
    found = {p.rsplit('/', 1)[-1]: c.decode() for p, c in fwromfs.files(im).items() if '/rc.board_' in p}
    scripts = {k: found.pop(v) for k, v in SCRIPTS.items() if v in found}
    bad, want = check(scripts, fwromfs.commands(im), lambda n: fwromfs.has_param(im, n), load_spec(a.spec), a.step, px4)
    bad += [f'{x}: 規格表沒有管到這個腳本' for x in sorted(set(found) - SHARED)]
    for b in bad:
        print('不符  ' + b)
    print(f'規格要求 {len(want)} 項，腳本 {len(scripts)} 個')
    print('結果: ' + (f'{len(bad)} 項不符' if bad else '全部符合'))
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()
