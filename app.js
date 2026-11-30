const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');

const app = express();
const allowedOrigins = (process.env.CORS_ORIGIN || 'https://gstvo-grcia10.github.io').split(',').map(v => v.trim()).filter(Boolean);
app.use(cors({
  origin(origin, callback) {
    // Requests without Origin (health checks/server-to-server) are allowed.
    if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error('Origem não autorizada pelo CORS.'));
  }
}));
app.use(express.json({ limit: '100kb' }));

if (!process.env.DATABASE_URL) {
  console.warn('AVISO: DATABASE_URL não configurada. Defina a conexão do Supabase nas variáveis de ambiente.');
}
const db = new Pool({
  connectionString: process.env.DATABASE_URL,
  // Supabase exige SSL nas conexões externas. Para pooler padrão, sslmode=require.
  ssl: process.env.DATABASE_URL ? { rejectUnauthorized: false } : undefined,
  max: 5,
  idleTimeoutMillis: 10000,
  connectionTimeoutMillis: 10000
});

const validStatuses = ['Pendente', 'Em andamento', 'Concluída'];
const validPriorities = ['Baixa', 'Média', 'Alta'];
const asyncRoute = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

app.get('/api/status', asyncRoute(async (_req, res) => {
  await db.query('SELECT 1');
  res.json({ conectado: true, sistema: 'TaskFlow', banco: 'Supabase PostgreSQL' });
}));
app.get('/api/usuarios', asyncRoute(async (_req, res) => {
  const { rows } = await db.query('SELECT id_usuario, nome, email FROM usuarios ORDER BY nome');
  res.json(rows);
}));
app.get('/api/categorias', asyncRoute(async (_req, res) => {
  const { rows } = await db.query('SELECT id_categoria, nome, descricao FROM categorias ORDER BY nome');
  res.json(rows);
}));
app.get('/api/tarefas', asyncRoute(async (_req, res) => {
  const { rows } = await db.query(`
    SELECT t.id_tarefa, t.titulo, t.descricao, t.data_entrega, t.prioridade, t.situacao,
           t.id_usuario, t.id_categoria, t.criado_em,
           u.nome AS responsavel, c.nome AS categoria
    FROM tarefas t
    INNER JOIN usuarios u ON u.id_usuario = t.id_usuario
    INNER JOIN categorias c ON c.id_categoria = t.id_categoria
    ORDER BY (t.data_entrega IS NULL), t.data_entrega, t.id_tarefa DESC
  `);
  res.json(rows);
}));

function validateTask(body) {
  if (!body || typeof body.titulo !== 'string' || !body.titulo.trim()) return 'Informe o título da tarefa.';
  if (body.titulo.trim().length > 120) return 'O título deve ter até 120 caracteres.';
  if (body.descricao != null && String(body.descricao).length > 2000) return 'A descrição deve ter até 2.000 caracteres.';
  if (body.prioridade && !validPriorities.includes(body.prioridade)) return 'Prioridade inválida.';
  if (body.situacao && !validStatuses.includes(body.situacao)) return 'Situação inválida.';
  if (!Number.isInteger(Number(body.id_usuario)) || Number(body.id_usuario) < 1) return 'Selecione um responsável válido.';
  if (!Number.isInteger(Number(body.id_categoria)) || Number(body.id_categoria) < 1) return 'Selecione uma categoria válida.';
  if (body.data_entrega && !/^\d{4}-\d{2}-\d{2}$/.test(body.data_entrega)) return 'Data de entrega inválida.';
  return null;
}

app.post('/api/tarefas', asyncRoute(async (req, res) => {
  const error = validateTask(req.body);
  if (error) return res.status(400).json({ erro: error });
  const b = req.body;
  const { rows } = await db.query(
    `INSERT INTO tarefas (titulo, descricao, data_entrega, prioridade, situacao, id_usuario, id_categoria)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id_tarefa`,
    [b.titulo.trim(), b.descricao || '', b.data_entrega || null, b.prioridade || 'Média', b.situacao || 'Pendente', Number(b.id_usuario), Number(b.id_categoria)]
  );
  res.status(201).json({ id_tarefa: rows[0].id_tarefa, mensagem: 'Tarefa criada.' });
}));
app.put('/api/tarefas/:id', asyncRoute(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ erro: 'Identificador inválido.' });
  const error = validateTask(req.body);
  if (error) return res.status(400).json({ erro: error });
  const b = req.body;
  const result = await db.query(
    `UPDATE tarefas SET titulo=$1, descricao=$2, data_entrega=$3, prioridade=$4, situacao=$5,
     id_usuario=$6, id_categoria=$7 WHERE id_tarefa=$8`,
    [b.titulo.trim(), b.descricao || '', b.data_entrega || null, b.prioridade || 'Média', b.situacao || 'Pendente', Number(b.id_usuario), Number(b.id_categoria), id]
  );
  if (!result.rowCount) return res.status(404).json({ erro: 'Tarefa não encontrada.' });
  res.json({ mensagem: 'Tarefa atualizada.' });
}));
app.delete('/api/tarefas/:id', asyncRoute(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ erro: 'Identificador inválido.' });
  const result = await db.query('DELETE FROM tarefas WHERE id_tarefa=$1', [id]);
  if (!result.rowCount) return res.status(404).json({ erro: 'Tarefa não encontrada.' });
  res.json({ mensagem: 'Tarefa excluída.' });
}));

app.use((err, _req, res, _next) => {
  console.error(err);
  if (err.code === '23503') return res.status(400).json({ erro: 'Responsável ou categoria não encontrado(a).' });
  if (err.message === 'Origem não autorizada pelo CORS.') return res.status(403).json({ erro: err.message });
  res.status(500).json({ erro: 'Erro interno. Verifique a API e a conexão com o banco de dados.' });
});

module.exports = app;
