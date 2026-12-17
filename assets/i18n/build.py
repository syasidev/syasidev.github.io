#!/usr/bin/env python3
"""
게임 안 번역 사전 만들기 (2026-12-17). 사이트는 빌드가 필요 없다 — 이건 사전을 고칠 때만 쓰는 도구.
  python3 assets/i18n/build.py            모든 게임의 i18n/tr.json + common.json → i18n/en.js, ja.js, zh.js
  python3 assets/i18n/build.py todo GAME  그 게임 코드에서 뽑은 한국어 틀 중 사전에 없는 것 (JSON으로 출력)
tr.json 형식: { "한국어 틀": ["English", "日本語", "中文"] }. 틀의 {}는 아무 글자(숫자, 이름 등).
번역문의 {}는 차례대로, {0} {1}은 번호로 채운다. 화면에 나오는데 못 찾은 글은 게임을 열고 콘솔에서 [...__trMiss].
"""
import re, glob, json, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.chdir(ROOT)
HAN = re.compile(r'[가-힣]')
LANGS = ['en', 'ja', 'zh']

def split_tpl(t):
    out = ''; i = 0; exprs = []
    while i < len(t):
        if t.startswith('${', i):
            d = 0; j = i + 2
            while j < len(t):
                c = t[j]
                if c == '{': d += 1
                elif c == '}':
                    if d == 0: break
                    d -= 1
                j += 1
            exprs.append(t[i + 2:j]); out += '\x00'; i = j + 1
        else: out += t[i]; i += 1
    return out, exprs

def segs_of(t):
    t2, exprs = split_tpl(t); res = []
    for e in exprs: res += strings(e)
    for part in re.split(r'<[^>]*>', t2):
        p = re.sub(r'\s+', ' ', part.replace('\x00', '{}')).strip()
        if HAN.search(p): res.append(p)
    return res

STRRE = r"'((?:[^'\\\n]|\\.)*)'|\"((?:[^\"\\\n]|\\.)*)\"|`((?:[^`\\]|\\.)*)`"
def strings(s):
    res = []
    for m in re.finditer(STRRE, s, flags=re.S):
        t = next((g for g in m.groups() if g is not None), '')
        if HAN.search(t): res += segs_of(t)
    return res

STR = r"(?:'(?:[^'\\\n]|\\.)*'|\"(?:[^\"\\\n]|\\.)*\")"
OP = r"[A-Za-z_$][\w$]*(?:(?:\.[\w$]+)|(?:\[[^\]\n]*\])|(?:\([^()\n]*\)))*"
CHAIN = re.compile(rf"(?:{STR}|{OP})(?:\s*\+\s*(?:{STR}|{OP}))+")
def concat(s):
    out = []
    for m in CHAIN.finditer(s):
        parts = re.split(r'\s*\+\s*', m.group(0))
        if not any(HAN.search(p) for p in parts if p[:1] in '\'"'): continue
        t = re.sub(r'(\{\})+', '{}', ''.join(p[1:-1] if p[:1] in '\'"' else '{}' for p in parts))
        for seg in re.split(r'<[^>]*>', t):
            seg = re.sub(r'\s+', ' ', seg).strip()
            if HAN.search(seg) and '{}' in seg: out.append(seg)
    return out

def extract(g):
    files = sorted(glob.glob(g + '**/*.js', recursive=True)) + sorted(glob.glob(g + '*.html'))
    files = [f for f in files if '/i18n/' not in f]
    out = []
    for f in files:
        raw = open(f).read()
        s = re.sub(r'/\*.*?\*/', '', raw, flags=re.S); s = re.sub(r'(?m)(^|[^:\'"\\])//[^\n]*$', r'\1', s); s = re.sub(r'<!--.*?-->', '', s, flags=re.S)
        if f.endswith('.html'):
            s = re.sub(r'<!-- seo -->.*?<!-- /seo -->', '', raw, flags=re.S)
            body = re.sub(r'<script.*?</script>|<style.*?</style>', '', s, flags=re.S)
            for p in re.split(r'<[^>]*>', body):
                p = re.sub(r'\s+', ' ', p).strip()
                if HAN.search(p): out.append(p)
            for a in re.findall(r'(?:aria-label|title|placeholder|alt)="([^"]*[가-힣][^"]*)"', body): out.append(a)
            for sc in re.findall(r'<script[^>]*>(.*?)</script>', s, flags=re.S): out += strings(sc) + concat(sc)
        else: out += strings(s) + concat(s)
    seen = []; S = set()
    for x in out:
        if x not in S: S.add(x); seen.append(x)
    return seen

def load(p):
    return json.load(open(p)) if os.path.exists(p) else {}

JOSA = re.compile(r'\[([가-힣]+)/([가-힣]+)\]')
def expand(tr):
    # '{}[이/가] 왔다' 처럼 조사를 둘 다 써 두면 '{}이 왔다', '{}가 왔다' 두 열쇠로 늘린다
    out = {}
    for k, v in tr.items():
        keys = [k]
        while any(JOSA.search(x) for x in keys):
            nk = []
            for x in keys:
                m = JOSA.search(x)
                if not m: nk.append(x); continue
                nk += [x[:m.start()] + m.group(1) + x[m.end():], x[:m.start()] + m.group(2) + x[m.end():]]
            keys = nk
        for x in keys: out[x] = v
    return out

def build():
    common = load('assets/i18n/common.json')
    for d in sorted(glob.glob('games/*/i18n/tr.json')):
        g = d.split('/')[1]; tr = load(d)
        merged = dict(common); merged.update(expand(tr))
        for i, L in enumerate(LANGS):
            m = {k: v[i] for k, v in merged.items() if isinstance(v, list) and len(v) > i and isinstance(v[i], str)}
            js = '// 자동 생성 (assets/i18n/build.py). 고칠 때는 tr.json\nwindow.KEMO_TR = ' + json.dumps(m, ensure_ascii=False, indent=0) + ';\n'
            open(f'games/{g}/i18n/{L}.js', 'w').write(js)
        print(g, len(tr))

if __name__ == '__main__':
    if len(sys.argv) > 2 and sys.argv[1] == 'todo':
        g = 'games/' + sys.argv[2] + '/'
        have = set(load('assets/i18n/common.json')) | set(expand(load(g + 'i18n/tr.json')))
        print(json.dumps([x for x in extract(g) if x not in have], ensure_ascii=False, indent=0))
    else:
        build()
