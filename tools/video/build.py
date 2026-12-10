# python3 build.py <slug>  (expects work/<slug>/narr.wav and spec-<slug>.json)
import json, re, subprocess, sys, os
slug = sys.argv[1]; W = f'/home/user/work/{slug}'; os.makedirs(W, exist_ok=True)
spec = json.load(open(f'/home/user/spec-{slug}.json'))
from faster_whisper import WhisperModel
if not os.path.exists(f'{W}/words.json'):
    m = WhisperModel('base.en', compute_type='int8')
    segs, _ = m.transcribe(f'{W}/narr.wav', word_timestamps=True)
    words = [dict(w=x.word.strip(), s=x.start, e=x.end) for s in segs for x in s.words]
    json.dump(words, open(f'{W}/words.json', 'w'))
words = json.load(open(f'{W}/words.json'))
norm = lambda t: re.sub(r'[^a-z0-9]', '', t.lower())
dur = float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f'{W}/narr.wav']).decode())
# scene starts
starts, j = [], 0
for i, sc in enumerate(spec['scenes']):
    a = [norm(x) for x in sc['at'].split()]
    while j < len(words) and not all(norm(words[j+k]['w']) == a[k] for k in range(len(a)) if j+k < len(words)): j += 1
    if j >= len(words): sys.exit(f'anchor not found: {sc["at"]}')
    starts.append(0.0 if i == 0 else max(0, words[j]['s'] - 0.15)); j += 1
TAIL = 1.8; total = dur + TAIL; F = 0.4
# captions
fix = spec.get('capfix', {})
caps, cur = [], []
for k, w in enumerate(words):
    cur.append(w)
    nx = words[k + 1]['w'] if k + 1 < len(words) else ''
    glued = bool(re.match(r'^[.,%\-]', nx)) or w['w'].endswith('-')
    if k == len(words) - 1 or (not glued and (len(cur) >= 4 or re.search(r'[.,?!]$', w['w']))):
        txt = ''
        for x in cur:
            txt += x['w'] if (not txt or re.match(r'^[.,%\-]', x['w']) or txt.endswith('-')) else ' ' + x['w']
        for a, b in fix.items(): txt = txt.replace(a, b)
        caps.append(dict(text=txt, s=cur[0]['s'], e=cur[-1]['e'])); cur = []
json.dump(caps, open(f'{W}/caps.json', 'w'))
json.dump(dict(starts=starts, dur=dur), open(f'{W}/timing.json', 'w'))
print('starts', [round(s, 2) for s in starts], 'dur', round(dur, 2), 'caps', len(caps))
