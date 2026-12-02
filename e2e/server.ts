// Sobe o servidor para o E2E com um banco SQLite temporário, já com o seed.
import fs from 'fs';
import os from 'os';
import path from 'path';

// Caminho fixo, recriado a cada execução. No Windows o Playwright mata o processo
// sem rodar handlers de saída, então apagar no fim não é confiável; apagar no
// início garante banco limpo e no máximo um arquivo no tmp.
const dbPath = path.join(os.tmpdir(), 'seguir-criadora-e2e.db');
for (const suffix of ['', '-wal', '-shm', '-journal']) {
  fs.rmSync(dbPath + suffix, { force: true });
}
process.env.DB_PATH = dbPath;
process.env.PORT = process.env.E2E_PORT || '3123';

// imports dinâmicos para que db.ts leia o DB_PATH acima
(async () => {
  await import('../src/seed');
  await import('../src/server');
})();
