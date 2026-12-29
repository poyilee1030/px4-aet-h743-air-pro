#!/usr/bin/env python3
"""實機檢查感測器的方向：照提示擺板子，每擺好一個動作就判斷一次。

用法: .work/venv/bin/python scripts/bench_sensors.py [--csv 紀錄檔] [--port /dev/ttyACM0] [--baro] [--wait 秒] [--height 公尺]
      python3 scripts/bench_sensors.py --replay 紀錄檔      用錄下來的資料重新判斷，不需要板子
順序：平放 → 機頭朝下 → 平放 → 右邊朝下 → 平放 → 順時針轉 → 平放 → 舉高 1 公尺 → 放回。
動作不用趕，擺好停住約 2 秒（舉高要 6 秒）就會自動換下一個（桌面會跳通知、響一聲）。
--baro 只做最後三步。USB 線不夠長、舉不到 1 公尺的話，能舉多高算多高（至少 0.5），
用捲尺量實際高度，再用 --height 告訴它。沒給 --height 就當成目測的 1 公尺，0.5 到 1.5 都合格。可以先錄，之後配 --replay 補上。
方向錯也算做完，會列在最後。看的是 PX4 換算後的值，也就是 QGroundControl 看到的那一份。
結束碼：0 = 全部合格；1 = 有不合格；2 = 連不上，或某個動作等太久（預設 5 分鐘，--wait 可以改）。
"""
import argparse
import csv
import math
import os
import statistics
import subprocess
import sys
import time
from typing import NamedTuple

G = 9.80665
WINDOW = {'lift': 6.0, 'down': 6.0, 'turn': 20.0}     # 看最近幾秒，沒列的是 1.5
STILL = {'nose': 0.6, 'right': 0.6, 'lift': 0.6}     # 停住時，加速度的標準差最多多少 m/s²（手拿著會抖）
TABLE = 0.1          # 沒列的是放在桌上。實測桌上最多 0.074，剛放下或拿在手上移動約 0.25
TILT = 4.0           # 側面的加速度超過多少算「有傾斜」，約 24 度
TURN = 60.0          # 轉超過幾度算「有轉」
MOVED = 0.3          # 高度變化超過幾公尺算「有舉高」。比合格線低，不然一過線就判，永遠合格
NEAR = 0.15          # 氣壓高度和實際舉的高度最多差幾公尺，有用捲尺量才用這個
JUMP = 30.0          # 0.05 秒內航向變化和陀螺儀差超過幾度，算航向自己跳，不是真的轉
RECAL = 0.5          # 0.05 秒內高度變超過幾公尺，算 PX4 重新校正氣壓計，不是真的舉高
STALE = 1.0          # 資料最多可以舊幾秒
WAIT = 300.0         # 一個動作最多等幾秒
STEPS = [
    ('flat', '平放在桌上'), ('nose', '機頭朝下約 45 度，停住'), ('flat', '放回平放'),
    ('right', '右邊朝下約 45 度，停住'), ('flat', '放回平放'),
    ('turn', '平放著，從上面看順時針轉 90 度以上'), ('flat', '平放，不要動'),
    ('lift', '保持水平，舉高 1 公尺，停住 10 秒'), ('down', '放回桌上，不要動')]


COLUMNS = 'step t a1x a1y a1z a2x a2y a2z g1x g1y g1z g2x g2y g2z roll pitch yaw alt'.split()


class Sample(NamedTuple):
    t: float
    a1: tuple        # IMU1 加速度 m/s²
    a2: tuple
    g1: tuple        # IMU1 角速度 rad/s
    g2: tuple
    roll: float      # 度
    pitch: float
    yaw: float
    alt: float       # 氣壓高度 公尺


def mean(window, field, axis):
    return statistics.fmean(getattr(s, field)[axis] for s in window)


def unwrap(yaws):
    """一串航向總共轉了幾度，跨過 ±180 也算得對。"""
    return sum((b - a + 180) % 360 - 180 for a, b in zip(yaws, yaws[1:]))


def heading(window):
    """航向實際轉了幾度，和略過了幾次跳動。羅盤沒校正時，航向靜止也會一次跳一百多度。"""
    total, jumps = 0.0, 0
    for a, b in zip(window, window[1:]):
        step = unwrap([a.yaw, b.yaw])
        if abs(step - math.degrees((b.t - a.t) * b.g1[2])) > JUMP:
            jumps += 1
        else:
            total += step
    return total, jumps


def turned(window, field):
    return math.degrees(sum((b.t - a.t) * getattr(b, field)[2] for a, b in zip(window, window[1:])))


def height(window):
    return statistics.fmean(s.alt for s in window)


def settled(window):
    """高度停住了：前半和後半的平均幾乎一樣。實測停住時的標準差是 0.017。"""
    half = len(window) // 2
    return abs(height(window[:half]) - height(window[half:])) < 0.06


