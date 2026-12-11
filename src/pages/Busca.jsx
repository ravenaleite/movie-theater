import { useEffect, useState } from 'react'
import MovieCard from '../components/MovieCard.jsx'
import Categorias from '../components/Categorias.jsx'
import { SkeletonGrade } from '../components/Skeleton.jsx'
import { tmdb, chave } from '../services/tmdb.js'
import { useLocalStorage } from '../hooks/useLocalStorage.js'
import { useTitulo } from '../hooks/useTitulo.js'

// O que aparece antes de digitar, em cada categoria
const TITULO_DESTAQUES = {
  filmes: 'Em cartaz nos cinemas',
  series: 'Séries em alta nos streamings',
  docs: 'Documentários em alta',
}

const PLACEHOLDER = {
  filmes: 'Buscar filme pelo título',
  series: 'Buscar série pelo título',
  docs: 'Buscar documentário pelo título',
}

export default function Busca({ lista, estaNaLista, adicionar }) {
  useTitulo(null)
  const [categoria, setCategoria] = useLocalStorage('movie-theater:categoria', 'filmes')
  const [texto, setTexto] = useState('')
  const [filmes, setFilmes] = useState([])
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState('')

  useEffect(() => {
    const termo = texto.trim()
    const semBusca = termo.length < 2

    // Debounce: espera você parar de digitar 400 ms antes de buscar.
    // Sem nada digitado, mostra os destaques da categoria.
    let cancelado = false
    const timer = setTimeout(async () => {
      setCarregando(true)
      setErro('')
      try {
        const dados = semBusca ? await tmdb.destaques(categoria) : await tmdb.buscar(categoria, termo)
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
  }, [texto, categoria])

  return (
    <section>
      <header className="topo">
        <div className="marca">
          <img className="logo-gato" src="/logo-gato.svg" alt="" width="48" height="48" />
          <div>
            <h1 className="logo">
              Movie <span>Theater</span>
            </h1>
            <p className="slogan">os filmes que eu guardei pra você</p>
          </div>
        </div>
        <span className="contador">{lista.length} na sua lista</span>
      </header>

      <Categorias valor={categoria} onMudar={setCategoria} />

      <label className="busca">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-4-4" />
        </svg>
        <input
          type="search"
          placeholder={PLACEHOLDER[categoria]}
          aria-label={PLACEHOLDER[categoria]}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
        />
      </label>

      {texto.trim().length < 2 && !erro && <h2 className="secao">{TITULO_DESTAQUES[categoria]}</h2>}

      {/* TODO ciclo 2: filtros por gênero e ano */}

      {erro && <p className="status erro" role="alert">{erro}</p>}
      {!carregando && !erro && texto.trim().length >= 2 && filmes.length === 0 && (
        <p className="status">Nada encontrado para “{texto}”.</p>
      )}

      {carregando ? (
        <SkeletonGrade />
      ) : (
        <div className="grade">
          {filmes.map((filme) => (
            <MovieCard
              key={chave(filme)}
              filme={filme}
              naLista={estaNaLista(filme)}
              onAdicionar={adicionar}
            />
          ))}
        </div>
      )}

      {/* TODO ciclo 2: paginação ou rolagem infinita */}
    </section>
  )
}
