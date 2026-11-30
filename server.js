require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');
const app = express();
app.use(cors());
app.use(express.json({ limit: '100kb' }));

const db = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'taskflow',
  port: Number(process.env.DB_PORT || 3306),
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});
const validStatuses = ['Pendente', 'Em andamento', 'Concluída'];
const validPriorities = ['Baixa', 'Média', 'Alta'];
const asyncRoute = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

app.get('/api/status', asyncRoute(async (_req, res) => {
  await db.query('SELECT 1');
  res.json({ conectado: true, sistema: 'TaskFlow' });
}));
app.get('/api/usuarios', asyncRoute(async (_req, res) => {
  const [rows] = await db.query('SELECT id_usuario, nome, email FROM usuarios ORDER BY nome');
  res.json(rows);
}));
app.get('/api/categorias', asyncRoute(async (_req, res) => {
  const [rows] = await db.query('SELECT id_categoria, nome, descricao FROM categorias ORDER BY nome');
  res.json(rows);
}));
app.get('/api/tarefas', asyncRoute(async (_req, res) => {
  const [rows] = await db.query(`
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
function validateTask(body, creating = false) {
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
  const error = validateTask(req.body, true);
  if (error) return res.status(400).json({ erro: error });
  const b = req.body;
  const [result] = await db.execute(
    `INSERT INTO tarefas (titulo, descricao, data_entrega, prioridade, situacao, id_usuario, id_categoria)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [b.titulo.trim(), b.descricao || '', b.data_entrega || null, b.prioridade || 'Média', b.situacao || 'Pendente', Number(b.id_usuario), Number(b.id_categoria)]
  );
  res.status(201).json({ id_tarefa: result.insertId, mensagem: 'Tarefa criada.' });
}));
app.put('/api/tarefas/:id', asyncRoute(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ erro: 'Identificador inválido.' });
  const error = validateTask(req.body);
  if (error) return res.status(400).json({ erro: error });
  const b = req.body;
  const [result] = await db.execute(
    `UPDATE tarefas SET titulo=?, descricao=?, data_entrega=?, prioridade=?, situacao=?, id_usuario=?, id_categoria=? WHERE id_tarefa=?`,
    [b.titulo.trim(), b.descricao || '', b.data_entrega || null, b.prioridade || 'Média', b.situacao || 'Pendente', Number(b.id_usuario), Number(b.id_categoria), id]
  );
  if (!result.affectedRows) {
    const [found] = await db.execute('SELECT id_tarefa FROM tarefas WHERE id_tarefa=?', [id]);
    if (!found.length) return res.status(404).json({ erro: 'Tarefa não encontrada.' });
  }
  res.json({ mensagem: 'Tarefa atualizada.' });
}));
app.delete('/api/tarefas/:id', asyncRoute(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ erro: 'Identificador inválido.' });
  const [result] = await db.execute('DELETE FROM tarefas WHERE id_tarefa=?', [id]);
  if (!result.affectedRows) return res.status(404).json({ erro: 'Tarefa não encontrada.' });
  res.json({ mensagem: 'Tarefa excluída.' });
}));
app.use((err, _req, res, _next) => {
  console.error(err);
  if (err.code === 'ER_NO_REFERENCED_ROW_2') return res.status(400).json({ erro: 'Responsável ou categoria não encontrado(a).' });
  res.status(500).json({ erro: 'Erro interno. Verifique a API e a conexão com o banco de dados.' });
});
const port = Number(process.env.PORT || 3000);
app.listen(port, () => console.log(`TaskFlow API executando na porta ${port}`));
