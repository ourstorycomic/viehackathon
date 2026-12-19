import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=fileURLToPath(new URL('../../',import.meta.url));
process.env.PLAYWRIGHT_BROWSERS_PATH=path.join(root,'.tools/playwright');
const {chromium,expect}=await import('@playwright/test');
const out=path.join(root,'exports/viehackathon/source');
const timeline=JSON.parse(await readFile(path.join(out,'timeline.json'),'utf8'));
const browser=await chromium.launch({channel:'chrome',headless:true});
try {
  for(const id of ['predict','transfer']) {
    const context=await browser.newContext({viewport:{width:1440,height:810},recordVideo:{dir:out,size:{width:1440,height:810}}});
    const epoch=Date.now();const page=await context.newPage();
    const errors=[];page.on('pageerror',error=>errors.push(error.message));
    await page.goto((process.env.VIE_DEMO_URL||'http://localhost:3000')+'/learn/metal-swap');
    if(id==='transfer') {
      await page.locator('input[type="radio"][value="2"]').click();
      await page.getByLabel('How sure are you?').fill('100');
      await page.getByRole('button',{name:'Test my prediction',exact:true}).click();
      await page.getByRole('button',{name:'Run experiment',exact:true}).click();
      await page.locator('.observation-reveal').waitFor();
      await page.getByRole('button',{name:'Write an explanation',exact:true}).click();
      await page.getByRole('textbox',{name:'Your explanation, in your own words'}).fill('I first thought iron became copper. The copper coating comes from dissolved copper ions, while iron enters the solution. The elements keep their identity.');
      await page.getByRole('button',{name:'Continue to the question',exact:true}).click();
    }
    await page.waitForTimeout(700);
    const start=(Date.now()-epoch)/1000;
    await page.waitForTimeout(650);
    await page.locator('input[type="radio"][value="2"]').click();
    if(id==='predict')await page.getByLabel('How sure are you?').fill('100');
    await page.evaluate(()=>window.scrollTo({top:0,behavior:'smooth'}));
    await page.mouse.move(1418,795,{steps:8});
    const audio=JSON.parse(await readFile(path.join(out,id+'.json'),'utf8'));
    const used=(Date.now()-epoch)/1000-start;
    await page.waitForTimeout(Math.max(0,audio.duration-1.4-used)*1000);
    await page.getByRole('button',{name:id==='predict'?'Test my prediction':'Save lesson',exact:true}).click();
    if(id==='transfer')await expect(page.getByRole('heading',{name:'Lesson saved',exact:true})).toBeVisible();
    await page.waitForTimeout(2600);
    const duration=(Date.now()-epoch)/1000-start;
    await page.screenshot({path:path.join(out,id+'.png')});
    const elapsed=(Date.now()-epoch)/1000;const video=page.video();await context.close();
    await video.saveAs(path.join(out,id+'-choices.webm'));
    if(errors.length)throw new Error(errors.join(';'));
    Object.assign(timeline.scenes.find(scene=>scene.id===id),{start,duration,recording:id+'-choices.webm',sourceElapsed:elapsed});
    await writeFile(path.join(out,'timeline.json'),JSON.stringify(timeline,null,2));
    console.log('Recorded choice with reading time:',id,duration.toFixed(1)+'s');
  }
}finally{await browser.close();}
