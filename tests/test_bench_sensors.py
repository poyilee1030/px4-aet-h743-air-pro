#!/usr/bin/env python3
"""檢查 bench_sensors.py 的判斷：方向錯的時候，它要說得出來，不能一直等。不需要板子。

用法: python3 tests/test_bench_sensors.py
"""
import math
import contextlib
import io
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / 'scripts'))
from bench_sensors import G, STEPS, Sample, judge, ready, replay, run, unwrap  # noqa: E402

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


class Unwrap(unittest.TestCase):
    def test_across_180(self): self.assertEqual(unwrap([170, 179, -172]), 18)
    def test_backwards(self): self.assertEqual(unwrap([-170, 175]), -15)


if __name__ == '__main__':
    unittest.main()
