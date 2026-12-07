// Cliente do TMDB que funciona no navegador e no servidor (funções do Netlify).
// Quem chama passa a chave: o app usa import.meta.env, o servidor usa process.env.
// Docs: https://developer.themoviedb.org/reference/intro/getting-started

const BASE = 'https://api.themoviedb.org/3'

// Lojas de aluguel/compra e serviços que não são streaming por assinatura:
// ficam fora da lista de "marque os que você assina".
const NAO_SAO_STREAMING = /JustWatch|Store|Google Play|Amazon Video|Channel|with Ads/i

// Gênero "Documentário" no TMDB (mesmo id para filmes e séries)
export const GENERO_DOC = 99

// Talk shows (10767) e telejornais (10763) não são o que se procura num app de séries
const SEM_TALK_SHOW = { without_genres: '10763|10767' }

// As três categorias do app
export const CATEGORIAS = [
  { id: 'filmes', nome: 'Filmes' },
  { id: 'series', nome: 'Séries' },
  { id: 'docs', nome: 'Documentários' },
]

export const IMG = (caminho, tamanho = 'w342') =>
  caminho ? `https://image.tmdb.org/t/p/${tamanho}${caminho}` : null

// Filme e série têm campos com nomes diferentes no TMDB.
// Aqui tudo vira o mesmo formato: { id, tipo, title, release_date, ... }
// tipo: 'movie' (filme) ou 'tv' (série)
export function normalizar(item, tipo) {
  const t = tipo ?? item.tipo ?? item.media_type ?? 'movie'
  return {
    id: item.id,
    tipo: t,
    title: item.title ?? item.name ?? '',
    release_date: item.release_date ?? item.first_air_date ?? '',
    poster_path: item.poster_path ?? null,
    vote_average: item.vote_average ?? 0,
    genre_ids: item.genre_ids ?? item.genres?.map((g) => g.id) ?? [],
    popularity: item.popularity ?? 0,
  }
}

// Chave única: um filme e uma série podem ter o mesmo id no TMDB
export const chave = (item) => `${item.tipo ?? 'movie'}-${item.id}`

// Endereço da página de detalhes
export const rota = (item) => `/${item.tipo === 'tv' ? 'serie' : 'filme'}/${item.id}`

// Junta duas respostas (filmes + séries) numa lista só, mais populares primeiro
function juntar(filmes, series) {
  const itens = [
    ...filmes.results.map((f) => normalizar(f, 'movie')),
    ...series.results.map((s) => normalizar(s, 'tv')),
  ].sort((a, b) => b.popularity - a.popularity)
  return {
    results: itens,
    page: filmes.page,
    total_pages: Math.max(filmes.total_pages ?? 0, series.total_pages ?? 0),
  }
}

const comTipo = (dados, tipo) => ({ ...dados, results: dados.results.map((i) => normalizar(i, tipo)) })

