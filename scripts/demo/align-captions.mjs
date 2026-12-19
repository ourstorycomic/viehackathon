import { readFile,writeFile,stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import nextEnv from '@next/env';
const root=fileURLToPath(new URL('../../',import.meta.url));
nextEnv.loadEnvConfig(root);
const out=path.join(root,'exports/viehackathon/source');
const definitions=JSON.parse(await readFile(new URL('./scenes.json',import.meta.url),'utf8'));
const scenes=[...definitions,...definitions.filter(scene=>scene.submissionNarration).map(scene=>({id:scene.id+'-short',narration:scene.submissionNarration}))];
if(!process.env.GROQ_API_KEY)throw new Error('Server Groq key is required for audio alignment.');
const selected=process.env.VIE_ALIGN_SCENES?scenes.filter(scene=>process.env.VIE_ALIGN_SCENES.split(',').includes(scene.id)):scenes;
for(const scene of selected) {
  const file=await readFile(path.join(out,scene.id+'.mp3'));
  const digest=createHash('sha256').update(file).digest('hex');
  const target=path.join(out,scene.id+'.aligned.json');
  try{const existing=JSON.parse(await readFile(target,'utf8'));if(existing.audioHash===digest){console.log('Reused alignment:',scene.id);continue;}}catch{}
  for(let attempt=0;attempt<4;attempt++) {
    const form=new FormData();form.append('file',new Blob([file],{type:'audio/mpeg'}),scene.id+'.mp3');
    form.append('model','whisper-large-v3-turbo');form.append('language','en');form.append('response_format','verbose_json');
    form.append('timestamp_granularities[]','word');form.append('timestamp_granularities[]','segment');
    form.append('prompt','VieHackathon, chemistry, Groq, copper sulfate, sodium hydroxide, zinc, iron, nitrate.');
    const response=await fetch('https://api.groq.com/openai/v1/audio/transcriptions',{method:'POST',headers:{Authorization:'Bearer '+process.env.GROQ_API_KEY},body:form,signal:AbortSignal.timeout(60000)});
    if(response.status===429&&attempt<3){console.log('Waiting for transcription quota:',scene.id);await new Promise(resolve=>setTimeout(resolve,Math.min(20000,5000*(attempt+1))));continue;}
    if(!response.ok)throw new Error('Transcription failed for '+scene.id+' (HTTP '+response.status+')');
    const result=await response.json();
    if(!Array.isArray(result.words)||result.words.length<4)throw new Error('No word alignment for '+scene.id);
    const words=result.words.map(word=>({text:word.word,start:word.start,duration:Math.max(0.02,word.end-word.start)}));
    const original=JSON.parse(await readFile(path.join(out,scene.id+'.json'),'utf8'));
    await writeFile(target,JSON.stringify({audioHash:digest,source:'Groq Whisper timestamps from actual narration audio',duration:original.duration,text:result.text,words,segments:result.segments},null,2));
    console.log('Aligned actual audio:',scene.id,words.length+' words');break;
  }
}
