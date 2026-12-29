#!/usr/bin/env python3
"""檢查 bench_sensors.py 的判斷：方向錯的時候，它要說得出來，不能一直等。不需要板子。

用法: python3 tests/test_bench_sensors.py
"""
import math
import contextlib
import io
import sys
import tempfile
import types
import unittest
from unittest import mock
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / 'scripts'))
from bench_sensors import (G, STEPS, Sample, heading, judge, main, pair, ready, replay, run,  # noqa: E402
                           unwrap)

S45 = G * math.sin(math.radians(45))
FLAT, NOSE, RIGHT = (0.1, -0.1, -9.7), (-S45, 0.1, -S45), (0.1, -S45, -S45)


def still(a, b=None, roll=0.0, pitch=0.0, alt=10.0, n=40):
    b = a if b is None else b
    return [Sample(i * 0.05, a, b, (0, 0, 0), (0, 0, 0), roll, pitch, 0.0, alt) for i in range(n)]


def spin(rate=1.0, rate2=None, yaw=1.0, seconds=3):
    """rate: 兩顆陀螺儀的 z（rad/s），yaw: 姿態的航向每秒變多少。"""
    rate2 = rate if rate2 is None else rate2
    return [Sample(i * 0.05, FLAT, FLAT, (0, 0, rate), (0, 0, rate2), 0, 0,
                   (math.degrees(yaw * i * 0.05) + 180) % 360 - 180, 10.0) for i in range(seconds * 20)]


def stopped(start=3.0, n=25):
    return [s._replace(t=start + s.t) for s in still(FLAT, n=n)]


class Ready(unittest.TestCase):
    """動作做了沒。做了但方向錯，也算做了，要交給 judge 說哪裡錯。"""

    def test_flat_is_not_a_tilt(self): self.assertFalse(ready('nose', still(FLAT)))
    def test_tilt_is_not_flat(self): self.assertFalse(ready('flat', still(NOSE)))
    def test_flat(self): self.assertTrue(ready('flat', still(FLAT)))
    def test_upside_down_still_counts(self): self.assertTrue(ready('flat', still((0, 0, 9.8))))
    def test_wrong_tilt_still_counts(self): self.assertTrue(ready('nose', still((S45, 0, -S45))))
    def test_moving_does_not_count(self):
        self.assertFalse(ready('nose', still(NOSE)[:32] + still(FLAT)[32:]))
    def test_too_short(self): self.assertFalse(ready('flat', still(FLAT, n=5)))
    def test_empty(self): self.assertFalse(ready('flat', []))
    def test_turn(self): self.assertTrue(ready('turn', spin() + stopped()))
    def test_wrong_turn_still_counts(self): self.assertTrue(ready('turn', spin(rate=-1, yaw=-1) + stopped()))
    def test_no_turn(self): self.assertFalse(ready('turn', spin(rate=0.01, yaw=0) + stopped()))
    def test_lift(self): self.assertTrue(ready('lift', still(FLAT, alt=11.0, n=130), ref=10.0))
    def test_no_lift(self): self.assertFalse(ready('lift', still(FLAT, alt=10.2, n=130), ref=10.0))
    def test_down(self): self.assertTrue(ready('down', still(FLAT, alt=10.2, n=130), ref=11.0))
    def test_still_up(self): self.assertFalse(ready('down', still(FLAT, alt=11.0, n=130), ref=11.0))

    # 下面四個是 2026-12-29 第一次實機時真的發生的：動作還沒做完就判斷了。
    def test_still_climbing(self):
        w = [s._replace(alt=10 + 0.2 * s.t) for s in still(FLAT, n=130)]
        self.assertFalse(ready('lift', w, ref=10.0))

    def test_short_lift_is_judged_not_waited_for(self):
        self.assertTrue(ready('lift', still(FLAT, alt=10.45, n=130), ref=10.0))

    def test_flat_while_still_in_the_hand(self):
        w = [s._replace(a1=(1.0 + (0.25 if i % 2 else -0.25), 0.3, -9.7)) for i, s in enumerate(still(FLAT))]
        self.assertFalse(ready('flat', w))

    def test_turn_not_finished(self):
        self.assertFalse(ready('turn', spin()))


