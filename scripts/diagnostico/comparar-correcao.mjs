import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { collectLoad, collectGestures, inspect } from './radar-v4-diagnostico.mjs';

const mode = process.argv[2];
const roots = { antes: path.resolve('../baseline'), depois: process.cwd() };
const require = createRequire(path.join(roots.depois, 'package.json'));
const { chromium } = require('playwright');
const chrome = chromium.executablePath();
const { startRadarServer } = await import(pathToFileURL(path.join(roots.depois, 'scripts/serve-radar.mjs')));
const urls = {}, servers = [], temp = [];
const evidence = await fs.mkdtemp(path.join(process.env.RUNNER_TEMP || os.tmpdir(), 'radar-comparacao-'));
if (process.env.GITHUB_OUTPUT) await fs.appendFile(process.env.GITHUB_OUTPUT, 'evidence=' + evidence + '\n');
let browser;
try {
  for (const [arm, root] of Object.entries(roots)) {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'radar-vercel-build-v4-'));
    temp.push(tmp);
    const build = await import(pathToFileURL(path.join(root, 'scripts/build-vercel.mjs')));
    const artifact = await build.buildVercelArtifact({rootDir:root, outputDir:path.join(tmp,'dist'), environment:{VERCEL_ENV:'preview', VERCEL_GIT_COMMIT_REF:'feat/color-engine-v4-preview-20261210'}});
    const server = await startRadarServer({root:artifact.outputDir, host:'127.0.0.1', port:0, log:false});
    servers.push(server);
    urls[arm] = 'http://127.0.0.1:' + server.address().port + '/';
    console.log('Origem', arm, execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim());
  }
  browser = await chromium.launch({ executablePath:chrome, args:['--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND,EXCLUDE 127.0.0.1','--disable-gpu','--disable-dev-shm-usage'] });
  const hashes = {};
  for (const arm of Object.keys(roots)) {
    const page=await browser.newPage();
    hashes[arm]=await inspect(page,urls[arm],true);
    await page.close();
  }
  assert.equal(hashes.antes,hashes.depois);
  console.log('Controle',JSON.stringify({hashes,chromium:browser.version()}));
  if (mode==='gestos') {
    for (const arm of Object.keys(roots)) {
      const subdir=path.join(evidence,arm); await fs.mkdir(subdir);
      const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'no-preference'});
      await inspect(page,urls[arm],true);
      console.log('Variante',arm);
      await collectGestures(browser,page,subdir,'sem-trace');
      await page.close();
    }
  } else if (mode==='lighthouse') {
    await browser.close();browser=null;
    const cli=path.join(roots.depois,'node_modules/lighthouse',JSON.parse(await fs.readFile(path.join(roots.depois,'node_modules/lighthouse/package.json'))).bin.lighthouse);
    const config=require('./lighthouserc.cjs');
    for (let pair=1;pair<=4;pair++) for(const arm of pair%2?['antes','depois']:['depois','antes']) {
      const result=await collectLoad({cli,chrome,url:urls[arm],active:true,prefix:path.join(evidence,pair+'-'+arm),config});
      console.log('Amostra',JSON.stringify({arm,pair,...result}));
    }
  } else if(mode==='visual') {
    const decode=await browser.newPage();
    let failures=0;
    for(const [width,height] of [[1440,900],[390,844]]) {
      const pages={};
      for(const arm of Object.keys(roots)) {
        const page=await browser.newPage({viewport:{width,height},locale:'pt-BR',timezoneId:'America/Sao_Paulo',reducedMotion:'reduce'});
        await page.clock.setFixedTime(new Date('2026-12-08T12:00:00Z'));
        await inspect(page,urls[arm],true);
        pages[arm]=page;
      }
      for(const [i,[accent,composition,temperature,theme]] of [
        ['original','faithful',0,'light'],['orchid','faithful',100,'light'],['deep','integrated',-35,'dark'],
        ['lavender','expressive',37,'light'],['original','faithful',0,'light']
      ].entries()){
        const images={};
        for(const [arm,page] of Object.entries(pages)){
          if(i){
            await page.locator('#radar-appearance-trigger').click();
            const panel=page.locator('#radar-appearance-panel');
            for(const [setting,value] of [['mode',theme],['accent',accent],['composition',composition]]){
              await panel.locator('[data-appearance-setting="'+setting+'"][data-appearance-value="'+value+'"]').click();
            }
            await panel.getByRole('slider').fill(String(temperature));
            await panel.getByRole('button',{name:'Fechar aparência'}).click();
          }
          await page.mouse.move(0,0);
          await page.evaluate(async()=>{await document.fonts.ready; await Promise.allSettled(document.getAnimations().filter(a=>Number.isFinite(a.effect?.getComputedTiming().endTime)).map(a=>a.finished));});
          images[arm]=(await page.screenshot({animations:'disabled',caret:'hide'})).toString('base64');
        }
        const diff=await decode.evaluate(async({images,width,height})=>{
          async function raster(data) {
            const image=new Image();image.src='data:image/png;base64,'+data;await image.decode();
            const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
            const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);return [ctx.getImageData(0,0,width,height).data,canvas];
          }
          const [a,ca]=await raster(images.antes),[b,cb]=await raster(images.depois);
          let different=0,x0=width,y0=height,x1=0,y1=0;
          for(let i=0;i<a.length;i+=4) if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2]){
            different++;const x=(i/4)%width,y=Math.floor(i/4/width);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
          }
          const preview=document.createElement('canvas');preview.width=width>900?540:260;preview.height=Math.round(preview.width*height/width);
          preview.getContext('2d').drawImage(cb,0,0,preview.width,preview.height);
          return {different,box:different?[x0,y0,x1,y1]:null,preview:preview.toDataURL('image/jpeg',.65).split(',')[1]};
        },{images,width,height});
        console.log('Paridade',JSON.stringify({width,height,accent,composition,temperature,theme,different:diff.different,box:diff.box}));
        if(i===3) console.log('Miniatura '+width+' '+diff.preview);
        if(diff.different){failures++; for(const arm of Object.keys(images))await fs.writeFile(path.join(evidence,[arm,width,i].join('-')+'.png'),Buffer.from(images[arm],'base64'));}
      }
      for(const page of Object.values(pages))await page.close();
    }
    assert.equal(failures,0,'Estados com diferenças de pixels');
  }else throw new Error('Modo inválido');
} finally {
  if(browser)await browser.close();
  for(const server of servers) await new Promise(r=>server.close(r));
  for(const dir of temp)await fs.rm(dir,{recursive:true,force:true});
}
