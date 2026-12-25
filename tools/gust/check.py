"""Run from the repo root: python tools/gust/check.py
Fails if the words on the page stop matching the notes, or the Blender room stops matching the live one."""
import json, re
from collections import Counter
from itertools import combinations
d = json.load(open('assets/zk/graph.json', encoding='utf-8'))
js, py, page = (open(p, encoding='utf-8').read() for p in ('zettelkasten/gust/gust.js', 'tools/gust/room.py', 'zettelkasten/index.html'))
shared = [sorted(set(n['kw']) & set(d['concepts'])) for n in d['notes']]
loose = sum(not s for s in shared)
top = Counter(p for s in shared for p in combinations(s, 2)).most_common(2)
assert len(d['concepts']) == 45, 'the cabinet has 45 drawers'
assert f"{len(d['notes'])} saved posts blow" in page and f'{loose} never find one' in page, (len(d['notes']), loose)
assert top[0][1] > top[1][1], ('one thread is called the thickest', top)
assert all(any(w in s for s in shared) for w in d['concepts']), 'no empty drawers'
live = re.findall(r'cols:(\d+),rows:(\d+),dist:([\d.]+),tanY:([\d.]+)', js)
film = re.findall(r'cols=(\d+), rows=(\d+), dist=([\d.]+), tan_y=([\d.]+)', py)
assert {tuple(map(float, x)) for x in live} == {tuple(map(float, x)) for x in film} and len(film) == 2, (live, film)
print('ok:', len(d['notes']), 'notes,', loose, 'loose, thickest', *top[0])
