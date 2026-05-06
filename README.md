# Yaboa TCC

App web para descobrir, criar e confirmar presenca em eventos.

## Rodar localmente

```bash
npm run dev
```

Abra `http://localhost:3000`.

Sem credenciais do Supabase, o app entra em modo demo local com dados salvos no `localStorage`.

## Deploy na Vercel

O projeto esta pronto para deploy como site estatico na Vercel. A raiz do repositorio contem `vercel.json`, `index.html`, `client.js` e os assets. O servidor usado no `npm run dev` fica em `scripts/dev-server.js` e nao deve ir para a raiz do deploy.

Comandos uteis:

```bash
npm run build
npm run vercel:pull
npm run vercel:build
npm run deploy
```

Se o CLI responder `The specified token is not valid`, rode:

```bash
npx vercel@latest logout
npx vercel@latest login
npx vercel@latest link
```

Configure estas variaveis no projeto da Vercel para usar Supabase em producao:

```text
SUPABASE_URL
SUPABASE_ANON_KEY
```

Durante o build, `scripts/write-supabase-config.js` gera `supabase-config.js` com essas variaveis. Se elas nao existirem, o deploy continua funcionando em modo demo.

## Banco de dados

Rode `supabase-schema.sql` no SQL Editor do Supabase para criar tabelas e politicas de acesso.
