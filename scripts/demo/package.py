"""Package verified export files for the project owner to upload."""
import hashlib,json,zipfile
from pathlib import Path

ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'exports/viehackathon'
def main():
    verification=json.loads((OUT/'validation.json').read_text(encoding='utf-8'))
    manifest=json.loads((OUT/'exports.json').read_text(encoding='utf-8'))
    files=[video['file'] for video in manifest['videos']]
    files+=['submission-captions.en.srt','full-captions.en.srt','submission-youtube-description.txt','full-youtube-description.txt','youtube-thumbnail.png','README.md','CREDITS.md','exports.json','validation.json','submission-caption-alignment.json','full-caption-alignment.json','caption-sync-review.json','waveform-sync-review.json']
    timing=json.loads((OUT/'waveform-sync-review.json').read_text(encoding='utf-8'))
    for video in timing['videos']:
        assert video['sha256']==hashlib.sha256((OUT/video['file']).read_bytes()).hexdigest(),'Waveform timing review is outdated'
    for video in verification['videos']:
        assert video['decoded'] and (OUT/video['file']).stat().st_size==video['bytes']
    hashes={name:hashlib.sha256((OUT/name).read_bytes()).hexdigest() for name in files}
    (OUT/'checksums.json').write_text(json.dumps(hashes,indent=2),encoding='utf-8')
    target=OUT/'VieHackathon-YouTube-kit.zip'
    with zipfile.ZipFile(target,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=5) as archive:
        for name in [*files,'checksums.json']:archive.write(OUT/name,arcname=name)
    with zipfile.ZipFile(target) as archive:assert archive.testzip() is None
    print('Packaged and verified:',target,round(target.stat().st_size/1024/1024,1),'MiB',flush=True)

if __name__=='__main__':main()
