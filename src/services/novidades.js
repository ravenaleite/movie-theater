// Descobre o que mudou desde a última checagem:
// 1. um título da Minha lista chegou num streaming que a pessoa assina
// 2. uma série da Minha lista ganhou temporada ou episódio novo
// 3. lançamentos: estreias nos cinemas e títulos novos nos streamings marcados
//
// Roda no navegador (sininho) e no servidor (aviso no celular), por isso não usa
// nada do React nem do navegador: recebe a api do TMDB e devolve dados puros.
//
// "estado" é a foto da última checagem. Na primeira vez que um título é visto,
// só tiramos a foto, sem avisar: assim ninguém recebe 30 avisos de uma vez.

import { chave, rota } from './tmdbBase.js'

const MAX_ITENS = 40 // quantos títulos da lista checar por vez
const DIAS_LANCAMENTO = 14
const MAX_LANCAMENTOS_GUARDADOS = 400

export async function verificarNovidades(api, { lista = [], streamings = [], estado = {}, hoje = new Date() }) {
  const antes = { itens: {}, lancamentos: null, ...estado }
  const depois = { itens: {}, lancamentos: [], verificadoEm: hoje.toISOString() }
  const novas = []
  const agora = hoje.toISOString()

  // ---------- 1 e 2: títulos da Minha lista ----------
  const pendentes = lista.filter((f) => !f.visto).slice(0, MAX_ITENS)

  await emLotes(pendentes, 5, async (item) => {
    const tipo = item.tipo ?? 'movie'
    const k = chave(item)
    const foto = antes.itens[k]
    try {
      const nova = { ...foto }

      // Onde está por assinatura agora
      const onde = await api.ondeAssistir(tipo, item.id)
      const assinatura = onde?.flatrate ?? []
      const marcados = streamings.length
        ? assinatura.filter((s) => streamings.includes(s.provider_id))
        : assinatura
      nova.streamings = marcados.map((s) => s.provider_id)

      if (foto?.streamings) {
        const chegaram = marcados.filter((s) => !foto.streamings.includes(s.provider_id))
        if (chegaram.length) {
          novas.push({
            id: `streaming:${k}:${chegaram.map((s) => s.provider_id).join('-')}`,
            tipo: 'streaming',
            titulo: `${item.title} entrou no catálogo: ${juntarNomes(chegaram.map((s) => s.provider_name))}`,
            texto: 'Já dá pra assistir com a sua assinatura.',
            link: rota({ ...item, tipo }),
            poster: item.poster_path ?? null,
            data: agora,
          })
        }
      }

      // Séries: temporada ou episódio novo
      if (tipo === 'tv') {
        const serie = await api.detalhesBasicos('tv', item.id)
        const ultimo = serie.last_episode_to_air
        nova.temporadas = serie.number_of_seasons ?? 0
        nova.ultimoEp = ultimo ? `T${ultimo.season_number}E${ultimo.episode_number}` : null

        if (foto && foto.temporadas !== undefined) {
          if (nova.temporadas > foto.temporadas) {
            novas.push({
              id: `temporada:${k}:${nova.temporadas}`,
              tipo: 'temporada',
              titulo: `Nova temporada de ${item.title}`,
              texto: `A temporada ${nova.temporadas} já está disponível.`,
              link: rota({ ...item, tipo }),
              poster: item.poster_path ?? null,
              data: agora,
            })
          } else if (nova.ultimoEp && nova.ultimoEp !== foto.ultimoEp) {
            novas.push({
              id: `episodio:${k}:${nova.ultimoEp}`,
              tipo: 'temporada',
              titulo: `Episódio novo de ${item.title}`,
              texto: `${nova.ultimoEp} saiu${ultimo.air_date ? ` em ${dataBR(ultimo.air_date)}` : ''}.`,
              link: rota({ ...item, tipo }),
              poster: item.poster_path ?? null,
              data: agora,
            })
          }
        }
      }

      depois.itens[k] = nova
    } catch {
      // Falhou só este título (rede, título removido...): mantém a foto antiga
      if (foto) depois.itens[k] = foto
    }
  })

  // ---------- 3: lançamentos ----------
  const ate = isoDia(hoje)
  const desde = isoDia(new Date(hoje.getTime() - DIAS_LANCAMENTO * 864e5))
  const jaVistos = new Set(antes.lancamentos ?? [])
  const primeiraVez = antes.lancamentos === null
  let lancamentosOk = false

  try {
    const cinema = await api.emCartaz()
    const estreias = cinema.results.filter((f) => f.release_date >= desde && f.release_date <= ate)
    const novasEstreias = estreias.filter((f) => !jaVistos.has(chave(f)))
    if (!primeiraVez && novasEstreias.length) {
      novas.push({
        id: `cinema:${novasEstreias.map(chave).join(',')}`,
        tipo: 'lancamento',
        titulo: novasEstreias.length === 1 ? 'Estreia nos cinemas' : `${novasEstreias.length} estreias nos cinemas`,
        texto: resumirTitulos(novasEstreias),
        link: '/',
        poster: novasEstreias[0].poster_path ?? null,
        data: agora,
      })
    }
    estreias.forEach((f) => depois.lancamentos.push(chave(f)))
    lancamentosOk = true
  } catch {
    // sem lançamentos de cinema desta vez
  }

  if (streamings.length) {
    try {
      const dados = await api.lancamentosNosStreamings(streamings, desde, ate)
      const novosNoStreaming = dados.results.filter((f) => !jaVistos.has(chave(f)))
      if (!primeiraVez && novosNoStreaming.length) {
        novas.push({
          id: `streamings:${novosNoStreaming.map(chave).join(',')}`,
          tipo: 'lancamento',
          titulo:
            novosNoStreaming.length === 1
              ? 'Lançamento nos seus streamings'
              : `${novosNoStreaming.length} lançamentos nos seus streamings`,
          texto: resumirTitulos(novosNoStreaming),
          link: '/streaming',
          poster: novosNoStreaming[0].poster_path ?? null,
          data: agora,
        })
      }
      dados.results.forEach((f) => depois.lancamentos.push(chave(f)))
      lancamentosOk = true
    } catch {
      // sem lançamentos de streaming desta vez
    }
  }

  // Guarda também os já vistos antes, para não avisar de novo amanhã
  depois.lancamentos =
    primeiraVez && !lancamentosOk
      ? null // nada carregou: continua sendo "primeira vez" na próxima checagem
      : [...new Set([...depois.lancamentos, ...jaVistos])].slice(0, MAX_LANCAMENTOS_GUARDADOS)

  return { novas, estado: depois }
}

// Roda as tarefas de "tamanho" em "tamanho", para não fazer 40 chamadas ao mesmo tempo
async function emLotes(itens, tamanho, tarefa) {
  for (let i = 0; i < itens.length; i += tamanho) {
    await Promise.all(itens.slice(i, i + tamanho).map(tarefa))
  }
}

function juntarNomes(nomes) {
  if (nomes.length <= 1) return nomes.join('')
  return `${nomes.slice(0, -1).join(', ')} e ${nomes.at(-1)}`
}

function resumirTitulos(itens) {
  const nomes = itens.slice(0, 3).map((f) => f.title)
  const resto = itens.length - nomes.length
  return resto > 0 ? `${nomes.join(', ')} e mais ${resto}.` : `${juntarNomes(nomes)}.`
}

const isoDia = (d) => d.toISOString().slice(0, 10)
const dataBR = (iso) => iso.split('-').reverse().join('/')
