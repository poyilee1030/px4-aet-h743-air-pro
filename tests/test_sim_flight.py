#!/usr/bin/env python3
"""檢查 sim_flight.py 的判斷：飛壞的時候，它要說得出來。不需要模擬器，也不用先編譯。

用法: python3 tests/test_sim_flight.py
"""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / 'scripts'))
from sim_flight import ALT, judge  # noqa: E402


def flight(alt=ALT, drift=0.2, tilt=5.0, hover=10, end=0.0):
    t = [(i * 0.1, 'climb', alt * i / 100, 0.0, tilt) for i in range(100)]
    t += [(10 + i * 0.1, 'hover', alt, drift, 1.0) for i in range(int(hover * 10) + 1)]
    t += [(30 + i * 0.1, 'land', alt * (1 - i / 100), drift, 1.0) for i in range(100)]
    return t + [(41.0, 'landed', end, drift, 0.0)]


class Judge(unittest.TestCase):
    def one(self, bad, word):
        self.assertEqual(len(bad), 1, bad)
        self.assertIn(word, bad[0])

    def test_good(self): self.assertEqual(judge(flight(), True), [])
    def test_too_low(self): self.one(judge(flight(alt=ALT - 3), True), '高度差了')
    def test_drifts(self): self.one(judge(flight(drift=3.0), True), '水平飄了')
    def test_tips_over(self): self.one(judge(flight(tilt=170.0), True), '傾斜到 170')
    def test_not_a_number(self): self.one(judge(flight(tilt=float('nan')), True), '不是數字')
    def test_short_hover(self): self.one(judge(flight(hover=3), True), '時間不夠')
    def test_ends_in_the_air(self): self.one(judge(flight(end=1.0), True), '落地後的高度')
    def test_stays_armed(self): self.one(judge(flight(), False), '沒有自動上鎖')
    def test_never_landed(self): self.one(judge(flight()[:-1], True), '沒有落地')

    def test_never_took_off(self):
        bad = judge([(0.0, 'climb', 0.0, 0.0, 0.0)], True)
        self.assertTrue(any('沒有飛到' in b for b in bad) and any('沒有落地' in b for b in bad), bad)

    def test_no_data_is_not_a_pass(self):
        self.assertTrue(judge([], True))


if __name__ == '__main__':
    unittest.main()
