# PROMPTS.md

**Ferramenta:** Claude Code (CLI, modelo Claude Opus 5.5, esforço medium), em modo headless (`claude -p`, com `--continue` a partir do prompt 2), na mesma conversa. Não usei autocompletar no editor.

**Transparência:** antes de rodar, planejei e refinei estes 5 prompts num chat separado com o Claude (dividir em camadas, regras de negócio, pedir provas) e fiz um ensaio descartável num diretório temporário. Esse chat também é uso de IA. Declaro aqui em vez de esconder.

**Tempo:** os 5 prompts levaram cerca de 11 minutos de execução (16:10 a 16:21). Com planejamento, conferência e este arquivo, o trabalho total ficou em torno de 2 horas.

Todo prompt termina com a mesma linha de verificação: rodar o build e os testes, conferir cada requisito e não dizer que funciona sem mostrar a saída. Em vez de pedir "não erre", pedi provas.

## Prompt 1
**Ferramenta:** Claude Code
**Texto do prompt:**

```text
Crie um projeto Node.js + TypeScript com Express e SQLite (better-sqlite3) chamado "seguir-criadora".

Tabelas:
- creators (id TEXT PRIMARY KEY, name TEXT NOT NULL)
- follows (creator_id TEXT, user_id TEXT, created_at TEXT, PRIMARY KEY (creator_id, user_id), FOREIGN KEY para creators)

Rotas:
- POST /creators/:creatorId/followers com body { "userId": "..." } -> 201 ao seguir; 200 se já seguia (idempotente)
- DELETE /creators/:creatorId/followers/:userId -> 204, mesmo se não seguia (idempotente)
- GET /creators/:creatorId/followers/count -> { "creatorId": "...", "count": N }

Regras:
- criadora inexistente -> 404 com { "error": "..." }
- userId ausente, vazio ou não-string -> 400
- ninguém segue duas vezes (garantido pela PRIMARY KEY)

Estrutura:
- src/app.ts exporta o app sem listen; src/server.ts faz o listen
- DB_PATH e PORT vêm de variáveis de ambiente via dotenv
- crie .env.example; coloque .env, *.db e node_modules no .gitignore
- seed (npm run seed) com uma criadora: id "ana", name "Ana Souza"
- scripts: dev, build, start, seed

Não crie testes nem frontend ainda. No fim, liste os arquivos criados e os comandos para rodar.


Antes de terminar: rode o build e os testes, confira se cada requisito deste prompt foi atendido e liste qualquer um que não foi. Não diga que funciona sem mostrar a saída.
```

**Por que este prompt:** montar o núcleo (dados e as 3 rotas) já com as regras de negócio escritas, para a IA não decidir por mim. Testes e página ficaram de fora de propósito, para o primeiro resultado ser pequeno e fácil de revisar.
**O que a IA entregou:** Express + better-sqlite3, tabelas `creators` e `follows` com PK composta e FK, as 3 rotas, `app.ts` separado de `server.ts`, dotenv, `.env.example`, `.gitignore` e seed da criadora "ana".
**O que estava errado ou faltando, e o que você fez:** ela não rodou o `npm run dev` e não testou os códigos HTTP. Deixei a prova dos status para o prompt 2, que existe para isso.
**Como você conferiu:** `npm run build` e `npm run seed` sem erro, e conferi que `.env` e `*.db` estão no `.gitignore`.

## Prompt 2
**Ferramenta:** Claude Code
**Texto do prompt:**

```text
Adicione testes automatizados da API com Vitest + Supertest. Use um banco SQLite em memória (DB_PATH=":memory:"), novo a cada teste, com a criadora "ana" criada no setup.

Cubra:
- seguir -> 201 e count 1
- seguir de novo -> 200 e count continua 1
- deixar de seguir -> 204 e count volta a 0
- deixar de seguir sem seguir -> 204
- count de criadora sem seguidores -> 0
- dois usuários diferentes -> count 2
- criadora inexistente nas 3 rotas -> 404
- userId ausente, vazio ou número -> 400

Adicione o script "npm test". Rode os testes e me mostre a saída. Se algum falhar, mostre o erro e explique a causa antes de mudar qualquer código.


Antes de terminar: rode o build e os testes, confira se cada requisito deste prompt foi atendido e liste qualquer um que não foi. Não diga que funciona sem mostrar a saída.
```

