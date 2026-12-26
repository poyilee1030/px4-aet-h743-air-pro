#!/usr/bin/env python3
"""指揮模擬中的 PX4 起飛、停在空中、降落，並用模擬器的真值判斷有沒有飛好。

用法: python3 scripts/sim_flight.py <PX4 的編號> <紀錄檔.csv> [參數=值 ...]
     由 scripts/sim.sh 呼叫。後面的「參數=值」會在起飛前設進 PX4，用來故意弄壞它。

高度和姿態看的是模擬器算出來的真實狀態（HIL_STATE_QUATERNION），不是 PX4 自己估的位置：
估錯的時候，PX4 會以為自己飛得很好。
結束碼：0 = 飛完而且全部合格；1 = 有不合格，或沒飛完；2 = 連不上 PX4。
"""
import csv
import math
import os
import sys
import time

os.environ['MAVLINK20'] = '1'
ALT = 10.0      # 要飛多高（公尺）
HOVER = 10.0    # 停在空中幾秒
LIMITS = {      # 合格的範圍。模擬器會替 GPS 和氣壓計加雜訊，正常的飛行也會飄，量到的數字在 docs/baseline.md。
    'climb': 2.0,     # 停在空中時，離 ALT 最多差幾公尺
    'drift': 2.0,     # 停在空中時，水平最多飄幾公尺
    'tilt': 30.0,     # 全程最多傾斜幾度
    'ground': 0.3,    # 落地後的高度，離起飛點最多差幾公尺
}


def judge(track, disarmed):
    """track: [(秒, 階段, 高度, 水平距離, 傾斜角度)]。回傳不合格的清單，空的就是合格。"""
    if any(not math.isfinite(v) for r in track for v in (r[2], r[3], r[4])):
        return ['模擬器的資料裡有不是數字的值，這次不算']
    bad = []
    hover = [r for r in track if r[1] == 'hover']
    end = [r for r in track if r[1] == 'landed']
    if not hover:
        bad.append(f'沒有飛到 {ALT:g} 公尺，最高只到 {max((r[2] for r in track), default=0):.1f} 公尺')
    else:
        off = max(abs(r[2] - ALT) for r in hover)
        if off > LIMITS['climb']:
            bad.append(f'停在空中時，高度差了 {off:.2f} 公尺')
        far = max(r[3] for r in hover)
        if far > LIMITS['drift']:
            bad.append(f'停在空中時，水平飄了 {far:.2f} 公尺')
        if hover[-1][0] - hover[0][0] < HOVER * 0.9:
            bad.append('停在空中的時間不夠')
    tilt = max((r[4] for r in track), default=0)
    if tilt > LIMITS['tilt']:
        bad.append(f'傾斜到 {tilt:.0f} 度')
    if not end:
        bad.append('沒有落地')
    elif abs(end[-1][2]) > LIMITS['ground']:
        bad.append(f'落地後的高度差了 {end[-1][2]:.2f} 公尺')
    if not disarmed:
        bad.append('落地後沒有自動上鎖')
    return bad


