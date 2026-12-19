"""Compare displayed phrase onsets with independently transcribed final-mix speech."""
import difflib,hashlib,json,re,statistics
from pathlib import Path
import edit
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'exports/viehackathon'
def seconds(value):
    a,b,c=value.replace(',','.').split(':');return int(a)*3600+int(b)*60+float(c)
def main():
    source=json.loads((OUT/'source/final-mix-transcript.json').read_text(encoding='utf-8'))
    assert source['audioHash']==hashlib.sha256((OUT/'VieHackathon-submission-3min-1080p.mp4').read_bytes()).hexdigest(),'Final-mix transcription is outdated'
    actual=source['words'];words=[];cues=[]
    for block in (OUT/'submission-captions.en.srt').read_text(encoding='utf-8').strip().split('\n\n'):
        lines=block.splitlines();start,end=[seconds(value) for value in lines[1].split(' --> ')]
        first=len(words);words.extend(' '.join(lines[2:]).split());cues.append({'start':start,'end':end,'first':first,'last':len(words)-1})
    norm=lambda value:re.sub(r'[^a-z0-9]','',value.lower())
    matcher=difflib.SequenceMatcher(a=[norm(word) for word in words],b=[norm(word['word']) for word in actual],autojunk=False)
    mapping={a+i:b+i for a,b,n in matcher.get_matching_blocks() for i in range(n)}
    manifest=json.loads((OUT/'exports.json').read_text(encoding='utf-8'))
    scenes={scene['id']:scene for scene in json.loads((ROOT/'scripts/demo/scenes.json').read_text(encoding='utf-8'))}
    expected=[]
    for chapter in manifest['videos'][0]['chapters']:
        boundaries,_=edit.aligned_words(scenes[chapter['scene']],chapter['scene']+'-short')
        expected.extend({**word,'start':word['start']+edit.VOICE_OFFSET+chapter['start']} for word in boundaries)
    assert [norm(word) for word in words]==[norm(word['text']) for word in expected],'Caption script differs from voice boundaries'
    delays=[];end_delays=[];ambiguous=0
    for cue in cues:
        onsets=[]
        for index in range(cue['first'],min(cue['last']+1,cue['first']+3)):
            if index not in mapping:continue
            recognized=actual[mapping[index]];boundary=expected[index]
            # ASR can attach an entire preceding pause to a short first word.
            # Use up to three independent boundaries, excluding these long spans.
            if recognized['end']-recognized['start']>max(.75,boundary['duration']*2.25):
                ambiguous+=1;continue
            onsets.append(recognized['start']-(boundary['start']-expected[cue['first']]['start']))
        if onsets:delays.append(cue['start']-statistics.median(onsets))
        if cue['last'] in mapping:end_delays.append(cue['end']-actual[mapping[cue['last']]]['end'])
    assert len(mapping)/len(words)>.80,'Final audio and captions differ materially'
    assert len(delays)>len(cues)*.70
    late=sum(delay>.30 for delay in delays)
    assert late/len(delays)<.10,'Too many captions begin late'
    report={'method':'Independent final-mix speech timestamps compared with displayed phrases. Phrase onset uses the median of up to three matched word boundaries; ASR spans that absorb a preceding pause are excluded. ASR timing is approximate.','matchedWords':len(mapping),'captionWords':len(words),'checkedPhraseStarts':len(delays),'ambiguousWordSpansExcluded':ambiguous,'medianStartDelaySeconds':round(statistics.median(delays),3),'maxStartDelaySeconds':round(max(delays),3),'startsLaterThan300ms':late,'medianCaptionEndAfterWordSeconds':round(statistics.median(end_delays),3),'videoHash':source['audioHash']}
    (OUT/'caption-sync-review.json').write_text(json.dumps(report,indent=2),encoding='utf-8');print(json.dumps(report),flush=True)
if __name__=='__main__':main()
