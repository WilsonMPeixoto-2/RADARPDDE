'use strict';
// Jornada real da suíte operacional. Mês alvo novembro. Sem interceptar HTTP, sem repetir gravações.
const {test,expect}=require('@playwright/test');
const {auth,stats,wave,json,report,pause}=require('../../qa/peak/reads.cjs');
const password=process.env.RADAR_AUTH_FIXTURE_PASSWORD;
const cpu = process.env.PEAK_UI_CPU || 'original';
const row = (page, key = 'extCC') => page.locator(
  `#prontuario-verif-rows tr[data-program-id="BASIC"][data-document-key="${key}"]`
);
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
  await row(page).getByRole('button', { name: value, exact: true }).click();
  await settle(page);
  await expect(row(page).getByRole('button', { name: value, exact: true }))
    .toHaveClass(value === 'Sim' ? /active-sim/ : /active-nao/);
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
  const number = `OPS-NF-${cpu.replace('.', '')}-${index}`;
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
  let startedAt = performance.now();
  await modal.locator('button[type="submit"]').click();
  await expect(modal).not.toHaveClass(/show/);
  await settle(page);
  await expect(visibleCard).toBeVisible();
  await expect(visibleCard.locator('.invoice-document-meta strong')).toHaveText(/250,00$/);
  fiscalTimings.push({ operation: 'create', durationMs: performance.now() - startedAt });
  const persistedInvoices = await remoteInvoice(page, number);
  expect(persistedInvoices).toHaveLength(1);
  const [invoice] = persistedInvoices;
  expect(invoice).toMatchObject({ amount: 250, expense_type: 'consumo' });
  const card = page.locator(`.invoice-document-row[data-invoice-id="${invoice.id}"]`);
  await card.getByRole('button', { name: /^Editar (?:despesa:|lançamento:|NF:)/ }).click();
  await modal.locator('#nota-valor').fill('315.50');
  startedAt = performance.now();
  await modal.locator('button[type="submit"]').click();
  await expect(modal).not.toHaveClass(/show/);
  await settle(page);
  await expect(card.locator('.invoice-document-meta strong')).toHaveText(/315,50$/);
  fiscalTimings.push({ operation: 'update', durationMs: performance.now() - startedAt });
  expect((await remoteInvoice(page, number))[0].amount).toBe(315.5);
  startedAt = performance.now();
  await card.getByRole('button', { name: /^Excluir NF:/ }).click();
  await settle(page);
  await expect(card).toHaveCount(0);
  fiscalTimings.push({ operation: 'delete', durationMs: performance.now() - startedAt });
  expect(await remoteInvoice(page, number)).toEqual([]);
  return 3;
}


