# Movie Theater

*os filmes que eu guardei pra você*

App para buscar filmes, montar uma lista, saber onde assistir no Brasil e escolher o filme da noite a dois. Os dados vêm do TMDB.

## O que o app faz

- **Buscar**: busca filmes pelo título enquanto você digita. Sem busca, mostra os filmes em cartaz nos cinemas do Brasil.
- **Filme**: sinopse, gêneros, duração, nota, trailer, elenco e onde assistir por assinatura no Brasil.
- **Streaming**: você marca os serviços que assina e vê o catálogo de filmes deles.
- **Match a dois**: duas pessoas escolhem no mesmo celular, uma de cada vez, entre até 15 filmes. No fim aparecem os filmes que as duas querem ver. No computador, dá para usar as setas ← e →.
- **Minha lista**: filmes salvos, separados em "Pra assistir" e "Já vi".

A lista, os streamings marcados e a partida do Match ficam salvos no navegador (localStorage).

## Como rodar

1. Crie uma conta no [TMDB](https://www.themoviedb.org/) e obtenha uma credencial em Configurações › API: **API Read Access Token** ou **API Key v3**.
2. Copie `.env.example` para `.env` e preencha `VITE_TMDB_TOKEN` ou `VITE_TMDB_API_KEY`, conforme a credencial escolhida.
3. No terminal do VS Code:

```bash
npm install
npm run dev
```

As variáveis `VITE_*` são incluídas no app do navegador; não use credenciais privadas nelas.

## Publicar no Netlify

O `netlify.toml` já está pronto: roda `npm run build`, publica a pasta `dist` e faz as rotas (`/lista`, `/match`, `/filme/123`) funcionarem ao recarregar a página. No painel do Netlify, cadastre a mesma variável do `.env` em Site configuration › Environment variables.

## Stack

React 19 · Vite 8 · React Router 7 · localStorage

## Estrutura

```
src/
  components/   MovieCard, TabBar, Skeleton (carregamento)
  pages/        Busca, Filme, Streaming, Match, MinhaLista
  services/     tmdb.js (todas as chamadas à API)
  hooks/        useLocalStorage.js
```

## Próximos passos

- [x] Skeleton de carregamento
- [x] Filmes em cartaz (aparecem na Busca quando nada foi digitado)
- [x] Filtro "só os streamings que eu assino" (aba Streaming)
- [x] Match a dois
- [ ] Filtro por gênero e ano
- [ ] Paginação ou botão "carregar mais" (Busca e Streaming)

## Créditos

Este produto usa a API do TMDB, mas não é endossado nem certificado pelo TMDB.
Dados de streaming: JustWatch.
