import { Link } from 'react-router-dom'
import { IMG } from '../services/tmdb.js'

export default function MovieCard({ filme, naLista, onAdicionar }) {
  const ano = filme.release_date?.slice(0, 4) || 's/ data'
  const nota = filme.vote_average ? filme.vote_average.toFixed(1).replace('.', ',') : '–'
  const poster = IMG(filme.poster_path)

  return (
    <article className="card">
      <Link to={`/filme/${filme.id}`} className="card-poster" aria-label={`Ver detalhes de ${filme.title}`}>
        {poster ? (
          <img src={poster} alt="" loading="lazy" />
        ) : (
          <span className="sem-poster">{filme.title}</span>
        )}
      </Link>
      <h3 className="card-titulo">{filme.title}</h3>
      <p className="card-info">
        {ano} · ★ {nota}
      </p>
      {naLista ? (
        <button className="btn btn-na-lista" disabled>✓ Na lista</button>
      ) : (
        <button className="btn btn-add" onClick={() => onAdicionar(filme)}>+ Minha lista</button>
      )}
    </article>
  )
}
