-- Uma leitura de trabalho gera somente metadados de conferência. O fluxo de gravação
-- do RADAR continua sendo a única autoridade sobre as ocorrências e seus eventos.
create table radar_private.pdde_consulta_recibos (
  id uuid primary key default gen_random_uuid(),
  emitido_em timestamptz not null default statement_timestamp(),
  mes text not null check (mes ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  escolas text[] not null check (cardinality(escolas)>0),
  modalidade text not null check (modalidade in ('ficha','minuta','relatorio','preparar_alteracao')),
  versao_roteiro integer not null,
  revisao text not null check (revisao ~ '^[0-9a-f]{64}$'),
  origem uuid references radar_private.pdde_consulta_recibos(id),
  resultado text not null check (resultado in ('ok','desatualizada','revisao_pendente')),
  check ((modalidade='ficha' and origem is null and resultado='ok')
    or (modalidade<>'ficha' and origem is not null))
);
alter table radar_private.pdde_consulta_recibos enable row level security;
revoke all on table radar_private.pdde_consulta_recibos from public, anon, authenticated, service_role;

-- Uma única instrução, com o mesmo retrato para os dados, a revisão e o recibo.
-- Nenhum texto, e-mail, valor ou documento é copiado para o registro de consultas.
create function radar_private.pdde_consultar(
  p_mes text, p_escolas text[], p_modo text default 'resumo',
  p_comprovante uuid default null, p_revisao text default null
) returns table (
  consultado_em timestamptz, mes text, controle text, revisao text,
  comprovante uuid, emitido_em timestamptz, origem uuid, modo text,
  escola text, unidade text, cobertura jsonb, ocorrencias jsonb, contexto jsonb
)
language sql volatile security invoker
set search_path = pg_catalog
set timezone = 'UTC'
set datestyle = 'ISO, YMD'
as $consulta$
with entrada as (
  select p_mes as mes,p_escolas as escolas,p_modo as modo,p_comprovante as comprovante,
         p_revisao as revisao_esperada
), unidades as materialized (
  select s.id, s.denomination, s.email, s.active, s.row_version, s.updated_at, e.mes
  from public.schools s cross join entrada e
  where e.escolas is null or s.id=any(e.escolas)
), fichas as materialized (
  select v.id, v.school_id, v.program_id, v.analysis, v.bonus_result, v.row_version, v.updated_at
  from public.verifications v join unidades u on (u.id,u.mes)=(v.school_id,v.competence_id)
), ocorrencias as materialized (
  select p.id,p.school_id,p.program_id,p.document_key,p.registered_invoice_id,p.status,
    p.next_actor,p.responsible_area,p.reason,p.notes,p.row_version,p.updated_at,
    f.analysis->>p.document_key as resultado, u.active, u.email,
    p.payload->>'observacao' as texto_ficha,
    p.payload->>'status' as situacao_ficha,
    p.payload->>'competenciaOrigem' as mes_ficha,u.mes,
    p.payload->>'proximoAtor' as ator_ficha
  from public.pendencies p join unidades u on (u.id,u.mes)=(p.school_id,p.competence_origin)
  left join fichas f on (f.school_id,f.program_id)=(p.school_id,p.program_id)
), tentativas as materialized (
  select a.id,a.pendency_id,a.attempt_number,a.result,a.row_version,a.updated_at
  from public.pendency_attempts a join ocorrencias o on o.id=a.pendency_id
), contatos as materialized (
  select c.id,c.pendency_id,c.contact_date,c.contact_type,c.official_charge,c.row_version,c.updated_at
  from public.pendency_contacts c join ocorrencias o on o.id=c.pendency_id
), gerais as materialized (
  -- Contexto da escola em todas as datas. Não atribuir ao mês nem a uma pendência.
  select c.school_id,c.id,c.row_version,c.contact_date,c.contact_type,c.official_charge,c.updated_at
  from public.pendency_contacts c join unidades u on u.id=c.school_id
  where c.pendency_id is null
), despesas as materialized (
  select i.id,i.school_id,i.program_id,i.invoice_number,i.description,i.amount,i.expense_type,
    i.linked_asset_id,i.row_version,i.updated_at
  from public.registered_invoices i join unidades u on (u.id,u.mes)=(i.school_id,i.competence_id)
), bens as materialized (
  select b.id,b.school_id,b.invoice_number,b.description,b.status,b.row_version,b.updated_at
  from public.assets b join unidades u on (u.id,u.mes)=(b.school_id,b.competence_id)
), saidas as materialized (
  select q.id,q.school_id,q.debit_date,q.amount,q.description,q.status,q.registered_invoice_id,q.row_version,q.updated_at
  from public.quality_provisional_movements q join unidades u on (u.id,u.mes)=(q.school_id,q.competence_id)
), memorias as materialized (
  -- Filtrar o período só depois de identificar a revisão mais recente por chave.
  select x.* from (
    select distinct on (m.school_id,m.memory_key)
      m.school_id,m.memory_key,m.revision,m.period_start,m.period_end,m.observed_on,m.recorded_at,u.mes
    from radar_private.pdde_financial_memory m join unidades u on u.id=m.school_id
    order by m.school_id,m.memory_key,m.revision desc
  ) x where x.mes between to_char(x.period_start,'YYYY-MM') and to_char(x.period_end,'YYYY-MM')
), comunicacoes as materialized (
  select d.school_code,d.run_id,d.status,d.sent_at,d.draft_sha256
  from radar_private.pdde_mail_dispatches d join unidades u on u.id=d.school_code
  join radar_private.pdde_evidence_runs r on r.run_id=d.run_id
  where u.mes between to_char(r.scope_start,'YYYY-MM') and to_char(r.scope_end,'YYYY-MM')
), decisoes as materialized (
  -- Revisão de texto documentada. Válida só para a mesma ocorrência, versão e conteúdo.
  select distinct on (d->>'id') d->>'id' id, d->>'escola' escola, d->>'mes' mes,
    d->>'versao' versao, d->>'texto_sha256' original, d->>'fila' fila,
    d->>'pedido' pedido,r.run_id,r.recorded_at
  from radar_private.pdde_evidence_runs r
  cross join lateral jsonb_array_elements(case when r.source_refs->0->>'role'='triagem_comunicacao_v1' then r.source_refs else '[]'::jsonb end) f
  cross join lateral jsonb_array_elements(case when f->>'role'='triagem_comunicacao_v1' then f->'itens' else '[]'::jsonb end) d
  where r.kind='radar_pendencias' and f->>'role'='triagem_comunicacao_v1'
    and d->>'mes'=(select mes from entrada)
  order by d->>'id',r.recorded_at desc,r.run_id desc
), avaliadas as (
  select o.*,d.run_id,d.pedido,d.fila parecer,
    (d.versao=o.row_version::text and d.escola=o.school_id and d.mes=o.mes
     and d.original=encode(sha256(convert_to(o.notes,'UTF8')),'hex')
     and not exists(select from tentativas t where t.pendency_id=o.id and t.updated_at>d.recorded_at)
     and not exists(select from contatos t where t.pendency_id=o.id and t.updated_at>d.recorded_at)
     and not exists(select from gerais g where g.school_id=o.school_id and g.updated_at>d.recorded_at)) valido
  from ocorrencias o left join decisoes d on d.id=o.id
), base as (
  -- Um item por ID. O agrupamento sugere juntar pedidos, nunca descarta os vínculos.
  select o.*,
    case
      when status in ('Resolvida','Cancelada') then 'encerrada'
      when status='Aguardando reanálise' then 'reanalise'
      when status is distinct from 'Aberta' then 'revisar_situacao'
      when next_actor is distinct from 'Escola' or responsible_area is distinct from 'Escola'
        then case when next_actor='Escola' or responsible_area='Escola' then 'revisar_atribuicao' else 'interna' end
      when active is not true or nullif(trim(email),'') is null then 'revisar_cadastro'
      when nullif(trim(notes),'') is null or texto_ficha is distinct from notes
        or situacao_ficha is distinct from status or mes_ficha is distinct from mes
        or (ator_ficha is not null and ator_ficha is distinct from next_actor) then 'revisar_ficha'
      when run_id is not null and valido is not true then 'revisar_decisao_anterior'
      when valido and parecer='interna' then 'interna_documentada'
      when document_key in ('extCC','extINV','declBBAgil') and (resultado like 'Correto%' or resultado='Não se aplica') then 'revisar_analise'
      when valido and parecer='candidata' and nullif(btrim(pedido),'') is not null then 'candidata'
      when run_id is not null then 'revisar_decisao'
      when notes ~* '^(observação|correção|ajuste|controle|acompanhamento) intern[oa]|organização foi regularizada|^a cre deve|^conferência da cre|não cobrar|não cabe pedir'
        then 'revisar_interna'
      when notes ~* '^conferência interna|não (é necessário|precisa) (pedir|solicitar)|não há (providência|necessidade)|registrar (a )?doação de R[$]|(atualizar|lançar) (na linha [0-9]+ )?o rendimento'
        then 'revisar_texto'
      when notes ~* 'ajuste da cre|a cre (corrigiu|retirou)|protocolo de (envio|encaminhamento)|comprovante de encaminhamento' then 'revisar_texto'
      when program_id is null then 'revisar_sem_acao'
      else 'candidata'
    end as destino,
    case
      when document_key='declBBAgil' then 'declaracao_comum'
      when document_key in ('extCC','extINV') and program_id in
        ('CONECTADA','ADOLESCENCIAS','LEITURA','ED_FAMILIA','PROEC','TEMPO_APRENDER')
        then 'qualidade_'||document_key
      else id end as grupo
  from avaliadas o
), triagem as materialized (
  select b.*,case when destino='candidata' and bool_or(destino not in ('candidata','encerrada') or status='Resolvida')
    over(partition by school_id,grupo) then 'revisar_grupo' else destino end as fila
  from base b
), vinculos as materialized (
  select a.id,a.school_id,a.program_id,a.active,a.starts_on,a.ends_on,a.row_version,a.updated_at
  from public.school_programs a join unidades u on a.school_id=u.id
  where (a.starts_on is null or to_char(a.starts_on,'YYYY-MM')<=u.mes)
    and (a.ends_on is null or to_char(a.ends_on,'YYYY-MM')>=u.mes)
), programas as materialized (
  select p.id,p.name,p.active,p.row_version,p.updated_at from public.programs p
  where p.id in (select program_id from vinculos union select program_id from fichas
                 union select program_id from ocorrencias union select program_id from despesas)
), versoes as (
  select 'escola' origem,id,row_version versao,updated_at from unidades
  union all select 'competencia',k.id,k.row_version,k.updated_at from public.competences k join entrada e on e.mes=k.id
  union all select 'programa',id,row_version,updated_at from programas
  union all select 'vinculo',id,row_version,updated_at from vinculos
  union all select 'ficha',id,row_version,updated_at from fichas
  union all select 'pendencia',id,row_version,updated_at from ocorrencias
  union all select 'tentativa',id,row_version,updated_at from tentativas
  union all select 'contato',id,row_version,updated_at from contatos
  union all select 'contato_geral',id,row_version,updated_at from gerais
  union all select 'despesa',id,row_version,updated_at from despesas
  union all select 'bem',id,row_version,updated_at from bens
  union all select 'saida',id::text,row_version,updated_at from saidas
), selo as (
  select encode(sha256(convert_to(jsonb_build_array('consulta-3',e.mes,
    (select jsonb_agg(to_jsonb(m) order by m.school_id,m.memory_key) from memorias m),
    (select jsonb_agg(to_jsonb(d) order by d.school_code,d.run_id) from comunicacoes d),
    (select jsonb_agg(jsonb_build_array(origem,id,versao,extract(epoch from updated_at)) order by origem,id) from versoes),
    (select jsonb_agg(jsonb_build_array(id,notes,status,next_actor,responsible_area,fila,run_id,pedido) order by id) from triagem),
    (select jsonb_agg(jsonb_build_array(id,active,email) order by id) from unidades)
  )::text,'UTF8')),'hex') as revisao,
    (select array_agg(id order by id) from unidades) escopo
  from entrada e
), controle as materialized (
  select e.*,s.revisao,s.escopo,r.modalidade anterior,r.emitido_em instante_anterior,r.origem ficha_anterior,
    case
    when e.mes is null or e.mes !~ '^[0-9]{4}-(0[1-9]|1[0-2])$' or not exists(select from public.competences k where k.id=e.mes) then 'competencia_invalida'
    when e.modo is null or e.modo not in ('resumo','ficha','minuta','relatorio','preparar_alteracao','conferir')
      then 'modo_invalido'
    when s.escopo is null or (e.escolas is not null and
      (array_ndims(e.escolas) is distinct from 1 or cardinality(e.escolas)<>cardinality(s.escopo)))
      then 'verificar_escopo_ou_acesso'
    when e.modo in ('resumo','ficha') and (e.comprovante is not null or e.revisao_esperada is not null)
      then 'parametro_incompativel'
    when e.modo not in ('resumo','ficha') and e.comprovante is null then 'exige_comprovante_da_ficha'
    when e.comprovante is not null and (r.id is null or r.resultado<>'ok'
         or r.escolas is distinct from s.escopo or r.mes<>e.mes
         or (e.modo<>'conferir' and r.modalidade<>'ficha')) then 'comprovante_incompativel'
    when r.versao_roteiro<>3 or r.revisao<>s.revisao or
         (e.revisao_esperada is not null and s.revisao<>e.revisao_esperada) then 'desatualizada'
    when e.modo='minuta' and exists(select from triagem t where t.fila like 'revisar%')
      then 'revisao_pendente'
    else 'ok' end as controle
  from entrada e cross join selo s
  left join radar_private.pdde_consulta_recibos r on r.id=e.comprovante
), recibo as (
  insert into radar_private.pdde_consulta_recibos
    (mes,escolas,modalidade,versao_roteiro,revisao,origem,resultado)
  select c.mes,c.escopo,c.modo,3,c.revisao,c.comprovante,c.controle
  from controle c where c.modo in ('ficha','minuta','relatorio','preparar_alteracao')
    and c.controle in ('ok','desatualizada','revisao_pendente')
  returning id,emitido_em
), itens as (
  select t.school_id,t.id,t.fila,t.grupo,
    jsonb_build_object('id',t.id,'versao',t.row_version,'atualizacao',t.updated_at,
      'acao',t.program_id,'documento',t.document_key,'despesa',t.registered_invoice_id,
      'status',t.status,'proximo',t.next_actor,'area',t.responsible_area,'analise',t.resultado,
      'motivo',t.reason,'texto',case when (select modo from entrada) in ('ficha','relatorio','preparar_alteracao') then t.notes end,
      'pedido',case when (select modo from entrada)='minuta' and t.fila='candidata' then coalesce(t.pedido,t.notes) end,
      'decisao',t.run_id,'triagem',t.fila,'grupo',t.grupo,
      'ultima_tentativa',(select a.result from tentativas a where a.pendency_id=t.id order by a.attempt_number desc limit 1),
      'ultimo_contato',(select max(c.contact_date) from contatos c where c.pendency_id=t.id)) as dados
  from triagem t
)
select statement_timestamp() as consultado_em, c.mes,c.controle,
  case when c.controle='ok' and c.modo<>'resumo' then c.revisao end as revisao,
  case when c.modo='conferir' and c.controle='ok' then c.comprovante else b.id end as comprovante,
  case when c.modo='conferir' and c.controle='ok' then c.instante_anterior else b.emitido_em end as emitido_em,
  case when c.modo='conferir' and c.controle='ok' then c.ficha_anterior else c.comprovante end as origem,
  case when c.modo='conferir' and c.controle='ok' then c.anterior else c.modo end as modo,
  u.id as escola,u.denomination as unidade,
  case when c.controle='ok' then
    (select jsonb_build_object('total',count(*),'abertas',count(*) filter(where status='Aberta'),
      'abertas_escola',count(*) filter(where status='Aberta' and next_actor='Escola' and responsible_area='Escola'),
      'candidatas',count(*) filter(where fila='candidata'),
      'grupos_candidatos',count(distinct grupo) filter(where fila='candidata'),
      'revisar',count(*) filter(where fila like 'revisar%'),
      'internas',count(*) filter(where fila='interna'),
      'internas_documentadas',count(*) filter(where fila='interna_documentada'),
      'reanalise',count(*) filter(where fila='reanalise'),
      'resolvidas',count(*) filter(where status='Resolvida'),'canceladas',count(*) filter(where status='Cancelada'),
      'contatos_sem_vinculo',(select count(*) from gerais g where g.school_id=u.id),
      'fichas',(select count(*) from fichas f where f.school_id=u.id))
     from triagem t where t.school_id=u.id) end as cobertura,
  case when c.modo in ('minuta','ficha','relatorio','preparar_alteracao') and c.controle='ok' then
    coalesce((select jsonb_agg(i.dados order by i.grupo,i.id) from itens i
      where i.school_id=u.id and (c.modo<>'minuta' or i.fila='candidata')),'[]'::jsonb) end as ocorrencias,
  case when c.modo in ('ficha','relatorio','preparar_alteracao') and c.controle='ok' then jsonb_build_object(
    'vinculos',(select jsonb_agg(to_jsonb(v)||jsonb_build_object('nome',p.name,'programa_ativo',p.active)
       order by v.id) from vinculos v join programas p on p.id=v.program_id where v.school_id=u.id),
    'memorias',(select jsonb_agg(to_jsonb(m) order by m.memory_key) from memorias m where m.school_id=u.id),
    'comunicacoes',(select jsonb_agg(to_jsonb(d) order by d.run_id) from comunicacoes d where d.school_code=u.id),
    'contatos_das_ocorrencias',(select jsonb_agg(to_jsonb(k) order by k.contact_date desc,k.id)
       from contatos k join ocorrencias o on o.id=k.pendency_id where o.school_id=u.id),
    'contatos_sem_vinculo',(select coalesce(jsonb_agg(to_jsonb(g) order by g.contact_date desc,g.id),'[]'::jsonb)
       from gerais g where g.school_id=u.id),
    'fichas',(select jsonb_agg(to_jsonb(f) order by f.id) from fichas f where f.school_id=u.id),
    'despesas',(select jsonb_agg(to_jsonb(d) order by d.id) from despesas d where d.school_id=u.id),
    'bens',(select jsonb_agg(to_jsonb(b) order by b.id) from bens b where b.school_id=u.id),
    'saidas_qualidade',(select jsonb_agg(to_jsonb(q) order by q.id) from saidas q where q.school_id=u.id)) end as contexto
from controle c left join recibo b on true left join unidades u on c.controle='ok'
order by u.id;
$consulta$;
revoke all on function radar_private.pdde_consultar(text,text[],text,uuid,text)
  from public, anon, authenticated, service_role;
