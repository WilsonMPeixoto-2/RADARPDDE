# Diagnóstico controlado de Node 24 e 26 (14/12/2026, horário do Rio)

Pedido do proprietário: alinhar configuração administrativa da Vercel; comparar runtimes com código/dependências/carga idênticos; registrar versões efetivas no build; corrigir aviso npm cache-dir; investigar I/O.

Base em produção: 27d589cf1e45cd23fdb55e739cf550558fe70122, PR #622. O Node 26.15.0 continua a única versão operacional; Node 24.24.0 é executado apenas no diagnóstico descartável e sem acesso institucional. Não há publicação ou alteração de dados nesta branch.

## Mudanças e validação

- Os comandos de instalação e build da Vercel registram separadamente `node --version` e `npm --version` nos logs do deployment. Não imprimem o ambiente completo. `npm ci` instala a árvore do lockfile. A cadeia de sintaxe, testes unitários e artefatos continua intacta.
- Removem exclusivamente `npm_config_cache_dir` e `NPM_CONFIG_CACHE_DIR` dos processos do comando, sem ocultar logs, desligar cache, alterar `npm_config_cache` ou relaxar verificações. O aviso foi observado nos logs de #622; não existe .npmrc versionado. Relatos da comunidade Vercel indicam injeção dessa variável no ambiente de build: https://community.vercel.com/t/npm-warn-unknown-env-config-cache-dir-caused-by-vercel-build-environment/51678. A eliminação do aviso no processo externo da Vercel depende de um build hospedado; não se afirma correção completa antes desse log.
- Contraprova executada em 15/12: shell POSIX com executáveis sintéticos reproduziu falha sem a limpeza; os novos comandos removeram apenas as duas variáveis obsoletas, preservaram o cache válido, imprimiram as versões de fixture e mantiveram a ordem e a propagação de falhas do gate. Não é uma execução do npm real na Vercel. A regressão agora está no teste versionado. Os comandos foram reduzidos para respeitar 256 caracteres (build: 254).
- A API conectada de edição da Vercel ainda só admite nodeVersion até 24.x. A configuração administrativa lida é 24.x; o build efetivo já está em 26.x por engines.node. Alinhar pela opção administrativa 26.x quando disponível; não alterar por API incompatível.

## Comparação

Workflow node-runtime-comparison.yml: mesmo runner Ubuntu 26.04, checkout e hash do lockfile comuns, uma única instalação npm 12.2.3 com SHA-512 verificado. Dois executáveis fixos; nenhum afrouxamento de devEngines ou troca de dependências. Node 24 executa diretamente os mesmos arquivos JS (não é uma instalação operacional suportada). Executa a mesma suíte unitária uma vez por versão e três repetições intercaladas de cada carga: build local Preview sem Supabase, hash SHA-256 de 128 MiB lidos com Buffer ou stream e transferência HTTP local pelo servidor real do RADAR (8 respostas de 16 MiB, concorrência 4). Registra tempos, CPU, RSS máximo do subprocesso e hashes; compara todos os arquivos da saída build. A geração dos arquivos temporários e o cliente HTTP no mesmo processo afetam o RSS. É um diagnóstico controlado, não benchmark de rede externa/SharePoint nem prova de aceleração da interface. Relatório JSON e logs ficam no artefato da CI. Não há limites de tempo arbitrários para aprovar regressão de desempenho; falhas de execução e divergência de conteúdo reprovam.

## Pontos concretos de I/O a investigar

- `scripts/serve-radar.mjs`: abre, valida e lê o arquivo inteiro com FileHandle.readFile antes de enviar cabeçalhos; isso preserva a semântica de falhas antes de HTTP 200, mas amplia memória com concorrência e arquivos grandes. Medir antes de adotar pipeline/stream; se mudar, validar abortos, fechamento, erros após cabeçalhos e identidade do descritor, sem abrir o caminho novamente. É servidor local/testes; produção é estática na Vercel.
- `scripts/generate-excel-sme-assets-manifest.mjs`: SHA-256 atualmente usa readFile; hash por stream é candidato para arquivos grandes, mantendo byteLength e digest idênticos e protegendo contra arquivo alterado durante leitura.
- `scripts/verify-excel-sme-production-assets.mjs` e `scripts/verify-excel-sme-template.mjs`: download usa arrayBuffer e a leitura do diretório ZIP exige acesso aleatório. Não substituir por fluxo simples sem equivalência OOXML. Testar tamanho máximo, cancelamento e respostas truncadas; separar hash de validação ZIP e preservar a certificação.
- O Intelligence conserva Python/DuckDB/PyMuPDF/openpyxl para análise especializada. Avaliar transferências com concorrência limitada, cancelamento, reaproveitamento por identidade/hash e versão, escrita temporária atômica e conferência de bytes/hash antes de reutilizar. Não usar documentos institucionais neste diagnóstico nem mudar conclusões de auditoria.
- Resultados da primeira execução registrados abaixo; as alterações subsequentes de comando/teste não mudam a carga de build/I/O, mas uma nova execução deve identificar o novo SHA.