def ready(step, window, ref=0.0):
    """動作做完了沒。只看有沒有做，不看方向對不對。ref 是做這個動作之前的高度。"""
    span = window[-1].t - window[0].t if window else 0
    if len(window) < 10 or span < (1.0 if step == 'turn' else 0.9 * WINDOW.get(step, 1.5)):
        return False
    if step == 'turn':
        end = [s for s in window if s.t > window[-1].t - 0.8]
        return (max(abs(turned(window, f)) for f in ('g1', 'g2')) > TURN and
                max(abs(s.g1[2]) for s in end) < 0.1)
    if max(statistics.pstdev(s.a1[i] for s in window) for i in range(3)) > STILL.get(step, TABLE):
        return False
    side = math.hypot(mean(window, 'a1', 0), mean(window, 'a1', 1))
    if step in ('lift', 'down'):
        return settled(window) and abs(height(window) - ref) > MOVED
    return side < 1.5 if step == 'flat' else side > TILT


def judge(step, window, ref=0.0, height_m=None):
    """回傳不合格的清單，空的就是合格。ref 是舉高之前、放在桌上的高度。"""
    if not window:
        return ['沒有資料']
    if any(not math.isfinite(v) for s in window for v in (*s.a1, *s.a2, *s.g1, *s.g2, s.roll, s.pitch, s.yaw, s.alt)):
        return ['資料裡有不是數字的值']
    bad = []

    def want(name, value, low, high):
        if not low <= value <= high:
            bad.append(f'{name} 是 {value:.3f}，應該在 {low:g} 到 {high:g}')

    if step == 'flat':
        for n, f in (('IMU1', 'a1'), ('IMU2', 'a2')):
            want(f'{n} 的 x', mean(window, f, 0), -0.5, 0.5)
            want(f'{n} 的 y', mean(window, f, 1), -0.5, 0.5)
            want(f'{n} 的 z', mean(window, f, 2), -10.3, -9.3)
    elif step in ('nose', 'right'):
        axis = 0 if step == 'nose' else 1
        for n, f in (('IMU1', 'a1'), ('IMU2', 'a2')):
            want(f'{n} 的 {"xy"[axis]}', mean(window, f, axis), -G - 0.5, -TILT)
            want(f'{n} 的 {"yx"[axis]}', mean(window, f, 1 - axis), -3, 3)
        if step == 'nose':
            want('姿態的俯仰角', statistics.fmean(s.pitch for s in window), -90, -20)
        else:
            want('姿態的側傾角', statistics.fmean(s.roll for s in window), 20, 90)
    elif step == 'turn':
        for n, f in (('IMU1', 'g1'), ('IMU2', 'g2')):
            want(f'{n} 的 z 累計角度', turned(window, f), 0.8 * TURN, 3600)
        want('航向的變化', heading(window)[0], 0.5 * TURN, 3600)
    elif step == 'lift':
        low, high = (0.5, 1.5) if height_m is None else (height_m - NEAR, height_m + NEAR)
        want('高度變化', height(window) - ref, low, high)
    elif step == 'down':
        want('和舉高前的高度差', height(window) - ref, -0.3, 0.3)
    return bad


