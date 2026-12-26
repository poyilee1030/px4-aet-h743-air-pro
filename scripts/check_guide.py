#!/usr/bin/env python3
"""檢查測試說明裡叫人打的指令，韌體真的認得。

用法: python3 scripts/check_guide.py <說明.md> <韌體.elf>

看兩種地方：沒有標語言的程式碼區塊（要貼進 MAVLink Console 的指令），和內文裡用 ` ` 包起來的參數名稱。
核對：指令、參數、listener 的主題、gpio 的腳位（docs/pins.csv 有列的）、SYS_AUTOSTART 的機架編號。
只核對「名字存在」。選項寫得對不對、結果是不是像說明講的那樣，它不知道。
結束碼：0 = 都認得；1 = 有韌體不認得的；2 = 檔案有問題。
"""
import csv
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import fwpins  # noqa: E402
import fwromfs  # noqa: E402

PINS = Path(__file__).resolve().parent.parent / 'docs/pins.csv'
PARAM = re.compile(r'[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+')


def parse(text):
    """回傳 (要打的指令 [(行號, 指令)], 內文提到的參數 [(行號, 名稱)])。"""
    cmds, params, lang = [], [], None
    for n, line in enumerate(text.splitlines(), 1):
        if line.lstrip().startswith('```'):
            lang = None if lang is not None else line.strip()[3:]
        elif lang == '' and line.strip():
            cmds.append((n, line.strip()))
        elif lang is None:
            params += [(n, w) for s in re.findall(r'`([^`]+)`', line) for w in s.split()[:1] if PARAM.fullmatch(w)]
    return cmds, params


def problems(text, img):
    known = fwromfs.commands(img) | {s[4:] for s in img.names if s.startswith('cmd_')}
    topics = {s[6:] for s in img.names if s.startswith('__orb_')}
    frames = [p.rsplit('/', 1)[1] for p in fwromfs.files(img) if '/airframes/' in p]
    pins = {r['pin'][1:] for r in csv.DictReader(PINS.read_text(encoding='utf-8').splitlines())}
    cmds, params = parse(text)
    bad = []
    if not cmds:
        bad.append((0, '說明裡沒有任何指令，格式可能改過'))
    for n, line in cmds:
        w = line.split()
        if w[0] not in known:
            bad.append((n, f'韌體沒有指令 {w[0]}'))
        elif w[0] == 'param' and len(w) > 2 and w[1] in ('set', 'show', 'reset', 'compare', 'touch'):
            params.append((n, w[2]))
            if w[2] == 'SYS_AUTOSTART' and len(w) > 3 and w[3] != '0' and not any(f.startswith(w[3] + '_') for f in frames):
                bad.append((n, f'韌體沒有機架 {w[3]}'))
        elif w[0] == 'listener' and w[1:] and w[1] not in topics:
            bad.append((n, f'韌體沒有主題 {w[1]}'))
        elif w[0] == 'gpio' and len(w) > 2 and w[2] not in pins:
            bad.append((n, f'docs/pins.csv 沒有腳位 {w[2]}'))
    bad += [(n, f'韌體沒有參數 {p}') for n, p in params if not fwromfs.has_param(img, p)]
    return sorted(set(bad)), len(cmds), len({p for _, p in params})


def main():
    if len(sys.argv) != 3 or not all(Path(a).is_file() for a in sys.argv[1:]):
        fwpins.die(f'用法: {sys.argv[0]} <說明.md> <韌體.elf>')
    bad, n, p = problems(Path(sys.argv[1]).read_text(encoding='utf-8'), fwromfs.Image(sys.argv[2]))
    for line, why in bad:
        print(f'不合格  第 {line} 行：{why}')
    print(f'結果: {n} 行指令、{p} 個參數，' + (f'{len(bad)} 個韌體不認得' if bad else '韌體都認得'))
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()
