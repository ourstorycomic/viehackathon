"""Compose an original restrained instrumental bed and short edit cues locally."""
import json,math,wave,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'.tools/python'))
import numpy as np

ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'exports/viehackathon/source'
SR=48000
def save(name,values):
    values=np.clip(values,-0.95,0.95)
    with wave.open(str(OUT/name),'wb') as file:
        file.setnchannels(values.shape[1] if values.ndim==2 else 1);file.setsampwidth(2);file.setframerate(SR);file.writeframes((values*32767).astype('<i2').tobytes())
def tone(note,seconds,level=1):
    t=np.arange(round(seconds*SR))/SR;frequency=440*2**((note-69)/12)
    envelope=(1-np.exp(-t*90))*np.exp(-t*3.2)
    return level*envelope*(np.sin(2*np.pi*frequency*t)+0.23*np.sin(2*np.pi*frequency*2*t)+0.07*np.sin(2*np.pi*frequency*3*t))
def main():
    duration=420;beat=60/96;rng=np.random.default_rng(924)
    track=np.zeros((duration*SR,2),dtype=np.float32)
    def add(at,values,level,pan=0):
        start=round(at*SR);count=min(len(values),len(track)-start)
        if count<=0:return
        gains=np.array([math.sqrt((1-pan)/2),math.sqrt((1+pan)/2)])
        track[start:start+count]+=values[:count,None]*gains*level
    chords=[(50,[0,3,7,10]),(46,[0,4,7,11]),(53,[0,4,7,9]),(48,[0,4,7,10])]
    for bar in range(math.ceil(duration/(4*beat))):
        root,intervals=chords[(bar//2)%4];base=bar*4*beat
        for offset in [0,2]:add(base+offset*beat,tone(root-12,1.2),0.11,0)
        for offset,index in [(0.5,0),(1.5,2),(2.75,1),(3.5,3)]:
            add(base+offset*beat,tone(root+12+intervals[index],0.85),0.095,(-0.28 if index%2 else 0.28))
        if bar%4==3:add(base+3.75*beat,tone(root+24,0.7),0.045,0.12)
        for offset in [0,2]:
            t=np.arange(round(0.18*SR))/SR
            kick=np.sin(2*np.pi*(48*t+30*(1-np.exp(-t*28))/28))*np.exp(-t*25)*(1-np.exp(-t*700))
            add(base+offset*beat,kick,0.045)
        for offset in [1,3]:
            t=np.arange(round(0.065*SR))/SR;noise=rng.normal(size=len(t));noise=np.diff(noise,prepend=0)*np.exp(-t*85)
            add(base+offset*beat,noise,0.008,0.25)
    peak=np.max(np.abs(track));track*=0.58/max(peak,0.001)
    track[:SR]*=np.linspace(0,1,SR)[:,None];track[-SR:]*=np.linspace(1,0,SR)[:,None]
    save('original-score.wav',track)
    t=np.arange(round(.13*SR))/SR
    click=(np.sin(2*np.pi*(820*t-900*t*t))+0.3*np.sin(2*np.pi*1480*t))*np.exp(-t*45)*(1-np.exp(-t*900))
    save('edit-click.wav',click*0.18)
    t=np.arange(round(.24*SR))/SR;noise=rng.normal(size=len(t));noise=np.convolve(noise,np.ones(11)/11,mode='same');env=np.sin(np.pi*np.arange(len(t))/len(t))**2
    save('edit-paper.wav',noise*env*0.18)
    save('edit-confirm.wav',np.pad(tone(74,.18,.13),(0,round(.03*SR)))+np.pad(tone(81,.18,.08),(round(.03*SR),0)))
    (OUT/'score-credit.json').write_text(json.dumps({'title':'VieHackathon study theme','composition':'Original procedural instrumental composed locally for this demo','bpm':96,'instruments':['soft plucked keys','rounded bass','light percussion'],'license':'Original project media; no third-party music samples'},indent=2))
    print('Composed original music and three restrained edit cues.',flush=True)
if __name__=='__main__':main()
