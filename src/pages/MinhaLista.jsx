import { useState } from 'react'
import { Link } from 'react-router-dom'
import { IMG, chave, rota } from '../services/tmdb.js'
import { useTitulo } from '../hooks/useTitulo.js'

export default function MinhaLista({ lista, remover, alternarVisto }) {
  useTitulo('Minha lista')
  const [aba, setAba] = useState('pendentes')

  const pendentes = lista.filter((f) => !f.visto)
  const vistos = lista.filter((f) => f.visto)
  const itens = aba === 'pendentes' ? pendentes : vistos

  return (
    <section>
      <header className="topo">
        <h1 className="titulo-pagina">Minha lista</h1>
      </header>

      <div className="abas" role="group" aria-label="Filtrar lista">
        <button
          className={aba === 'pendentes' ? 'aba ativa' : 'aba'}
          aria-pressed={aba === 'pendentes'}
          onClick={() => setAba('pendentes')}
        >
          Pra assistir ({pendentes.length})
        </button>
        <button
          className={aba === 'vistos' ? 'aba ativa' : 'aba'}
          aria-pressed={aba === 'vistos'}
          onClick={() => setAba('vistos')}
        >
          Já vi ({vistos.length})
        </button>
      </div>

      {itens.length === 0 ? (
        <p className="status">
          Nada aqui ainda. <Link to="/">Buscar filmes</Link>
        </p>
      ) : (
        <ul className="lista">
          {itens.map((f) => (
            <li key={chave(f)} className="item">
              <Link to={rota(f)} className="item-poster" aria-label={`Ver ${f.title}`}>
                {f.poster_path && <img src={IMG(f.poster_path, 'w92')} alt="" />}
              </Link>
              <div className="item-info">
                <strong>{f.title}</strong>
                <span>{f.tipo === 'tv' ? 'Série · ' : ''}{f.release_date?.slice(0, 4)}</span>
                {f.visto && <span className="visto">✓ Assistido</span>}
              </div>
              <button
                className="icone verde"
                onClick={() => alternarVisto(f)}
                aria-label={f.visto ? `Desmarcar ${f.title}` : `Marcar ${f.title} como assistido`}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12l5 5L20 7" />
                </svg>
              </button>
              <button className="icone" onClick={() => remover(f)} aria-label={`Remover ${f.title} da lista`}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
                </svg>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
