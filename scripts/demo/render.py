"""Shared media helpers. Direct execution uses the current narration-led editor."""
import json, math, re, subprocess, sys, textwrap
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / '.tools/python'))
import imageio_ffmpeg
from PIL import Image, ImageDraw, ImageFont

OUT = ROOT / 'exports/viehackathon'
SOURCE = OUT / 'source'
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
FONT = Path('C:/Windows/Fonts')
PAPER = '#faf9f5'
INK = '#282622'
ACCENT = '#833d32'

def run(args):
    result = subprocess.run([FFMPEG, '-hide_banner', '-loglevel', 'error', '-y', *map(str,args)], cwd=SOURCE, capture_output=True, text=True)
    if result.returncode: raise RuntimeError(result.stderr[-5000:])

def probe(path):
    result = subprocess.run([FFMPEG, '-hide_banner', '-i', str(path)], capture_output=True, text=True)
    match = re.search(r'Duration: (\d+):(\d+):(\d+\.\d+)', result.stderr)
    if not match: raise RuntimeError('Cannot read media duration: '+str(path))
    return int(match[1])*3600 + int(match[2])*60 + float(match[3])

def timestamp(seconds):
    milliseconds = max(0, round(seconds*1000))
    return f'{milliseconds//3600000:02}:{milliseconds//60000%60:02}:{milliseconds//1000%60:02},{milliseconds%1000:03}'

def srt(cues):
    return '\n\n'.join(f'{i}\n{timestamp(start)} --> {timestamp(end)}\n'+ '\n'.join(textwrap.wrap(text,68)) for i,(start,end,text) in enumerate(cues,1))+'\n'

def frame(scene,index,count,filename):
    image=Image.new('RGB',(1920,1080),PAPER)
    draw=ImageDraw.Draw(image)
    draw.text((160,15),'VieHackathon',fill=ACCENT,font=ImageFont.truetype(str(FONT/'georgia.ttf'),28))
    draw.text((1760,20),scene['title'],fill=INK,font=ImageFont.truetype(str(FONT/'arial.ttf'),22),anchor='ra')
    draw.line((160,53,1760,53),fill='#d6d0c5',width=1)
    draw.rectangle((159,61,1760,962),outline='#d6d0c5',width=1)
    draw.line((160,975,1760,975),fill='#dedbd2',width=2)
    draw.line((160,975,160+round(1600*(index+1)/count),975),fill=ACCENT,width=2)
    image.save(filename)

if __name__=='__main__':
    from edit import main
    main()
