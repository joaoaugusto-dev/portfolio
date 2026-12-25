# Infraestrutura e deploy

## Infraestrutura

Três apps no meu servidor caseiro, atrás de um túnel da Cloudflare: `portfolio` (`client/`), `portfolio-api` (`server/`) e `portfolio-apex` (`apex/`).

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

## Envio de arquivos

O painel manda o arquivo para a API em pedaços de 50MB, porque o túnel da Cloudflare recusa mais de 100MB por requisição. Se a conexão cair, o envio continua de onde parou. Os pedaços se juntam num temporário do contêiner antes de ir para o bucket, então um envio grande ocupa o dobro do espaço até terminar. O teto é o do bucket (`STORAGE_CAP_GB`).
