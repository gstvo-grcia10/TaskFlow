# TaskFlow — Sistema de Gerenciamento de Tarefas

Projeto acadêmico de Desenvolvimento de Sistemas. Esta versão usa **GitHub Pages + Vercel + Supabase PostgreSQL**.

## Arquitetura

- **GitHub Pages:** publica a interface estática (`index.html`).
- **Vercel:** executa a API Node.js + Express em funções serverless (`api/[...path].js`).
- **Supabase:** hospeda o banco de dados PostgreSQL.

## 1. Configurar o banco no Supabase

1. Crie um projeto no [Supabase](https://supabase.com/).
2. Abra **SQL Editor → New query**.
3. Copie todo o conteúdo de `database/taskflow.sql`, cole no editor e clique em **Run**.
4. Abra **Connect** no projeto e copie a URI PostgreSQL do **Session Pooler** (indicada para aplicações Node/serverless). Guarde-a em local seguro; não a envie no chat nem a publique no GitHub.

## 2. Publicar a API na Vercel

1. Entre na [Vercel](https://vercel.com/) com GitHub.
2. Clique em **Add New → Project** e importe o repositório `gstvo-grcia10/TaskFlow`.
3. Deixe o **Root Directory** como `./` (raiz) e faça o deploy.
4. No projeto Vercel, abra **Settings → Environment Variables** e adicione:
   - `DATABASE_URL` = URI PostgreSQL do Session Pooler do Supabase.
   - `CORS_ORIGIN` = `https://gstvo-grcia10.github.io`
5. Salve as variáveis e faça um novo deploy (**Deployments → ... → Redeploy**).
6. Teste no navegador: `https://SEU-PROJETO.vercel.app/api/status`. A resposta esperada contém `"conectado":true`.

Não crie `DATABASE_URL` no GitHub. Ela deve ficar somente nas variáveis de ambiente da Vercel.

## 3. Ligar o GitHub Pages à API

1. Abra `index.html` no repositório do GitHub e clique no lápis (**Edit**).
2. Procure por `https://SEU-PROJETO.vercel.app`.
3. Substitua apenas esse texto pela URL real da Vercel, sem `/api` no final. Exemplo: `https://taskflow-api.vercel.app`.
4. Clique em **Commit changes**.
5. Aguarde o GitHub Pages atualizar e abra `https://gstvo-grcia10.github.io/TaskFlow/`.

## Rotas da API

- `GET /api/status`
- `GET /api/usuarios`
- `GET /api/categorias`
- `GET /api/tarefas`
- `POST /api/tarefas`
- `PUT /api/tarefas/:id`
- `DELETE /api/tarefas/:id`

## Executar localmente (opcional)

1. Instale Node.js LTS.
2. Na pasta do projeto, execute `npm install`.
3. Copie `backend/.env.example` para `backend/.env` e preencha `DATABASE_URL` com a URI do Supabase.
4. Execute `npm start` e abra `http://localhost:3000` (para testar a interface local, abra o `index.html` por um servidor local apontando para a API).

## Segurança

- Nunca envie senha, `DATABASE_URL` ou outras credenciais em mensagens, prints ou commits.
- Não coloque a senha do banco no `index.html`.
- A API é o único componente que acessa o banco; a interface acessa somente a API.
- O CORS está limitado ao endereço GitHub Pages configurado em `CORS_ORIGIN`.

A implantação e a conexão precisam ser validadas depois de inserir as variáveis e executar o deploy; os arquivos preparados, por si só, não significam que os serviços já estejam publicados.
