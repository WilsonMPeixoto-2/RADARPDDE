"""Prepara uma gravação privada de continuidade após conferir a publicação. Não a executa."""
import argparse
from consulta import read_map, sql_file, valid, links_sql


def prepare(commit, blob, index):
    valid(commit, r'[a-f0-9]{40}')
    valid(blob, r'[a-f0-9]{40}')
    prefix, _ = sql_file('controle').split('-- RESULTADO DE LEITURA')
    links = links_sql(index).rstrip(';')
    return f"""-- Gravação administrativa separada, somente após autorização e leitura de main.
-- A ausência de retorno significa que nenhum marco foi gravado. Verificar antes de repetir.
{prefix}, ligacoes as ({links}),
marco as (
  insert into radar_private.pdde_evidence_runs
    (run_id,kind,observed_on,scope_start,scope_end,title,fingerprint_sha256,source_refs)
  select '{index["marco"]}','radar_pendencias',(statement_timestamp() at time zone 'America/Sao_Paulo')::date,
    (select min(to_date(competence_origin||'-01','YYYY-MM-DD')) from public.pendencies),
    (select (max(to_date(competence_origin||'-01','YYYY-MM-DD'))+interval '1 month - 1 day')::date from public.pendencies),
    'Continuidade do RADAR • Versões de registros e posição das pendências',m.revisao,
    jsonb_build_array(jsonb_build_object('role','marco_continuidade_v1',
      'git','{index["referencia"]}','commit','{commit}','blob','{blob}',
      'repositorio','WilsonMPeixoto-2/RADARPDDE','indice','docs/radar-intelligence/rodadas.json',
      'versoes',m.itens,'totais',m.totais,'escopo','Cadastro autorizado. Retrato do banco no instante da consulta. Não certifica os originais no Drive.',
      'anterior',(select run_id from ultimo)))
  from medicao m
  where m.revisao='{index["revisao"]}' and not exists(select from ligacoes where controle<>'mapeada')
    and not exists(select from radar_private.pdde_evidence_runs where run_id='{index["marco"]}')
  on conflict(run_id) do nothing returning run_id
), posicao as (
  insert into radar_private.pdde_pendency_snapshots
    (run_id,pendency_id,school_code,competence_origin,program_id,document_key,status,next_actor,reason,source_version,source_updated_at)
  select m.run_id,p.id,s.designation,p.competence_origin,p.program_id,p.document_key,p.status,p.next_actor,p.reason,p.row_version,p.updated_at
  from marco m cross join public.pendencies p left join public.schools s on s.id=p.school_id
  returning run_id
)
select run_id,count(*) ocorrencias from posicao group by run_id;"""


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--commit-main', required=True)
    parser.add_argument('--blob-guia', required=True)
    a = parser.parse_args()
    print(prepare(a.commit_main, a.blob_guia, read_map()))
