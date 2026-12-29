-- Fonte de comparação, em centavos. Corte nulo = versão vigente.
-- Não representa saldos ou a totalidade dos movimentos da conta.
with entrada as (
 select null::timestamptz corte
), revisoes as (
 select distinct on (school_id,memory_key) m.*
 from radar_private.pdde_financial_memory m cross join entrada e
 where (e.corte is null or e.corte<=statement_timestamp())
   and m.recorded_at<=coalesce(e.corte,statement_timestamp())
 order by school_id,memory_key,revision desc
)
select r.school_id escola,r.memory_key,r.revision,r.recorded_at,
 p.key programa,m.key competencia,
 m.value->'banco' banco_centavos,m.value->'depois' lancado_centavos,
 m.value->>'situacao' situacao
from revisoes r
cross join lateral jsonb_each(case when jsonb_typeof(r.snapshot->'programas')='object' then r.snapshot->'programas' else '{}'::jsonb end) p
cross join lateral jsonb_each(case when jsonb_typeof(p.value->'meses')='object' then p.value->'meses' else '{}'::jsonb end) m
order by escola,programa,competencia,memory_key;
