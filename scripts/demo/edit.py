"""Narration-led edit: audio-aligned short captions, paper reveals, original score and tactile cues."""
import difflib,hashlib,json,math,re,sys,textwrap,os,subprocess
from pathlib import Path
import render as base

ROOT=base.ROOT;OUT=base.OUT;SOURCE=base.SOURCE
VOICE_OFFSET=.32
REVISION='narration-led-v5-word-boundaries'

def narration_gain(audio_id):
    result=subprocess.run([base.FFMPEG,'-hide_banner','-i',str(SOURCE/(audio_id+'.mp3')),'-af','volumedetect','-f','null','-'],capture_output=True,text=True)
    mean=float(re.search(r'mean_volume: (-?[\d.]+) dB',result.stderr)[1]);peak=float(re.search(r'max_volume: (-?[\d.]+) dB',result.stderr)[1])
    return 10**(min(-18-mean,-2.5-peak)/20)

def aligned_words(scene,audio_id):
    data=json.loads((SOURCE/(audio_id+'.aligned.json')).read_text(encoding='utf-8'))
    voice=(SOURCE/(audio_id+'.mp3')).read_bytes()
    assert data['audioHash']==hashlib.sha256(voice).hexdigest(),'Outdated audio alignment: '+audio_id
    target=(scene['submissionNarration'] if audio_id.endswith('-short') else scene['narration']).split()
    actual=data['words'];normalize=lambda value:re.sub(r'[^a-z0-9]','',value.lower())
    matcher=difflib.SequenceMatcher(a=[normalize(word) for word in target],b=[normalize(word['text']) for word in actual],autojunk=False)
    words=[];matched=0
    for tag,i,j,a,b in matcher.get_opcodes():
        if tag=='delete':
            start=actual[a-1]['start']+actual[a-1]['duration'] if a else 0
            end=actual[a]['start'] if a<len(actual) else data['duration']-.05
        else:
            start=actual[a]['start'] if a<len(actual) else data['duration']-.1
            end=actual[b-1]['start']+actual[b-1]['duration'] if b>a else start+.04
        if tag=='equal':
            matched+=j-i
            for index,word in zip(range(i,j),actual[a:b]):words.append({'text':target[index],'start':word['start'],'duration':word['duration']})
        elif j>i:
            weights=[max(1,len(normalize(word))) for word in target[i:j]];span=max(.04*(j-i),end-start);cursor=start
            for index,weight in zip(range(i,j),weights):
                duration=span*weight/sum(weights);words.append({'text':target[index],'start':cursor,'duration':duration});cursor+=duration
    assert matched/max(1,len(target))>.72,'Low narration/text alignment: '+audio_id
    assert len(words)==len(target)
    boundaries=json.loads((SOURCE/(audio_id+'.json')).read_text(encoding='utf-8'))['words']
    assert [normalize(word) for word in target]==[normalize(word['text']) for word in boundaries],'Voice boundary/script mismatch: '+audio_id
    words=[{**word,'text':text} for text,word in zip(target,boundaries)]
    return words,{'scene':audio_id,'matchedFraction':round(matched/len(target),3),'words':len(words),'source':'Synthesis word boundaries from the same voice generation, with an independent transcription of the actual MP3 to verify content.'}

def captions(words):
    groups=[];group=[]
    for word in words:
        if group and (len(group)>=5 or len(' '.join(item['text'] for item in [*group,word]))>38 or word['start']-group[0]['start']>1.9):groups.append(group);group=[]
        group.append(word)
        if re.search(r'[.!?;:]$',word['text']):groups.append(group);group=[]
    if group:groups.append(group)
    cues=[]
    for index,chunk in enumerate(groups):
        start=max(VOICE_OFFSET,chunk[0]['start']+VOICE_OFFSET-.075)
        end=chunk[-1]['start']+chunk[-1]['duration']+VOICE_OFFSET+.10
        if index+1<len(groups):end=min(end,groups[index+1][0]['start']+VOICE_OFFSET-.035)
        cues.append((start,max(start+.10,end),' '.join(word['text'] for word in chunk)))
    return cues

