# Movie Theater

*os filmes que eu guardei pra você*

App para buscar filmes, séries e documentários, montar uma lista, saber onde assistir no Brasil, escolher o que ver a dois e receber avisos de novidades. Os dados vêm do TMDB.

**[▶ Ver o app online](https://movie-theater-ravena.netlify.app)** — funciona no celular (dá para instalar na tela inicial) e no computador.

<p align="center">
  <img src="docs/prints/busca.jpg" width="200" alt="Tela Buscar, com filmes em cartaz" />
  <img src="docs/prints/streaming.jpg" width="200" alt="Tela Streaming, com serviços marcados" />
  <img src="docs/prints/match.jpg" width="200" alt="Match a dois, escolhendo um título" />
  <img src="docs/prints/filme.jpg" width="200" alt="Página de um filme, com sinopse e onde assistir" />
</p>

## Tecnologias

- **React 19** + **Vite** — interface e build
- **React Router** — navegação entre as telas
- **API do TMDB** — filmes, séries, elenco, trailers e onde assistir (dados do JustWatch)
- **PWA** — instalável no celular, com avisos (Web Push e service worker)
- **Netlify** — hospedagem e funções serverless para os avisos diários
- **Electron** — versão para Windows
- **CSS puro** — layout responsivo, com ajustes para iPhone (safe area)

## O que o app faz

- **Filmes, Séries e Documentários**: botões no topo da Busca, do Streaming e do Match escolhem a categoria.
- **Buscar**: busca pelo título enquanto você digita. Sem busca, mostra os filmes em cartaz nos cinemas, as séries em alta ou os documentários em alta.
- **Detalhes**: sinopse, gêneros, duração, nota, trailer, elenco e onde assistir por assinatura no Brasil. Nas séries, também temporadas, situação (em exibição, finalizada...) e próximo episódio.
- **Streaming**: você marca os serviços que assina e vê o catálogo deles na categoria escolhida.
- **Match a dois**: duas pessoas escolhem no mesmo celular, uma de cada vez, entre até 15 títulos. No fim aparecem os que as duas querem ver. No computador, dá para usar as setas ← e →.
- **Novidades**: avisa quando
  - um título da Minha lista entra num streaming que você assina;
  - uma série da Minha lista ganha temporada ou episódio novo;
  - há estreias nos cinemas ou lançamentos nos seus streamings.
- **Avisos no celular**: com eles ligados, os avisos chegam mesmo com o app fechado (uma checagem por dia, às 8h).
- **Minha lista**: filmes e séries salvos, separados em "Pra assistir" e "Já vi".

A lista, os streamings marcados, os avisos e a partida do Match ficam salvos no navegador (localStorage).

## Como rodar

1. Crie uma conta no [TMDB](https://www.themoviedb.org/) e obtenha uma credencial em Configurações › API: **API Read Access Token** ou **API Key v3**.
2. Copie `.env.example` para `.env` e preencha `VITE_TMDB_TOKEN` ou `VITE_TMDB_API_KEY`, conforme a credencial escolhida.
3. No terminal do VS Code:

```bash
npm install
npm run dev
```

As variáveis `VITE_*` são incluídas no app do navegador; não use credenciais privadas nelas.

No `npm run dev`, as Novidades funcionam dentro do app, mas os avisos no celular não: eles precisam das funções do Netlify (veja abaixo).

## Publicar no Netlify

O `netlify.toml` já está pronto: roda `npm run build`, publica a pasta `dist`, faz as rotas (`/lista`, `/serie/123`...) funcionarem ao recarregar a página e publica as funções de `netlify/functions`.

No painel do Netlify, em Site configuration › Environment variables, cadastre:

| Variável | Para quê |
| --- | --- |
| `VITE_TMDB_TOKEN` ou `VITE_TMDB_API_KEY` | dados do TMDB (app e servidor) |
| `VITE_VAPID_PUBLIC_KEY` | chave pública dos avisos (vai para o app) |
| `VAPID_PRIVATE_KEY` | chave privada dos avisos (só no servidor, **nunca** com `VITE_`) |

Para gerar o par de chaves dos avisos: `npx web-push generate-vapid-keys`.

### Como os avisos no celular funcionam

1. Na aba Novidades, a pessoa toca em **Ligar avisos** e o navegador pede permissão.
2. O app manda para `netlify/functions/inscricao.mjs` o endereço de avisos do aparelho, a Minha lista e os streamings marcados. Tudo fica guardado no **Netlify Blobs**.
3. Todo dia às 8h, `netlify/functions/verificar-novidades.mjs` checa as novidades de cada aparelho e manda até 3 avisos (Web Push). O `public/sw.js` mostra o aviso e abre o app na página certa.
4. Se a pessoa desinstala o app ou bloqueia os avisos, a inscrição é apagada sozinha.

No iPhone, os avisos só funcionam com o app instalado: Compartilhar › Adicionar à Tela de Início (iOS 16.4 ou mais novo).

Para testar sem esperar as 8h: painel do Netlify › Functions › `verificar-novidades` › **Run now**.

## Stack

React 19 · Vite 8 · React Router 7 · localStorage · Netlify Functions + Blobs · Web Push

## Estrutura

```
src/
  components/   MovieCard, Categorias, TabBar, Skeleton (carregamento)
  pages/        Busca, Filme (filme e série), Streaming, Match, Novidades, MinhaLista
  services/     tmdbBase.js (TMDB, usado no app e no servidor), tmdb.js,
                novidades.js (o que mudou desde a última checagem), push.js
  hooks/        useLocalStorage.js, useNovidades.js
public/         sw.js (service worker), manifest.webmanifest, ícones
netlify/
  functions/    inscricao.mjs, verificar-novidades.mjs
```

## Próximos passos

- [x] Skeleton de carregamento
- [x] Filmes em cartaz (aparecem na Busca quando nada foi digitado)
- [x] Filtro "só os streamings que eu assino" (aba Streaming)
- [x] Match a dois
- [x] Séries e documentários
- [x] Novidades e avisos no celular
- [ ] Filtro por gênero e ano
- [ ] Paginação ou botão "carregar mais" (Busca e Streaming)

## Créditos

Este produto usa a API do TMDB, mas não é endossado nem certificado pelo TMDB.
Dados de streaming: JustWatch.

Criado por Ravena Leite, 2026.