def tell(text, sound='complete'):
    print(f'{time.strftime("%H:%M:%S")} {text}', flush=True)
    for cmd in (['notify-send', '-a', 'Air Pro', 'Air Pro 感測器測試', text], ['canberra-gtk-play', '-i', sound]):
        try:
            subprocess.Popen(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        except OSError:
            pass     # 沒有桌面環境也能跑，提示照樣印在畫面上


NEEDED = {'SCALED_IMU': 26, 'SCALED_IMU2': 116, 'ATTITUDE': 30, 'HIGHRES_IMU': 105}


def pair(messages):
    """把 (收到的時間, 訊息) 湊成 Sample。少一種、停了、或內容太舊，都丟 TimeoutError，不拿舊的充數。

    沒有訊息時 messages 要給 (時間, None)，這樣什麼都沒收到也會逾時。
    """
    last, seen, start = {}, {}, None
    for now, m in messages:
        start = now if start is None else start
        if m is not None:
            last[m.get_type()], seen[m.get_type()] = m, now
        for kind in NEEDED:
            if now - seen.get(kind, start) > (STALE if kind in seen else 5.0):
                raise TimeoutError(f'{kind} {"停了" if kind in seen else "一直沒有來"}，對應的感測器可能沒有在跑')
        if m is None or m.get_type() != 'ATTITUDE' or len(last) < len(NEEDED):
            continue
        imus = [last['SCALED_IMU'], last['SCALED_IMU2']]
        for kind, i in zip(('SCALED_IMU', 'SCALED_IMU2'), imus):
            if m.time_boot_ms - i.time_boot_ms > STALE * 1000:
                raise TimeoutError(f'{kind} 還在送，但內容是 {(m.time_boot_ms - i.time_boot_ms) / 1000:.1f} 秒前的，IMU 停了')
        acc = [tuple(v * G / 1000 for v in (i.xacc, i.yacc, i.zacc)) for i in imus]
        gyr = [tuple(v / 1000 for v in (i.xgyro, i.ygyro, i.zgyro)) for i in imus]
        yield Sample(m.time_boot_ms / 1000, *acc, *gyr, math.degrees(m.roll), math.degrees(m.pitch),
                     math.degrees(m.yaw), last['HIGHRES_IMU'].pressure_alt)


def samples(port):
    from pymavlink import mavutil
    m = mavutil.mavlink_connection(port, baud=115200)
    if m.wait_heartbeat(timeout=20) is None:
        raise TimeoutError('沒有收到 heartbeat')
    for i in NEEDED.values():
        m.mav.command_long_send(m.target_system, 1, mavutil.mavlink.MAV_CMD_SET_MESSAGE_INTERVAL, 0, i, 50000, 0, 0, 0, 0, 0)

    def messages():
        while True:
            r = m.recv_match(type=list(NEEDED), blocking=True, timeout=0.5)
            yield time.monotonic(), r

    yield from pair(messages())


def describe(step, window, ref):
    if step == 'turn':
        return (f'陀螺儀 {turned(window, "g1"):.0f} / {turned(window, "g2"):.0f} 度，'
                f'航向 {heading(window)[0]:.0f} 度' + (f'（略過 {heading(window)[1]} 次跳動）' if heading(window)[1] else ''))
    if step in ('lift', 'down'):
        return f'和舉高前差 {height(window) - ref:+.2f} 公尺'
    vec = ' / '.join('(' + ', '.join(f'{mean(window, f, i):.2f}' for i in range(3)) + ')' for f in ('a1', 'a2'))
    return f'{vec}，側傾 {window[-1].roll:.0f}、俯仰 {window[-1].pitch:.0f} 度'


def run(stream, steps, say, record=lambda step, sample: None, wait=WAIT, height_m=None):
    """照順序做完所有動作，回傳不合格的清單。等太久就 TimeoutError。"""
    failed, table, before = [], 0.0, 0.0
    for n, (step, text) in enumerate(steps, 1):
        say(f'{n}/{len(steps)} {text}')
        window, start = [], None
        while not ready(step, window, before):
            s = next(stream, None)
            start = s.t if s and start is None else start
            if s is None or s.t - start > wait:
                raise TimeoutError(f'沒等到「{text}」')
            record(step, s)
            if step in ('lift', 'down') and window and abs(s.alt - window[-1].alt) > RECAL:
                by = s.alt - window[-1].alt
                print(f'  氣壓高度瞬間變了 {by:+.1f} 公尺，是 PX4 重新校正，基準跟著移', flush=True)
                table, before = table + by, before + by
                window.clear()
            window.append(s)
            while window[-1].t - window[0].t > WINDOW.get(step, 1.5):
                window.pop(0)
            if step == 'lift':
                # 氣壓會慢慢漂，還放在桌上時就一直更新基準
                rest = [x for x in window[-40:] if x.t > s.t - 1.5]
                if ready('flat', rest) and settled(rest) and abs(height(rest) - before) < 0.1:
                    table = before = height(rest)
        bad = judge(step, window, table, height_m)
        print(f'  {"不合格" if bad else "合格"}：{describe(step, window, table)}', *(f'\n  - {b}' for b in bad), sep='', flush=True)
        failed += [f'{text}：{b}' for b in bad]
        before = height(window)
        if step == 'flat':
            table = before
    return failed


def replay(path):
    with open(path, newline='') as f:
        for r in csv.DictReader(f):
            v = [float(r[k]) for k in COLUMNS[1:]]
            yield Sample(v[0], tuple(v[1:4]), tuple(v[4:7]), tuple(v[7:10]), tuple(v[10:13]), *v[13:])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--csv')
    ap.add_argument('--port')
    ap.add_argument('--baro', action='store_true')
    ap.add_argument('--wait', type=float, default=WAIT)
    ap.add_argument('--height', type=float)
    ap.add_argument('--replay')
    a = ap.parse_args()
    steps = STEPS[-3:] if a.baro else STEPS
    if a.csv and os.path.exists(a.csv):
        print(f'{a.csv} 已經存在，換一個檔名，才不會蓋掉上次的紀錄')
        return 2
    out = log = None

    def record(step, s):
        nonlocal out, log
        if a.csv and out is None:      # 真的有資料才建檔，連不上時不留下空檔
            out = open(a.csv, 'x', newline='')
            log = csv.writer(out)
            log.writerow(COLUMNS)
        if log:
            log.writerow([step, f'{s.t:.3f}'] + [f'{v:.4f}' for v in
                         (*s.a1, *s.a2, *s.g1, *s.g2, s.roll, s.pitch, s.yaw, s.alt)])

    say = print if a.replay else tell
    try:
        if a.replay:
            stream = replay(a.replay)
        else:
            import nsh
            port = a.port or nsh.wait_port(20)
            if not port:
                raise TimeoutError('找不到 PX4 的序列埠')
            stream = samples(port)
        failed = run(stream, steps, say, record, a.wait, a.height)
    except (TimeoutError, OSError) as e:
        say(f'失敗：{e}')
        return 2
    finally:
        if out:
            out.close()
    say(f'做完了，{len(failed)} 項不合格' if failed else '做完了，全部合格')
    return 1 if failed else 0


if __name__ == '__main__':
    sys.exit(main())