class Judge(unittest.TestCase):
    def good(self, *a, **k): self.assertEqual(judge(*a, **k), [])

    def bad(self, word, *a, **k):
        out = judge(*a, **k)
        self.assertTrue(any(word in b for b in out), out)

    def test_flat(self): self.good('flat', still(FLAT))
    def test_upside_down(self): self.bad('IMU1 的 z', 'flat', still((0, 0, 9.8)))
    def test_second_imu_upside_down(self): self.bad('IMU2 的 z', 'flat', still(FLAT, (0, 0, 9.8)))
    def test_flat_leaning(self): self.bad('IMU1 的 x', 'flat', still((0.8, 0, -9.7)))

    def test_nose(self): self.good('nose', still(NOSE, pitch=-45))
    def test_nose_reversed(self): self.bad('IMU1 的 x', 'nose', still((S45, 0, -S45), pitch=45))
    def test_nose_second_imu(self): self.bad('IMU2 的 x', 'nose', still(NOSE, (S45, 0, -S45), pitch=-45))
    def test_nose_on_the_wrong_axis(self): self.bad('IMU1 的 x', 'nose', still(RIGHT, roll=45))
    def test_nose_attitude_reversed(self): self.bad('姿態', 'nose', still(NOSE, pitch=45))

    def test_right(self): self.good('right', still(RIGHT, roll=45))
    def test_right_reversed(self): self.bad('IMU1 的 y', 'right', still((0, S45, -S45), roll=-45))
    def test_right_attitude_reversed(self): self.bad('姿態', 'right', still(RIGHT, roll=-45))
    def test_axes_swapped_on_second(self): self.bad('IMU2', 'right', still(RIGHT, NOSE, roll=45))

    def test_turn(self): self.good('turn', spin())
    def test_turn_reversed(self): self.bad('IMU1 的 z', 'turn', spin(rate=-1, yaw=-1))
    def test_turn_second_imu(self): self.bad('IMU2 的 z', 'turn', spin(rate2=-1))
    def test_turn_attitude_reversed(self): self.bad('航向', 'turn', spin(yaw=-1))

    def test_lift(self): self.good('lift', still(FLAT, alt=11.0), ref=10.0)
    def test_lift_drops(self): self.bad('高度', 'lift', still(FLAT, alt=9.0), ref=10.0)
    def test_lift_too_much(self): self.bad('高度', 'lift', still(FLAT, alt=13.0), ref=10.0)
    # 目測的 1 公尺不準，用說明書的 0.5 到 1.5。用捲尺量過才能要求 ±0.15。
    def test_lift_by_eye(self): self.good('lift', still(FLAT, alt=10.83), ref=10.0)
    def test_lift_by_eye_too_little(self): self.bad('高度', 'lift', still(FLAT, alt=10.45), ref=10.0)
    def test_lift_by_tape_is_strict(self): self.bad('高度', 'lift', still(FLAT, alt=10.83), ref=10.0, height_m=1.0)
    def test_short_lift_with_measured_height(self): self.good('lift', still(FLAT, alt=10.57), ref=10.0, height_m=0.6)
    def test_measured_height_does_not_match(self): self.bad('高度', 'lift', still(FLAT, alt=10.57), ref=10.0, height_m=0.9)
    def test_reversed_with_measured_height(self): self.bad('高度', 'lift', still(FLAT, alt=9.4), ref=10.0, height_m=0.6)
    def test_back_down(self): self.good('down', still(FLAT, alt=10.1), ref=10.0)
    def test_baro_does_not_come_back(self): self.bad('高度', 'down', still(FLAT, alt=10.5), ref=10.0)
    def test_not_a_number(self): self.bad('不是數字', 'flat', still((0, 0, float('nan'))))
    def test_no_data_is_not_a_pass(self): self.assertTrue(judge('flat', []))


