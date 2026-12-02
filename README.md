# seguir-criadora

API em Node.js + TypeScript (Express + SQLite via better-sqlite3) para seguir e deixar de seguir criadoras, com uma página simples servida pelo próprio Express.

Feito com Claude Code em 5 prompts. Cada prompt, como conferi cada etapa, as decisões e o que não verifiquei estão em [PROMPTS.md](PROMPTS.md).

## Início rápido

```bash
npm install
cp .env.example .env
npm run seed
npm run dev        # abra http://localhost:3000
npm test           # testes da API
```

## Requisitos

- **Node.js 22.12 ou mais novo** (22.12+, 24.x ou 26+). É o mínimo exigido pelo Vitest e pelo better-sqlite3; a faixa está em `engines` no `package.json`.
- npm (vem com o Node).

## Instalação

```bash
npm install
```

## Configuração (.env)

Copie o exemplo e ajuste se quiser:

```bash
# Linux / macOS / Git Bash
cp .env.example .env

# Windows (PowerShell)
Copy-Item .env.example .env
```

| Variável  | Padrão      | O que é                                                        |
|-----------|-------------|----------------------------------------------------------------|
| `PORT`    | `3000`      | Porta HTTP do servidor                                         |
| `DB_PATH` | `./data.db` | Arquivo SQLite (relativo à pasta de onde o comando é rodado). Use `:memory:` para um banco em memória |

O `.env` e os arquivos `*.db` estão no `.gitignore` e não devem ser commitados.

## Seed

Cria as tabelas (se não existirem) e a criadora `ana` / "Ana Souza":

```bash
npm run seed
```

Pode rodar mais de uma vez; não duplica.

## Rodando o servidor

Desenvolvimento (recarrega ao salvar):

```bash
npm run dev
```

Produção (compila para `dist/` e roda o JS compilado):

```bash
npm run build
npm start
```

## Página

Com o servidor rodando, abra no navegador:

**http://localhost:3000/** (ou a porta definida em `PORT`)

A página mostra a criadora `ana`, o número de seguidores e o botão Seguir / Deixar de seguir. Não há login: cada navegador ganha um `userId` aleatório guardado no `localStorage`.

## API

Todas as respostas de erro têm o formato `{ "error": "mensagem" }`.

| Método | Rota | Resposta |
|---|---|---|
| `GET` | `/creators/:creatorId?userId=...` | `200 { id, name, following }` · `404` criadora inexistente · `400` userId inválido |
| `POST` | `/creators/:creatorId/followers` | `201` passou a seguir · `200` já seguia · `400` userId inválido · `404` criadora inexistente |
| `DELETE` | `/creators/:creatorId/followers/:userId` | `204` (mesmo se não seguia) · `400` userId inválido · `404` criadora inexistente |
| `GET` | `/creators/:creatorId/followers/count` | `200 { creatorId, count }` · `404` criadora inexistente |

`userId` precisa ser uma string não vazia de até 200 caracteres, nas três rotas que o recebem. Espaços no início e no fim são removidos, então `"u1"` e `" u1 "` são o mesmo usuário.

### Exemplos com curl

Seguir (201 na primeira vez, 200 se já seguia):

```bash
curl -i -X POST http://localhost:3000/creators/ana/followers \
  -H "Content-Type: application/json" \
  -d '{"userId": "user-123"}'
```

Contar seguidores:

```bash
curl http://localhost:3000/creators/ana/followers/count
# {"creatorId":"ana","count":1}
```

Deixar de seguir (204):

```bash
curl -i -X DELETE http://localhost:3000/creators/ana/followers/user-123
```

Ver a criadora e se um usuário a segue:

```bash
curl "http://localhost:3000/creators/ana?userId=user-123"
# {"id":"ana","name":"Ana Souza","following":false}
```

> No PowerShell, use `curl.exe` (não o alias `curl`) e escape as aspas do JSON:
> `curl.exe -X POST http://localhost:3000/creators/ana/followers -H "Content-Type: application/json" -d '{\"userId\": \"user-123\"}'`

## Testes

Testes da API (Vitest + Supertest, banco SQLite em memória novo a cada teste):

```bash
npm test
```

Teste E2E da página (Playwright). Na primeira vez, instale o navegador:

```bash
npx playwright install chromium
npm run test:e2e
```

O E2E sobe o próprio servidor na porta 3123 com um banco temporário (no diretório temporário do sistema, recriado a cada execução), então não mexe no seu `data.db` nem precisa do servidor de desenvolvimento rodando.

## Scripts

| Script | Comando |
|---|---|
| `npm run dev` | `tsx watch src/server.ts` |
| `npm run build` | `tsc` |
| `npm start` | `node dist/server.js` |
| `npm run seed` | `tsx src/seed.ts` |
| `npm test` | `vitest run` |
| `npm run test:e2e` | `playwright test` |

## Estrutura

```
src/
  app.ts      app Express (rotas), exportado sem listen
  server.ts   faz o listen na PORT
  db.ts       conexão SQLite e criação das tabelas
  seed.ts     cria a criadora "ana"
public/
  index.html  página (HTML + JS puro)
tests/        testes da API (Vitest)
e2e/          teste E2E e servidor de teste (Playwright)
```
