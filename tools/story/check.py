"""Run from the repo root: python tools/story/check.py
Fails if the merged words stop filling the 36 drawers, or the Blender pictures stop matching the live shapes."""
import json, re
from collections import Counter
js, py = (open(p, encoding='utf-8').read() for p in ('zettelkasten/story/story.js', 'tools/story/pictures.py'))
d = json.load(open('assets/zk/graph.json', encoding='utf-8'))
merge = dict(re.findall(r"(\w+):'([^']+)'", re.search(r'MERGE=\{(.*?)\}', js)[1]))
assert set(merge) <= set(d['concepts']), 'a merged word is no longer in the data'
words = {merge.get(w, w) for w in d['concepts']}
shared = Counter(len({merge.get(k, k) for k in n['kw'] if k in d['concepts']}) for n in d['notes'])
live = {tuple(map(float, x)) for x in re.findall(r'cols:(\d+),rows:(\d+),dist:([\d.]+),tanY:([\d.]+)', js)}
film = {tuple(map(float, x)) for x in re.findall(r'\)", "dict\(cols=(\d+), rows=(\d+), dist=([\d.]+), tan_y=([\d.]+)', py)}
assert live == film and len(film) == 2, (live, film)
assert all(c * r == len(words) for c, r, *_ in live), (len(words), 'words do not fill the drawers')
norm = lambda s: re.sub(r'(?<!\d)0(?=\.\d)|\s', '', s).replace('.0]', '0]')
pts = lambda s: [tuple(map(float, p)) for p in re.findall(r'([\d.]+),([\d.]+)', norm(s))]
for a, b in ((r"at\(\[(.*?)\], 'desk stand'", r'turned2\(\[(\[0,0\].*?)\]\)'), (r"at\(\[(.*?)\], 'desk shade'", r'turned2\(\[(\[\.36.*?)\]\)')):
    a, b = pts(re.search(a, py)[1]), pts(re.search(b, js)[1]); assert a == b and len(a) > 2, (a, b)
for k in ('4.4', '3.3', '1.7'): assert k in re.search(r'WX=.*', js)[0]
print('ok:', len(words), 'words;', shared[0], 'posts share none,', shared[1], 'one,', sum(v for k, v in shared.items() if k > 1), 'two or more')
