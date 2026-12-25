# Portfólio: João Augusto de Freitas

[![CI](https://github.com/joaoaugusto-dev/portfolio/actions/workflows/ci.yml/badge.svg)](https://github.com/joaoaugusto-dev/portfolio/actions/workflows/ci.yml)

Meu portfólio profissional, **no ar em [www.joaoaugusto.dev](https://www.joaoaugusto.dev)**: site bilíngue (português e inglês) com experiência, projetos, eventos, mídia, habilidades, jornada e cursos, mais um painel próprio para editar tudo sem mexer em código. Roda em infraestrutura própria, com API, banco de dados e armazenamento de arquivos.

![Página inicial](docs/screenshots/inicio.jpg)

## O site

| Experiência profissional | Eventos e apresentações |
|---|---|
| ![Experiência](docs/screenshots/experiencia-profissional.jpg) | ![Eventos](docs/screenshots/galeria.jpg) |

| Habilidades | Projetos |
|---|---|
| ![Habilidades](docs/screenshots/mapa-habilidades.jpg) | ![Projetos](docs/screenshots/meus-projetos.jpg) |

<img src="docs/screenshots/inicio-celular.jpg" width="260" alt="Versão para celular">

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

Três apps em contêiner, em servidor próprio, com Postgres e bucket privados e entrega pela Cloudflare. Variáveis, deploy, login do painel e envio de arquivos: [docs/deploy.md](docs/deploy.md).

## Contato

[www.joaoaugusto.dev](https://www.joaoaugusto.dev) · [LinkedIn](https://www.linkedin.com/in/jo%C3%A3o-augusto-de-freitas/) · contato@joaoaugusto.dev