class Vehicle:
    def __init__(self, n):
        from pymavlink import mavutil
        self.m = mavutil.mavlink
        self.api = mavutil.mavlink_connection(f'udpin:127.0.0.1:{14540 + n}', source_system=255)
        self.truth = mavutil.mavlink_connection(f'udpin:127.0.0.1:{19410 + n}', source_system=254)
        if not self.api.wait_heartbeat(timeout=30):
            print('錯誤: 等不到 PX4', file=sys.stderr); sys.exit(2)
        self.zero, self.track, self.t0, self.phase = None, [], None, 'ground'
        self.armed, self.landed, self.beat, self.now, self.texts = False, 0, 0.0, 0.0, []

    def pump(self):
        """把收到的訊息都讀完，更新狀態。"""
        if time.monotonic() - self.beat > 1:
            self.beat = time.monotonic()
            self.api.mav.heartbeat_send(self.m.MAV_TYPE_GCS, self.m.MAV_AUTOPILOT_INVALID, 0, 0, 0)
        ack = None
        while (msg := self.api.recv_match(blocking=False)) is not None:
            kind = msg.get_type()
            if kind == 'HEARTBEAT' and msg.get_srcComponent() == 1:
                self.armed = bool(msg.base_mode & self.m.MAV_MODE_FLAG_SAFETY_ARMED)
            elif kind == 'EXTENDED_SYS_STATE':
                self.landed = msg.landed_state
            elif kind == 'STATUSTEXT':
                self.texts.append(msg.text)
            elif kind in ('COMMAND_ACK', 'PARAM_VALUE'):
                ack = msg
        while (msg := self.truth.recv_match(blocking=False)) is not None:
            if msg.get_type() == 'HIL_ACTUATOR_CONTROLS':
                self.now = msg.time_usec / 1e6   # 模擬裡的時間；PX4 沒有填真值訊息自己的時間欄
            if msg.get_type() != 'HIL_STATE_QUATERNION' or not self.now:
                continue
            lat, lon, alt, t = msg.lat / 1e7, msg.lon / 1e7, msg.alt / 1000, self.now
            if self.zero is None:
                self.zero, self.t0 = (lat, lon, alt), t
            w, x, y, z = msg.attitude_quaternion
            up = 1 - 2 * (x * x + y * y)
            # max/min 會把「不是數字」變成 1，看起來像完全水平，所以要先擋。
            tilt = math.degrees(math.acos(max(-1.0, min(1.0, up)))) if math.isfinite(up) else math.nan
            north = math.radians(lat - self.zero[0]) * 6371000
            east = math.radians(lon - self.zero[1]) * 6371000 * math.cos(math.radians(lat))
            self.track.append((t - self.t0, self.phase, alt - self.zero[2], math.hypot(north, east), tilt))
        time.sleep(0.005)
        return ack

    def until(self, cond, limit):
        end = time.monotonic() + limit
        while time.monotonic() < end:
            self.pump()
            if cond():
                return True
        return False

    def rest(self, seconds):
        """等模擬裡的時間過幾秒。電腦忙的時候模擬會跑得比較慢，不能用真實時間算。"""
        stop = self.track[-1][0] + seconds
        return self.until(lambda: self.track[-1][0] >= stop, seconds * 10 + 10)

    def command(self, cmd, *p, limit=5):
        p = list(p) + [0] * (7 - len(p))
        self.api.mav.command_long_send(self.api.target_system, 1, cmd, 0, *p)
        end = time.monotonic() + limit
        while time.monotonic() < end:
            a = self.pump()
            if a is not None and a.get_type() == 'COMMAND_ACK' and a.command == cmd:
                return a.result == self.m.MAV_RESULT_ACCEPTED
        return False

    def set_param(self, name, value):
        """整數參數的四個 byte 要原封不動放進浮點數欄位，這是 PX4 的規定。"""
        import struct
        self.api.mav.param_request_read_send(self.api.target_system, 1, name.encode(), -1)
        end, sent = time.monotonic() + 10, False
        while time.monotonic() < end:
            a = self.pump()
            if a is None or a.get_type() != 'PARAM_VALUE' or a.param_id != name:
                continue
            real = a.param_type == self.m.MAV_PARAM_TYPE_REAL32
            raw = float(value) if real else struct.unpack('<f', struct.pack('<i', int(value)))[0]
            if sent and struct.pack('<f', a.param_value) == struct.pack('<f', raw):
                return
            self.api.mav.param_set_send(self.api.target_system, 1, name.encode(), raw, a.param_type)
            sent = True
        print(f'錯誤: 設不進參數 {name}', file=sys.stderr); sys.exit(2)


def main():
    if len(sys.argv) < 3:
        print(__doc__, file=sys.stderr); sys.exit(2)
    v = Vehicle(int(sys.argv[1]))
    for kv in sys.argv[3:]:
        v.set_param(*kv.split('='))
    v.set_param('MIS_TAKEOFF_ALT', ALT)
    height = lambda: v.track[-1][2] if v.track else 0.0  # noqa: E731
    try:
        # 剛開機時感測器和位置還沒準備好，PX4 會拒絕解鎖，所以每秒試一次，試到它答應。
        if not v.until(lambda: v.command(v.m.MAV_CMD_COMPONENT_ARM_DISARM, 1) or v.until(lambda: False, 1), 90):
            print('PX4 一直不讓解鎖: ' + '；'.join(v.texts[-3:]))
        else:
            v.phase = 'climb'
            v.command(v.m.MAV_CMD_NAV_TAKEOFF, -1, 0, 0, math.nan, math.nan, math.nan, math.nan)
            if v.until(lambda: height() > ALT - 0.5, 40):
                v.rest(5)   # 讓它停穩再開始量
                v.phase = 'hover'
                v.rest(HOVER)
            v.phase = 'land'
            v.command(v.m.MAV_CMD_NAV_LAND, 0, 0, 0, math.nan, math.nan, math.nan, 0)
            if v.until(lambda: v.landed == v.m.MAV_LANDED_STATE_ON_GROUND, 60):
                v.until(lambda: not v.armed, 15)
                v.phase = 'landed'
                v.rest(1)
    finally:
        with open(sys.argv[2], 'w', newline='') as f:
            w = csv.writer(f)
            w.writerow(['t', 'phase', 'alt', 'dist', 'tilt'])
            w.writerows([f'{a:.2f}', b, f'{c:.3f}', f'{d:.3f}', f'{e:.2f}'] for a, b, c, d, e in v.track)
    bad = judge(v.track, not v.armed)
    hover = [r for r in v.track if r[1] == 'hover']
    if hover:
        print(f'停在空中: 高度 {min(r[2] for r in hover):.2f} 到 {max(r[2] for r in hover):.2f} 公尺，'
              f'水平最多飄 {max(r[3] for r in hover):.2f} 公尺')
    print(f'全程最多傾斜 {max((r[4] for r in v.track), default=0):.1f} 度')
    for b in bad:
        print('不合格  ' + b)
    print('結果: ' + (f'{len(bad)} 項不合格' if bad else '起飛、停留、降落都合格'))
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()