## Resultado verificado em 15/12/2026 (primeira execução)

GitHub Actions [49461154015](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/49461154015), job 152258259651, commit `697eeebf7104cf698f9f3cb7f147b9de1d8e160b`. Artefato [node-runtime-comparison](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/49461154015/artifacts/16842826151). Execução concluída com sucesso, 26 amostras (duas unitárias e 24 medições), zero falhas; Node 24.24.0 e 26.15.0 confirmados nos logs; instalação única npm 12.2.3. SHA-256 do lockfile `4a3b515ee42f1febf69070e9b8a9590c1cdadc4ac7eea1d4765d1ee2b192d631`. Seis builds de Preview com exatamente 181 arquivos e o mesmo digest da lista de caminhos/hashes: `92b646b0a4d8747490f44ad9834f77460f7426cfa09bfecc7e83b4f06eabc85f`. Hash do conteúdo sintético confirmado nas medições: `55c7e25571a69216de25162f191bb2847201a09ee7efe46b5bada034acc695d5`.

| Carga | Node 24 (tempo) | Node 26 (tempo) | Variação 26/24 | RSS 24 (KiB) | RSS 26 (KiB) | CPU 24/26 (s; user+system) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Testes unitários (1 execução) | 20,92 s | 19,18 s | -8,3% | 186032 | 187136 | 35,90 / 33,04 |
| Geração de build local (mediana) | 0,61 s | 0,48 s | -21,3% | 95756 | 92848 | 0,31 / 0,20 |
| Leitura/hash Buffer (mediana da região medida) | 155,20 ms | 149,71 ms | -3,5% | 138116 | 160348 | 0,22 / 0,20 |
| Leitura/hash stream (mediana da região medida) | 119,94 ms | 115,18 ms | -4,0% | 92580 | 82528 | 0,21 / 0,20 |
| Transferência HTTP local (mediana da região medida) | 387,88 ms | 409,75 ms | +5,6% | 308084 | 306108 | 0,72 / 0,74 |

No Node 26, comparar stream com Buffer dentro do mesmo diagnóstico: -23,1% no tempo medido e -48,5% no RSS máximo do subprocesso. Não confundir essa diferença de estratégia de leitura com ganho causado exclusivamente pela migração. RSS inclui o processo completo e, para HTTP, o cliente e servidor no mesmo processo. Três repetições não sustentam inferência estatística ampla; tempos de build não incluem instalação nem todos os testes da Vercel; não houve medição de SharePoint, banco institucional, UX em produção ou performance do runtime Python. Não recomendar streaming indiscriminado para o template Excel pequeno (208117 bytes); priorizar aquisição/hash de documentos grandes e benchmark com cliente HTTP separado e backpressure antes de mudar o servidor.

A validação principal [49461170746](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/49461170746) e a saúde das dependências [49461170958](https://github.com/WilsonMPeixoto-2/RADARPDDE/actions/runs/49461170958) passaram nessa primeira rodada; npm audit sem vulnerabilidades nos logs. Outros fluxos tinham execuções em andamento na consulta. A configuração administrativa da Vercel foi relida em 15/12 e permaneceu 24.x; produção READY no SHA `27d589cf1e45cd23fdb55e739cf550558fe70122`. Sem merge ou novo deploy nesta verificação. A documentação oficial da Vercel confirma Node 26 geralmente disponível e a precedência de engines.node: https://vercel.com/changelog/node-js-26-lts-is-now-generally-available-on-vercel.
