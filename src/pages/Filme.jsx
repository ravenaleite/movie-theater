import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { tmdb, IMG, normalizar } from '../services/tmdb.js'
import { SkeletonFilme } from '../components/Skeleton.jsx'
import { useTitulo } from '../hooks/useTitulo.js'

// Detalhes de um filme (tipo 'movie') ou de uma série (tipo 'tv')
export default function Filme({ tipo, estaNaLista, adicionar, remover }) {
  const { id } = useParams()
  const [filme, setFilme] = useState(null)
  const [streamings, setStreamings] = useState(null)
  const [erro, setErro] = useState('')
  useTitulo(filme ? normalizar(filme, tipo).title : null)

  useEffect(() => {
    let cancelado = false
    setFilme(null)
    setErro('')

    Promise.all([tmdb.detalhes(tipo, id), tmdb.ondeAssistir(tipo, id)])
      .then(([dados, onde]) => {
        if (cancelado) return
        setFilme(dados)
        setStreamings(onde)
      })
      .catch((e) => !cancelado && setErro(e.message))

    return () => {
      cancelado = true
    }
  }, [tipo, id])

  if (erro) return <p className="status erro" role="alert">{erro}</p>
  if (!filme) return <SkeletonFilme />

  const item = normalizar(filme, tipo)
  const serie = tipo === 'tv'
  const naLista = estaNaLista(item)
  const trailer = filme.videos?.results?.find((v) => v.site === 'YouTube' && v.type === 'Trailer')
  const elenco = filme.credits?.cast?.slice(0, 6) ?? []
  const assinatura = streamings?.flatrate ?? []
  const minutos = serie ? filme.episode_run_time?.[0] : filme.runtime
  const duracao = formatarDuracao(minutos)

  return (
    <article className="filme">
      <div className="filme-fundo" style={{ backgroundImage: filme.backdrop_path ? `url(${IMG(filme.backdrop_path, 'w780')})` : 'none' }}>
        <Link to="/" className="voltar" aria-label="Voltar">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </Link>
      </div>

      <div className="filme-cabecalho">
        {filme.poster_path && <img className="filme-poster" src={IMG(filme.poster_path)} alt={`Pôster de ${item.title}`} />}
        <div>
          <h1>{item.title}</h1>
          <p className="card-info">
            {serie && 'Série · '}
            {item.release_date?.slice(0, 4)} · {filme.genres?.map((g) => g.name).join(', ')} {duracao && `· ${duracao}${serie ? ' por episódio' : ''}`}
          </p>
          <p className="nota">★ {filme.vote_average?.toFixed(1).replace('.', ',')}</p>
        </div>
      </div>

      <div className="filme-acoes">
        {naLista ? (
          <button className="btn btn-na-lista" onClick={() => remover(item)}>✓ Na lista</button>
        ) : (
          <button className="btn btn-cheio" onClick={() => adicionar(item)}>+ Minha lista</button>
        )}
        {trailer && (
          <a className="btn btn-escuro" href={`https://www.youtube.com/watch?v=${trailer.key}`} target="_blank" rel="noreferrer">
            ▶ Ver trailer
          </a>
        )}
      </div>

      {serie && <InfoSerie serie={filme} />}

      {filme.overview && (
        <section className="bloco">
          <h2>Sinopse</h2>
          <p>{filme.overview}</p>
        </section>
      )}

      <section className="bloco">
        <h2>Onde assistir</h2>
        {assinatura.length > 0 ? (
          <ul className="streamings">
            {assinatura.map((s) => (
              <li key={s.provider_id}>
                <img src={IMG(s.logo_path, 'w92')} alt={s.provider_name} title={s.provider_name} />
              </li>
            ))}
          </ul>
        ) : (
          <p>Não está em nenhum streaming por assinatura no Brasil agora.</p>
        )}
        <p className="credito">Dados de streaming: JustWatch</p>
      </section>

      {elenco.length > 0 && (
        <section className="bloco">
          <h2>Elenco</h2>
          <ul className="elenco">
            {elenco.map((p) => (
              <li key={p.credit_id}>
                {p.profile_path ? <img src={IMG(p.profile_path, 'w185')} alt="" /> : <span className="sem-foto" />}
                <strong>{p.name}</strong>
                <span>{p.character}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  )
}

// Temporadas, situação e próximo episódio de uma série
function InfoSerie({ serie }) {
  const proximo = serie.next_episode_to_air
  const ultimo = serie.last_episode_to_air
  const situacao = {
    'Returning Series': 'Em exibição',
    Ended: 'Finalizada',
    Canceled: 'Cancelada',
    'In Production': 'Em produção',
  }[serie.status]

  return (
    <section className="bloco">
      <h2>Temporadas</h2>
      <p>
        {serie.number_of_seasons} {serie.number_of_seasons === 1 ? 'temporada' : 'temporadas'} ·{' '}
        {serie.number_of_episodes} episódios{situacao && ` · ${situacao}`}
      </p>
      {proximo ? (
        <p>
          Próximo episódio: T{proximo.season_number}E{proximo.episode_number}
          {proximo.air_date && `, ${dataBR(proximo.air_date)}`}
        </p>
      ) : (
        ultimo && (
          <p>
            Último episódio: T{ultimo.season_number}E{ultimo.episode_number}
            {ultimo.air_date && `, ${dataBR(ultimo.air_date)}`}
          </p>
        )
      )}
    </section>
  )
}

// 104 → "1h44"; 45 → "45 min"
function formatarDuracao(minutos) {
  if (!minutos) return ''
  if (minutos < 60) return `${minutos} min`
  return `${Math.floor(minutos / 60)}h${String(minutos % 60).padStart(2, '0')}`
}

const dataBR = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('pt-BR')
