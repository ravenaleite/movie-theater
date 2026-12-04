import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { detalhesFilme, ondeAssistir, IMG } from '../services/tmdb.js'
import { SkeletonFilme } from '../components/Skeleton.jsx'

export default function Filme({ estaNaLista, adicionar, remover }) {
  const { id } = useParams()
  const [filme, setFilme] = useState(null)
  const [streamings, setStreamings] = useState(null)
  const [erro, setErro] = useState('')

  useEffect(() => {
    let cancelado = false
    setFilme(null)
    setErro('')

    Promise.all([detalhesFilme(id), ondeAssistir(id)])
      .then(([dados, onde]) => {
        if (cancelado) return
        setFilme(dados)
        setStreamings(onde)
      })
      .catch((e) => !cancelado && setErro(e.message))

    return () => {
      cancelado = true
    }
  }, [id])

  if (erro) return <p className="status erro" role="alert">{erro}</p>
  if (!filme) return <SkeletonFilme />

  const naLista = estaNaLista(filme.id)
  const trailer = filme.videos?.results?.find((v) => v.site === 'YouTube' && v.type === 'Trailer')
  const elenco = filme.credits?.cast?.slice(0, 6) ?? []
  const assinatura = streamings?.flatrate ?? []
  const duracao = filme.runtime ? `${Math.floor(filme.runtime / 60)}h${String(filme.runtime % 60).padStart(2, '0')}` : ''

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
        {filme.poster_path && <img className="filme-poster" src={IMG(filme.poster_path)} alt={`Pôster de ${filme.title}`} />}
        <div>
          <h1>{filme.title}</h1>
          <p className="card-info">
            {filme.release_date?.slice(0, 4)} · {filme.genres?.map((g) => g.name).join(', ')} {duracao && `· ${duracao}`}
          </p>
          <p className="nota">★ {filme.vote_average?.toFixed(1).replace('.', ',')}</p>
        </div>
      </div>

      <div className="filme-acoes">
        {naLista ? (
          <button className="btn btn-na-lista" onClick={() => remover(filme.id)}>✓ Na lista</button>
        ) : (
          <button className="btn btn-cheio" onClick={() => adicionar(filme)}>+ Minha lista</button>
        )}
        {trailer && (
          <a className="btn btn-escuro" href={`https://www.youtube.com/watch?v=${trailer.key}`} target="_blank" rel="noreferrer">
            ▶ Ver trailer
          </a>
        )}
      </div>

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
