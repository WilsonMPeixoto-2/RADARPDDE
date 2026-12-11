// Diagnóstico de inicialização independente: cada estado é restaurado em quatro contextos novos.
// Complementa o ensaio sequencial existente; não altera seus critérios nem o runtime.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { inspect } from './diagnostico/radar-v4-diagnostico.mjs';

const roots = { A: path.resolve('../baseline'), B: process.cwd() };
const require = createRequire(path.join(roots.B, 'package.json'));
const { chromium } = require('playwright');
const { startRadarServer } = await import(pathToFileURL(path.join(roots.B, 'scripts/serve-radar.mjs')));
const targets = { A: '551fdef903e5e0617cc1b81987d6b9fe92771227', B: 'a7c25600a9fd5ac3e1face42ea003c3a324de5a5' };
const states = [
  ['original','faithful',0,'light'],
  ['orchid','faithful',100,'light'],
  ['deep','integrated',-35,'dark'],
  ['lavender','expressive',37,'light'],
  ['original','faithful',0,'light']
];
const properties = [
  'color','background-color','background-image','background-position','background-size','background-repeat',
  'border-top-color','border-right-color','border-bottom-color','border-left-color',
  'border-top-width','border-right-width','border-bottom-width','border-left-width',
  'border-top-style','border-right-style','border-bottom-style','border-left-style',
  'border-top-left-radius','border-top-right-radius','border-bottom-left-radius','border-bottom-right-radius',
  'outline-color','outline-width','outline-style','box-shadow','text-shadow','opacity','filter','backdrop-filter',
  'fill','stroke','stroke-width','stop-color','stop-opacity','flood-color','lighting-color',
  'font-family','font-size','font-weight','font-style','line-height','letter-spacing','text-decoration-color',
  'text-decoration-line','text-align','transform','display','visibility','overflow-x','overflow-y',
  'position','z-index','mix-blend-mode','clip-path','mask-image','content'
];
const urls={}, servers=[], temp=[];
let browser;

async function settle(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.allSettled(document.getAnimations().filter(a => Number.isFinite(a.effect?.getComputedTiming().endTime)).map(a => a.finished));
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
}

async function openFresh(browser, key, width, height, state) {
  const [accent, composition, temperature, theme] = state;
  const page = await browser.newPage({viewport:{width,height},locale:'pt-BR',timezoneId:'America/Sao_Paulo',reducedMotion:'reduce',deviceScaleFactor:1});
  // Exclusivamente nos servidores loopback com dados fictícios. Reproduz o
  // formato persistido pelo próprio painel, sem carregar tokens de sessão.
  await page.addInitScript(({accent,composition,temperature,theme}) => {
    if (location.hostname !== '127.0.0.1') return;
    localStorage.setItem('radar_pdde_appearance_v2_preview',JSON.stringify({accent,composition,temperature,density:'comfortable',textSize:'standard'}));
    localStorage.setItem('radar_pdde_theme',theme);
  }, {accent,composition,temperature,theme});
  await page.clock.setFixedTime(new Date('2026-12-08T12:00:00Z'));
  const hash = await inspect(page,urls[key[0]],true);
  const actual = await page.evaluate(() => {
    const p=window.RadarAppearance.getPreferences();
    return [p.accent,p.composition || 'faithful',p.temperature,p.mode];
  });
  assert.deepEqual(actual,state,'Preferências restauradas: '+key);
  await page.mouse.move(0,0);
  return {page,hash};
}

// Localiza as divergências de raster sem mascarar pixels. Registra os elementos
// e caixas nos pontos divergentes para separar texto/borda/sombra de mudança
// real da paleta. A asserção de igualdade exata continua abaixo.
async function locate(page, samples) {
  return page.evaluate(samples => samples.slice(0,4).map(({x,y}) => ({
    x,y, elements: document.elementsFromPoint(x,y).slice(0,3).map(node => {
      const r=node.getBoundingClientRect(),s=getComputedStyle(node);
      return {tag:node.tagName,id:node.id,cls:node.getAttribute('class')||'',rect:[r.x,r.y,r.width,r.height],
        color:s.color,background:s.backgroundColor,backgroundImage:s.backgroundImage,
        border:s.borderTopColor,shadow:s.boxShadow,font:s.fontFamily};
    })
  })),samples);
}

async function capture(page) {
  await page.mouse.move(0,0);
  await settle(page);
  const style = await page.evaluate(properties => {
    const rows=[];
    const normalize=value=>value.replaceAll(location.origin,'<same-origin>');
    const collect=(node,key,computed,rect)=>rows.push({
      key, identity:[node.tagName,node.id,node.getAttribute('class')||''],
      rect, values:properties.map(property=>normalize(computed.getPropertyValue(property)))
    });
    for(const [index,node] of Array.from(document.querySelectorAll('body, body *')).entries()) {
      const r=node.getBoundingClientRect();
      if((r.width===0 || r.height===0) && !['stop','linearGradient','radialGradient','pattern','filter'].includes(node.localName)) continue;
      collect(node,String(index),getComputedStyle(node),[r.x,r.y,r.width,r.height]);
      for(const pseudo of ['::before','::after']) {
        const style=getComputedStyle(node,pseudo);
        if(!['none','normal'].includes(style.content)) collect(node,index+pseudo,style,null);
      }
    }
    return rows;
  },properties);
  return { style, image:(await page.screenshot({animations:'disabled',caret:'hide'})).toString('base64') };
}

