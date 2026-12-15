// Ensaio descartável do artefato estático da Preview. Somente loopback e dados fictícios.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { startRadarServer } from '../serve-radar.mjs';

const [variant] = process.argv.slice(2);
assert.ok(['anterior','conjunto'].includes(variant));
const out = path.join(process.env.RUNNER_TEMP, 'radar-interacoes', variant);
await fs.mkdir(out, { recursive: true });
const meta = JSON.parse(await fs.readFile('dist/radar-build-manifest.json','utf8'));
assert.equal(meta.vercelEnvironment, 'preview');
assert.equal(meta.runtimeEnvironment, 'preview');
assert.equal(meta.dataMode, 'local');
assert.equal(meta.supabaseRepositoryEnabled, false);
assert.equal(meta.productionActivationApproved, false);
const server = await startRadarServer({ root: path.resolve('dist'), port: 0 });
const origin = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch();
const results = [];
const hashes = {};
const failures = [];
const median = xs => {
  if (!xs.length) return null;
  const a = [...xs].sort((x,y) => x-y);
  return Math.round(100*(a[Math.floor((a.length-1)/2)]+a[Math.floor(a.length/2)])/2)/100;
};
try {
  for (const [name, width, height, touch] of [['desktop',1366,768,false],['celular',390,844,true]]) {
    const row = { name, width, height, touch, steps: [], events: [] };
    results.push(row);
    const page = await browser.newPage({ viewport: { width, height }, isMobile:touch, hasTouch:touch, deviceScaleFactor:1, locale:'pt-BR', timezoneId:'America/Sao_Paulo', reducedMotion:'reduce', serviceWorkers:'block' });
    page.setDefaultTimeout(10000);
    page.on('pageerror', e => { failures.push([name,e.message.slice(0,160)]); console.error(name,e.message.slice(0,160)); });
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.origin === origin) return route.continue();
      if (url.hostname.includes('supabase')) failures.push([name,'tentativa de acesso externo']);
      return route.abort();
    });
    async function snap(label) {
      const filename = name + '-' + label + '.png';
      await page.evaluate(() => document.fonts.ready);
      const png = await page.screenshot({path:path.join(out,filename), animations:'disabled', caret:'hide'});
      hashes[filename] = createHash('sha256').update(png).digest('hex');
    }
    const tab = key => page.locator('#pendency-tab-'+key);
    const invoke = locator => touch ? locator.tap() : locator.click();
    const shown = page.locator('.pendency-tab-panel:not([hidden]) [data-pendency-id]:visible');
    const waitFrames = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
    const statuses = [['aberta',3],['aguardando',2],['resolvida',1],['cancelada',1]];
    try {
      await page.goto(origin + '/pendencias');
      await tab('aberta').waitFor({ state:'visible' });
      await page.locator('.pendency-filter-result').filter({hasText:'7 de 7'}).waitFor();
      assert.equal(await page.evaluate(() => window.RadarHumanUxPreviewDemo.isAllowed(window.RADAR_PDDE_CONFIG, window.RadarApplicationServices.data.repository.capabilities())), true);
      await waitFrames();
      await snap('inicio');
      console.log('DEMONSTRACAO', name, variant, 'sete casos isolados');
      for (const [key,count] of statuses) {
        await invoke(tab(key));
        await waitFrames();
        assert.equal(await tab(key).getAttribute('aria-selected'),'true');
        assert.equal(await tab(key).locator('span').innerText(),String(count));
        assert.equal(await shown.count(),count);
        assert.equal(await page.locator('.pendency-tab-panel[hidden]').count(),3);
        assert.equal(await page.locator('.pendency-tab-panel[hidden] [data-pendency-id]').count(),variant === 'conjunto' ? 0 : 2*(7-count));
        await page.getByRole('tablist',{name:'Situações das pendências'}).evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
        await waitFrames();
        await snap('lista-'+key);
        const tabInside = await tab(key).evaluate(el=>{
          const t=el.getBoundingClientRect(), bar=el.parentElement.getBoundingClientRect();
          return t.left>=bar.left-1&&t.right<=bar.right+1;
        });
        assert.ok(tabInside,'Aba visível: '+key);
        if(!touch) {
          const leaks=await page.locator('.pendency-tab-panel:not([hidden]) .pendency-operations-table').evaluate(table=>{
            const failures=[];
            for (const cell of table.querySelectorAll('th,td')) {
              const box=cell.getBoundingClientRect();
              const walker=document.createTreeWalker(cell,NodeFilter.SHOW_TEXT);
              while(walker.nextNode()) {
                if (!walker.currentNode.textContent.trim()) continue;
                const t=document.createRange();
                t.selectNodeContents(walker.currentNode);
                for(const r of t.getClientRects()) if(r.width>0&&(r.right>box.right+1||r.left<box.left-1))
                  failures.push([cell.cellIndex,walker.currentNode.textContent.trim()]);
              }
            }
            return failures;
          });
          assert.deepEqual(leaks,[],'Conteúdo dentro da coluna: '+JSON.stringify(leaks));
        }
        await invoke(shown.first().getByRole('button',{name:'Ver detalhes'}));
        const drawer=page.getByRole(touch?'dialog':'complementary',{name:'Detalhes da pendência'});
        await drawer.waitFor({state:'visible'});
        await waitFrames();
        const box=await drawer.boundingBox();
        assert.ok(box && box.x>=-2 && box.x+box.width<=width+2,JSON.stringify(box));
        if (touch) assert.ok(Math.abs(box.width-width)<=2);
        await drawer.getByRole('heading',{name:'Linha do tempo'}).waitFor();
        await snap('detalhe-'+key);
        if (touch) await invoke(drawer.locator('.btn-close'));
        else await page.keyboard.press('Escape');
        await drawer.waitFor({state:'hidden'});
        row.steps.push(key);
        console.log('ABA', name, variant, key);
      }
      const search=page.getByRole('searchbox',{name:'Buscar pendências'});
      await search.fill('Sementes do Futuro');
      await page.locator('.pendency-filter-result').filter({hasText:'1 de 7'}).waitFor();
      assert.equal(await shown.count(),1);
      assert.ok((await shown.first().innerText()).includes('BB Ágil'));
      await invoke(tab('aberta'));
      assert.equal(await shown.count(),0);
      await invoke(page.locator('.pendency-tab-panel:not([hidden])').getByRole('button',{name:'Limpar filtros'}));
      assert.equal(await shown.count(),3);
      row.steps.push('buscar + vazio + limpar');
      if (!touch) {
        await tab('aberta').focus();
        await page.keyboard.press('ArrowRight');
        await waitFrames();
        assert.equal(await page.evaluate(()=>document.activeElement.id),'pendency-tab-aguardando');
        row.steps.push('teclado');
      }
      await page.reload();
      await page.locator('.pendency-filter-result').filter({hasText:'7 de 7'}).waitFor();
      row.steps.push('recarregar');
      await invoke(tab('aberta'));
      // Só altera o estado volátil desta página isolada, nunca o armazenamento.
      await page.evaluate(() => {
        const sample = [1,6,3,7].map(n=>pendencias.find(p=>p.id==='demo-pendencia-'+n));
        pendencias=sample.flatMap(base=>Array.from({length:100},(_,i)=>{
          const r=structuredClone(base);
          r.id += '-amostra-'+i;
          for (const entry of [...(r.tentativas||[]),...(r.historico||[])]) if (entry.id) entry.id += '-amostra-'+i;
          return r;
        }));
        rebuildOperationalIndexes();
        window.renderPendencias();
      });
      await waitFrames();
      await page.evaluate(() => {
        const start = performance.now();
        window.observedClicks=[];
        window.interactionObserver=new PerformanceObserver(list=>{
          for (const e of list.getEntries()) if (e.name==='click' && e.startTime>=start && e.interactionId>0)
            window.observedClicks.push({duration:e.duration,handler:e.processingEnd-e.processingStart,at:e.startTime-start,id:e.interactionId});
        });
        window.interactionObserver.observe({type:'event',durationThreshold:16});
      });
      const sequence=['aguardando','resolvida','cancelada','aberta'];
      for(let round=0;round<3;round++) for (const key of sequence) {
        await invoke(tab(key));
        await waitFrames();
        assert.equal(await tab(key).getAttribute('aria-selected'),'true');
        assert.equal(await shown.count(),100);
      }
      await page.evaluate(()=>new Promise(done=>setTimeout(done,250)));
      row.events=await page.evaluate(()=>window.observedClicks);
      assert.equal(row.events.length,12,'um clique cronometrado por troca de aba');
      assert.equal(new Set(row.events.map(e=>e.id)).size,12,'interações distintas');
      row.medianClickMs=median(row.events.map(e=>e.duration));
      row.totalEvents=row.events.length;
      row.medianHandlerMs=median(row.events.map(e=>e.handler));
      row.nodes=await page.locator('#main-container *').count();
      row.inactive=await page.locator('.pendency-tab-panel[hidden] [data-pendency-id]').count();
      assert.equal(row.inactive,variant==='conjunto'?0:600);
      row.steps.push('400 registros, 12 mudanças de aba');
      console.log('MEDICAO',variant,JSON.stringify(row));
    } catch(e) {
      failures.push([name,String(e).slice(0,600)]);
      console.error(name,e);
      await snap('erro').catch(()=>{});
    } finally { await page.close(); }
  }
} finally {
  await browser.close();
  server.close();
  await fs.writeFile(path.join(out,'resumo.json'),JSON.stringify({variant,meta,results,hashes,failures},null,2));
}
assert.deepEqual(failures,[]);
