"""Decode both MP4s, check streams/captions, and extract review frames."""
import json,re,subprocess,sys
from pathlib import Path

ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'.tools/python'))
import imageio_ffmpeg
from PIL import Image,ImageDraw,ImageFont
FF=imageio_ffmpeg.get_ffmpeg_exe()
OUT=ROOT/'exports/viehackathon'
REVIEW=OUT/'review'
REVIEW.mkdir(exist_ok=True)

def main():
    manifest=json.loads((OUT/'exports.json').read_text(encoding='utf-8'))
    report=[]
    for video in manifest['videos']:
        path=OUT/video['file']
        result=subprocess.run([FF,'-hide_banner','-i',str(path),'-map','0:v:0','-map','0:a:0','-af','volumedetect','-f','null','-'],capture_output=True,text=True)
        if result.returncode: raise RuntimeError(result.stderr[-3000:])
        parsed=re.search(r'Duration: (\d+):(\d+):(\d+\.\d+)',result.stderr)
        actual=int(parsed[1])*3600+int(parsed[2])*60+float(parsed[3])
        assert abs(actual-video['duration'])<0.15
        assert '1920x1080' in result.stderr
        assert re.search(r'Video: h264.*30 fps',result.stderr)
        assert re.search(r'Audio: aac',result.stderr)
        mean=float(re.search(r'mean_volume: (-?[\d.]+) dB',result.stderr)[1])
        peak=float(re.search(r'max_volume: (-?[\d.]+) dB',result.stderr)[1])
        assert -30<mean<-8,(path,mean)
        assert peak<=0,(path,peak)
        text=(OUT/video['captions']).read_text(encoding='utf-8')
        assert '-->' in text
        if 'submission' in path.name: assert video['duration']<180
        row={'file':path.name,'decoded':True,'bytes':path.stat().st_size,'duration':video['duration'],'video':'H.264, 1920x1080, 30 fps','audio':'AAC','meanDb':mean,'peakDb':peak,'captionCues':text.count('-->')}
        report.append(row)
        print('Validated:',path.name,flush=True)
    full=next(v for v in manifest['videos'] if 'full-walkthrough' in v['file'])
    selected=['intro','predict','observe','film','coach','notebook','contrast','online','lab','library','daily','offline']
    images=[]
    for scene in full['chapters']:
        if scene['scene'] not in selected: continue
        at=scene['start']+scene['duration']*0.58
        target=REVIEW/(scene['scene']+'.jpg')
        result=subprocess.run([FF,'-hide_banner','-loglevel','error','-y','-ss',str(at),'-i',str(OUT/full['file']),'-frames:v','1','-q:v','2',str(target)],capture_output=True,text=True)
        if result.returncode: raise RuntimeError(result.stderr)
        images.append((scene['title'],Image.open(target).convert('RGB')))
    contact=Image.new('RGB',(1920,4*390),'#faf9f5')
    draw=ImageDraw.Draw(contact)
    font=ImageFont.truetype('C:/Windows/Fonts/arial.ttf',20)
    for index,(title,image) in enumerate(images):
        x=(index%3)*640;y=(index//3)*390
        contact.paste(image.resize((640,360),Image.Resampling.LANCZOS),(x,y))
        draw.text((x+12,y+365),title,font=font,fill='#282622')
    contact.save(REVIEW/'contact-sheet.jpg',quality=92)
    (OUT/'validation.json').write_text(json.dumps({'videos':report,'thumbnail':{'size':list(Image.open(OUT/'youtube-thumbnail.png').size)},'sourceErrors':json.loads((OUT/'source/timeline.json').read_text(encoding='utf-8'))['errors']},indent=2),encoding='utf-8')
    print('Validation report and review frames are ready.',flush=True)

if __name__=='__main__': main()
