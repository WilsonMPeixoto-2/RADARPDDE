from playwright.sync_api import sync_playwright
from pathlib import Path
import json,os
results=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
 for file in sorted(Path('.').glob('RADAR*.html')):
  for w,h in [(1440,1000),(1024,768),(390,844)]:
   pg=b.new_page(viewport={'width':w,'height':h}); errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.goto(file.resolve().as_uri())
   pg.set_default_timeout(3500)
   def btn(a):return pg.locator('[data-act="'+a+'"]:visible').first
   def click(a):btn(a).click()
   def safe_width():
    assert pg.evaluate('document.documentElement.scrollWidth')<=w, (file.name,w,pg.evaluate('document.documentElement.scrollWidth'))
   def mode(m):
    if pg.locator('#drawer[open]').count():click('closeDrawer')
    if pg.locator('#modal[open]').count():click('close')
    click('mode:'+m);safe_width()
   safe_width()
   # 75 contexts, data consistency and all Quality action balances refer to the same account.
   assert pg.evaluate("""()=>schools.length*months.length*programs.length""")==125
   assert pg.evaluate("""()=>{for(let s=0;s<schools.length;s++)for(let m=0;m<months.length;m++)for(let p=0;p<programs.length;p++){let x=at(s,m,p);if(new Set(x.docs.map(d=>d.id)).size!==x.docs.length)return false;for(let d of x.docs.filter(isExpense)){if(d.amount!==d.items.reduce((a,r)=>a+r[1]*r[2],0)||d.amount!==d.payments.reduce((a,r)=>a+r.value,0))return false;if(p!==1&&d.type==='Boleto de internet')return false}}return true}""")
   # Search, type filters, source transitions.
   pg.locator('#search').fill('etiquetas')
   assert pg.evaluate('filtered().length')==1
   pg.locator('#search').fill('')
   click('filter:review');assert pg.evaluate('filtered().length')==1
   click('filter:todos')
   # Fiscal and advisory issues independent: open a second pendency and reanalyze that one.
   click('guide');click('demo:0')
   current=pg.evaluate('selection')
   click('evaluate:'+current+':advice')
   pg.locator('#assessment').select_option('open');click('saveEval:'+current+':advice')
   assert pg.locator('#error').inner_text().strip()
   pg.locator('#reason').fill('Complementar a resposta da assessoria contábil.');click('saveEval:'+current+':advice')
   assert pg.evaluate('issueCount(doc())')==2
   click('issue:'+current+':advice')
   pg.locator('#reason').fill('Novo arquivo recebido para análise.');click('saveIssue:'+current+':advice')
   assert pg.evaluate("doc().advice")=='review'
   click('issue:'+current+':advice');pg.locator('#resolution').select_option('ok');click('saveIssue:'+current+':advice')
   assert pg.evaluate("doc().fiscal==='open'&&doc().advice==='ok'&&issueCount(doc())===1")
   # Eight items and exact expansion, split payment detail.
   if pg.locator('#drawer[open]').count():click('closeDrawer')
   click('guide');click('demo:4')
   note=pg.evaluate('selection')
   assert pg.evaluate('doc().items.length')==8
   click('expand:'+note);assert pg.locator('table.items:visible tbody tr').count()==8
   safe_width()
   # Bonification source and return.
   mode('bonus')
   if 'Matriz' in file.name or 'Sintese' in file.name:click('criterion:2')
   else:click('step:2')
   first=pg.evaluate('origins(2)[0].id')
   click('origin:'+first);click('backOrigin')
   assert pg.evaluate('mode')=='bonus'
   if pg.locator('#modal[open]').count():click('close')
   click('answer:3:Sim') if btn('answer:3:Sim').count() else (click('step:3'),click('answer:3:Sim'))
   click('consolidate');click('confirmBonus');assert pg.evaluate('C().result') in ('Apta','Inapta')
   # Context switching retains separate states; financial aggregate invariant across Quality actions.
   mode('financeiro');f1=pg.locator('.kpis .metric strong').all_text_contents()
   pg.locator('#program').select_option('2');f2=pg.locator('.kpis .metric strong').all_text_contents()
   assert f1==f2,(f1,f2)
   pg.locator('#program').select_option('1');assert pg.evaluate('C().result') in ('Apta','Inapta')
   pg.locator('#school').select_option('1');assert 'Não comprovado' in pg.locator('#surface').inner_text();pg.locator('#school').select_option('0')
   # Realistic insertion of multiple items, total and isolation.
   mode('tecnica')
   click('new');pg.locator('#newRef').fill('TST99');pg.locator('#newVendor').fill('Fornecedor simulado')
   pg.locator('.newName').first.fill('Material A');pg.locator('.newQty').first.fill('3');pg.locator('.newPrice').first.fill('4,05');click('addItem')
   pg.locator('.newName').last.fill('Material B');pg.locator('.newQty').last.fill('1');pg.locator('.newPrice').last.fill('13,32');assert '25,47' in pg.locator('#newTotal').inner_text();click('saveNew')
   assert pg.evaluate('doc().amount')==2547
   assert pg.evaluate('doc().items.length')==2
   mode('memoria');click('cut:anterior');assert 'versão anterior' in pg.locator('#surface').inner_text().lower() or pg.evaluate("C().historyCut==='anterior'")
   mode('pendencias');click('draft');assert 'Nenhuma comunicação será enviada.' in pg.locator('#modal').inner_text();click('close')
   safe_width();assert not errs,errs
   results.append({'file':file.name,'width':w,'passed':True,'errors':errs})
   print(file.name,w,'PASS',flush=True);pg.close()
 b.close()
Path('test-results.json').write_text(json.dumps(results,indent=2))
