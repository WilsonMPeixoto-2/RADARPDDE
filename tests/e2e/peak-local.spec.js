'use strict';
// Jornada real da suíte operacional. Mês alvo novembro. Sem interceptar HTTP, sem repetir gravações.
const {test,expect}=require('@playwright/test');
const {auth,read,stats,wave,json,report,pause}=require('../../qa/peak/reads.cjs');
const password=process.env.RADAR_AUTH_FIXTURE_PASSWORD;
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
const misses=[];
async function measureSubmit(page, modal, stage, index) {
  const from=performance.now(), elapsed=()=>Math.round(performance.now()-from);
  const submit=modal.locator('button[type="submit"]');
  const result={stage,index,calls:0,acks:[],firstMiss:false};
  const sent=r=>{if(r.url().endsWith('/rpc/save_invoice_with_effects_v2')&&r.method()==='POST'){
    result.requestMs=elapsed(); result.calls++;
  }};
  const ack=r=>{if(r.url().endsWith('/rpc/save_invoice_with_effects_v2')&&r.request().method()==='POST'){
    result.acks.push({at:elapsed(),status:r.status()});
  }};
  page.on('request',sent);page.on('response',ack);
  try {
    await submit.click();
    // Manter a asserção original. Se falhar, investigar até onde chegou sem reenviar.
    try {await expect(modal).not.toHaveClass(/show/);}
    catch (error) {
      result.firstMiss=true;result.firstMissMs=elapsed();
      misses.push({index,stage});
      result.pending=await modal.evaluate(el=>{
        const b=el.querySelector('button[type="submit"]');
        return {disabled:Boolean(b?.disabled),busy:el.getAttribute('aria-busy')==='true',
          pendingLabel:/salvando|aguarde|enviando|processando|registrando/i.test(el.innerText)};
      }).catch(()=>null);
      await expect(modal).not.toHaveClass(/show/,{timeout:30000});
    }
    result.closedMs=elapsed();
    await settle(page);
    result.settledMs=elapsed();
  } finally {
    page.off('request',sent);page.off('response',ack);
    report('SUBMIT',result);
  }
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
  let startedAt = performance.now();
  await measureSubmit(page,modal,'create',index);
  await expect(visibleCard).toBeVisible();
  await expect(visibleCard.locator('.invoice-document-meta strong')).toHaveText(/250,00$/);
  fiscalTimings.push({ operation: 'create', durationMs: performance.now() - startedAt });
  const [invoice] = await remoteInvoice(page, number);
  expect(invoice).toMatchObject({ amount: 250, expense_type: 'consumo' });
  const card = page.locator(`.invoice-document-row[data-invoice-id="${invoice.id}"]`);
  await card.getByRole('button', { name: /^Editar (?:despesa:|lançamento:|NF:)/ }).click();
  await modal.locator('#nota-valor').fill('315.50');
  startedAt = performance.now();
  await measureSubmit(page,modal,'update',index);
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
    for(const [index,n] of [26,40,50].entries()){
      step='mixed-'+n;
      const want=index%2?'Não':'Sim';
      const start=performance.now(),fiscal=[];
      const offset=events.length;
      const load=(async()=>{
        const r=[];
        for(let j=0;j<3;j++){
          r.push(...await wave(clients,n,'mixed',j));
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
      const summary={n,burst:burst.value,assessment:save.value||null,invoice:good(invoice),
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
    await expect(row(viewer).getByRole('button',{name:'Sim',exact:true})).toHaveClass(/active-sim/);
    expect(await observedVerification(viewer)).toEqual({version:checks.at(-1).assessment.version,visibleMatchesState:true});
    expect(events.filter(e=>e.name==='save_verification_with_log'&&e.status===200)).toHaveLength(3);
    expect(events.filter(e=>e.name==='save_invoice_with_effects_v2'&&e.status===200)).toHaveLength(6);
    expect(events.filter(e=>e.name==='delete_invoice_with_effects'&&e.status===200)).toHaveLength(3);
    expect(errors).toHaveLength(0);
    step='verified';report('UI_FINAL',{step,writes:12,convergence:3,reload:true,misses});
    expect(misses,'Preservar o limiar original de fechamento do formulário').toHaveLength(0);
  } finally {
    json('ui',{checks,events,errors,step});
    report('UI_WRITES',events.filter(e=>e.status>=400||/save_|delete_invoice/.test(e.name)));report('UI_STATUS',{step,pageErrors:errors.length,httpFailures:events.filter(e=>e.status>=400).length});
    await Promise.all(cs.map(c=>c.close()));
  }
});
test('PGRST003 em uma atualização remota do Prontuário tem limite, aviso e recuperação',async({page})=>{
  test.setTimeout(165000);
  await signIn(page,'operational-1@radar.local','OPS-SESSION-1');
  const hits=[],writes=[];
  let blocked=true;
  const initial=Date.now();
  page.on('request',r=>{
    if(/\/rpc\/(save_|delete_|apply_)/.test(r.url()))writes.push(r.method());
  });
  const alert=page.locator('.radar-feedback').filter({hasText:'Os dados podem estar desatualizados'});
  await page.route('**/rest/v1/rpc/read_operational_context',async route=>{
    if(route.request().method()!=='POST')return route.continue();
    hits.push({blocked,ms:Date.now()-initial});
    if(!blocked)return route.continue();
    await route.fulfill({status:504,contentType:'application/json',
      headers:{'access-control-allow-origin':'*'},body:JSON.stringify({code:'PGRST003',
      message:'Timed out acquiring connection from connection pool.',details:null,hint:null})});
  });
  try {
    const first=await page.evaluate(async()=>{
      const r=await window.RadarOperationalContextRefreshController.refresh('realtime',{force:true});
      return {managed:r?.recoveryManaged,code:r?.error?.details?.postgresCode,pending:r?.pending};
    });
    report('FIRST',first);
    expect(first).toEqual({managed:true,code:'PGRST003',pending:true});
    await expect(alert).toBeVisible({timeout:45000});
    await expect(alert).toHaveCount(1);
    await pause(33000);
    expect(hits).toHaveLength(2);
    expect(hits[1].ms-hits[0].ms).toBeGreaterThanOrEqual(29900);
    await expect(alert).toBeVisible();
    blocked=false;
    const ok=page.waitForResponse(r=>r.url().endsWith('/rpc/read_operational_context')&&r.status()===200,{timeout:20000});
    await alert.locator('span').first().click({timeout:3000}).catch(()=>page.locator('.radar-feedback').first().click({position:{x:12,y:10}}));
    await ok;
    await expect(alert).toHaveCount(0,{timeout:15000});
    await expect.poll(()=>page.evaluate(()=>window.RadarOperationalContextRefreshController.hasPendingRefresh())).toBe(false);
    expect(hits).toHaveLength(3);expect(writes).toHaveLength(0);
  } finally {
    const log={hits,writes:writes.length,visible:await alert.isVisible()};
    json('feedback',log);report('FEEDBACK',log);
  }
});