def ass_file(cues,scene,target):
    text='''[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 0
[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Caption,Arial,34,&H00F5F9FA,&H00F5F9FA,&H00222628,&H00222628,0,0,0,0,100,100,0,0,3,8,0,2,180,180,22,1
Style: Chapter,Arial,25,&H00222628,&H00222628,&H00F5F9FA,&H00F5F9FA,0,0,0,0,100,100,0,0,1,0,0,9,0,0,0,1
Style: Hook,Georgia,65,&H00222628,&H00222628,&H00F5F9FA,&H00F5F9FA,0,0,0,0,100,100,0,0,1,0,0,7,0,0,0,1
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
'''
    def stamp(value):
        value=max(0,round(value*100));return f'{value//360000}:{value//6000%60:02}:{value//100%60:02}.{value%100:02}'
    def row(start,end,style,value,layer=0):return f'Dialogue: {layer},{stamp(start)},{stamp(end)},{style},,0,0,0,,{value}\n'
    for start,end,line in cues:text+=row(start,end,'Caption',line)
    chapter=scene['title'].replace('{','').replace('}','')
    text+=row(.08,min(target-.1,4.6),'Chapter',r'{\an9\move(1785,18,1760,18,0,180)\fad(80,100)}'+chapter)
    if scene['id']=='intro':
        text+=row(.25,3.65,'Hook',r'{\pos(255,255)\fad(120,100)}Iron turns into copper.')
        text+=row(1.65,3.65,'Chapter',r'{\an7\pos(260,365)\fad(100,80)}A tempting prediction. Does the evidence support it?')
    return text

def create_frame(scene,index,count,target):
    base.frame({**scene,'title':''},index,count,target)

