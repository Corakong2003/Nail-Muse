"""Read-only checks on the documentation and fictional example."""
import csv
import json
import re
from datetime import date, timedelta
from pathlib import Path

root = Path(__file__).resolve().parents[1]
t = root / 'templates'
m = root / 'examples/mira'
load = lambda path: json.loads(path.read_text(encoding='utf-8'))
day = date.fromisoformat
for p in root.rglob('*.md'):
    for target in re.findall(r'\]\(([^)]+)\)', p.read_text(encoding='utf-8')):
        if target.startswith("https://"):
            continue
        q = (p.parent / target.split('#')[0]).resolve()
        assert root in q.parents and q.is_file(), (p, target)
assert len(list((root/'prompts').glob('*.md'))) == 8
assert load(t/'feedback.json') == []
assert not load(t/'maintenance.json')['tasks']
empty = load(t/'profile.json')
assert not empty['judgments'] and not empty['site']['show_personal_photos']
rows = {}
for p in t.glob('*.csv'):
    with p.open(encoding='utf-8', newline='') as f:
        fields, = csv.reader(f)
    with (m/p.name).open(encoding='utf-8', newline='') as f:
        data = csv.DictReader(f)
        assert data.fieldnames == fields
        for row in data:
            assert None not in row and None not in row.values()
            assert row['id'] and row['id'] not in rows
            rows[row['id']] = row
events = load(m/'feedback.json')
active, seen = {}, set()
for event in events:
    assert set(event) == set('id date kind object dimension scope value quote target test'.split())
    k = event['id']
    assert k not in seen and event['object'] in rows
    seen.add(k)
    day(event['date'])
    if event['test']:
        continue
    if event['kind'] == 'undo':
        del active[event['target']]
    else:
        active[k] = event
assert set(active) == {'E01','E02','E05','E06'}
profile = load(m/'profile.json')
assert set(profile) == set(empty)
for j in profile['judgments']:
    assert j['support'] and set(j['support'] + j['counter']) <= rows.keys() | active.keys()
    assert 'C03' not in j['support'] and 'C02' not in j['support']
assert rows['C03']['coverage']=='title' and not rows['C03']['files']
assert rows['C02']['purpose']=='网页参考'
i = rows['I01']
assert i['evidence'] in active and day(i['expires']) < day(profile['updated']) and i['status']=='expired'
w = rows['W01']
assert day(w['worn_on']) + timedelta(days=12) == day(w['followup_on'])
assert w['source_id'] in rows and (m/(w['design_id']+'.md')).is_file()
assert w['followup_satisfaction']==w['repeat']=='yes'
for p in [m/'D01.md',m/'D02.md',t/'design.md']:
    hands = [line for line in p.read_text(encoding='utf-8').splitlines() if line.startswith(('| 左 |','| 右 |'))]
    assert len(hands)==2 and all(line.count('|')==7 for line in hands)
print('OK: links, empty templates, references, undo, test exclusion, expiry, follow-up, ten fingers')
