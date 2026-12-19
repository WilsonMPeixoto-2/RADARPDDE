'use strict';
// Somente leituras de seis sessões. Sem modificar respostas HTTP, sem gravar dados de negócio.
const {test,expect}=require('@playwright/test');
const {auth,json,report,pause}=require('../../qa/peak/reads.cjs');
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

const {execFileSync}=require('node:child_process');
function budget(cpus){
  if(process.env.RUNNER_ENVIRONMENT!=='github-hosted')throw Error('runner');
  execFileSync('docker',['update','--cpus='+cpus,'supabase_db_radar-pdde']);
}
test('Seis sessões no Dashboard trocam novembro e outubro em paralelo',async({browser})=>{
  test.setTimeout(480000);
  await auth();
  const contexts=[], pages=[], trace=[], byPage=[], errors=[], wrong=[], writes=[];
  let phase='login';
  const snapshot=async p=>p.evaluate(()=>({
    shown:document.querySelector('#global-competence-select').value,
    state:window.RadarCompetenceContext.getState().activeKey,
    loaded:window.RadarApplicationServices.data.currentOperationalCompetence,
    blocked:document.querySelector('#global-competence-select').disabled||document.querySelector('#main-container').inert,
    dash:document.querySelector('#nav-dashboard').classList.contains('active')
  }));
  async function change(i,month){
    const page=pages[i],before=await snapshot(page);
    const n=byPage[i].length;
    const t=performance.now();
    await page.locator('#global-competence-select').selectOption(month);
    await page.waitForFunction(()=>!document.querySelector('#global-competence-select').disabled
       &&!document.querySelector('#main-container').inert,null,{timeout:45000});
    const after=await snapshot(page);
    const ok=after.loaded===month&&after.state===month&&after.shown===month&&!after.blocked&&after.dash;
    const recovered=after.loaded===before.loaded&&after.shown===before.loaded&&after.state===before.loaded&&!after.blocked&&after.dash;
    const rec={phase,i,month,ms:Math.round(performance.now()-t),ok,recovered,after,rpc:byPage[i].slice(n)};
    if(!ok&&!recovered)wrong.push(rec);
    trace.push(rec);
    return rec;
  }
  function summarize(data){
    report('SIX',{phase,count:data.length,ok:data.filter(x=>x.ok).length,
      fallback:data.filter(x=>!x.ok&&x.recovered).length,ms:data.map(x=>x.ms),
      rpc:data.map(x=>x.rpc.map(r=>r.code||r.status))});
    json('sessions',{trace,wrong,errors,writes});
  }
  try{
    for(let i=0;i<6;i++){
      const c=await browser.newContext({viewport:{width:1440,height:900}});
      contexts.push(c);
      const p=await c.newPage();pages.push(p);byPage[i]=[];
      p.on('pageerror',e=>errors.push({phase,i,name:e.name}));
      p.on('response',async r=>{
        if(r.request().method()!=='POST')return;
        const name=new URL(r.url()).pathname.split('/rpc/')[1];
        if(name&&/^(save_|apply_|delete_)/.test(name))writes.push({i,phase,name});
        if(name!=='read_operational_context')return;
        const o={status:r.status()};byPage[i].push(o);
        if(!r.ok()){try{const b=await r.json();o.code=/^[A-Z0-9]{4,12}$/.test(b.code)?b.code:'http'}catch{}}
      });
      await p.bringToFront();
      await signIn(p,'operational-'+(1+i%4)+'@radar.local','OPS-SESSION-'+(1+i%3));
      await p.locator('#nav-dashboard').click();
      await expect(p.locator('#nav-dashboard')).toHaveClass(/active/);
      await p.waitForFunction(()=>window.RadarApplicationServices.data.currentOperationalCompetence==='2026-11');
    }
    for (const cpu of [0.5,0.15]){
      budget(cpu);
      await pause(1200);
      phase=cpu+'-individual';
      const single=[await change(0,'2026-10'),await change(0,'2026-11')];summarize(single);
      for(const m of ['2026-10','2026-11']){
        phase=cpu+'-six-'+m;
        const group=await Promise.all(pages.map((_,i)=>change(i,m)));
        await pause(900);summarize(group);
        const failed=group.filter(x=>!x.ok);
        if(failed.length){
          phase=cpu+'-recover-'+m;
          const individual=[];
          for(const x of failed)individual.push(await change(x.i,m));
          summarize(individual);
          expect(individual.every(v=>v.ok)).toBe(true);
        }
      }
    }
    expect(wrong).toEqual([]);expect(writes).toEqual([]);expect(errors).toEqual([]);
    expect(trace.filter(x=>x.phase.includes('-six-')&&x.rpc.length>0)).toHaveLength(24);
  }finally{
    budget(0.5);
    json('sessions',{trace,wrong,errors,writes});
    report('SIX_END',{phase,observations:trace.length,wrong:wrong.length,errors:errors.length,writes:writes.length});
    await Promise.all(contexts.map(c=>c.close()));
  }
});