class Run(unittest.TestCase):
    """整個流程，資料從假的串流來。"""

    STEPS = [('flat', '平放'), ('lift', '舉高'), ('down', '放回')]

    def go(self, parts, steps=STEPS):
        t, out = 0.0, []
        for part in parts:
            if out and abs(part[0].alt - out[-1].alt) > 0.5:     # 手舉高要時間，不會瞬間到
                a, b = out[-1].alt, part[0].alt
                ramp = [s._replace(alt=a + (b - a) * i / 20) for i, s in enumerate(still(FLAT, n=20))]
                out += [s._replace(t=t + s.t) for s in ramp]
                t += 1.0
            out += [s._replace(t=t + s.t) for s in part]
            t += part[-1].t + 0.05
        return run(iter(out), steps, lambda *_: None)

    def test_good(self):
        self.assertEqual(self.go([still(FLAT), still(FLAT, alt=11.0, n=150), still(FLAT, alt=10.05, n=150)]), [])

    def test_baro_drifts_while_waiting(self):
        # 實測放著不動，50 秒漂 0.1 公尺。等了很久才舉，基準要用舉之前那一刻的。
        wait = [s._replace(alt=10 + 0.003 * s.t) for s in still(FLAT, n=2000)]
        self.assertEqual(self.go([still(FLAT), wait, still(FLAT, alt=11.3, n=150), still(FLAT, alt=10.3, n=150)]), [])

    def test_baro_stuck_never_finishes(self):
        with self.assertRaises(TimeoutError):
            self.go([still(FLAT, n=8000)])

    def test_baro_reversed(self):
        self.assertTrue(self.go([still(FLAT), still(FLAT, alt=9.0, n=150), still(FLAT, alt=10.0, n=150)]))


class Recorded(unittest.TestCase):
    """2026-12-29 在真的板子上錄的。改門檻之後，結論不能跟著變。"""

    DATA = Path(__file__).resolve().parent / 'data'

    def go(self, name, steps):
        with contextlib.redirect_stdout(io.StringIO()):
            return run(replay(self.DATA / name), steps, lambda *_: None)

    def test_directions(self): self.assertEqual(self.go('step10-orientation.csv', STEPS[:6]), [])
    def test_baro(self): self.assertEqual(self.go('step10-baro.csv', STEPS[-3:]), [])

    def test_second_imu_reversed(self):
        flip = (s._replace(a2=tuple(-v for v in s.a2)) for s in replay(self.DATA / 'step10-orientation.csv'))
        with contextlib.redirect_stdout(io.StringIO()):
            bad = run(flip, STEPS[:6], lambda *_: None)
        self.assertTrue(bad and all('IMU2' in b for b in bad), bad)


class Jumps(unittest.TestCase):
    """這塊板子靜止時，航向真的會跳一百多度，GPS 定位時氣壓高度也會跳幾十公尺。"""

    def jumped(self, w, by, at=30):
        return [s._replace(yaw=(s.yaw + by + 180) % 360 - 180) if i >= at else s for i, s in enumerate(w)]

    def test_yaw_jump_does_not_fail_a_good_turn(self): self.assertEqual(judge('turn', self.jumped(spin(), -169)), [])
    def test_yaw_jump_does_not_hide_a_bad_turn(self):
        self.assertTrue(any('航向' in b for b in judge('turn', self.jumped(spin(yaw=-1), 150))))
    def test_heading_counts_the_real_part(self): self.assertAlmostEqual(heading(spin())[0], 169, delta=2)
    def test_heading_counts_jumps(self): self.assertEqual(heading(self.jumped(spin(), 150))[1], 1)

    def recalibrated(self, at_step):
        """舉高 1 公尺再放回，中途 PX4 把氣壓高度平移 71 公尺。"""
        t, out = 0.0, []
        ramp = [i / 20 for i in range(20)]
        for k, alts in enumerate(([10.0] * 100, [10 + r for r in ramp] + [11.0] * 200, [11 - r for r in ramp] + [10.0] * 200)):
            for n, alt in enumerate(alts):
                moved = k > at_step or (k == at_step and n >= 60)
                out.append(still(FLAT, n=1)[0]._replace(t=t, alt=alt + 71 * moved))
                t += 0.05
        with contextlib.redirect_stdout(io.StringIO()) as text:
            bad = run(iter(out), STEPS[-3:], lambda *_: None)
        self.assertIn('重新校正', text.getvalue())
        return bad

    def test_baro_recalibrated_on_the_table(self): self.assertEqual(self.recalibrated(0), [])
    def test_baro_recalibrated_in_the_air(self): self.assertEqual(self.recalibrated(1), [])


