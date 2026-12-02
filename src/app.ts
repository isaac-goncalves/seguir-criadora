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

  const userId = req.query.userId;
  const following = typeof userId === 'string' && userId !== ''
    ? findFollow.get(creator.id, userId) !== undefined
    : false;
  res.json({ id: creator.id, name: creator.name, following });
});

app.post('/creators/:creatorId/followers', requireCreator, (req, res) => {
  const userId = req.body?.userId;
  if (typeof userId !== 'string' || userId.trim() === '') {
    res.status(400).json({ error: 'userId é obrigatório e deve ser uma string não vazia' });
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

// JSON inválido no body -> 400
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  if (err?.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'JSON inválido' });
    return;
  }
  console.error(err);
  res.status(500).json({ error: 'Erro interno' });
});
