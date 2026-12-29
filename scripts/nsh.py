#!/usr/bin/env python3
"""從電腦打飛控的 MAVLink Console 指令，把輸出印出來。

用法：python3 scripts/nsh.py [--port /dev/ttyACM0] [--wait 秒] [--timeout 秒] '指令' ['指令' ...]
不給 --port 就自己找 PX4（跳過 bootloader）。--wait 是最多等板子出現幾秒，預設 20。
一個指令超過 --timeout（預設 15 秒）沒有結束就停下來，結束碼 1。只做傳話，不判斷結果對不對。
"""
import argparse
import glob
import re
import sys
import time

PROMPT = "nsh> "
CONTROL = re.compile(r"\x1b\[[0-9;?]*[A-Za-z]")


def find_port(paths):
    """挑出 PX4 的序列埠。bootloader 的名稱有 PX4_BL，不能連。"""
    good = [p for p in paths if "PX4_BL" not in p and
            re.search(r"PX4|AEROEGG|AET", p, re.I)]
    return good[0] if len(good) == 1 else None


def clean(text):
    return CONTROL.sub("", text).replace("\r", "")


def finished(text):
    """提示字元出現在最後面，指令才算跑完。"""
    return clean(text).endswith(PROMPT)


class Console:
    def __init__(self, port, timeout=20):
        from pymavlink import mavutil
        self.mavutil = mavutil
        self.m = mavutil.mavlink_connection(port, baud=115200, source_system=255)
        hb = self.m.wait_heartbeat(timeout=timeout)
        if hb is None:
            raise TimeoutError("沒有收到 heartbeat")
        if hb.autopilot != mavutil.mavlink.MAV_AUTOPILOT_PX4:
            raise RuntimeError(f"這不是 PX4（autopilot={hb.autopilot}）")
        self.write("\n")
        try:
            self.read(5)
        except TimeoutError:
            self.close()
            raise

    def write(self, text):
        mav = self.mavutil.mavlink
        data = text.encode()
        for i in range(0, max(len(data), 1), 70):
            part = data[i:i + 70]
            self.m.mav.serial_control_send(
                mav.SERIAL_CONTROL_DEV_SHELL,
                mav.SERIAL_CONTROL_FLAG_EXCLUSIVE | mav.SERIAL_CONTROL_FLAG_RESPOND,
                0, 0, len(part), list(part.ljust(70, b"\0")))

    def read(self, timeout):
        end, out = time.time() + timeout, ""
        while time.time() < end:
            r = self.m.recv_match(type="SERIAL_CONTROL", blocking=True, timeout=0.2)
            if r is not None and r.count:
                out += bytes(r.data[:r.count]).decode("utf-8", "replace")
            elif finished(out):
                return clean(out)
            else:
                self.write("")   # 沒有新資料就再要一次
        raise TimeoutError(f"{timeout} 秒內沒有回到提示字元，收到：\n{clean(out)}")

    def run(self, command, timeout=15):
        self.write(command + "\n")
        text = self.read(timeout)
        return text[:-len(PROMPT)].rstrip("\n")


    def close(self):
        """告訴 PX4 這個主控台不用了（不帶 RESPOND）。不關的話，逾時的指令會留給下一次執行。"""
        mav = self.mavutil.mavlink
        self.m.mav.serial_control_send(mav.SERIAL_CONTROL_DEV_SHELL, 0, 0, 0, 0, [0] * 70)
        time.sleep(0.2)     # 等它送出去
        self.m.close()


def wait_port(seconds):
    end = time.time() + seconds
    while True:
        port = find_port(glob.glob("/dev/serial/by-id/*"))
        if port or time.time() > end:
            return port
        time.sleep(0.1)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--port")
    ap.add_argument("--wait", type=float, default=20)
    ap.add_argument("--timeout", type=float, default=15)
    ap.add_argument("commands", nargs="+")
    a = ap.parse_args()
    port = a.port or wait_port(a.wait)
    if not port:
        sys.exit("找不到 PX4 的序列埠")
    c = None
    try:
        c = Console(port)
        for cmd in a.commands:
            print(f"$ {cmd}\n{c.run(cmd, a.timeout)}", flush=True)
    except (TimeoutError, RuntimeError, OSError) as e:
        sys.exit(f"失敗：{e}")
    finally:
        if c:
            c.close()


if __name__ == "__main__":
    main()