**Por que este prompt:** provar as regras do prompt 1 antes de construir em cima. Pedi que a IA explicasse uma falha antes de mexer no código, para ela não "ajustar o teste até passar".
**O que a IA entregou:** Vitest + Supertest com SQLite `:memory:` novo a cada teste, cobrindo os 8 casos pedidos e um extra (`userId` inválido não grava follow).
**O que estava errado ou faltando, e o que você fez:** os testes ficam fora do `tsconfig` (que só inclui `src`), então o `tsc` não checa os tipos deles. Aceitei: o Vitest roda os testes, e isso ficou registrado em "O que não verifiquei".
**Como você conferiu:** `npm test`, com todos passando.

## Prompt 3
**Ferramenta:** Claude Code
**Texto do prompt:**

```text
Crie uma página em HTML + JavaScript puro, em public/index.html, servida pelo próprio Express em GET /.

A página mostra o nome da criadora "ana", o número de seguidores e um botão "Seguir" / "Deixar de seguir".

Detalhes:
- não há login: gere um userId (crypto.randomUUID) uma vez e guarde no localStorage
- crie GET /creators/:creatorId?userId=... que devolve { id, name, following } (404 se não existir), para a página saber o estado do botão ao carregar
- depois de seguir ou deixar de seguir, atualize o contador chamando a rota de count
- o botão fica desabilitado enquanto a requisição está em andamento
- em caso de erro, mostre uma mensagem na tela

Estilo (seguir o visual do site da Privacy, sem usar logo nem marca):
- fundo da página bege bem claro (#F8F5F2), conteúdo numa coluna central de ~560px
- card branco com cantos bem arredondados (~16px), borda cinza clara e sem sombra pesada
- fonte Poppins (Google Fonts) com fallback sans-serif; nome da criadora em negrito, @usuario em cinza pequeno
- cor de destaque laranja (#F58170) para o botão "Seguir" (preenchido) e para os números; "Deixar de seguir" em botão de contorno cinza claro e arredondado
- contador de seguidores com ícone de coração, no estilo dos contadores do perfil
- avatar redondo com as iniciais e uma faixa de capa no topo do card
- estado de carregando visível e layout que funcione no celular

Adicione testes para GET /creators/:creatorId (existe, não existe, following true/false). Rode npm test e me mostre a saída.

Adicione um teste E2E com Playwright (npm run test:e2e) que sobe o servidor com um banco temporário, abre a página, confere o nome "Ana Souza" e count 0, clica em "Seguir" e espera count 1 e o botão "Deixar de seguir", recarrega e confere que o estado continua, clica de novo e espera count 0. Rode e me mostre a saída.


Antes de terminar: rode o build e os testes, confira se cada requisito deste prompt foi atendido e liste qualquer um que não foi. Não diga que funciona sem mostrar a saída.
```

**Por que este prompt:** entregar a tela e provar, com um E2E, que página e API funcionam juntas. Juntei página, rota de estado e E2E num prompt só para guardar o último prompt para revisão. O estilo segue o visual da Privacy (cores, card, fonte), sem logo nem marca.
**O que a IA entregou:** `public/index.html` em HTML + JS puro, `userId` no `localStorage`, `GET /creators/:id?userId=` devolvendo `{ id, name, following }`, botão com spinner e mensagem de erro, testes da rota nova e um E2E com Playwright.
**O que estava errado ou faltando, e o que você fez:** o E2E não checava o botão desabilitado nem a mensagem de erro, e a própria IA apontou isso. Usei o prompt 5 para cobrir essas duas coisas.
**Como você conferiu:** `npm test` e `npm run test:e2e` passando. Abri a página no navegador e conferi nome, contador, botão e o visual.

## Prompt 4
**Ferramenta:** Claude Code
**Texto do prompt:**

```text
Escreva o README.md com:
- requisitos (versão do Node)
- instalação
- como criar o .env a partir do .env.example
- como rodar o seed, o servidor e os testes (incluindo npx playwright install chromium antes de npm run test:e2e)
- exemplos com curl das 3 rotas da API
- onde abrir a página no navegador

Depois revise o projeto inteiro procurando: segredos ou .env commitados, rotas sem tratamento de erro, falta de validação, e diferenças entre o README e os scripts reais do package.json. Liste o que encontrou, corrija e rode npm test e npm run test:e2e no fim.


Antes de terminar: rode o build e os testes, confira se cada requisito deste prompt foi atendido e liste qualquer um que não foi. Não diga que funciona sem mostrar a saída.
```

