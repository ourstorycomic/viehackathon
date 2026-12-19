import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import nextEnv from '@next/env';
const root=fileURLToPath(new URL('../../',import.meta.url));nextEnv.loadEnvConfig(root);
const out=path.join(root,'exports/viehackathon');const filename='VieHackathon-submission-3min-1080p.mp4';
const bytes=await readFile(path.join(out,filename));
const hash=createHash('sha256').update(bytes).digest('hex');const target=path.join(out,'source/final-mix-transcript.json');
let cached=false;try{cached=JSON.parse(await readFile(target,'utf8')).audioHash===hash;}catch{}
if(!cached){
 const form=new FormData();form.append('file',new Blob([bytes],{type:'video/mp4'}),filename);form.append('model','whisper-large-v3-turbo');form.append('language','en');form.append('response_format','verbose_json');form.append('timestamp_granularities[]','word');form.append('prompt','VieHackathon. Groq. Chemistry. Copper sulfate.');
 const response=await fetch('https://api.groq.com/openai/v1/audio/transcriptions',{method:'POST',headers:{Authorization:'Bearer '+process.env.GROQ_API_KEY},body:form,signal:AbortSignal.timeout(90000)});
 if(!response.ok)throw new Error('Final mix transcription failed: HTTP '+response.status);
 const data=await response.json();if(!Array.isArray(data.words))throw new Error('No final mix word timestamps');await writeFile(target,JSON.stringify({audioHash:hash,...data},null,2));
}
console.log('Checked speech timestamps from the final mixed submission audio.');
