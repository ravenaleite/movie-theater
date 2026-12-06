// Todas as chamadas à API do TMDB passam por aqui.
// A lógica fica em tmdbBase.js, que também é usado pelas funções do Netlify.

import { criarTmdb } from './tmdbBase.js'

export { IMG, CATEGORIAS, GENERO_DOC, normalizar, chave, rota } from './tmdbBase.js'

// Aceita os dois tipos de chave do TMDB:
// - VITE_TMDB_TOKEN: "Token de Leitura da API" (longo, vai no cabeçalho)
// - VITE_TMDB_API_KEY: "Chave da API" v3 (curta, vai na URL)
export const tmdb = criarTmdb({
  token: import.meta.env.VITE_TMDB_TOKEN,
  apiKey: import.meta.env.VITE_TMDB_API_KEY,
})
