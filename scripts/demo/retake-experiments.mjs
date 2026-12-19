import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=fileURLToPath(new URL('../../',import.meta.url));
process.env.PLAYWRIGHT_BROWSERS_PATH=path.join(root,'.tools/playwright');
const {chromium}=await import('@playwright/test');
const out=path.join(root,'exports/viehackathon/source');
const timeline=JSON.parse(await readFile(path.join(out,'timeline.json'),'utf8'));
const definitions=JSON.parse(await readFile(new URL('./scenes.json',import.meta.url),'utf8'));
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--autoplay-policy=no-user-gesture-required']});
try {
  for(const id of ['observe','particles','contrast']) {
    const context=await browser.newContext({viewport:{width:1440,height:810},recordVideo:{dir:out,size:{width:1440,height:810}}});
    await context.addInitScript(()=>{
      const connect=AudioNode.prototype.connect;
      AudioNode.prototype.connect=function(destination,...args){
        const result=connect.call(this,destination,...args);
        if(destination instanceof AudioDestinationNode&&!window.__vieFx){
          const sink=this.context.createMediaStreamDestination();connect.call(this,sink);
          const recorder=new MediaRecorder(sink.stream,{mimeType:'audio/webm;codecs=opus'});
          const state={recorder,chunks:[],start:Date.now()};window.__vieFx=state;
          recorder.ondataavailable=event=>{if(event.data.size)state.chunks.push(event.data);};recorder.start();
        }
        return result;
      };
    });
    const epoch=Date.now();const page=await context.newPage();
    const errors=[];page.on('pageerror',error=>errors.push(error.message));
    const mission=id==='contrast'?'invisible-gas':'metal-swap';
    await page.goto((process.env.VIE_DEMO_URL||'http://localhost:3000')+'/learn/'+mission);
    await page.getByRole('radio').nth(id==='contrast'?0:2).click();
    await page.getByRole('button',{name:'Test my prediction',exact:true}).click();
    await page.waitForTimeout(900);
    const start=(Date.now()-epoch)/1000;
    await page.waitForTimeout(650);
    if(id==='particles')await page.getByRole('button',{name:'Particle view',exact:true}).click();
    await page.getByRole('button',{name:'Run experiment',exact:true}).click();
    await page.locator('.observation-reveal').waitFor();
    if(id==='observe'){await page.waitForTimeout(1200);await page.locator('.observation-reveal').scrollIntoViewIfNeeded();}
    if(id==='particles'){
      await page.waitForTimeout(1600);await page.getByRole('button',{name:'Apparatus view',exact:true}).click();
      await page.getByRole('button',{name:'Run again',exact:true}).click();await page.locator('.observation-reveal').waitFor();
      await page.getByRole('button',{name:'Sound on',exact:true}).click();await page.waitForTimeout(650);await page.getByRole('button',{name:'Sound off',exact:true}).click();
    }
    if(id==='contrast'){
      await page.getByRole('button',{name:'What if we change only the metal?',exact:true}).click();
      await page.getByRole('button',{name:'Cu Copper',exact:true}).click();await page.waitForTimeout(1800);
      await page.getByRole('button',{name:'Zn Zinc',exact:true}).click();
    }
    await page.mouse.move(1418,795,{steps:8});
    const meta=JSON.parse(await readFile(path.join(out,id+'.json'),'utf8'));
    const used=(Date.now()-epoch)/1000-start;await page.waitForTimeout(Math.max(0,meta.duration+1.5-used)*1000);
    const duration=(Date.now()-epoch)/1000-start;
    const effects=await page.evaluate(async()=>{
      const state=window.__vieFx;if(!state)throw new Error('No actual Web Audio output was captured');
      await new Promise(resolve=>{state.recorder.onstop=resolve;state.recorder.stop();});
      const bytes=new Uint8Array(await new Blob(state.chunks,{type:'audio/webm'}).arrayBuffer());
      let text='';for(let index=0;index<bytes.length;index+=8192)text+=String.fromCharCode(...bytes.slice(index,index+8192));
      return {base64:btoa(text),start:state.start};
    });
    await writeFile(path.join(out,id+'-effects.webm'),Buffer.from(effects.base64,'base64'));
    await page.screenshot({path:path.join(out,id+'.png')});
    const elapsed=(Date.now()-epoch)/1000;const video=page.video();await context.close();
    await video.saveAs(path.join(out,id+'-experiment.webm'));
    if(errors.length)throw new Error(errors.join(';'));
    Object.assign(timeline.scenes.find(scene=>scene.id===id),definitions.find(scene=>scene.id===id),{start,duration,recording:id+'-experiment.webm',sourceElapsed:elapsed,effectsFile:id+'-effects.webm',effectsOffset:(effects.start-epoch)/1000-start,audioDuration:meta.duration});
    await writeFile(path.join(out,'timeline.json'),JSON.stringify(timeline,null,2));
    console.log('Captured experiment and actual sound:',id,duration.toFixed(1)+'s');
  }
} finally {await browser.close();}
