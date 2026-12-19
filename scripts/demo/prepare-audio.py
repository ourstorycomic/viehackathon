"""Create English narration and word timings for the actual app recording."""
import asyncio, json, re, subprocess, sys, shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / '.tools/python'))
import edge_tts
import imageio_ffmpeg

OUT = ROOT / 'exports/viehackathon/source'
OUT.mkdir(parents=True, exist_ok=True)
SCENES = json.loads((ROOT / 'scripts/demo/scenes.json').read_text(encoding='utf-8'))
SCENES += [{'id': scene['id']+'-short', 'narration': scene['submissionNarration']} for scene in SCENES if scene.get('submissionNarration')]
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
revision = next(item['revision'] for item in json.loads((ROOT/'node_modules/playwright-core/browsers.json').read_text())['browsers'] if item['name']=='ffmpeg')
encoder = ROOT / ('.tools/playwright/ffmpeg-' + revision) / 'ffmpeg-win64.exe'
encoder.parent.mkdir(parents=True, exist_ok=True)
if not encoder.exists(): shutil.copy2(FFMPEG, encoder)

def duration(path):
    result = subprocess.run([FFMPEG, '-hide_banner', '-i', str(path)], capture_output=True, text=True)
    match = re.search(r'Duration: (\d+):(\d+):(\d+\.\d+)', result.stderr)
    if not match:
        raise RuntimeError(result.stderr[-1000:])
    return int(match[1])*3600 + int(match[2])*60 + float(match[3])

async def speak(scene):
    audio = OUT / (scene['id'] + '.mp3')
    timing = OUT / (scene['id'] + '.json')
    if audio.exists() and timing.exists():
        print('Reused audio:', scene['id'], flush=True)
        return
    events = []
    voice = edge_tts.Communicate(scene['narration'], 'en-US-AriaNeural', rate='+5%', boundary='WordBoundary')
    with audio.open('wb') as target:
        async for item in voice.stream():
            if item['type'] == 'audio': target.write(item['data'])
            elif item['type'] == 'WordBoundary':
                events.append({'start': item['offset']/10000000, 'duration': item['duration']/10000000, 'text': item['text']})
    timing.write_text(json.dumps({'duration': duration(audio), 'words': events}, indent=2), encoding='utf-8')
    print('Created audio:', scene['id'], flush=True)

async def main():
    semaphore = asyncio.Semaphore(2)
    async def limited(scene):
        async with semaphore: await speak(scene)
    await asyncio.gather(*(limited(scene) for scene in SCENES))
    print('Audio seconds:', round(sum(json.loads((OUT/(s['id']+'.json')).read_text())['duration'] for s in SCENES), 2))

if __name__ == '__main__': asyncio.run(main())
