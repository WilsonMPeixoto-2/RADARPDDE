# Diagnóstico controlado de Node 24 e 26 (14/12/2026, horário do Rio)

Pedido do proprietário: alinhar configuração administrativa da Vercel; comparar runtimes com código/dependências/carga idênticos; registrar versões efetivas no build; corrigir aviso npm cache-dir; investigar I/O.

Base em produção: 27d589cf1e45cd23fdb55e739cf550558fe70122, PR #622. O Node 26.15.0 continua a única versão operacional; Node 24.24.0 é executado apenas no diagnóstico descartável e sem acesso institucional. Não há publicação ou alteração de dados nesta branch.

## Mudanças e validação

- Os comandos de instalação e build da Vercel registram separadamente `node --version` e `npm --version` nos logs do deployment. Não imprimem o ambiente completo. `npm ci` instala a árvore do lockfile. A cadeia de sintaxe, testes unitários e artefatos continua intacta.
- Removem exclusivamente `npm_config_cache_dir` e `NPM_CONFIG_CACHE_DIR` dos processos do comando, sem ocultar logs, desligar cache, alterar `npm_config_cache` ou relaxar verificações. O aviso foi observado nos logs de #622; não existe .npmrc versionado. Relatos da comunidade Vercel indicam injeção dessa variável no ambiente de build: https://community.vercel.com/t/npm-warn-unknown-env-config-cache-dir-caused-by-vercel-build-environment/51678. A eliminação do aviso no processo externo da Vercel depende de um build hospedado; não se afirma correção completa antes desse log.
- Contraprova local: teste de contrato novo falhou nos dois comandos anteriores e passou nos dois corrigidos (fixture dos comandos, Node 22 do sandbox). Subprocessos sintéticos com os dois nomes da variável e cache válido demonstraram remoção seletiva, registro das versões e ordem dos gates. A suíte real é executada pela CI.
- A API conectada de edição da Vercel ainda só admite nodeVersion até 24.x. A configuração administrativa lida é 24.x; o build efetivo já está em 26.x por engines.node. Alinhar pela opção administrativa 26.x quando disponível; não alterar por API incompatível.

## Comparação

Workflow node-runtime-comparison.yml: mesmo runner Ubuntu 26.04, checkout e hash do lockfile comuns, uma única instalação npm 12.2.3 com SHA-512 verificado. Dois executáveis fixos; nenhum afrouxamento de devEngines ou troca de dependências. Node 24 executa diretamente os mesmos arquivos JS (não é uma instalação operacional suportada). Executa a mesma suíte unitária uma vez por versão e três repetições intercaladas de cada carga: build local Preview sem Supabase, hash SHA-256 de 128 MiB lidos com Buffer ou stream e transferência HTTP local pelo servidor real do RADAR (8 respostas de 16 MiB, concorrência 4). Registra tempos, CPU, RSS máximo do subprocesso e hashes; compara todos os arquivos da saída build. A geração dos arquivos temporários e o cliente HTTP no mesmo processo afetam o RSS. É um diagnóstico controlado, não benchmark de rede externa/SharePoint nem prova de aceleração da interface. Relatório JSON e logs ficam no artefato da CI. Não há limites de tempo arbitrários para aprovar regressão de desempenho; falhas de execução e divergência de conteúdo reprovam.

## Pontos concretos de I/O a investigar

- `scripts/serve-radar.mjs`: abre, valida e lê o arquivo inteiro com FileHandle.readFile antes de enviar cabeçalhos; isso preserva a semântica de falhas antes de HTTP 200, mas amplia memória com concorrência e arquivos grandes. Medir antes de adotar pipeline/stream; se mudar, validar abortos, fechamento, erros após cabeçalhos e identidade do descritor, sem abrir o caminho novamente. É servidor local/testes; produção é estática na Vercel.
- `scripts/generate-excel-sme-assets-manifest.mjs`: SHA-256 atualmente usa readFile; hash por stream é candidato para arquivos grandes, mantendo byteLength e digest idênticos e protegendo contra arquivo alterado durante leitura.
- `scripts/verify-excel-sme-production-assets.mjs` e `scripts/verify-excel-sme-template.mjs`: download usa arrayBuffer e a leitura do diretório ZIP exige acesso aleatório. Não substituir por fluxo simples sem equivalência OOXML. Testar tamanho máximo, cancelamento e respostas truncadas; separar hash de validação ZIP e preservar a certificação.
- O Intelligence conserva Python/DuckDB/PyMuPDF/openpyxl para análise especializada. Avaliar transferências com concorrência limitada, cancelamento, reaproveitamento por identidade/hash e versão, escrita temporária atômica e conferência de bytes/hash antes de reutilizar. Não usar documentos institucionais neste diagnóstico nem mudar conclusões de auditoria.
- Resultado a anexar após CI: versões reais, status da suíte, hashes, medianas de tempo/RSS/CPU e limites. Sem resultados, não alegar ganho.

