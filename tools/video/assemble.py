import json, subprocess, sys
slug = sys.argv[1]; W = f'/home/user/work/{slug}'
t = json.load(open(f'{W}/timing.json')); caps = json.load(open(f'{W}/caps.json'))
LEAD = 0.8  # silence before the first word, so players don't clip it
starts = [0.0] + [x + LEAD for x in t['starts'][1:]]; dur = t['dur'] + LEAD
for c in caps: c['s'] += LEAD; c['e'] += LEAD
TAIL = 1.8; total = dur + TAIL; F = 0.4; n = len(starts)
ends = starts[1:] + [total]
from PIL import Image; Image.new('RGBA', (1080, 1920), (0, 0, 0, 0)).save(f'{W}/blank.png')
def run(cmd): print(' '.join(cmd)[:300]); subprocess.run(cmd, check=True)
for o, (Wd, H) in (('l', (1920, 1080)), ('v', (1080, 1920))):
    ins, fl = [], []
    for i in range(n):
        L = ends[i] - starts[i] + (F if i < n - 1 else 0)
        ins += ['-loop', '1', '-framerate', '30', '-t', f'{L:.3f}', '-i', f'{W}/{o}{i:02d}.png']
    prev = '0:v'
    for i in range(1, n):
        fl.append(f'[{prev}][{i}:v]xfade=transition=fade:duration={F}:offset={starts[i]:.3f}[x{i}]'); prev = f'x{i}'
    fl.append(f"[{prev}]format=yuv420p,drawbox=x=0:y=ih-8:w='iw*t/{total:.3f}':h=8:color=0xC8AB64:t=fill[base]")
    last = 'base'
    if o == 'v':
        # caption track via concat of transparent PNGs
        lines = []
        for k, c in enumerate(caps):
            nxt = caps[k + 1]['s'] if k + 1 < len(caps) else c['e'] + 0.6
            if k == 0 and c['s'] > 0.05:
                lines += [f"file '{W}/blank.png'", f'duration {c["s"]:.3f}']
            lines += [f"file '{W}/c{k:03d}.png'", f'duration {max(0.05, nxt - c["s"]):.3f}']
        lines += [f"file '{W}/blank.png'", 'duration 3', f"file '{W}/blank.png'"]
        open(f'{W}/caps.txt', 'w').write('\n'.join(lines))
        ins += ['-f', 'concat', '-safe', '0', '-i', f'{W}/caps.txt']
        fl.append(f'[{n}:v]format=rgba[cp];[base][cp]overlay=0:0:format=auto,format=yuv420p[vo]'); last = 'vo'
    ai = n + (1 if o == 'v' else 0)
    ins += ['-i', f'{W}/narr.wav']
    run(['ffmpeg', '-y', '-loglevel', 'error', *ins, '-filter_complex', ';'.join(fl), '-map', f'[{last}]', '-map', f'{ai}:a',
         '-af', f'adelay={int(LEAD*1000)}:all=1,apad', '-t', f'{total:.3f}', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-r', '30', '-c:a', 'aac', '-b:a', '160k',
         '-movflags', '+faststart', f'{W}/{slug}-{"16x9" if o == "l" else "9x16"}.mp4'])