export function criarTmdb({ token, apiKey, fetch: fazerFetch = globalThis.fetch }) {
  async function get(rotaApi, params = {}) {
    if (!token && !apiKey) {
      throw new Error('Falta a chave do TMDB. Crie o arquivo .env (veja o .env.example).')
    }

    const url = new URL(BASE + rotaApi)
    url.search = new URLSearchParams({
      language: 'pt-BR',
      region: 'BR',
      ...params,
      ...(token ? {} : { api_key: apiKey }),
    })

    const headers = { accept: 'application/json' }
    if (token) headers.Authorization = `Bearer ${token}`

    const resposta = await fazerFetch(url, { headers })

    if (!resposta.ok) {
      if (resposta.status === 401) throw new Error('Chave do TMDB inválida.')
      if (resposta.status === 404) throw new Error('Não encontrei esse título no TMDB.')
      if (resposta.status === 429) throw new Error('Muitas buscas seguidas. Espere um pouco.')
      throw new Error(`Erro ${resposta.status} ao falar com o TMDB.`)
    }

    return resposta.json()
  }

  // Descobrir títulos com filtros (streaming, gênero, data...)
  const descobrir = (tipo, params) =>
    get(`/discover/${tipo}`, { watch_region: 'BR', sort_by: 'popularity.desc', ...params }).then((d) =>
      comTipo(d, tipo)
    )

  const nosStreamings = (ids) => ({
    with_watch_providers: ids.join('|'), // "|" significa "OU"
    with_watch_monetization_types: 'flatrate|free|ads',
  })

  const api = {
    // Busca pelo título, na categoria escolhida
    async buscar(categoria, texto, pagina = 1) {
      if (categoria === 'filmes') return comTipo(await get('/search/movie', { query: texto, page: pagina }), 'movie')
      if (categoria === 'series') return comTipo(await get('/search/tv', { query: texto, page: pagina }), 'tv')
      // Documentários: busca filmes e séries e fica só com o gênero documentário
      const [f, s] = await Promise.all([
        get('/search/movie', { query: texto, page: pagina }),
        get('/search/tv', { query: texto, page: pagina }),
      ])
      const tudo = juntar(f, s)
      return { ...tudo, results: tudo.results.filter((i) => i.genre_ids.includes(GENERO_DOC)) }
    },

    // O que aparece na Busca antes de digitar
    async destaques(categoria) {
      if (categoria === 'filmes') return comTipo(await get('/movie/now_playing'), 'movie')
      if (categoria === 'series') return descobrir('tv', { with_watch_monetization_types: 'flatrate', ...SEM_TALK_SHOW })
      const [f, s] = await Promise.all([
        descobrir('movie', { with_genres: GENERO_DOC, 'vote_count.gte': 20 }),
        descobrir('tv', { with_genres: GENERO_DOC, 'vote_count.gte': 20 }),
      ])
      return juntar(f, s)
    },

    // Catálogo dos streamings escolhidos
    async catalogo(categoria, ids, pagina = 1) {
      const filtro = { ...nosStreamings(ids), page: pagina }
      if (categoria === 'filmes') return descobrir('movie', filtro)
      if (categoria === 'series') return descobrir('tv', { ...filtro, ...SEM_TALK_SHOW })
      const [f, s] = await Promise.all([
        descobrir('movie', { ...filtro, with_genres: GENERO_DOC }),
        descobrir('tv', { ...filtro, with_genres: GENERO_DOC }),
      ])
      return juntar(f, s)
    },

    // Mais populares no Brasil (Match sem streaming escolhido)
    async populares(categoria, pagina = 1) {
      if (categoria === 'filmes') return descobrir('movie', { page: pagina })
      if (categoria === 'series') return descobrir('tv', { page: pagina, ...SEM_TALK_SHOW })
      const [f, s] = await Promise.all([
        descobrir('movie', { page: pagina, with_genres: GENERO_DOC }),
        descobrir('tv', { page: pagina, with_genres: GENERO_DOC }),
      ])
      return juntar(f, s)
    },

    // Detalhes + elenco + vídeos (trailer) numa chamada só
    detalhes: (tipo, id) => get(`/${tipo}/${id}`, { append_to_response: 'credits,videos' }),

    // Detalhes sem elenco: mais leve, usado para checar temporadas novas
    detalhesBasicos: (tipo, id) => get(`/${tipo}/${id}`),

    // Onde assistir no Brasil (dados do JustWatch: exige crédito no app)
    async ondeAssistir(tipo, id) {
      const dados = await get(`/${tipo}/${id}/watch/providers`)
      return dados.results?.BR ?? null
    },

    // Todos os streamings disponíveis no Brasil, na ordem de relevância do TMDB
    async listarStreamings() {
      const dados = await get('/watch/providers/movie', { watch_region: 'BR' })
      return dados.results
        .filter((s) => !NAO_SAO_STREAMING.test(s.provider_name))
        .sort(
        (a, b) => (a.display_priorities?.BR ?? 999) - (b.display_priorities?.BR ?? 999)
      )
    },

    // Em cartaz nos cinemas do Brasil
    emCartaz: (pagina = 1) => get('/movie/now_playing', { page: pagina }).then((d) => comTipo(d, 'movie')),

    // Lançamentos recentes nos streamings escolhidos (filmes e séries)
    async lancamentosNosStreamings(ids, desde, ate) {
      const filtro = nosStreamings(ids)
      const [f, s] = await Promise.all([
        descobrir('movie', { ...filtro, 'primary_release_date.gte': desde, 'primary_release_date.lte': ate }),
        descobrir('tv', { ...filtro, 'first_air_date.gte': desde, 'first_air_date.lte': ate }),
      ])
      return juntar(f, s)
    },
  }

  return api
}
