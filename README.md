# TaskFlow — Sistema de Gerenciamento de Tarefas

Projeto acadêmico de Desenvolvimento de Sistemas.

## Publicar a interface com GitHub Pages

1. Envie todos os arquivos e pastas deste pacote para a raiz do repositório.
2. Confirme que `index.html` aparece diretamente na página inicial do repositório.
3. Abra **Settings → Pages**.
4. Em **Build and deployment**, selecione **Deploy from a branch**.
5. Selecione a branch `main` e a pasta `/(root)`, depois clique em **Save**.
6. Aguarde o endereço público aparecer na seção Pages.

## Estrutura

- `index.html`: interface do TaskFlow.
- `backend/`: API Node.js, Express e MySQL.
- `database/taskflow.sql`: criação do banco, tabelas, dados de exemplo e cinco consultas SQL.
- `documentos/Relatorio_TaskFlow.docx`: relatório do projeto.

## Atenção sobre a integração

O GitHub Pages hospeda apenas a interface estática. Ele não executa a API Node.js nem hospeda o MySQL. Para o sistema funcionar com dados compartilhados online, será necessário hospedar a API e o banco em serviços próprios e configurar a URL pública da API no início do `index.html`, usando `window.TASKFLOW_API_URL` (sem `/api` no final). A integração ainda precisa ser testada após a hospedagem.

Não publique o arquivo `.env` nem compartilhe senhas ou credenciais.
