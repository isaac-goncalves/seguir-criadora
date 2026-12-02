import 'dotenv/config';
import { app } from './app';

const port = Number(process.env.PORT) || 3000;

const server = app.listen(port, () => {
  console.log(`seguir-criadora ouvindo na porta ${port}`);
});

server.on('error', (err: NodeJS.ErrnoException) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`A porta ${port} já está em uso. Mude PORT no .env.`);
  } else {
    console.error('Erro ao iniciar o servidor:', err.message);
  }
  process.exit(1);
});
