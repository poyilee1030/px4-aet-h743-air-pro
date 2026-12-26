#!/usr/bin/env python3
"""把 ArduPilot 寫的感測器方向，換算成 PX4 驅動的 -R 編號。

用法: python3 scripts/rotation.py icm45686 YAW_90      印出 PX4 的編號和名稱

兩邊都用同一套名稱（ROLL_180_YAW_90 …），編號也幾乎相同，但**不能直接照抄**：
  ArduPilot：晶片送出來的 x、y、z 原封不動拿去旋轉。
  PX4：      驅動先把 y 和 z 變號（晶片是 z 朝上，PX4 要 z 朝下），再拿去旋轉。
同一顆晶片裝在同一個方向，兩邊的旋轉就差了「y、z 變號」，也就是繞 x 軸轉 180 度。
這只對「PX4 驅動有做變號、ArduPilot 驅動沒有」的晶片成立，清單在 FLIPPED。
"""
import math
import os
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
# 只列「驅動程式逐一看過，而且 tests/rotation_cases.csv 有別的板子的已知答案」的。測試會檢查這件事。
FLIPPED = {'icm45686', 'icm42688p', 'icm42605', 'iim42652', 'bmi270', 'bmi088'}


def matmul(a, b):
    return [[sum(a[i][k] * b[k][j] for k in range(3)) for j in range(3)] for i in range(3)]


def matrix(name):
    """名稱換成旋轉矩陣，順序是先 roll、再 pitch、最後 yaw。"""
    ang = {'ROLL': 0.0, 'PITCH': 0.0, 'YAW': 0.0}
    parts = [] if name == 'NONE' else name.split('_')
    if len(parts) % 2 or any(a not in ang for a in parts[::2]):
        raise ValueError(f'看不懂方向 {name}')
    for axis, deg in zip(parts[::2], parts[1::2]):
        ang[axis] = math.radians(float(deg))
    (cr, sr), (cp, sp), (cy, sy) = ((math.cos(a), math.sin(a)) for a in ang.values())
    rx = [[1, 0, 0], [0, cr, -sr], [0, sr, cr]]
    ry = [[cp, 0, sp], [0, 1, 0], [-sp, 0, cp]]
    rz = [[cy, -sy, 0], [sy, cy, 0], [0, 0, 1]]
    return matmul(rz, matmul(ry, rx))


def same(a, b):
    return all(abs(x - y) < 1e-3 for r, s in zip(a, b) for x, y in zip(r, s))


def px4_table(px4_dir):
    """從 PX4 的原始碼讀編號，不在這裡再抄一份。"""
    text = (Path(px4_dir) / 'src/lib/conversion/rotation.h').read_text()
    return {int(n): name for name, n in re.findall(r'ROTATION_((?:ROLL|PITCH|YAW|NONE)\w*)\s*=\s*(\d+)', text)}


def to_px4(ap_name, driver, px4_dir):
    """回傳 PX4 的編號。有好幾個編號代表同一個方向時，給最小的。"""
    if driver not in FLIPPED:
        raise ValueError(f'{driver} 的驅動沒有查過座標軸，不能換算')
    want = matmul(matrix(ap_name), matrix('ROLL_180'))
    for n, name in sorted(px4_table(px4_dir).items()):
        if '68' not in name and same(matrix(name), want):  # 有一個方向的真實角度不是整數，名稱是近似值
            return n
    raise ValueError(f'PX4 沒有對應 {ap_name} 的方向')


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(f'用法: {sys.argv[0]} <PX4 的驅動名稱，例如 icm45686> <ArduPilot 的方向，例如 YAW_90>')
    px4 = Path(os.environ.get('WORK_DIR', ROOT / '.work')) / 'px4'
    try:
        r = to_px4(sys.argv[2].removeprefix('ROTATION_'), sys.argv[1], px4)
    except (ValueError, OSError) as e:
        print(f'錯誤: {e}', file=sys.stderr)
        sys.exit(2)
    print(f'-R {r}  （ROTATION_{px4_table(px4)[r]}）')
