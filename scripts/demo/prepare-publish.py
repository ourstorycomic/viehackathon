"""Write YouTube descriptions, source credits, and a local export index."""
import json
from pathlib import Path

ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'exports/viehackathon'

def chapter_time(seconds):
    seconds=int(seconds)
    return f'{seconds//60}:{seconds%60:02}'

def main():
    manifest=json.loads((OUT/'exports.json').read_text(encoding='utf-8'))
    local=json.loads((ROOT/'src/data/commons-clips.json').read_text(encoding='utf-8'))
    credit=next(item for item in local if item['id']=='51511852f637')
    for video in manifest['videos']:
        short='submission' in video['file']
        variant='submission' if short else 'full'
        title='VieHackathon | '+('Ryze Hacks demo' if short else 'Complete product walkthrough')+' | AI in Education'
        chapters='\n'.join(chapter_time(item['start'])+' '+item['title'] for item in video['chapters'])
        description=f'''{title}

VieHackathon is a chemistry workbook for students to predict, observe, explain, and apply an idea. This English demo shows the real application using sample learner entries. The revised edit uses an original instrumental score, restrained paper reveals and tactile cues, and short captions aligned to the actual narration audio.

Guided lessons connect recorded reaction models with filmed evidence and optional Groq feedback. A notebook preserves the original prediction and later response. The open laboratory automatically explains phenomena beneath the recorded result, with a follow-up analyst for additional questions. It also includes chemical search, experiment presets, filmed references, and a personal daily exam with varied amounts, shuffled choices and a study streak. Guided experiments include pouring motion and illustrative sound with a mute control.

The English-first reference collection uses compact image previews and an on-demand player. It combines curated English publisher sources with attributed Commons demonstrations. A wider multilingual SimLab index is optional. Matching is explicit; concentration, temperature, and extra reagents still need comparison.

This demonstration stores progress on the device. Neon PostgreSQL integration is available when configured; no cloud connection is claimed in this recording.

CHAPTERS
{chapters}

EXPERIMENT FOOTAGE CREDIT
{credit['title']}
Author: {credit['author']}
Source: {credit['sourcePage']}
License: {credit['license']} — {credit['licenseUrl']}
The excerpt appears in a recording of the application, resized within the video frame, with narration and captions added. Other reference cards retain their individual author and license labels in the application.

English publisher previews: Royal Society of Chemistry (https://www.youtube.com/watch?v=pJSQq494oV4), Doc Tang (https://www.youtube.com/watch?v=_JVrN-_31UQ). Original rights remain with the publishers.

Additional source index: https://github.com/ourstorycomic/simlab/blob/main/src/data/external-reaction-videos.json

This is a prototype demonstration, not a classroom effectiveness study. Virtual experiments should not be reproduced at home.
'''
        (OUT/(variant+'-youtube-description.txt')).write_text(description,encoding='utf-8')
    credits='# Media credits\n\nExperiment footage actively played in the walkthrough: Hugo, “Reaction of copper sulfate with iron”, CC BY 4.0. Original source and license are also included in both YouTube descriptions.\n\nThe full source catalog below covers reference cards and thumbnails that may appear while browsing. Each item retains its own license.\n\n'
    for clip in local:
        credits+=f"- **{clip['title']}** — {clip['author']}. [{clip['license']}]({clip['licenseUrl']}); [source]({clip['sourcePage']}).\n"
    credits+='\n## Original score and edit cues\n\nVieHackathon study theme: an original instrumental composition synthesized locally for this demo. Soft plucked keys, bass and light percussion at 96 BPM. The edit cues use original generated tones and noise; no third-party music samples are used. Narration is the Aria synthetic voice. Caption timing uses the synthesis word boundaries, checked against independent transcriptions and final-mix waveform measurements.\n'
    (OUT/'CREDITS.md').write_text(credits,encoding='utf-8')
    readme='# VieHackathon video exports\n\nBoth MP4s use actual application recordings with English synthetic narration and burned captions. Observation chapters also include the actual Web Audio cues captured from the application. Uploadable SRT captions, a thumbnail, and YouTube descriptions are included.\n\n'
    for video in manifest['videos']:
        readme+=f"- [{video['file']}]({video['file']}): {chapter_time(round(video['duration']))}, 1920 × 1080, 30 fps, H.264/AAC.\n"
    readme+='\nUse the submission cut for the competition’s three-minute limit. The full cut covers all 20 recorded chapters.\n\n'
    readme+='Upload the matching `*-captions.en.srt` through YouTube Studio if you want selectable captions, set `youtube-thumbnail.png` as the thumbnail, and copy the matching `*-youtube-description.txt`. Review visibility and audience settings when you upload. The files have not been uploaded or published automatically.\n\n'
    readme+='In the local workspace, `source/` contains the original browser recording, editable chapter timing, individual English voice stems, screenshots, a sample notebook JSON export, and the printable notebook PDF. Editable source media is kept outside the upload ZIP. The source code for recording and rendering is in `scripts/demo/`. [CREDITS.md](CREDITS.md) lists reaction media sources.\n'
    (OUT/'README.md').write_text(readme,encoding='utf-8')
    print('Prepared descriptions, credits, and export index.')

if __name__=='__main__': main()
