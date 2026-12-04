# Movie Theater

*os filmes que eu guardei pra você*

App para buscar filmes, montar uma lista e saber onde assistir, com dados do TMDB.

## Como rodar

1. Crie uma conta no [TMDB](https://www.themoviedb.org/) e obtenha uma credencial em Configurações › API: **API Read Access Token** ou **API Key v3**.
2. Copie `.env.example` para `.env` e preencha `VITE_TMDB_TOKEN` ou `VITE_TMDB_API_KEY`, conforme a credencial escolhida.
3. No terminal do VS Code:

```bash
npm install
npm run dev
```

As variáveis `VITE_*` são incluídas no app do navegador; não use credenciais privadas nelas.

## Stack

React 19 · Vite 8 · React Router · localStorage

## Estrutura

```
src/
  components/   MovieCard, TabBar
  pages/        Busca, MinhaLista, Filme
  services/     tmdb.js (todas as chamadas à API)
  hooks/        useLocalStorage.js
```

## Próximos passos

- [ ] Filtro por gênero e ano
- [ ] Paginação ou rolagem infinita
- [ ] Skeleton de carregamento
- [ ] Aba "Em cartaz" (`emCartaz()` já está em `services/tmdb.js`)
- [ ] Filtro "só os streamings que eu assino"
- [ ] Match a dois

## Créditos

Este produto usa a API do TMDB, mas não é endossado nem certificado pelo TMDB.
Dados de streaming: JustWatch.
