import {readFile,writeFile} from 'node:fs/promises';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import vm from 'node:vm';
import path from 'node:path';
import ts from 'typescript';
const root=fileURLToPath(new URL('../../',import.meta.url));
process.env.PLAYWRIGHT_BROWSERS_PATH=path.join(root,'.tools/playwright');
const {chromium,expect}=await import('@playwright/test');
const nativeRequire=createRequire(import.meta.url);const modules=new Map();
function library(file){
  file=path.resolve(root,'src/lib',file);if(modules.has(file))return modules.get(file).exports;
  const module={exports:{}};modules.set(file,module);
  const code=ts.transpileModule(readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
  const require=name=>name.startsWith('@/')?library(path.join(root,'src',name.slice(2)+'.ts')):name.startsWith('.')?library(path.resolve(path.dirname(file),name+'.ts')):nativeRequire(name);
  vm.runInThisContext(`(function(module,exports,require){${code}\n})`,{filename:file})(module,module.exports,require);
  return module.exports;
}
const quiz=library('dailyQuestions.ts');
const out=path.join(root,'exports/viehackathon/source');const base=process.env.VIE_DEMO_URL||'http://localhost:3000';
const timeline=JSON.parse(await readFile(path.join(out,'timeline.json'),'utf8'));
const definitions=JSON.parse(await readFile(new URL('./scenes.json',import.meta.url),'utf8'));
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 for(const id of (process.env.VIE_STORY_SCENES?.split(',')||['intro','catalog','daily'])){
  const context=await browser.newContext({viewport:{width:1440,height:810},recordVideo:{dir:out,size:{width:1440,height:810}}});
  const epoch=Date.now();const page=await context.newPage();const errors=[];page.on('pageerror',error=>errors.push(error.message));
  const button=name=>page.getByRole('button',{name,exact:true});
  if(id==='intro'){
   await page.goto(base+'/learn/metal-swap');await page.locator('input[type="radio"][value="2"]').check();await page.getByLabel('How sure are you?').fill('100');
   await page.locator('.answer-options').scrollIntoViewIfNeeded();
  }else{await page.goto(base+'/learn');await page.getByRole('link',{name:'Start daily exam',exact:true}).waitFor();}
  await page.waitForTimeout(700);const start=(Date.now()-epoch)/1000;await page.waitForTimeout(400);
  if(id==='intro'){
   await page.waitForTimeout(3300);await button('Test my prediction').click();await button('Run experiment').click();await page.locator('.observation-reveal').waitFor();
   await page.locator('.experiment-stage').screenshot({path:path.join(out,'thumbnail-experiment.png')});
   await page.waitForTimeout(1500);await page.goto(base+'/');await page.getByRole('heading',{level:1}).waitFor();
  }else if(id==='catalog'){
   await page.waitForTimeout(4200);await page.locator('.daily-exam-card').scrollIntoViewIfNeeded();await page.waitForTimeout(2000);
   await button('Reactivity').click();await page.waitForTimeout(1800);await button('All lessons').click();
  }else{
   await page.getByRole('link',{name:'Start daily exam',exact:true}).click();await expect(page.locator('.daily-question-card')).toHaveCount(5);
   const profile=await page.evaluate(()=>JSON.parse(localStorage.getItem('simlab:daily-questions:v1:guest')));
   const date=quiz.getStudyDate();const packet=quiz.getDailyQuestions(date,profile);
   for(let index=0;index<5;index++){
    const question=page.locator('.daily-question-card').nth(index);
    await question.scrollIntoViewIfNeeded();await page.waitForTimeout(index===0?1800:650);
    await question.getByRole('radio').nth(index===1||index===3?(packet[index].correctAnswer+1)%4:packet[index].correctAnswer).check();
    await question.getByRole('button',{name:'Check answer',exact:false}).click();await question.locator('.daily-feedback').waitFor();await page.waitForTimeout(index===0?1300:500);
   }
   await expect(page.locator('.daily-complete')).toBeVisible();await page.locator('.daily-container').evaluate(element=>element.parentElement.parentElement.scrollTop=0).catch(()=>{});
   await page.evaluate(()=>{const panel=document.querySelector('.standalone-quiz-content .daily-popup-panel');if(panel)panel.scrollTop=0;});
  }
  await page.mouse.move(1418,795,{steps:10});const meta=JSON.parse(await readFile(path.join(out,id+'.json'),'utf8'));
  const used=(Date.now()-epoch)/1000-start;await page.waitForTimeout(Math.max(1300,(meta.duration+.95-used)*1000));
  const duration=(Date.now()-epoch)/1000-start;await page.screenshot({path:path.join(out,id+'.png')});
  const elapsed=(Date.now()-epoch)/1000;const video=page.video();await context.close();await video.saveAs(path.join(out,id+'-story.webm'));
  if(errors.length)throw new Error(errors.join(';'));
  Object.assign(timeline.scenes.find(scene=>scene.id===id),definitions.find(scene=>scene.id===id),{start,duration,recording:id+'-story.webm',sourceElapsed:elapsed,audioDuration:meta.duration});
  await writeFile(path.join(out,'timeline.json'),JSON.stringify(timeline,null,2));console.log('Updated story:',id,duration.toFixed(1)+'s');
 }
}finally{await browser.close();}
