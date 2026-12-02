// Sobe o servidor para o E2E com um banco SQLite temporário, já com o seed.
import fs from 'fs';
import os from 'os';
import path from 'path';

const dbPath = path.join(os.tmpdir(), `seguir-criadora-e2e-${process.pid}.db`);
fs.rmSync(dbPath, { force: true });
process.env.DB_PATH = dbPath;
process.env.PORT = process.env.E2E_PORT || '3123';

const cleanup = () => {
  try { fs.rmSync(dbPath, { force: true }); } catch { /* arquivo ainda aberto: o SO limpa o tmp */ }
};
process.on('exit', cleanup);
process.on('SIGINT', () => process.exit(0));
process.on('SIGTERM', () => process.exit(0));

// imports dinâmicos para que db.ts leia o DB_PATH acima
(async () => {
  await import('../src/seed');
  await import('../src/server');
})();
