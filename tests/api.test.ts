import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import type { Express } from 'express';

let app: Express;

// Banco SQLite em memória novo a cada teste: resetModules faz db.ts e app.ts
// serem reavaliados, abrindo uma nova conexão ":memory:".
beforeEach(async () => {
  vi.resetModules();
  process.env.DB_PATH = ':memory:';
  const { db } = await import('../src/db');
  db.prepare('INSERT INTO creators (id, name) VALUES (?, ?)').run('ana', 'Ana Souza');
  ({ app } = await import('../src/app'));
});

const follow = (userId: unknown, creatorId = 'ana') =>
  request(app).post(`/creators/${creatorId}/followers`).send({ userId });
const unfollow = (userId: string, creatorId = 'ana') =>
  request(app).delete(`/creators/${creatorId}/followers/${userId}`);
const count = async (creatorId = 'ana') => {
  const res = await request(app).get(`/creators/${creatorId}/followers/count`);
  expect(res.status).toBe(200);
  expect(res.body.creatorId).toBe(creatorId);
  return res.body.count;
};

describe('seguir / deixar de seguir', () => {
  it('seguir -> 201 e count 1', async () => {
    const res = await follow('u1');
    expect(res.status).toBe(201);
    expect(await count()).toBe(1);
  });

  it('seguir de novo -> 200 e count continua 1', async () => {
    expect((await follow('u1')).status).toBe(201);
    expect((await follow('u1')).status).toBe(200);
    expect(await count()).toBe(1);
  });

  it('deixar de seguir -> 204 e count volta a 0', async () => {
    await follow('u1');
    expect(await count()).toBe(1);
    const res = await unfollow('u1');
    expect(res.status).toBe(204);
    expect(await count()).toBe(0);
  });

  it('deixar de seguir sem seguir -> 204', async () => {
    const res = await unfollow('u1');
    expect(res.status).toBe(204);
    expect(await count()).toBe(0);
  });

  it('count de criadora sem seguidores -> 0', async () => {
    expect(await count()).toBe(0);
  });

  it('espaços em volta do userId não criam um segundo follow', async () => {
    expect((await follow('u1')).status).toBe(201);
    const res = await follow('  u1 ');
    expect(res.status).toBe(200);
    expect(res.body.userId).toBe('u1');
    expect(await count()).toBe(1);
  });

  it('GET e DELETE também ignoram espaços em volta do userId', async () => {
    await follow('u1');
    const get = await request(app).get('/creators/ana?userId=%20u1%20');
    expect(get.body.following).toBe(true);
    expect((await unfollow('%20u1%20')).status).toBe(204);
    expect(await count()).toBe(0);
  });

  it('dois usuários diferentes -> count 2', async () => {
    expect((await follow('u1')).status).toBe(201);
    expect((await follow('u2')).status).toBe(201);
    expect(await count()).toBe(2);
  });
});

describe('GET /creators/:creatorId', () => {
  it('existe -> 200 com id e name', async () => {
    const res = await request(app).get('/creators/ana');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ id: 'ana', name: 'Ana Souza', following: false });
  });

  it('não existe -> 404', async () => {
    const res = await request(app).get('/creators/nao-existe?userId=u1');
    expect(res.status).toBe(404);
    expect(res.body.error).toEqual(expect.any(String));
  });

  it('following false quando o usuário não segue', async () => {
    const res = await request(app).get('/creators/ana?userId=u1');
    expect(res.status).toBe(200);
    expect(res.body.following).toBe(false);
  });

  it('following true quando o usuário segue', async () => {
    await follow('u1');
    const res = await request(app).get('/creators/ana?userId=u1');
    expect(res.status).toBe(200);
    expect(res.body.following).toBe(true);
  });

  it('following volta a false depois de deixar de seguir', async () => {
    await follow('u1');
    await unfollow('u1');
    const res = await request(app).get('/creators/ana?userId=u1');
    expect(res.body.following).toBe(false);
  });

  it('following é por usuário', async () => {
    await follow('u1');
    const res = await request(app).get('/creators/ana?userId=u2');
    expect(res.body.following).toBe(false);
  });
});

describe('GET / serve a página', () => {
  it('responde HTML', async () => {
    const res = await request(app).get('/');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/html/);
    expect(res.text).toContain('followers-count');
  });
});

describe('erros gerais', () => {
  it('rota desconhecida -> 404 em JSON', async () => {
    const res = await request(app).get('/nao-existe');
    expect(res.status).toBe(404);
    expect(res.body.error).toEqual(expect.any(String));
  });

  it('JSON inválido -> 400', async () => {
    const res = await request(app)
      .post('/creators/ana/followers')
      .set('Content-Type', 'application/json')
      .send('{ruim');
    expect(res.status).toBe(400);
    expect(res.body.error).toEqual(expect.any(String));
  });

  it('body grande demais -> 413 (não 500)', async () => {
    const res = await follow('x'.repeat(200 * 1024));
    expect(res.status).toBe(413);
    expect(res.body.error).toEqual(expect.any(String));
  });
});

describe('criadora inexistente -> 404', () => {
  it('POST /followers', async () => {
    const res = await follow('u1', 'nao-existe');
    expect(res.status).toBe(404);
    expect(res.body.error).toEqual(expect.any(String));
  });

  it('DELETE /followers/:userId', async () => {
    const res = await unfollow('u1', 'nao-existe');
    expect(res.status).toBe(404);
    expect(res.body.error).toEqual(expect.any(String));
  });

  it('GET /followers/count', async () => {
    const res = await request(app).get('/creators/nao-existe/followers/count');
    expect(res.status).toBe(404);
    expect(res.body.error).toEqual(expect.any(String));
  });
});

describe('userId inválido -> 400', () => {
  it('userId ausente', async () => {
    const res = await request(app).post('/creators/ana/followers').send({});
    expect(res.status).toBe(400);
    expect(res.body.error).toEqual(expect.any(String));
  });

  it('userId vazio', async () => {
    const res = await follow('');
    expect(res.status).toBe(400);
    expect(res.body.error).toEqual(expect.any(String));
  });

  it('userId número', async () => {
    const res = await follow(123);
    expect(res.status).toBe(400);
    expect(res.body.error).toEqual(expect.any(String));
  });

  it('userId longo demais', async () => {
    const res = await follow('x'.repeat(201));
    expect(res.status).toBe(400);
    expect((await follow('x'.repeat(200))).status).toBe(201);
  });

  it('GET /creators/:id com userId repetido (array) -> 400', async () => {
    const res = await request(app).get('/creators/ana?userId=a&userId=b');
    expect(res.status).toBe(400);
    expect(res.body.error).toEqual(expect.any(String));
  });

  it('DELETE com userId longo demais -> 400', async () => {
    const res = await unfollow('x'.repeat(201));
    expect(res.status).toBe(400);
    expect(res.body.error).toEqual(expect.any(String));
  });

  it('DELETE com userId só de espaços -> 400', async () => {
    const res = await unfollow('%20%20');
    expect(res.status).toBe(400);
    expect(res.body.error).toEqual(expect.any(String));
  });

  it('nenhum follow é gravado com userId inválido', async () => {
    await follow('');
    await follow(123);
    expect(await count()).toBe(0);
  });
});