function compareStyle(a,b) {
  const aa=new Map(a.map(x=>[x.key,x])),bb=new Map(b.map(x=>[x.key,x]));
  let differences=0;
  const samples=[];
  const report=(entry,property,from,to)=>{
    differences++;
    if(samples.length<12) samples.push({key:entry.key,identity:entry.identity,property,from,to});
  };
  for(const key of new Set([...aa.keys(),...bb.keys()])) {
    const x=aa.get(key),y=bb.get(key);
    if(!x || !y){report(x||y,'presence',!!x,!!y);continue;}
    for(const property of ['identity','rect']) if(JSON.stringify(x[property])!==JSON.stringify(y[property])) report(x,property,x[property],y[property]);
    for(const [i,property] of properties.entries()) if(x.values[i]!==y.values[i]) report(x,property,x.values[i],y.values[i]);
  }
  return { rows:[a.length,b.length],differences,samples };
}

async function compareImages(decode,images,width,height) {
  return decode.evaluate(async ({images,width,height}) => {
    const rasters={};
    for(const [key,base64] of Object.entries(images)) {
      const image=new Image();image.src='data:image/png;base64,'+base64;await image.decode();
      const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
      const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);rasters[key]=ctx.getImageData(0,0,width,height).data;
    }
    const output={};
    for(const [left,right] of [['A1','B1'],['A2','B2'],['A1','A2'],['B1','B2']]) {
      const a=rasters[left],b=rasters[right];
      let different=0,maxChannelDelta=0,absoluteDelta=0,x0=width,y0=height,x1=0,y1=0;
      const samples=[];
      for(let i=0;i<a.length;i+=4) {
        const deltas=[0,1,2,3].map(j=>Math.abs(a[i+j]-b[i+j]));
        const max=Math.max(...deltas);
        if(!max)continue;
        different++;maxChannelDelta=Math.max(maxChannelDelta,max);absoluteDelta+=deltas.reduce((s,x)=>s+x,0);
        const x=(i/4)%width,y=Math.floor(i/4/width);
        x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
        if(samples.length<8)samples.push({x,y,a:Array.from(a.slice(i,i+4)),b:Array.from(b.slice(i,i+4))});
      }
      output[left+'-'+right]={different,maxChannelDelta,absoluteDelta,box:different?[x0,y0,x1,y1]:null,samples};
    }
    return output;
  },{images,width,height});
}

try {
  for(const [arm,root] of Object.entries(roots)) {
    const sha=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
    assert.equal(sha,targets[arm],arm);
    const tmp=await fs.mkdtemp(path.join(os.tmpdir(),'radar-vercel-build-paridade-v4-'));temp.push(tmp);
    const { buildVercelArtifact }=await import(pathToFileURL(path.join(root,'scripts/build-vercel.mjs')));
    const artifact=await buildVercelArtifact({rootDir:root,outputDir:path.join(tmp,'dist'),environment:{VERCEL_ENV:'preview',VERCEL_GIT_COMMIT_REF:'feat/color-engine-v4-preview-20261210'}});
    const server=await startRadarServer({root:artifact.outputDir,host:'127.0.0.1',port:0,log:false});
    servers.push(server);urls[arm]='http://127.0.0.1:'+server.address().port+'/';
  }
  browser=await chromium.launch({executablePath:chromium.executablePath(),args:['--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND,EXCLUDE 127.0.0.1','--disable-gpu','--disable-dev-shm-usage']});
  const decode=await browser.newPage();
  let crossPixelFailures=0,crossStyleFailures=0,selfPixelFailures=0,selfStyleFailures=0;
  for(const [width,height] of [[1440,900],[390,844]]) {
    for(const [i,state] of states.entries()) {
      const pages={},hashes={},records={};
      const order=i%2?['B2','A2','A1','B1']:['A1','B1','B2','A2'];
      for(const key of order) {
        const opened=await openFresh(browser,key,width,height,state);
        pages[key]=opened.page;hashes[key]=opened.hash;
      }
      assert.equal(new Set(Object.values(hashes)).size,1,'Fixtures distintas');
      console.log('ControleFrio',JSON.stringify({width,height,state,hashes,browser:browser.version(),targets}));
      for(const key of order) records[key]=await capture(pages[key]);
      const pixels=await compareImages(decode,Object.fromEntries(Object.entries(records).map(([k,v])=>[k,v.image])),width,height);
      const styles={},locations={};
      for(const [left,right] of [['A1','B1'],['A2','B2'],['A1','A2'],['B1','B2']]) {
        const key=left+'-'+right;
        styles[key]=compareStyle(records[left].style,records[right].style);
        const cross=left[0]!==right[0];
        if(pixels[key].different){
          if(cross)crossPixelFailures++;else selfPixelFailures++;
          locations[key]={[left]:await locate(pages[left],pixels[key].samples),[right]:await locate(pages[right],pixels[key].samples)};
        }
        if(styles[key].differences){if(cross)crossStyleFailures++;else selfStyleFailures++;}
      }
      console.log('ParidadeFriaDetalhada',JSON.stringify({width,height,state,pixels,styles,locations}));
      for(const page of Object.values(pages))await page.close();
    }
  }
  console.log('ResumoParidadeFria',JSON.stringify({crossPixelFailures,crossStyleFailures,selfPixelFailures,selfStyleFailures}));
  // Não converte divergência em aprovação, nem mesmo quando os controles divergem.
  assert.equal(crossStyleFailures,0,'Estilos computados/geometria divergentes');
  assert.equal(crossPixelFailures,0,'Paridade de pixels A/B ainda não comprovada');
  assert.equal(selfStyleFailures,0,'Estilos/geometria instáveis no controle');
  assert.equal(selfPixelFailures,0,'Rasterização instável no controle');
} finally {
  if(browser)await browser.close();
  for(const server of servers)await new Promise(resolve=>server.close(resolve));
  for(const dir of temp)await fs.rm(dir,{recursive:true,force:true});
}
