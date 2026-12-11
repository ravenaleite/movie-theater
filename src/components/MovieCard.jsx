import { Link } from 'react-router-dom'
import { IMG, rota } from '../services/tmdb.js'

// Card de filme ou série (filme.tipo: 'movie' ou 'tv')
export default function MovieCard({ filme, naLista, onAdicionar }) {
  const ano = filme.release_date?.slice(0, 4) || 's/ data'
  const nota = filme.vote_average ? filme.vote_average.toFixed(1).replace('.', ',') : '–'
  const poster = IMG(filme.poster_path)
  const serie = filme.tipo === 'tv'

  return (
    <article className="card">
      <Link to={rota(filme)} className="card-poster" aria-label={`Ver detalhes de ${filme.title}`}>
        {poster ? (
          <img src={poster} alt="" loading="lazy" />
        ) : (
          <span className="sem-poster">{filme.title}</span>
        )}
        {serie && <span className="selo">Série</span>}
      </Link>
      <h3 className="card-titulo">{filme.title}</h3>
      <p className="card-info">
        {ano} · ★ {nota}
      </p>
      {naLista ? (
        <button className="btn btn-na-lista" disabled aria-label={`${filme.title} já está na Minha lista`}>✓ Na lista</button>
      ) : (
        <button className="btn btn-add" onClick={() => onAdicionar(filme)} aria-label={`Adicionar ${filme.title} à Minha lista`}>+ Minha lista</button>
      )}
    </article>
  )
}
