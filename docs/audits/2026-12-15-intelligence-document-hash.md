# Verificação incremental de documentos no Radar Intelligence

Pedido de Wilson de 15/12/2026: obter benefícios reais no projeto/sistema, além da troca de Node. Base operacional: 27d589cf1e45cd23fdb55e739cf550558fe70122. PR #623 mantém a comparação entre runtimes e configurações da Vercel em frente separada. Este trabalho não modifica o site, o Supabase ou as regras documentais.

## Evidência e decisão

O CLI de análise local em `ops/document-intelligence-poc/local-pdf-pilot/run.mjs` verifica novamente o SHA-256 de cada fonte antes de gerar ou reaproveitar análise. A implementação anterior carregava o PDF inteiro com readFileSync exclusivamente para calcular o hash. O segundo benchmark Node 24 x 26 (GitHub Actions [49461646919](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/49461646919), SHA e2349f463d6e2d41d1c6ccac8de2c6776e82c6d0) confirmou que no Node 26 ler e hashear incrementalmente foi 24,4% mais rápido (142,67 x 107,88 ms) e o RSS do processo 49,1% menor (160428 x 81660 KiB) nesse teste sintético. Essa estratégia não é exclusiva do Node 26.

Nesta intervenção a rotina existente usa o helper `scripts/lib/hash-local-file.mjs`, com leitura sequencial assíncrona de até 256 KiB por bloco de um único descritor, sem materializar todo o PDF. SHA-256 e contagem de bytes são exatos. Fstat e stat ao final verificam identidade de dispositivo/inode, tamanho e metadados de modificação; truncamento, troca de caminho ou alteração observável interrompem a execução. Isso reduz o risco de aceitar evidência alterada durante a leitura; não é bloqueio transacional de arquivo nem comprovação de atualidade após a última verificação. O parser, suas regras e a revisão humana permanecem inalterados; a proteção de saída privada e mensagens sanitizadas é preservada.

Testes: contraprova local com helper ausente (falhou como esperado); quatro testes focados passaram no Node 22.16.0 disponível no sandbox, inclusive mutação e troca reais durante o primeiro read. A CI usa Node 26.15.0 para a suíte de regressão e novo teste CLI que exige equivalência de toda a análise, reuso válido e rejeição de bytes alterados sem gerar saída nova. O benchmark hospedado compara o CLI original do SHA fixo e o atual no mesmo Node 26, quatro arquivos sintéticos de 16, 32, 48, 64 MiB, mesmo manifesto, três repetições intercaladas, comparação de toda a análise excluindo apenas metadados de execução, memória máxima RSS e tempo. O resultado fica em relatório sem arquivos/fontes institucionais. Os arquivos de bytes são sintéticos e o manifesto pré-construído; não há medição de OCR, extração PDF, produtividade completa da auditoria, SharePoint, navegador ou latência do banco. A CI concluiu e a evidência está registrada abaixo.

## Aplicabilidade operacional

Esta é a integração a uma rotina real versionada, ainda um piloto local. Não torna o RADAR PDDE (frontend estático) mais rápido automaticamente e não implica que os agentes que trabalham por conectores já executem o CLI. O próximo uso útil é validar o helper em aquisição/reconferência de arquivos de lotes autorizados, mantendo a memória de origem, versão/hash, recorte e regra. Não substituir a extração especializada Python por JavaScript e não evitar inspeção humana de assinatura/atesto. Não baixar arquivos novamente apenas para usar o helper se a fonte já tem evidência verificável suficiente. Não confundir hash igual com validade da conclusão.

Próximas frentes: teste de downloads limitados e retomáveis em área privada (rede controlada, integridade antes de publicar o arquivo), comparação de latência/reutilização por versão em auditorias, e investigação separada dos gargalos do site com medições do navegador e banco. Nenhum merge/deploy institucional autorizado por este registro.

## Evidência confirmada em 15/12/2026

Run [49463122854](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/49463122854), job 152264874604, SHA `f91a4b92e7db2cb12be362f73e0a6396d62c90fc`, artefato [radar-document-hash-evidence](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/49463122854/artifacts/16843921510). Node v26.15.0, mesmo runner, mesmas regras, mesmos 160 MiB de entradas sintéticas. 16 testes focados passaram, zero falhas. Três repetições intercaladas por variante:

| Indicador (mediana) | Anterior | Candidato | Variação |
| --- | ---: | ---: | ---: |
| Tempo interno da conferência e análise | 145,177 ms | 102,620 ms | -29,3% |
| Tempo total do CLI (resolução centesimal) | 0,17 s | 0,12 s | -29,4% |
| RSS máximo do processo | 176092 KiB | 63352 KiB | -64,0% |

Todos os seis resultados de análise (sem metadados de execução) tiveram SHA-256 `285792bdc4d789abc133a0931476d46cafb7ccb1ee25318bb3ec96c7275da75e`. Inclui conferência de arquivos de 16, 32, 48 e 64 MiB, não PDFs reais nem extração Python. Este é ganho da implementação no Node 26, não ganho exclusivo da troca de runtime. A rotina é o CLI local já existente; a utilização por agentes via conectores e o efeito sobre a duração total da auditoria ainda não foram medidos.
