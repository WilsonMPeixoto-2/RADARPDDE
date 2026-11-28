# SharePoint e leitura dos originais

## Confirme a fonte

Verifique a conta Rioeduca e a abertura efetiva do acervo PDDE 2026 da CRE. O conector chegou a indicar uma conta pessoal sem os originais. A sessão institucional do navegador abriu a pasta correta. Se a busca falhar, abra PDDE 2026 e role a lista até o código completo da escola. A listagem carrega linhas à medida que avança. Confira a área compartilhada e a interna, que podem usar nomes de pastas diferentes.

## Quando a prévia ou o download em lote falhar

1. Localize o arquivo na listagem e use o endereço do documento nessa pasta. Mantenha a sessão institucional. A abertura direta de PDFs no visualizador nativo do navegador funcionou quando a prévia do SharePoint ficou em branco.
2. Aguarde o visualizador aparecer. Inicie a espera pelo evento de download e use o botão de baixar do próprio PDF. No teste, acionar o botão antes de o PDF carregar não retornou arquivo. Abrir os PDFs em abas e baixar depois de carregados recuperou extratos e comprovantes. A captura nativa da aba exibiu o PDF quando a captura de página falhou.
3. Guarde o caminho efetivamente retornado no download. Confirme que ele está disponível no ambiente de análise e que o arquivo abre. Para planilhas, o endereço do original também permitiu baixar os arquivos selecionados pela lista da escola. Confira o formato pelo conteúdo.
4. Se ainda houver impedimento, registre a diferença entre pasta localizada, arquivo listado, arquivo aberto e página inspecionada. Reaproveite evidência histórica com sua data e origem.

## Verifique o conteúdo

- PDF digital. Use `pdftotext` ou PyMuPDF para localizar datas, valores e referências. Em digitalizações, renderize e use OCR como apoio. Visualize as páginas pertinentes em tamanho legível. Carimbos, atestos, quitações e datas manuscritas podem ter sido omitidos ou mal lidos no texto.
- Assinaturas. Registre presença visual e assinatura eletrônica separadamente. Use `pdfsig` quando aplicável para verificar a assinatura criptográfica, registrando a validação da integridade e da cadeia conforme o resultado.
- Excel. Leia com `openpyxl` em modo normal para ver fórmulas e com `data_only=True` para ver os valores armazenados. Confira abas, células mescladas, figuras e assinaturas. Verifique cálculos com as quantidades e preços de fato apresentados. Mantenha o original e indique célula, linha e aba na ficha.

Anote na ficha o nome do arquivo, pasta, versão ou data relevante, página ou célula e momento da consulta. Evite registrar links com compartilhamento restrito ou acesso embutido no GitHub público.

## Estado da evidência e autorização

Distinguir pasta localizada, arquivo listado, download íntegro, conteúdo inspecionado e conciliado. O conector institucional direto pode funcionar sem navegador; conferir acesso real antes de repetir tentativas. Uma conta pode ler originais sem poder criar pastas. Erro 403 não é ausência documental escolar; não contornar a permissão. Antes de criar, carregar, editar, mover, excluir, renomear ou compartilhar arquivos/pastas em ambientes de trabalho compartilhados (SharePoint/OneDrive e outros), alterar permissões ou comunicar terceiros, apresentar finalidade, destino, conteúdo e público com acesso e obter autorização expressa do proprietário. A autorização de leitura e de registro técnico no RADAR não abrange essas ações. Sem confirmação, conservar material na conversa/Biblioteca.
