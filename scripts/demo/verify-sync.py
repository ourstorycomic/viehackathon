"""Measure narration placement in both final mixes against the original voice waveforms."""
import hashlib,json,subprocess
import render as base
import numpy as np

RATE=16000

def decode(path):
    result=subprocess.run([base.FFMPEG,'-v','error','-i',str(path),'-f','f32le','-ar',str(RATE),'-ac','1','-'],capture_output=True,check=True)
    return np.frombuffer(result.stdout,dtype=np.float32)

def main():
    manifest=json.loads((base.OUT/'exports.json').read_text(encoding='utf-8'))
    reports=[]
    for video in manifest['videos']:
        path=base.OUT/video['file'];mixed=decode(path);duration=len(mixed)/RATE
        assert abs(duration-video['duration'])<.06,('Audio length differs from video',path.name,duration,video['duration'])
        short='submission' in path.name;scenes=[]
        for chapter in video['chapters']:
            voice=decode(base.SOURCE/(chapter['scene']+('-short' if short else '')+'.mp3'))
            reference=voice[RATE:3*RATE]
            left=max(0,int((chapter['start']-.5)*RATE))
            window=mixed[left:int((chapter['start']+4.5)*RATE)]
            size=1<<(len(window)+len(reference)-1).bit_length()
            correlation=np.fft.irfft(np.fft.rfft(window,size)*np.conj(np.fft.rfft(reference,size)),size)
            lag=int(np.argmax(correlation[:len(window)-len(reference)+1]))
            offset=(left+lag)/RATE-1-chapter['start']
            observed=window[lag:lag+len(reference)]
            similarity=float(np.dot(observed,reference)/(np.linalg.norm(observed)*np.linalg.norm(reference)))
            assert abs(offset-.32)<.06,('Narration drift',path.name,chapter['scene'],offset)
            assert similarity>.65,('Voice waveform could not be matched',chapter['scene'],similarity)
            scenes.append({'scene':chapter['scene'],'voiceOffsetSeconds':round(offset,4),'waveformSimilarity':round(similarity,4)})
        row={'file':path.name,'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'audioDurationSeconds':round(duration,4),'expectedVoiceOffsetSeconds':.32,'maxPlacementErrorSeconds':round(max(abs(scene['voiceOffsetSeconds']-.32) for scene in scenes),4),'chapters':scenes}
        reports.append(row)
        print('Waveform timing verified:',path.name,'audio',round(duration,3),'s; max placement error',row['maxPlacementErrorSeconds'],'s',flush=True)
    report={'method':'Cross-correlation of each original voice stem against decoded final-mix audio. Measures cumulative timing drift independently of speech-recognition timestamps.','sampleRate':RATE,'videos':reports}
    (base.OUT/'waveform-sync-review.json').write_text(json.dumps(report,indent=2),encoding='utf-8')

if __name__=='__main__':main()
