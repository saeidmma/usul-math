"""يبني extra.js: الدروس 16-23 + أسئلة وتمارين إضافية لكل الدروس (تدريبي)."""
import json, re, glob, random, hashlib, os
HERE = os.path.dirname(os.path.abspath(__file__))
LES = '/mnt/project-files/biology-videos/source/lessons'
TASH = re.compile('[\u064B-\u0652\u0670]')
def clean(s): return TASH.sub('', s).strip()
def shuf(q, opts, ans):
    r = random.Random(int(hashlib.md5(q.encode()).hexdigest(), 16))
    idx = list(range(len(opts))); r.shuffle(idx)
    return [opts[i] for i in idx], idx.index(ans)
D = {}
for f in sorted(glob.glob(os.path.join(HERE, 'content', 'c*.txt'))):
    cur = None
    for line in open(f, encoding='utf8'):
        line = clean(line)
        if not line: continue
        if line.startswith('## '):
            cur = D.setdefault(int(line[3:]), {'pts': [], 'pairs': [], 'quiz': [], 'ex': [], 'bank': []}); continue
        k, v = line.split(':', 1); v = v.strip()
        if k in ('title', 'hook', 'f', 'hist'): cur[k] = v
        elif k == 'pt': cur['pts'].append(v)
        elif k == 'pair': a, b = v.split(' = '); cur['pairs'].append([a.strip(), b.strip()])
        else:
            p = [x.strip() for x in v.split(' | ')]
            if k == 'quiz':
                assert len(p) == 5, line; o, a = shuf(p[0], p[1:5], 0); cur['quiz'].append([p[0], o, a])
            elif k == 'ex':
                assert len(p) == 7, line; o, a = shuf(p[0], p[1:5], 0); cur['ex'].append([p[0], o, a, p[5], p[6]])
            elif k == 'bank':
                assert len(p) == 6, line; o, a = shuf(p[0], p[1:5], 0); cur['bank'].append([p[0], o, a, p[5]])
            else: raise SystemExit('bad key ' + line)
# نقاط التوقف للدروس الجديدة من الفيديو نفسه
ANS = {16: [1,1,2,3], 17: [1,2,2,1], 18: [2,1,1,1], 19: [1,2,1,2], 20: [1,1,2,1], 21: [1,1,2,1], 22: [1,1,1,2], 23: [1,2,1,1]}
for n, ans in ANS.items():
    d = glob.glob(f'{LES}/{n}-*')[0]
    tl = json.load(open(d + '/timeline.json'))['tl']
    qs = [s for s in tl if s['k'].startswith('q')]
    html = open(d + '/scene.html', encoding='utf8').read()
    qz = re.search(r'window\.QZ=\{(.*?)\};', html, re.S).group(1)
    items = re.findall(r"q(\d):\['[^']*','([^']*)',\[(.*?)\]\]", qz)
    stops = []
    for (k, q, opts), s, a in zip(items, qs, ans):
        t = int(s['start'] + 3); o = [clean(x) for x in re.findall(r"'([^']*)'", opts)]
        stops.append([f'{t//60}:{t%60:02d}', clean(q), o, a])
    assert len(stops) == 4, n
    D[n]['stops'] = stops
for n, x in D.items():
    if n >= 16: assert all(k in x for k in ('title', 'hook', 'f', 'hist', 'stops')) and len(x['pts']) == 3, n
tot = sum(len(x['bank']) + len(x['ex']) + len(x['quiz']) for x in D.values())
js = '/* أسئلة وتمارين إضافية (تدريبي) + الدروس 16-23. يولده tools/build_extra.py */\nconst EXTRA = ' + json.dumps(D, ensure_ascii=False, separators=(',', ':')) + ';\n'
open(os.path.join(HERE, '..', 'extra.js'), 'w', encoding='utf8').write(js)
print('lessons', sorted(D), 'items', tot)
for n in sorted(D): print(n, len(D[n]['ex']), len(D[n]['bank']), len(D[n].get('quiz', [])))