def edit(variant,timeline):
    scenes=[scene for scene in timeline['scenes'] if variant=='full' or scene.get('submission')]
    if os.environ.get('VIE_EDIT_SMOKE')=='1':scenes=scenes[:2]
    all_cues=[];segments=[];chapters=[];alignment=[];total=0
    raw=SOURCE/'walkthrough-raw.webm';offset=timeline['elapsed']-base.probe(raw)
    for index,scene in enumerate(scenes):
        audio_id=scene['id']+('-short' if variant=='submission' else '')
        meta=json.loads((SOURCE/(audio_id+'.json')).read_text(encoding='utf-8'))
        duration=meta['duration']+.88 if variant=='submission' else max(scene['duration'],meta['duration']+.88)
        duration=math.ceil(duration*30)/30
        video=SOURCE/scene['recording'] if scene.get('recording') else raw
        correction=scene['sourceElapsed']-base.probe(video) if scene.get('recording') else offset
        start=max(0,scene['start']-correction);source_duration=scene['duration'];speed=duration/source_duration
        words,report=aligned_words(scene,audio_id);alignment.append(report)
        cues=captions(words);stem=scene['id']+'-'+variant+'-v2'
        (SOURCE/(stem+'.ass')).write_text(ass_file(cues,scene,duration),encoding='utf-8')
        frame=SOURCE/(stem+'-frame.png');create_frame(scene,index,len(scenes),frame)
        target=SOURCE/(stem+'.mp4')
        inputs=['-ss',f'{start:.5f}','-t',f'{source_duration:.5f}','-i',video,'-i',SOURCE/(audio_id+'.mp3'),'-loop','1','-framerate','30','-i',frame]
        screen=f'[0:v]setpts=(PTS-STARTPTS)*{speed:.8f},scale=1600:900,fps=30,tpad=stop_mode=clone:stop_duration=2[screen];'
        slide="160+if(lt(t,0.18),28*(1-t/0.18),0)" if index else '160'
        screen+=f"[2:v][screen]overlay=x='{slide}':y=62:shortest=1[layout];"
        if scene['id']=='intro':screen+="[layout]drawbox=x=160:y=62:w=1600:h=900:color=0xfaf9f5:t=fill:enable='between(t,0,3.72)'[card];";layout='card'
        else:layout='layout'
        screen+=f"[{layout}]ass=filename='{stem}.ass'"+(f",fade=t=in:st=0:d=0.12:color=0xfaf9f5" if index==0 else '')+f'[v];'
        filters=screen+f'[1:a]aresample=48000,asetpts=N/SR/TB,volume={narration_gain(audio_id):.8f},adelay=320|320,apad,atrim=duration={duration:.5f}[voice];'
        tracks=['voice'];input_index=3
        if scene.get('effectsFile'):
            inputs+=['-i',SOURCE/scene['effectsFile']];delay=max(0,round(scene['effectsOffset']*speed*1000))
            filters+=f'[{input_index}:a]asetpts=PTS-STARTPTS,atempo={1/speed:.8f},volume=1.6,adelay={delay}|{delay},apad,atrim=duration={duration:.5f}[fx];';tracks.append('fx');input_index+=1
        cue='edit-confirm.wav' if scene['id'] in ['transfer','outro'] else 'edit-paper.wav'
        edit_delay=max(70,round((duration-1.1)*1000)) if scene['id']=='transfer' else 70
        inputs+=['-i',SOURCE/cue];filters+=f'[{input_index}:a]volume=0.42,adelay={edit_delay}|{edit_delay},apad,atrim=duration={duration:.5f}[edit];';tracks.append('edit')
        filters+=''.join('['+track+']' for track in tracks)+f'amix=inputs={len(tracks)}:normalize=0:duration=first,alimiter=limit=.84:level=0:latency=1,apad,atrim=duration={duration:.5f},asetpts=N/SR/TB[a]'
        cache=SOURCE/(stem+'.revision.json')
        signature=hashlib.sha256((REVISION+filters+json.dumps(scene,sort_keys=True)+json.dumps(meta)+json.dumps(report)+str(video.stat().st_mtime)).encode()).hexdigest()
        reuse=target.exists() and cache.exists() and json.loads(cache.read_text()).get('signature')==signature
        if not reuse:
            base.run([*inputs,'-filter_complex',filters,'-map','[v]','-map','[a]','-t',f'{duration:.5f}','-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-r','30','-threads','4','-c:a','aac','-ar','48000','-ac','1','-b:a','160k','-movflags','+faststart',target])
            cache.write_text(json.dumps({'signature':signature}))
        all_cues.extend((a+total,b+total,line) for a,b,line in cues)
        chapters.append({'start':round(total,3),'title':scene['title'],'scene':scene['id'],'duration':duration})
        segments.append(target);total+=duration;print('Edited:',variant,scene['id'],f'{duration:.1f}s',flush=True)
    assert variant!='submission' or total<179.9
    listing=SOURCE/(variant+'-v2-segments.txt');listing.write_text('\n'.join("file '"+segment.name+"'" for segment in segments),encoding='utf-8')
    destination=OUT/('VieHackathon-preview-timing.mp4' if os.environ.get('VIE_EDIT_SMOKE')=='1' else 'VieHackathon-'+('submission-3min' if variant=='submission' else 'full-walkthrough')+'-1080p.mp4')
    mix=f'[0:a]aresample=48000:async=1:first_pts=0,asplit=2[voice][detector];[1:a]atrim=duration={total:.5f},asetpts=N/SR/TB,volume=.12,afade=t=in:st=0:d=1.2,afade=t=out:st={total-1.7:.3f}:d=1.7[music];[music][detector]sidechaincompress=threshold=.025:ratio=4:attack=12:release=350[bed];[voice][bed]amix=inputs=2:normalize=0:duration=first,volume=1.45,alimiter=limit=.84:level=0:latency=1,apad,atrim=duration={total:.5f},asetpts=N/SR/TB[a]'
    base.run(['-f','concat','-safe','0','-i',listing,'-i',SOURCE/'original-score.wav','-filter_complex',mix,'-map','0:v:0','-map','[a]','-c:v','copy','-c:a','aac','-b:a','192k','-ar','48000','-ac','2','-t',f'{total:.5f}','-movflags','+faststart','-metadata','title=VieHackathon | '+('Submission demo' if variant=='submission' else 'Full walkthrough'),destination])
    (OUT/(variant+'-captions.en.srt')).write_text(base.srt(all_cues),encoding='utf-8')
    (OUT/(variant+'-chapters.json')).write_text(json.dumps(chapters,indent=2),encoding='utf-8')
    (OUT/(variant+'-caption-alignment.json')).write_text(json.dumps({'offset':VOICE_OFFSET,'maxWordsPerCaption':5,'audioSource':'Actual narration stems','scenes':alignment},indent=2),encoding='utf-8')
    return {'file':destination.name,'duration':base.probe(destination),'resolution':'1920x1080','fps':30,'captions':variant+'-captions.en.srt','chapters':chapters}