**Por que este prompt:** fazer outra pessoa conseguir rodar o projeto e usar a IA como revisora de segredos, validação e README × scripts.
**O que a IA entregou:** README com requisitos, `.env`, seed, servidor, testes, E2E e curl. Adicionou `engines` (Node 22.12+), 5 testes de validação (413, 404 em JSON, JSON inválido, `userId` longo, `userId` em array) e um banco E2E temporário que não acumula arquivos.
**O que estava errado ou faltando, e o que você fez:** os comandos do README para PowerShell não foram testados (só em bash). Ficou registrado abaixo.
**Como você conferiu:** `npm test` e `npm run test:e2e` passando, e `git ls-files` confirmando que `.env` e `*.db` não estão no repositório.

## Prompt 5
**Ferramenta:** Claude Code
**Texto do prompt:**

```text
Faça uma revisão crítica do projeto inteiro como se fosse um revisor de código exigente. Liste os 3 problemas reais mais importantes (bugs, falta de validação, testes fracos ou diferenças entre o README e o código), com arquivo e linha. Corrija os 3, adicione ou ajuste testes que provem cada correção e rode npm test e npm run test:e2e no fim.

Antes de terminar: rode o build e os testes, confira se cada requisito deste prompt foi atendido e liste qualquer um que não foi. Não diga que funciona sem mostrar a saída.

```

**Por que este prompt:** usar a última mensagem para a IA criticar o próprio trabalho, com prova para cada correção, em vez de adicionar uma feature.
**O que a IA entregou:** 3 correções, cada uma com um teste que falhava antes:
1. `"u1"` e `" u1 "` viravam dois follows. Agora o `userId` passa por `trim` e é validado nas 3 rotas.
2. O DELETE não validava o `userId` (só espaços ou longo demais dava 204). Agora dá 400, e o README foi atualizado.
3. O E2E passou a cobrir o botão desabilitado e a mensagem de erro. A IA quebrou o `disabled` de propósito para ver o teste falhar e depois desfez a mudança.

**O que estava errado ou faltando, e o que você fez:** follows antigos gravados com espaços não são migrados. Como o banco é de desenvolvimento, aceitei.
**Como você conferiu:** `npm test` com 29/29 e `npm run test:e2e` com 3/3, rodados por mim depois do último commit.

## Decisões que tomei
- **Stack:** Node.js + TypeScript + Express + SQLite (better-sqlite3). Sem Docker, quem avalia só precisa de `npm install`.
- **Seguir é idempotente:** a primeira vez devolve 201, e seguir de novo devolve 200 sem duplicar (a PK `(creator_id, user_id)` garante).
- **Deixar de seguir é idempotente:** devolve 204 mesmo se o usuário não seguia.
- **Criadora inexistente** devolve 404 com `{ "error": ... }` nas 3 rotas. **`userId` inválido** (ausente, vazio, não-string, só espaços, longo demais) devolve 400.
- **`userId` normalizado com `trim`**, para não contar o mesmo usuário duas vezes.
- **Sem login:** a página gera um `userId` com `crypto.randomUUID()` e guarda no `localStorage`.
- **Uma criadora fixa ("ana") criada pelo seed.** Não há rota para criar criadoras, porque o enunciado não pede.
- **Rota extra `GET /creators/:id?userId=`**, para a página saber o estado do botão ao carregar.
- **Página em HTML + JS puro**, servida pelo próprio Express. É uma tela só, e assim há menos código para revisar.
- **Visual inspirado no site da Privacy**, sem logo nem marca.
- **HTML + JS puro em vez de React ou Vue:** é uma tela só e não precisa de build. A API é independente do frontend, então trocar a página para Vue ou React não mexe no backend nem nos testes da API.

## O que não verifiquei
- Concorrência real: vários processos escrevendo no mesmo SQLite, e o comportamento com PostgreSQL.
- Os comandos do README em PowerShell (`Copy-Item`, `curl.exe`). Só testei em bash.
- Checagem de tipos dos arquivos de teste (`tests/`, `e2e/`), que ficam fora do `tsconfig`.
- Acessibilidade e navegadores além do Chromium usado no E2E.
- Carga e desempenho.
