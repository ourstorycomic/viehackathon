"""Extract local video frames; originals and their attribution stay unchanged."""
import json, pathlib, re, subprocess, sys
ROOT=pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0,str(ROOT/'scratch/tools/ffmpeg-python'))
import imageio_ffmpeg
ffmpeg=imageio_ffmpeg.get_ffmpeg_exe()
videos=json.loads((ROOT/'src/data/experiment-videos.json').read_text(encoding='utf-8'))
sources=[(video['url'],ROOT/'public'/video['url'].lstrip('/')) for video in videos]
for name in ['dong-va-axit-nitric.mp4','dong-axit-sunfuric.mp4']:
    sources.append(('/api/videos/'+name,ROOT/'public/videos'/name))
posters={}
output=ROOT/'public/experiment-posters'
output.mkdir(exist_ok=True)
for index,(url,file) in enumerate(sources):
    if not file.exists(): raise RuntimeError(f'Missing local source: {file}')
    info=subprocess.run([ffmpeg,'-hide_banner','-i',str(file)],capture_output=True,text=True,encoding='utf-8',errors='replace').stderr
    duration=re.search(r'Duration: (\d+):(\d+):(\d+(?:\.\d+)?)',info)
    if not duration: raise RuntimeError(f'No duration: {file}')
    h,m,s=map(float,duration.groups()); seconds=h*3600+m*60+s
    at=max(0,min(seconds*.4,seconds-.1))
    name=file.stem+'.jpg'
    subprocess.run([ffmpeg,'-hide_banner','-loglevel','error','-y','-ss',str(at),'-i',str(file),'-frames:v','1','-vf','scale=480:270:force_original_aspect_ratio=decrease,pad=480:270:(ow-iw)/2:(oh-ih)/2:color=0xf1f4f1','-q:v','4',str(output/name)],check=True,capture_output=True)
    if not (output/name).exists():raise RuntimeError(f'Frame extraction failed: {file}')
    posters[url]={'src':'/experiment-posters/'+name,'at':round(at,2),'duration':round(seconds,2)}
(ROOT/'src/data/video-posters.json').write_text(json.dumps(posters,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(f'Generated {len(posters)} real video thumbnails, {sum(file.stat().st_size for file in output.glob("*.jpg"))//1024} KiB total.')