def thumbnail():
    from PIL import Image,ImageDraw,ImageFont
    image=Image.new('RGB',(1280,720),'#faf9f5');draw=ImageDraw.Draw(image)
    fonts=Path('C:/Windows/Fonts')
    draw.text((60,56),'VieHackathon',font=ImageFont.truetype(str(fonts/'georgia.ttf'),36),fill='#833d32')
    draw.line((60,115,1220,115),fill='#d6d0c5',width=1)
    draw.multiline_text((60,213),'Could you\nexplain this?',font=ImageFont.truetype(str(fonts/'georgia.ttf'),60),fill='#282622',spacing=14)
    screenshot=SOURCE/'thumbnail-experiment.png'
    if screenshot.exists():
        shot=Image.open(screenshot).convert('RGB');shot.thumbnail((650,455),Image.Resampling.LANCZOS)
        image.paste(shot,(570+(650-shot.width)//2,180+(455-shot.height)//2))
        draw.rectangle((569,179,1221,636),outline='#cfc7b9',width=1)
    else:
        shot=Image.open(SOURCE/'observe.png').convert('RGB').resize((650,366),Image.Resampling.LANCZOS);image.paste(shot,(570,220))
    draw.text((60,628),'PREDICT / OBSERVE / EXPLAIN',font=ImageFont.truetype(str(fonts/'arial.ttf'),18),fill='#833d32')
    image.save(OUT/'youtube-thumbnail.png')

def main():
    timeline=json.loads((SOURCE/'timeline.json').read_text(encoding='utf-8'))
    definitions={scene['id']:scene for scene in json.loads((ROOT/'scripts/demo/scenes.json').read_text(encoding='utf-8'))}
    timeline['scenes']=[{**scene,**definitions[scene['id']]} for scene in timeline['scenes']]
    assert len(timeline['scenes'])==20 and not timeline['errors'] and not timeline.get('rehearsal')
    results=[edit(variant,timeline) for variant in (['submission'] if os.environ.get('VIE_EDIT_SMOKE')=='1' else ['submission','full'])]
    if os.environ.get('VIE_EDIT_SMOKE')=='1':print('Timing preview is ready.',flush=True);return
    thumbnail()
    (OUT/'exports.json').write_text(json.dumps({'videos':results,'edit':REVISION,'voice':'en-US-AriaNeural','capturedFrom':timeline['base'],'music':'Original project instrumental score, ducked beneath narration','captions':'Short phrases aligned to actual narration audio','source':'Actual application recordings, pacing edits, paper reveals and restrained original edit cues.'},indent=2),encoding='utf-8')
    print('Narration-led edits with original score are ready.',flush=True)
if __name__=='__main__':main()
