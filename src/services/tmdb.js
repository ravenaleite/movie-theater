// Todas as chamadas à API do TMDB ficam aqui.
// Docs: https://developer.themoviedb.org/reference/intro/getting-started

const BASE = 'https://api.themoviedb.org/3'
// Aceita os dois tipos de chave do TMDB:
// - VITE_TMDB_TOKEN: "Token de Leitura da API" (longo, vai no cabeçalho)
// - VITE_TMDB_API_KEY: "Chave da API" v3 (curta, vai na URL)
const TOKEN = import.meta.env.VITE_TMDB_TOKEN
const API_KEY = import.meta.env.VITE_TMDB_API_KEY

export const IMG = (caminho, tamanho = 'w342') =>
  caminho ? `https://image.tmdb.org/t/p/${tamanho}${caminho}` : null

async function get(rota, params = {}) {
  if (!TOKEN && !API_KEY) {
    throw new Error('Falta a chave do TMDB. Crie o arquivo .env (veja o .env.example).')
  }

  const url = new URL(BASE + rota)
  url.search = new URLSearchParams({
    language: 'pt-BR',
    region: 'BR',
    ...params,
    ...(TOKEN ? {} : { api_key: API_KEY }),
  })

  const headers = { accept: 'application/json' }
  if (TOKEN) headers.Authorization = `Bearer ${TOKEN}`

  const resposta = await fetch(url, { headers })

  if (!resposta.ok) {
    if (resposta.status === 401) throw new Error('Chave do TMDB inválida.')
    if (resposta.status === 429) throw new Error('Muitas buscas seguidas. Espere um pouco.')
    throw new Error(`Erro ${resposta.status} ao falar com o TMDB.`)
  }

  return resposta.json()
}

// Busca filmes pelo título
export const buscarFilmes = (texto, pagina = 1) =>
  get('/search/movie', { query: texto, page: pagina })

// Detalhes + elenco + vídeos (trailer) numa chamada só
export const detalhesFilme = (id) =>
  get(`/movie/${id}`, { append_to_response: 'credits,videos' })

// Onde assistir no Brasil (dados do JustWatch: exige crédito no app)
export const ondeAssistir = async (id) => {
  const dados = await get(`/movie/${id}/watch/providers`)
  return dados.results?.BR ?? null
}

// Todos os streamings disponíveis no Brasil, já na ordem de relevância do TMDB
export const listarStreamings = async () => {
  const dados = await get('/watch/providers/movie', { watch_region: 'BR' })
  return dados.results.sort(
    (a, b) => (a.display_priorities?.BR ?? 999) - (b.display_priorities?.BR ?? 999)
  )
}

// Catálogo de filmes nos streamings escolhidos. O "|" significa "OU".
export const filmesNosStreamings = (ids, pagina = 1) =>
  get('/discover/movie', {
    watch_region: 'BR',
    with_watch_providers: ids.join('|'),
    with_watch_monetization_types: 'flatrate|free|ads',
    sort_by: 'popularity.desc',
    page: pagina,
  })

// Filmes populares no Brasil (usado no Match quando não há streaming escolhido)
export const populares = (pagina = 1) =>
  get('/discover/movie', { sort_by: 'popularity.desc', watch_region: 'BR', page: pagina })

// Em cartaz nos cinemas do Brasil (próximo passo: aba "Em cartaz")
export const emCartaz = (pagina = 1) => get('/movie/now_playing', { page: pagina })
