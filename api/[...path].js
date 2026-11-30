const { Pool } = require('pg');

// A conexão fica somente no servidor da Vercel. Nunca coloque DATABASE_URL no frontend.
let pool;
function getPool() {
  if (!process.env.DATABASE_URL) throw new Error('A variável DATABASE_URL não foi configurada na Vercel.');
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false },
      max: 3,
      idleTimeoutMillis: 10000,
      connectionTimeoutMillis: 10000
    });
  }
  return pool;
}

const allowedOrigins = new Set([
  'https://gstvo-grcia10.github.io',
  'http://localhost:5500',
  'http://127.0.0.1:5500'
]);

function send(res, status, data) {
  return res.status(status).json(data);
}

function getPath(req) {
  const pathname = new URL(req.url, 'https://taskflow.invalid').pathname;
  return pathname.replace(/^\/api\/?/, '').replace(/^\/+|\/+$/g, '');
}

function validTask(body) {
  const allowedPriorities = ['Baixa', 'Média', 'Alta'];
  const allowedStatuses = ['Pendente', 'Em andamento', 'Concluída'];
  if (!body || typeof body.titulo !== 'string' || !body.titulo.trim()) return 'O título é obrigatório.';
  if (body.titulo.trim().length > 120) return 'O título deve ter no máximo 120 caracteres.';
  if (!allowedPriorities.includes(body.prioridade || 'Média')) return 'Prioridade inválida.';
  if (!allowedStatuses.includes(body.situacao || 'Pendente')) return 'Situação inválida.';
  if (!Number.isInteger(Number(body.id_usuario)) || Number(body.id_usuario) < 1) return 'Selecione um responsável válido.';
  if (!Number.isInteger(Number(body.id_categoria)) || Number(body.id_categoria) < 1) return 'Selecione uma categoria válida.';
  if (body.data_entrega && !/^\d{4}-\d{2}-\d{2}$/.test(body.data_entrega)) return 'Data de entrega inválida.';
  return null;
}

module.exports = async function handler(req, res) {
  const origin = req.headers.origin;
  if (origin && allowedOrigins.has(origin)) res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(204).end();

  const path = getPath(req);
  const parts = path.split('/').filter(Boolean);
  const resource = parts[0] || '';
  const id = parts[1];

  try {
    const db = getPool();

    if (req.method === 'GET' && resource === 'status') {
      await db.query('SELECT 1');
      return send(res, 200, { status: 'ok', banco: 'conectado', sistema: 'TaskFlow' });
    }

    if (req.method === 'GET' && resource === 'usuarios' && !id) {
      const result = await db.query('SELECT id_usuario, nome, email FROM public.usuarios ORDER BY nome');
      return send(res, 200, result.rows);
    }

    if (req.method === 'GET' && resource === 'categorias' && !id) {
      const result = await db.query('SELECT id_categoria, nome, descricao FROM public.categorias ORDER BY nome');
      return send(res, 200, result.rows);
    }

    if (req.method === 'GET' && resource === 'tarefas' && !id) {
      const result = await db.query(`
        SELECT t.id_tarefa, t.titulo, t.descricao, t.data_entrega,
               t.prioridade, t.situacao, t.id_usuario, t.id_categoria,
               u.nome AS responsavel, c.nome AS categoria
        FROM public.tarefas t
        INNER JOIN public.usuarios u ON u.id_usuario = t.id_usuario
        INNER JOIN public.categorias c ON c.id_categoria = t.id_categoria
        ORDER BY t.data_entrega ASC NULLS LAST, t.id_tarefa DESC
      `);
      return send(res, 200, result.rows);
    }

    if (resource === 'tarefas' && (req.method === 'POST' || req.method === 'PUT')) {
      const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
      const validationError = validTask(body);
      if (validationError) return send(res, 400, { erro: validationError });

      const values = [
        body.titulo.trim(), body.descricao ? String(body.descricao).trim() : null,
        body.data_entrega || null, body.prioridade || 'Média', body.situacao || 'Pendente',
        Number(body.id_usuario), Number(body.id_categoria)
      ];

      if (req.method === 'POST' && !id) {
        const result = await db.query(`
          INSERT INTO public.tarefas (titulo, descricao, data_entrega, prioridade, situacao, id_usuario, id_categoria)
          VALUES ($1,$2,$3,$4,$5,$6,$7)
          RETURNING id_tarefa, titulo, descricao, data_entrega, prioridade, situacao, id_usuario, id_categoria
        `, values);
        return send(res, 201, result.rows[0]);
      }

      if (req.method === 'PUT' && id && /^\d+$/.test(id)) {
        const result = await db.query(`
          UPDATE public.tarefas
          SET titulo=$1, descricao=$2, data_entrega=$3, prioridade=$4, situacao=$5,
              id_usuario=$6, id_categoria=$7
          WHERE id_tarefa=$8
          RETURNING id_tarefa, titulo, descricao, data_entrega, prioridade, situacao, id_usuario, id_categoria
        `, [...values, Number(id)]);
        if (!result.rowCount) return send(res, 404, { erro: 'Tarefa não encontrada.' });
        return send(res, 200, result.rows[0]);
      }
    }

    if (req.method === 'DELETE' && resource === 'tarefas' && id && /^\d+$/.test(id)) {
      const result = await db.query('DELETE FROM public.tarefas WHERE id_tarefa=$1 RETURNING id_tarefa', [Number(id)]);
      if (!result.rowCount) return send(res, 404, { erro: 'Tarefa não encontrada.' });
      return send(res, 200, { mensagem: 'Tarefa excluída.', id_tarefa: result.rows[0].id_tarefa });
    }

    return send(res, 404, { erro: 'Rota não encontrada.' });
  } catch (error) {
    console.error('TaskFlow API:', error);
    const message = error.code === '23503'
      ? 'Responsável ou categoria não encontrado.'
      : error.code === '23514'
        ? 'Os valores informados não são permitidos.'
        : 'Erro interno ao acessar o banco de dados.';
    return send(res, 500, { erro: message });
  }
};