test('Prontuário, avaliação e nota fiscal durante rajadas de abertura de contexto',async({browser})=>{
  test.setTimeout(480000);
  const clients=await auth();
  const cs=[],pages=[],events=[],checks=[],errors=[];
  let step='login';
  try {
    for (const i of [0,1,2]) {
      const c=await browser.newContext({viewport:{width:1440,height:900}});
      cs.push(c);
      const p=await c.newPage();pages.push(p);
      p.on('response',r=>{
        const name=new URL(r.url()).pathname.split('/rpc/')[1];
        if(name&&/^[a-z0-9_]+$/.test(name))events.push({step,i,name,status:r.status()});
      });
      p.on('pageerror',e=>errors.push({step,i,type:e.name}));
      await p.bringToFront();
      await signIn(p,'operational-'+(i+1)+'@radar.local',i===1?'OPS-SESSION-2':'OPS-SESSION-1');
    }
    const [writer,cashier,viewer]=pages;
    step = 'abertura-e-competencia';
    const arrivingContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    cs.push(arrivingContext);
    const arrivingPage = await arrivingContext.newPage();
    const openedAt = performance.now();
    const contextChanged = viewer.waitForResponse(response => {
      const rpc = new URL(response.url()).pathname;
      return rpc.endsWith('/read_operational_context_json')
        && response.request().postDataJSON()?.p_competence_id === '2026-10';
    });
    const updatedMonth = (async () => {
      await viewer.locator('#global-competence-select').selectOption('2026-10');
      expect((await contextChanged).status()).toBe(200);
      await expect(viewer.locator('#global-competence-select')).toHaveValue('2026-10');
      await expect(viewer.locator('#main-container')).toHaveAttribute('aria-busy', 'false');
      await expect(row(viewer)).toBeVisible();
      return Math.round(performance.now() - openedAt);
    })();
    const opening = signIn(arrivingPage, 'operational-4@radar.local', 'OPS-SESSION-1')
      .then(() => Math.round(performance.now() - openedAt));
    const background = wave(clients, 26, 'mixed', 0, 'read_operational_context_json');
    const [opened, switched, parallel] = await Promise.allSettled([opening, updatedMonth, background]);
    report('UI_OPEN', {
      cpu, opening: opened.status, switch: switched.status,
      openingMs: opened.value, switchMs: switched.value,
      surroundingReads: parallel.status === 'fulfilled' ? stats(parallel.value) : null
    });
    if (opened.status === 'rejected') throw opened.reason;
    if (switched.status === 'rejected') throw switched.reason;
    if (parallel.status === 'rejected') throw parallel.reason;
    await viewer.locator('#global-competence-select').selectOption('2026-11');
    await expect(viewer.locator('#main-container')).toHaveAttribute('aria-busy', 'false');
    await expect(row(viewer)).toBeVisible();

    const currentSim = await row(writer).getByRole('button', { name: 'Sim', exact: true }).getAttribute('class');
    let lastChoice = /active-sim/.test(currentSim || '') ? 'Sim' : 'Não';
    for(const [index,n] of [26,40,50].entries()){
      step='mixed-'+n;
      const want = lastChoice === 'Sim' ? 'Não' : 'Sim';
      lastChoice = want;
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
        await setDelivery(writer,want);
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
        return {savedMs,seenMs:Math.round(performance.now()-start),version:w.version};
      })();
      const [burst,save,invoice]=await Promise.allSettled([load,assessment,invoiceCycle(cashier,index+1,fiscal)]);
      const good=x=>x.status==='fulfilled';
      const summary={cpu,n,burst:burst.value,assessment:save.value||null,invoice:good(invoice),
        fiscal:fiscal.map(x=>[x.operation,Math.round(x.durationMs)]),
        rpcErrors:events.slice(offset).filter(e=>e.status>=400).length};
      checks.push(summary);report('UI',summary);
      if(!good(save)||!good(invoice)||!good(burst)) {
        for(const x of [save,invoice,burst])if(!good(x))console.log('PEAK_STEP',step,x.reason?.name,(x.reason?.stack||'').split('\n').filter(l=>l.includes('peak-local.spec.js:')).slice(-3));
        throw Error('Falha de jornada em '+step);
      }
    }
    step='reload';
    await viewer.reload();await ready(viewer);
    await viewer.locator('#global-competence-select').selectOption('2026-11');
    await expect(row(viewer).getByRole('button',{name:lastChoice,exact:true}))
      .toHaveClass(lastChoice === 'Sim' ? /active-sim/ : /active-nao/);
    expect(await observedVerification(viewer)).toEqual({version:checks.at(-1).assessment.version,visibleMatchesState:true});
    expect(events.some(e=>e.name==='read_operational_context_json'&&e.status===200)).toBe(true);
    expect(events.filter(e=>e.name==='save_verification_with_log'&&e.status===200)).toHaveLength(3);
    expect(events.filter(e=>e.name==='save_invoice_with_effects_v2'&&e.status===200)).toHaveLength(6);
    expect(events.filter(e=>e.name==='delete_invoice_with_effects'&&e.status===200)).toHaveLength(3);
    expect(errors).toHaveLength(0);
    step='verified';report('UI_FINAL',{cpu,step,writes:12,convergence:3,reload:true});
  } finally {
    json(`ui-${cpu}`,{cpu,checks,events,errors,step});
    report('UI_WRITES',events.filter(e=>e.status>=400||/save_|delete_invoice/.test(e.name)));report('UI_STATUS',{cpu,step,pageErrors:errors.length,httpFailures:events.filter(e=>e.status>=400).length});
    await Promise.all(cs.map(c=>c.close()));
  }
});
