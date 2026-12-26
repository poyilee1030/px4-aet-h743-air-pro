#!/usr/bin/env python3
"""把 docs/_src/*.html 的模板組成 docs/*.html 教學頁。

用法: python3 scripts/build_book.py          產生全部頁面
      python3 scripts/build_book.py --check  只檢查，產生結果和現有檔案不同就回 1

模板第一行是 JSON 設定：{"title": ..., "rev": null 或 commit hash}
  rev 是 null 時節錄讀工作目錄；step 合併後填入合併 commit，那一章就停在當時的版本。
模板裡可以用的標記（各占一行）：
  @@L 路徑 起 迄 強調行(逗號或範圍，沒有寫 -) 說明@@   程式節錄，逐字取自原始檔
  @@O 檔名 說明@@                                      實跑輸出，取自 docs/_src/out/
內文引用行號寫 <span data-ref="路徑:行" data-expect="那行要有的字"></span>，這裡會核對並填入。
結束碼：0 = 成功；1 = 標記對不上或 --check 發現不同；2 = 用法或檔案有問題。
"""
import html
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC, DOCS = ROOT / 'docs/_src', ROOT / 'docs'


def die(msg, code=1):
    print(f'錯誤: {msg}', file=sys.stderr)
    sys.exit(code)


def read_rev(path, rev):
    """取檔案內容：rev 是 None 就讀工作目錄，否則讀那個 commit 裡的版本。"""
    if rev is None:
        p = ROOT / path
        if not p.is_file():
            die(f'找不到 {path}')
        return p.read_text(encoding='utf-8').split('\n')
    # 只收 commit hash。HEAD 或分支名會動，章的內容就會跟著變。
    if not re.fullmatch(r'[0-9a-f]{7,40}', rev):
        die(f'rev 只能是 commit hash，不能是 {rev!r}', 2)
    r = subprocess.run(['git', '-C', str(ROOT), 'show', f'{rev}:{path}'],
                       capture_output=True, text=True)
    if r.returncode:
        die(f'{rev} 裡沒有 {path}')
    return r.stdout.split('\n')


def lines_of(spec):
    out = set()
    for part in ([] if spec == '-' else spec.split(',')):
        a, _, b = part.partition('-')
        out |= set(range(int(a), int(b or a) + 1))
    return out


def snippet(m, rev, page):
    path, a, b, hl, desc = m.group(1), int(m.group(2)), int(m.group(3)), lines_of(m.group(4)), m.group(5)
    src = read_rev(path, rev)
    if not 1 <= a <= b <= len(src):
        die(f'{page}: {path} 沒有第 {a}–{b} 行')
    if hl - set(range(a, b + 1)):
        die(f'{page}: {path} 的強調行超出 {a}–{b}')
    rows = []
    for n in range(a, b + 1):
        t = html.escape(src[n - 1], quote=False) or ' '
        # 整行註解調暗，讓程式本身比較好讀。
        if re.match(r'\s*(#|//|/?\*)', src[n - 1]) and not re.match(r'\s*#(define|include|if|endif|else|pragma)', src[n - 1]):
            t = f'<em>{t}</em>'
        rows.append(f'<span class="l{" hl" if n in hl else ""}" data-n="{n}">{t}</span>')
    return (f'<figure class="src" data-rev="{rev or "worktree"}"><figcaption>{html.escape(path)}:{a}–{b} — {desc}</figcaption>'
            f'<pre>{"".join(rows)}</pre></figure>')


def output(m, page):
    p = SRC / 'out' / m.group(1)
    if not p.is_file():
        die(f'{page}: 沒有實跑輸出 {p.name}')
    t = html.escape(p.read_text(encoding='utf-8').rstrip('\n'), quote=False)
    # 錄下來的輸出行尾若加了 «1» 這種記號，畫成圓圈數字；原本的輸出不會有這個符號。
    t = re.sub(r'«(\d+)»', lambda k: f'<b class="n">{chr(0x2460 + int(k.group(1)) - 1)}</b>', t)
    return f'<figure class="out"><figcaption>實跑輸出 — {m.group(2)}</figcaption><pre>{t}</pre></figure>'


def ref(m, rev, page):
    path, n, want = m.group(2), int(m.group(3)), html.unescape(m.group(4))
    src = read_rev(path, rev)
    if n > len(src) or want not in src[n - 1]:
        die(f'{page}: {path}:{n} 沒有「{want}」')
    return f'<{m.group(1)} data-ref="{path}:{n}" data-expect="{m.group(4)}">第 {n} 行</{m.group(1)}>'


def nav(cls, prev, nxt):
    p = f'<a href="{prev[0]}">← {prev[1]}</a>' if prev else '<span class="off">← 沒有前一章</span>'
    n = f'<a href="{nxt[0]}">{nxt[1]} →</a>' if nxt else '<span class="off">下一章還沒寫 →</span>'
    return f'<nav class="bar {cls}">{p}<a href="index.html">↑ 目錄</a>{n}</nav>'


def main():
    args = sys.argv[1:]
    if args not in ([], ['--check']):
        die(f'用法: {sys.argv[0]} [--check]', 2)
    css = (SRC / 'book.css').read_text(encoding='utf-8')
    pages = {}
    for p in sorted(SRC.glob('step*.html')):
        first, _, body = p.read_text(encoding='utf-8').partition('\n')
        pages[p.name] = (json.loads(first), body)
    order = list(pages)
    built = {}

    def wrap(title, body):
        return ('<!DOCTYPE html>\n<html lang="zh-Hant"><head><meta charset="utf-8">'
                '<meta name="viewport" content="width=device-width,initial-scale=1">'
                f'<title>{title}</title>\n'
                '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=JetBrains+Mono&family=Noto+Sans+TC:wght@400;600;700&display=swap">\n'
                f'<style>{css}</style></head>\n<body>\n{body}\n</body></html>\n')

    for i, name in enumerate(order):
        cfg, body = pages[name]
        rev = cfg['rev']
        body = re.sub(r'^@@L (\S+) (\d+) (\d+) (\S+) (.+)@@$', lambda m: snippet(m, rev, name), body, flags=re.M)
        body = re.sub(r'^@@O (\S+) (.+)@@$', lambda m: output(m, name), body, flags=re.M)
        body = re.sub(r'<(span|tspan) data-ref="([^":]+):(\d+)" data-expect="([^"]*)"></\1>', lambda m: ref(m, rev, name), body)
        if '@@' in body:
            die(f'{name}: 還有沒處理的標記：{body[body.index("@@"):][:60]!r}')
        link = lambda k: (k, pages[k][0]['title'])
        prev = link(order[i - 1]) if i else None
        nxt = link(order[i + 1]) if i + 1 < len(order) else None
        built[name] = wrap(cfg['title'], nav('top', prev, nxt) + f'<main>{body}</main>' + nav('bot', prev, nxt))
    cards = ''.join(f'<div class="card"><h3><a href="{k}">{c["title"]}</a></h3><p>{c["summary"]}</p></div>'
                    for k, (c, _) in pages.items())
    built['index.html'] = wrap('把 PX4 移植到 Air Pro', '<main>' + (SRC / 'index.html').read_text(encoding='utf-8').replace('@@CARDS@@', cards) + '</main>')

    stale = [k for k, t in built.items() if not (DOCS / k).is_file() or (DOCS / k).read_text(encoding='utf-8') != t]
    if args:
        if stale:
            die('要重新產生: ' + ', '.join(stale))
        print(f'{len(built)} 頁都是最新的')
        return
    for k, t in built.items():
        (DOCS / k).write_text(t, encoding='utf-8')
    print('產生:', ', '.join(built))


main()
