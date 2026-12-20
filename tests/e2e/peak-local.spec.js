'use strict';
// Jornada real da suíte operacional. Mês alvo novembro. Sem interceptar HTTP, sem repetir gravações.
const {test,expect}=require('@playwright/test');
const {auth,read,stats,wave,json,report,pause}=require('../../qa/peak/reads.cjs');
const password=process.env.RADAR_AUTH_FIXTURE_PASSWORD;
const row = (page, key = 'extCC') => page.locator(
  `#prontuario-verif-rows tr[data-program-id="BASIC"][data-document-key="${key}"]`
);
async function installTimelineObserver(page) {
  await page.addInitScript(() => {
    const log = { net: [], modal: [], clicks: [] };
    window.__peakTimeline = log;
    const origFetch = window.fetch.bind(window);
    window.fetch = async function observedFetch(input, init) {
      const url = typeof input === 'string' ? input : (input && input.url) || '';
      const rpcMatch = url.match(/\/rest\/v1\/rpc\/([a-z0-9_]+)/);
      if (!rpcMatch) return origFetch(input, init);
      const entry = {
        rpc: rpcMatch[1],
        tStart: performance.now(),
        tHeaders: null,
        tBodyDone: null,
        status: null,
        error: null
      };
      log.net.push(entry);
      try {
        const res = await origFetch(input, init);
        entry.status = res.status;
        entry.tHeaders = performance.now();
        const origText = res.text.bind(res);
        res.text = async function observedText() {
          const out = await origText();
          entry.tBodyDone = performance.now();
          return out;
        };
        const origJson = res.json.bind(res);
        res.json = async function observedJson() {
          const out = await origJson();
          entry.tBodyDone = performance.now();
          return out;
        };
        return res;
      } catch (err) {
        entry.error = String(err?.name || err);
        entry.tBodyDone = performance.now();
        throw err;
      }
    };
    const attachDom = () => {
      document.addEventListener('click', ev => {
        const btn = ev.target?.closest?.('#modal-dados-nota button[type="submit"], #prontuario-verif-rows button');
        if (!btn) return;
        log.clicks.push({
          at: performance.now(),
          kind: btn.closest('#modal-dados-nota') ? 'modal-submit' : 'verif-btn',
          label: (btn.textContent || '').trim().slice(0, 40)
        });
      }, true);
      const observeModal = () => {
        const modal = document.getElementById('modal-dados-nota');
        if (!modal || modal.__peakObserved) return;
        modal.__peakObserved = true;
        new MutationObserver(() => {
          log.modal.push({ at: performance.now(), open: modal.classList.contains('show') });
        }).observe(modal, { attributes: true, attributeFilter: ['class'] });
      };
      observeModal();
      new MutationObserver(observeModal).observe(document.documentElement, { childList: true, subtree: true });
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', attachDom);
    else attachDom();
  });
}
async function timelineCursor(page) {
  return page.evaluate(() => ({
    now: performance.now(),
    net: window.__peakTimeline?.net?.length || 0,
    modal: window.__peakTimeline?.modal?.length || 0,
    clicks: window.__peakTimeline?.clicks?.length || 0
  }));
}
async function readTimelineSince(page, cursor, rpcName) {
  return page.evaluate(({ since, rpc }) => {
    const tl = window.__peakTimeline || { net: [], modal: [], clicks: [] };
    const now = performance.now();
    const clicks = tl.clicks.slice(since.clicks);
    const net = tl.net.slice(since.net);
    const modal = tl.modal.slice(since.modal);
    const click = clicks[0] || null;
    const req = net.find(x => x.rpc === rpc) || null;
    const close = modal.find(x => x.open === false) || null;
    const r = v => (typeof v === 'number' && Number.isFinite(v) ? Math.round(v) : null);
    const bodyEnd = req ? (req.tBodyDone ?? req.tHeaders) : null;
    return {
      rpc,
      status: req?.status ?? null,
      error: req?.error ?? null,
      modalStillOpenNow: Boolean(document.getElementById('modal-dados-nota')?.classList.contains('show')),
      clickToRequestMs: click && req ? r(req.tStart - click.at) : null,
      httpHeadersMs: req && req.tHeaders != null ? r(req.tHeaders - req.tStart) : null,
      httpRpcMs: req && bodyEnd != null ? r(bodyEnd - req.tStart) : null,
      post200ToModalClosedMs: close && bodyEnd != null ? r(close.at - bodyEnd) : null,
      clickToModalClosedMs: click && close ? r(close.at - click.at) : null,
      clickToNowMs: click ? r(now - click.at) : null,
      rpcCount: net.length,
      rpcs: net.map(x => ({
        rpc: x.rpc,
        status: x.status,
        startOffMs: click ? r(x.tStart - click.at) : r(x.tStart - since.now),
        headersOffMs: x.tHeaders != null ? (click ? r(x.tHeaders - click.at) : r(x.tHeaders - since.now)) : null,
        doneOffMs: x.tBodyDone != null ? (click ? r(x.tBodyDone - click.at) : r(x.tBodyDone - since.now)) : null
      }))
    };
  }, { since: cursor, rpc: rpcName });
}
async function ready(page) {
  await page.waitForFunction(() => window.RadarDataContext?.ready === true
    && window.RadarAuthContext?.authorization?.role === 'controller'
    && Boolean(window.RadarApplicationServices?.invoices));
  await page.evaluate(async () => {
    if (window.RadarProductExtensionsReady?.then) await window.RadarProductExtensionsReady;
  });
  await expect(page.locator('#app-layout')).toBeVisible();
}
async function signIn(page, email, school) {
  await page.goto('/');
  const runtime = await page.evaluate(() => window.RADAR_PDDE_RUNTIME_INPUT);
  expect(runtime.environment).toBe('test');
  expect(runtime.dataMode).toBe('supabase-preview');
  expect(['127.0.0.1', 'localhost', '[::1]']).toContain(new URL(runtime.supabase.url).hostname);
  await page.locator('#radar-auth-email').fill(email);
  await page.locator('#radar-auth-password').fill(password);
  await page.locator('#radar-auth-form button[type="submit"]').click();
  await ready(page);
  await page.goto(`/escolas/${school}`);
  await ready(page);
  await page.locator('#global-competence-select').selectOption('2026-11');
  await expect(row(page)).toBeVisible();
  await page.waitForFunction(() => document.getElementById('main-container')?.inert !== true
    && window.RadarOperationalRealtimeInvalidationController?.getStatus?.() === 'SUBSCRIBED');
  await expect(page.locator('#tab-verificacoes')).toHaveCSS('opacity', '1');
  page.on('dialog', dialog => dialog.accept());
}
async function settle(page) {
  await page.evaluate(() => window.RadarApplicationServices.data.remoteExecutionTail);
}
async function setDelivery(page, value) {
  const cursor = await timelineCursor(page);
  await row(page).getByRole('button', { name: value, exact: true }).click();
  await settle(page);
  await expect(row(page).getByRole('button', { name: value, exact: true }))
    .toHaveClass(value === 'Sim' ? /active-sim/ : /active-nao/);
  return readTimelineSince(page, cursor, 'save_verification_with_log');
}
// Snapshot da mesma avaliação nas duas sessões, sem requisição adicional.
async function observedVerification(page) {
  return page.evaluate(() => {
    const verification = verificacoes?.['OPS-SESSION-1']?.['2026-11_BASIC'];
    const version = verification?.rowVersion;
    if (!Number.isSafeInteger(version) || version <= 0) {
      throw new Error('Versão canônica da avaliação sintética não disponível na memória.');
    }
    const value = verification.bonificacao?.extCC;
    const currentRow = document.querySelector(
      '#prontuario-verif-rows tr[data-program-id="BASIC"][data-document-key="extCC"]'
    );
    const visibleValue = currentRow?.querySelector('.active-sim') ? 'Sim'
      : currentRow?.querySelector('.active-nao') ? 'Não' : null;
    return { version, visibleMatchesState: value === visibleValue };
  });
}
async function remoteInvoice(page, number) {
  return page.evaluate(async invoiceNumber => {
    const result = await window.RadarSessionContext.service.client.from('registered_invoices')
      .select('id,invoice_number,amount,expense_type,linked_asset_id').eq('school_id', 'OPS-SESSION-2')
      .eq('invoice_number', invoiceNumber).limit(2);
    if (result.error) throw new Error(result.error.message);
    return result.data;
  }, number);
}
async function invoiceCycle(page, index, fiscalTimings) {
  const number = `OPS-NF-${index}`;
  await row(page, 'notaFiscal').getByRole('button', { name: 'Adicionar Nota', exact: true }).click();
  const modal = page.locator('#modal-dados-nota');
  await expect(modal).toHaveClass(/show/);
  await modal.locator('#nota-tipo').selectOption('consumo');
  await modal.locator('#nota-numero').fill(number);
  await modal.locator('#nota-desc').fill(`Material operacional ${index}`);
  await modal.locator('#nota-valor').fill('250');
  // Wall clock in the test runner: includes click/auto-wait, RPC, local apply
  // and visible assertion, not the extra diagnostic SQL/REST read below.
  const visibleCard = page.locator('.invoice-document-row').filter({
    has: page.getByText(`NF: ${number}`, { exact: true })
  });
  let cursor = await timelineCursor(page);
  let startedAt = performance.now();
  await modal.locator('button[type="submit"]').click();
  try {
    await expect(modal).not.toHaveClass(/show/);
  } catch (err) {
    const atTimeout = await readTimelineSince(page, cursor, 'save_invoice_with_effects_v2');
    await page.waitForFunction(
      () => !document.getElementById('modal-dados-nota')?.classList.contains('show'),
      null,
      { timeout: 15000 }
    ).catch(() => {});
    const afterWait = await readTimelineSince(page, cursor, 'save_invoice_with_effects_v2');
    const diag = { operation: 'create', index, atTimeout, afterWait, elapsedWallMs: Math.round(performance.now() - startedAt) };
    fiscalTimings.push({ operation: 'create-timeout', durationMs: performance.now() - startedAt, diag });
    report('INVOICE_TIMEOUT_DIAG', diag);
    throw err;
  }
  await settle(page);
  await expect(visibleCard).toBeVisible();
  await expect(visibleCard.locator('.invoice-document-meta strong')).toHaveText(/250,00$/);
  const createTimeline = await readTimelineSince(page, cursor, 'save_invoice_with_effects_v2');
  fiscalTimings.push({ operation: 'create', durationMs: performance.now() - startedAt, timeline: createTimeline });
  const [invoice] = await remoteInvoice(page, number);
  expect(invoice).toMatchObject({ amount: 250, expense_type: 'consumo' });
  const card = page.locator(`.invoice-document-row[data-invoice-id="${invoice.id}"]`);
  await card.getByRole('button', { name: /^Editar (?:despesa:|lançamento:|NF:)/ }).click();
  await modal.locator('#nota-valor').fill('315.50');
  cursor = await timelineCursor(page);
  startedAt = performance.now();
  await modal.locator('button[type="submit"]').click();
  try {
    await expect(modal).not.toHaveClass(/show/);
  } catch (err) {
    const atTimeout = await readTimelineSince(page, cursor, 'save_invoice_with_effects_v2');
    await page.waitForFunction(
      () => !document.getElementById('modal-dados-nota')?.classList.contains('show'),
      null,
      { timeout: 15000 }
    ).catch(() => {});
    const afterWait = await readTimelineSince(page, cursor, 'save_invoice_with_effects_v2');
    const diag = { operation: 'update', index, atTimeout, afterWait, elapsedWallMs: Math.round(performance.now() - startedAt) };
    fiscalTimings.push({ operation: 'update-timeout', durationMs: performance.now() - startedAt, diag });
    report('INVOICE_TIMEOUT_DIAG', diag);
    throw err;
  }
  await settle(page);
  await expect(card.locator('.invoice-document-meta strong')).toHaveText(/315,50$/);
  const updateTimeline = await readTimelineSince(page, cursor, 'save_invoice_with_effects_v2');
  fiscalTimings.push({ operation: 'update', durationMs: performance.now() - startedAt, timeline: updateTimeline });
  expect((await remoteInvoice(page, number))[0].amount).toBe(315.5);
  cursor = await timelineCursor(page);
  startedAt = performance.now();
  await card.getByRole('button', { name: /^Excluir NF:/ }).click();
  await settle(page);
  await expect(card).toHaveCount(0);
  const deleteTimeline = await readTimelineSince(page, cursor, 'delete_invoice_with_effects');
  fiscalTimings.push({ operation: 'delete', durationMs: performance.now() - startedAt, timeline: deleteTimeline });
  expect(await remoteInvoice(page, number)).toEqual([]);
  return 3;
}


test('Prontuário, avaliação e nota fiscal durante rajadas de abertura de contexto',async({browser})=>{
  test.setTimeout(480000);
  const clients=await auth();
  const cs=[],pages=[],events=[],checks=[],errors=[],competenceSwitches=[];
  let step='login';
  try {
    for (const i of [0,1,2]) {
      const c=await browser.newContext({viewport:{width:1440,height:900}});
      cs.push(c);
      const p=await c.newPage();pages.push(p);
      await installTimelineObserver(p);
      p.on('response',r=>{
        const name=new URL(r.url()).pathname.split('/rpc/')[1];
        if(name&&/^[a-z0-9_]+$/.test(name))events.push({step,i,name,status:r.status()});
      });
      p.on('pageerror',e=>errors.push({step,i,type:e.name}));
      await p.bringToFront();
      await signIn(p,'operational-'+(i+1)+'@radar.local',i===1?'OPS-SESSION-2':'OPS-SESSION-1');
    }
    const [writer,cashier,viewer]=pages;
    for(const [index,n] of [26,40,50].entries()){
      step='mixed-'+n;
      const want=index%2?'Não':'Sim';
      const start=performance.now(),fiscal=[];
      const offset=events.length;
      const load=(async()=>{
        const r=[];
        for(let j=0;j<3;j++){
          r.push(...await wave(clients,n,'mixed',j,'read_operational_context_json'));
          if(j!==2)await pause(350);
        }
        return {...stats(r),pool:r.filter(x=>x.code==='PGRST003').length};
      })();
      await pause(100);
      const assessment=(async()=>{
        const timeline=await setDelivery(writer,want);
        const savedMs=Math.round(performance.now()-start);
        const w=await observedVerification(writer);
        const latest=await writer.evaluate(async()=>{
          const {error,data}=await window.RadarSessionContext.service.client.from('verifications')
            .select('row_version,bonification').eq('school_id','OPS-SESSION-1')
            .eq('program_id','BASIC').eq('competence_id','2026-11').single();
          return error?null:{v:Number(data.row_version),flag:data.bonification.extCC};
        });
        expect(latest).toEqual({v:w.version,flag:want});
        await expect.poll(async()=>observedVerification(viewer).catch(()=>null),
          {timeout:45000,intervals:[100,200,400,600]}).toEqual({version:w.version,visibleMatchesState:true});
        await expect(row(viewer).getByRole('button',{name:want,exact:true})).toHaveClass(want==='Sim'?/active-sim/:/active-nao/);
        return {savedMs,seenMs:Math.round(performance.now()-start),version:w.version,timeline};
      })();
      const [burst,save,invoice]=await Promise.allSettled([load,assessment,invoiceCycle(cashier,index+1,fiscal)]);
      const good=x=>x.status==='fulfilled';
      const summary={n,burst:burst.value,assessment:save.value||null,invoice:good(invoice),
        fiscal:fiscal.map(x=>[x.operation,Math.round(x.durationMs)]),
        fiscalDetails:fiscal,
        rpcErrors:events.slice(offset).filter(e=>e.status>=400).length};
      checks.push(summary);report('UI',summary);
      if(!good(save)||!good(invoice)||!good(burst)) {
        for(const x of [save,invoice,burst])if(!good(x))console.log('PEAK_STEP',step,x.reason?.name,(x.reason?.stack||'').split('\n').filter(l=>l.includes('peak-local.spec.js:')).slice(-3));
        throw Error('Falha de jornada em '+step);
      }
    }
    step='competence-switch-peak';
    for(const [roundIdx,targetMonth] of ['2026-10','2026-11'].entries()){
      const swBurst=(async()=>{
        const r=await wave(clients,26,'mixed',roundIdx,'read_operational_context_json');
        return {...stats(r),pool:r.filter(x=>x.code==='PGRST003').length};
      })();
      await pause(100);
      const swCursor=await timelineCursor(viewer);
      const swStart=performance.now();
      await viewer.locator('#global-competence-select').selectOption(targetMonth);
      await viewer.waitForFunction(m=>document.getElementById('main-container')?.inert!==true
        && window.RadarApplicationServices?.data?.currentOperationalCompetence===m,targetMonth,{timeout:20000});
      await expect(row(viewer)).toBeVisible();
      const swMs=Math.round(performance.now()-swStart);
      const swTl=await readTimelineSince(viewer,swCursor,'read_operational_context_json');
      const swBurstStats=await swBurst;
      competenceSwitches.push({targetMonth,swMs,httpRpcMs:swTl.httpRpcMs,status:swTl.status,burst:swBurstStats});
    }
    await expect(row(viewer).getByRole('button',{name:'Sim',exact:true})).toHaveClass(/active-sim/);
    expect(await observedVerification(viewer)).toEqual({version:checks.at(-1).assessment.version,visibleMatchesState:true});
    report('COMPETENCE_SWITCH_PEAK',competenceSwitches);
    step='reload';
    await viewer.reload();await ready(viewer);
    await viewer.locator('#global-competence-select').selectOption('2026-11');
    await expect(row(viewer).getByRole('button',{name:'Sim',exact:true})).toHaveClass(/active-sim/);
    expect(await observedVerification(viewer)).toEqual({version:checks.at(-1).assessment.version,visibleMatchesState:true});
    expect(events.some(e=>e.name==='read_operational_context_json'&&e.status===200)).toBe(true);
    expect(events.filter(e=>e.name==='save_verification_with_log'&&e.status===200)).toHaveLength(3);
    expect(events.filter(e=>e.name==='save_invoice_with_effects_v2'&&e.status===200)).toHaveLength(6);
    expect(events.filter(e=>e.name==='delete_invoice_with_effects'&&e.status===200)).toHaveLength(3);
    expect(errors).toHaveLength(0);
    step='verified';report('UI_FINAL',{step,writes:12,convergence:3,competenceSwitches:competenceSwitches.length,reload:true});
  } finally {
    json('ui',{checks,competenceSwitches,events,errors,step});
    report('UI_WRITES',events.filter(e=>e.status>=400||/save_|delete_invoice/.test(e.name)));report('UI_STATUS',{step,pageErrors:errors.length,httpFailures:events.filter(e=>e.status>=400).length});
    await Promise.all(cs.map(c=>c.close()));
  }
});