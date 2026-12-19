import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=fileURLToPath(new URL('../../',import.meta.url));
process.env.PLAYWRIGHT_BROWSERS_PATH=path.join(root,'.tools/playwright');
const {chromium,expect}=await import('@playwright/test');
const out=path.join(root,'exports/viehackathon/source');
const base=process.env.VIE_DEMO_URL||'http://localhost:3000';
const timeline=JSON.parse(await readFile(path.join(out,'timeline.json'),'utf8'));
const browser=await chromium.launch({channel:'chrome',headless:true});
try {
  for(const id of (process.env.VIE_RETAKE_SCENES || 'analyst,daily').split(',')) {
    const context=await browser.newContext({viewport:{width:1440,height:810},recordVideo:{dir:out,size:{width:1440,height:810}}});
    const epoch=Date.now();
    const page=await context.newPage();
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(base+'/lab');
    const button=name=>page.getByRole('button',{name,exact:true});
    if(id==='analyst') {
      await button('Experiments').click();
      const row=page.getByRole('dialog',{name:'Chemistry experiments'}).locator('li').filter({has:page.getByRole('heading',{name:'Zinc and hydrochloric acid',exact:true})});
      await row.getByRole('button',{name:'Load on the bench',exact:true}).click();
      await button('I understand, continue').click();
      await expect(page.locator('.reaction-equation strong')).toContainText('ZnCl');
    }
    await page.waitForTimeout(900);
    const start=(Date.now()-epoch)/1000;
    await page.waitForTimeout(650);
    if(id==='analyst') {
      await button('Open lab analyst').click();
      await page.getByRole('textbox',{name:'Question for the lab analyst'}).pressSequentially('Which observation supports the formation of a gas?',{delay:22});
      const response=page.waitForResponse(r=>r.url().endsWith('/api/analyze'));
      await button('Send').click();
      const result=await response;
      if(result.status()!==200) throw new Error('Live lab analyst failed');
      await expect(page.locator('.dat-analyst__message')).toHaveCount(3);
      await writeFile(path.join(out,'analyst-response.json'),JSON.stringify(await result.json(),null,2));
    } else {
      await button('Daily Question').click();
      const cards=page.locator('.daily-question-card');
      await expect(cards).toHaveCount(5);
      for(let index=0;index<5;index++) {
        const card=cards.nth(index);
        await card.getByRole('radio').first().check();
        await card.getByRole('button',{name:'Check answer',exact:false}).click();
        await card.locator('.daily-feedback').waitFor();
        await page.waitForTimeout(index===0?2200:450);
      }
      await expect(page.locator('.daily-complete')).toBeVisible();
      await page.locator('.daily-popup-panel').evaluate(element=>element.scrollTop=0);
    }
    await page.mouse.move(1418,795,{steps:10});
    const audio=JSON.parse(await readFile(path.join(out,id+'.json'),'utf8'));
    const elapsedAction=(Date.now()-epoch)/1000-start;
    const target=Math.max(audio.duration+1.5,elapsedAction+6);
    await page.waitForTimeout((target-elapsedAction)*1000);
    const duration=(Date.now()-epoch)/1000-start;
    await page.screenshot({path:path.join(out,id+'.png')});
    const elapsed=(Date.now()-epoch)/1000;
    const video=page.video();
    await context.close();
    await video.saveAs(path.join(out,id+'-retake.webm'));
    if(errors.length) throw new Error(errors.join(';'));
    const scene=timeline.scenes.find(item=>item.id===id);
    Object.assign(scene,{start,duration,recording:id+'-retake.webm',sourceElapsed:elapsed});
    console.log('Retake saved:',id,duration.toFixed(1)+'s');
  }
  await writeFile(path.join(out,'timeline.json'),JSON.stringify(timeline,null,2));
} finally {await browser.close();}
