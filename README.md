# Portfólio: João Augusto de Freitas

Meu portfólio profissional, **no ar em [www.joaoaugusto.dev](https://www.joaoaugusto.dev)**: site bilíngue (português e inglês) com projetos, eventos, mídia, habilidades, jornada e cursos, mais um painel administrativo próprio para editar tudo sem mexer em código. Roda no meu servidor caseiro, com API, banco e armazenamento de arquivos próprios.

![Página inicial](docs/screenshots/home-desktop.jpg)

[![CI](https://github.com/joaoaugusto-dev/portfolio/actions/workflows/ci.yml/badge.svg)](https://github.com/joaoaugusto-dev/portfolio/actions/workflows/ci.yml)

## O site

| Experiência profissional | Eventos e apresentações |
|---|---|
| ![Experiência](docs/screenshots/experiencia.jpg) | ![Eventos](docs/screenshots/eventos.jpg) |

| Habilidades | Projetos |
|---|---|
| ![Habilidades](docs/screenshots/habilidades.jpg) | ![Projetos](docs/screenshots/projetos.jpg) |

<img src="docs/screenshots/home-mobile.jpg" width="260" alt="Versão para celular">

- **Seções:** sobre mim, experiência profissional, eventos, na mídia, habilidades, projetos, jornada, cursos e contato. Ordem e visibilidade definidas no painel.
- **Céu real:** o fundo mostra as estrelas, o Sol e a Lua sobre São João da Boa Vista na hora da visita, calculados em `client/lib/sky/`.
- **PT/EN** com troca animada de idioma.
- **Painel administrativo** em `/estudio`, com reordenação, envio de arquivos e tradução assistida.

## Como é feito

| Pasta | O que é | Tecnologias |
|---|---|---|
| `client/` | Site e painel | Next.js, React, Tailwind CSS, Framer Motion |
| `server/` | API | Express, Sequelize, PostgreSQL, sharp, ffmpeg |
| `apex/` | Redireciona `joaoaugusto.dev` para `www` | Node.js |

- A home é estática e se renova a cada 60 s, ou na hora em que algo é salvo no painel.
- As rotas de conteúdo da API nascem de uma base só, `server/src/lib/crudRouter.js`: leitura pública, escrita com login e erros tratados num lugar.
- A API nunca expõe o bucket: capas e mídia passam por ela (`server/src/routes/files.js` e `covers.js`).
- Login próprio, com bcrypt e JWT.

## Rodar local

```bash
cd server && cp .env.example .env   # DATABASE_URL, BUCKET_*, JWT_SECRET
npm install && npm run dev          # http://localhost:4000
node scripts/check-storage.js       # confere o bucket de ponta a ponta

cd client && cp .env.local.example .env.local
npm install && npm run dev          # http://localhost:3000
```

`npm test` roda os testes em cada pasta e `npm run lint` confere o site. A CI repete tudo, mais o build, em cada push na `main` e em cada pull request.

## Infraestrutura

Três apps no meu servidor caseiro, atrás de um túnel da Cloudflare: `portfolio`, `portfolio-api` e `portfolio-apex`.

| Recurso | Nome | Como chega na API |
|---|---|---|
| Banco Postgres | `portfolio` | `DATABASE_URL` (injetado ao ligar o banco) |
| Bucket privado | `portfolio` | `BUCKET_URL`, `BUCKET_NAME`, `BUCKET_TOKEN` (injetados ao ligar o bucket) |

As tabelas são criadas no boot, pelo `sequelize.sync()`, e o conteúdo inicial só entra em tabela vazia.

O hosting cria o DNS com o `cert.pem` padrão do `cloudflared`, que é de outra zona. Para `joaoaugusto.dev`, crie o registro à mão:
`cloudflared --origincert ~/.cloudflared/cert.joaoaugusto.pem tunnel route dns --overwrite-dns $(cat ~/hosting/data/tunnel.id) <host>`

## Variáveis

**API (`portfolio-api`)**, além das injetadas:

- `JWT_SECRET`: 32+ caracteres aleatórios. A API não sobe sem ele. Trocar derruba todas as sessões do painel.
- `CORS_ORIGIN`: origens do site separadas por vírgula (`https://www.joaoaugusto.dev,https://joaoaugusto.dev`).
- `STORAGE_CAP_GB`: teto do bucket (padrão 2). O bucket mora no disco do hosting, dividido com os outros apps. Suba depois de olhar o `df -h`.
- `LLM_URL`: LLM que traduz PT→EN no painel (botão "Traduzir"). Padrão `http://host.containers.internal:10016`, o app `jarvis-llm` do hosting.
- `DB_SSL=true`: só se um dia o banco for remoto e exigir SSL.

**Site (`portfolio`)**:

- `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_ADMIN_PATH`: entram no bundle **no build**, e o painel não passa build args. Ficam num `client/.env.production` criado na pasta de deploy (fora do git).
- `API_INTERNAL_URL` (runtime): o Next fala com a API pela rede interna (`http://host.containers.internal:<porta da API>`) em vez de dar a volta pela Cloudflare. É isso que tira o próprio Next do limite de taxa das imagens.

## Deploy

Cada pasta tem o seu `Dockerfile`. Deploy por envio da pasta (`hosting_deploy`), sem `node_modules`/`.env`:

```bash
# API
hosting_deploy path=server name=portfolio-api db=portfolio bucket=portfolio cport=4000 host=portfolio-api.joaoaugusto.dev
# Site (com o client/.env.production na pasta)
hosting_deploy path=client name=portfolio cport=3000 env="API_INTERNAL_URL=http://host.containers.internal:10011"
```

## Login do painel

Acesse `/estudio` (ou o valor de `NEXT_PUBLIC_ADMIN_PATH`). Não há cadastro público. Para trocar o e-mail e a senha do admin (ou criar o primeiro), rode no servidor e responda as perguntas:

```bash
podman exec -it hs-portfolio-api node scripts/set-admin.js
```

Sessões já abertas continuam valendo até vencer. Para derrubar todas na hora (senha vazou, por exemplo), troque o `JWT_SECRET` do app.

A sessão é um JWT de 7 dias guardado no navegador. Quando vence, o painel volta para o login.

## Painel admin

- **Projetos**, **Experiência**, **Cursos**, **Jornada**, **Galeria**, **Na Mídia**, **Skills**, **Links**, **Textos**, **Seções**: adicionar, editar, excluir e reordenar (experiência e mídia seguem as datas).
- **Arquivos**: enviar imagem/vídeo/PDF/outros e copiar o link público (`/midia/<slug>`, sem extensão). Vídeo ganha miniatura automática. O envio passa pela API até o bucket, em pedaços de 50MB (o túnel da Cloudflare, plano free, recusa mais de 100MB por requisição) e retomável se a conexão cair. Os pedaços se juntam num arquivo temporário do container antes de ir pro bucket, então um envio grande ocupa o dobro do espaço em disco enquanto termina. Teto por arquivo: o do bucket (`STORAGE_CAP_GB`).