class Pair(unittest.TestCase):
    """四種訊息湊成一筆。少一種，或其中一種停了，都要說出來，不能拿舊的充數。"""

    def msgs(self, seconds, dead=None, dies_at=0.0):
        for i in range(int(seconds * 20)):
            for k in ('SCALED_IMU', 'SCALED_IMU2', 'HIGHRES_IMU', 'ATTITUDE'):
                if k == dead and i * 0.05 >= dies_at:
                    continue
                f = dict.fromkeys('xacc yacc zacc xgyro ygyro zgyro roll pitch yaw pressure_alt'.split(), 0)
                yield i * 0.05, types.SimpleNamespace(get_type=lambda k=k: k, time_boot_ms=i * 50, **f)

    def test_all_there(self): self.assertGreater(len(list(pair(self.msgs(3)))), 50)
    def test_never_arrives(self):
        with self.assertRaisesRegex(TimeoutError, 'SCALED_IMU2'):
            list(pair(self.msgs(20, 'SCALED_IMU2')))
    def test_stops_later(self):
        with self.assertRaisesRegex(TimeoutError, 'SCALED_IMU2'):
            list(pair(self.msgs(20, 'SCALED_IMU2', 5)))
    def test_old_data_keeps_coming(self):
        # PX4 的 SCALED_IMU 也會因為羅盤有新資料而送出，這時 IMU 的內容是舊的。
        def frozen():
            for t, m in self.msgs(20):
                if m.get_type() == 'SCALED_IMU2':
                    m.time_boot_ms = min(m.time_boot_ms, 5000)
                yield t, m
        with self.assertRaisesRegex(TimeoutError, 'SCALED_IMU2'):
            list(pair(frozen()))

    def test_attitude_stops(self):
        with self.assertRaisesRegex(TimeoutError, 'ATTITUDE'):
            list(pair(self.msgs(20, 'ATTITUDE', 5)))
    def test_nothing_at_all(self):
        with self.assertRaises(TimeoutError):
            list(pair((i, None) for i in range(20)))


class Csv(unittest.TestCase):
    def test_keeps_an_earlier_recording(self):
        with tempfile.TemporaryDirectory() as d:
            f = Path(d) / 'a.csv'
            f.write_text((Path(__file__).parent / 'data/step10-baro.csv').read_text())
            before = f.read_text()
            for extra in (['--replay', str(f)], ['--port', '/dev/does-not-exist']):
                with mock.patch.object(sys, 'argv', ['x', '--baro', '--csv', str(f)] + extra), \
                        contextlib.redirect_stdout(io.StringIO()):
                    self.assertEqual(main(), 2)
                self.assertEqual(f.read_text(), before)


class Unwrap(unittest.TestCase):
    def test_across_180(self): self.assertEqual(unwrap([170, 179, -172]), 18)
    def test_backwards(self): self.assertEqual(unwrap([-170, 175]), -15)


if __name__ == '__main__':
    unittest.main()
