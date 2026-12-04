import { useEffect, useState } from 'react'
import MovieCard from '../components/MovieCard.jsx'
import { SkeletonGrade } from '../components/Skeleton.jsx'
import { buscarFilmes, emCartaz } from '../services/tmdb.js'

export default function Busca({ lista, estaNaLista, adicionar }) {
  const [texto, setTexto] = useState('')
  const [filmes, setFilmes] = useState([])
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState('')

  useEffect(() => {
    const termo = texto.trim()
    const semBusca = termo.length < 2

    // Debounce: espera você parar de digitar 400 ms antes de buscar.
    // Sem nada digitado, mostra os filmes em cartaz nos cinemas.
    let cancelado = false
    const timer = setTimeout(async () => {
      setCarregando(true)
      setErro('')
      try {
        const dados = semBusca ? await emCartaz() : await buscarFilmes(termo)
        if (!cancelado) setFilmes(dados.results)
      } catch (e) {
        if (!cancelado) setErro(e.message)
      } finally {
        if (!cancelado) setCarregando(false)
      }
    }, semBusca ? 0 : 400)

    return () => {
      cancelado = true
      clearTimeout(timer)
    }
  }, [texto])

  return (
    <section>
      <header className="topo">
        <div>
          <h1 className="logo">
            Movie <span>Theater</span>
          </h1>
          <p className="slogan">os filmes que eu guardei pra você</p>
        </div>
        <span className="contador">{lista.length} na sua lista</span>
      </header>

      <label className="busca">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-4-4" />
        </svg>
        <input
          type="search"
          placeholder="Buscar filme pelo título"
          aria-label="Buscar filme pelo título"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
        />
      </label>

      {texto.trim().length < 2 && !erro && <h2 className="secao">Em cartaz nos cinemas</h2>}

      {/* TODO ciclo 2: filtros por gênero e ano */}

      {erro && <p className="status erro" role="alert">{erro}</p>}
      {!carregando && !erro && texto.trim().length >= 2 && filmes.length === 0 && (
        <p className="status">Nenhum filme encontrado para “{texto}”.</p>
      )}

      {carregando ? (
        <SkeletonGrade />
      ) : (
        <div className="grade">
          {filmes.map((filme) => (
            <MovieCard
              key={filme.id}
              filme={filme}
              naLista={estaNaLista(filme.id)}
              onAdicionar={adicionar}
            />
          ))}
        </div>
      )}

      {/* TODO ciclo 2: paginação ou rolagem infinita */}
    </section>
  )
}
