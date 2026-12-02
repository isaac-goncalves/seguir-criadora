import path from 'path';
import express, { Request, Response, NextFunction } from 'express';
import { db } from './db';

const findCreator = db.prepare('SELECT id, name FROM creators WHERE id = ?');
const findFollow = db.prepare('SELECT 1 FROM follows WHERE creator_id = ? AND user_id = ?');
const insertFollow = db.prepare(
  'INSERT OR IGNORE INTO follows (creator_id, user_id, created_at) VALUES (?, ?, ?)'
);
const deleteFollow = db.prepare('DELETE FROM follows WHERE creator_id = ? AND user_id = ?');
const countFollows = db.prepare('SELECT COUNT(*) AS count FROM follows WHERE creator_id = ?');

export const USER_ID_MAX_LENGTH = 200;

function isValidUserId(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== '' && value.length <= USER_ID_MAX_LENGTH;
}

export const app = express();

app.use(express.json());

// public/ fica na raiz do projeto, tanto rodando de src/ (tsx) quanto de dist/ (node)
app.use(express.static(path.join(__dirname, '..', 'public')));

function requireCreator(req: Request, res: Response, next: NextFunction) {
  if (!findCreator.get(req.params.creatorId)) {
    res.status(404).json({ error: 'Criadora não encontrada' });
    return;
  }
  next();
}

app.get('/creators/:creatorId', (req, res) => {
  const creator = findCreator.get(req.params.creatorId) as { id: string; name: string } | undefined;
  if (!creator) {
    res.status(404).json({ error: 'Criadora não encontrada' });
    return;
  }

  // userId é opcional aqui; sem ele, following é false
  const userId = req.query.userId;
  if (userId !== undefined && !isValidUserId(userId)) {
    res.status(400).json({ error: `userId deve ser uma string não vazia de até ${USER_ID_MAX_LENGTH} caracteres` });
    return;
  }
  const following = userId !== undefined && findFollow.get(creator.id, userId) !== undefined;
  res.json({ id: creator.id, name: creator.name, following });
});

app.post('/creators/:creatorId/followers', requireCreator, (req, res) => {
  const userId = req.body?.userId;
  if (!isValidUserId(userId)) {
    res.status(400).json({ error: `userId é obrigatório e deve ser uma string não vazia de até ${USER_ID_MAX_LENGTH} caracteres` });
    return;
  }

  const result = insertFollow.run(req.params.creatorId, userId, new Date().toISOString());
  const created = result.changes === 1;
  res.status(created ? 201 : 200).json({
    creatorId: req.params.creatorId,
    userId,
    following: true,
  });
});

app.delete('/creators/:creatorId/followers/:userId', requireCreator, (req, res) => {
  deleteFollow.run(req.params.creatorId, req.params.userId);
  res.status(204).end();
});

app.get('/creators/:creatorId/followers/count', requireCreator, (req, res) => {
  const { count } = countFollows.get(req.params.creatorId) as { count: number };
  res.json({ creatorId: req.params.creatorId, count });
});

app.use((_req, res) => {
  res.status(404).json({ error: 'Rota não encontrada' });
});

app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  if (err?.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'JSON inválido' });
    return;
  }
  // demais erros do body-parser (ex.: 413 body grande demais) trazem o status certo
  const status = err?.status ?? err?.statusCode;
  if (typeof status === 'number' && status >= 400 && status < 500) {
    res.status(status).json({ error: err.expose ? err.message : 'Requisição inválida' });
    return;
  }
  console.error(err);
  res.status(500).json({ error: 'Erro interno' });
});
