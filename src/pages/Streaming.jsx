import { useEffect, useState } from 'react'
import MovieCard from '../components/MovieCard.jsx'
import { SkeletonGrade } from '../components/Skeleton.jsx'
import { listarStreamings, filmesNosStreamings } from '../services/tmdb.js'
import { useLocalStorage } from '../hooks/useLocalStorage.js'

// Quantos serviços mostrar nos botões (o TMDB lista dezenas)
const LIMITE_SERVICOS = 12

export default function Streaming({ estaNaLista, adicionar }) {
  const [servicos, setServicos] = useState([])
  // IDs dos streamings que a pessoa marcou: ficam salvos no navegador
  const [escolhidos, setEscolhidos] = useLocalStorage('movie-theater:streamings', [])
  const [filmes, setFilmes] = useState([])
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState('')

  // 1. Carrega a lista de streamings do Brasil uma vez
  useEffect(() => {
    listarStreamings()
      .then((lista) => setServicos(lista.slice(0, LIMITE_SERVICOS)))
      .catch((e) => setErro(e.message))
  }, [])

  // 2. Sempre que a seleção muda, busca o catálogo
  useEffect(() => {
    if (escolhidos.length === 0) {
      setFilmes([])
      return
    }
    let cancelado = false
    setCarregando(true)
    setErro('')
    filmesNosStreamings(escolhidos)
      .then((dados) => !cancelado && setFilmes(dados.results))
      .catch((e) => !cancelado && setErro(e.message))
      .finally(() => !cancelado && setCarregando(false))
    return () => {
      cancelado = true
    }
  }, [escolhidos])

  function alternar(id) {
    setEscolhidos(
      escolhidos.includes(id) ? escolhidos.filter((x) => x !== id) : [...escolhidos, id]
    )
  }

  return (
    <section>
      <header className="topo">
        <div>
          <h1 className="titulo-pagina">Streaming</h1>
          <p className="slogan">Marque os serviços que você assina</p>
        </div>
      </header>

      <div className="servicos" role="group" aria-label="Streamings">
        {servicos.map((s) => {
          const ativo = escolhidos.includes(s.provider_id)
          return (
            <button
              key={s.provider_id}
              className={ativo ? 'servico ativo' : 'servico'}
              aria-pressed={ativo}
              onClick={() => alternar(s.provider_id)}
            >
              <img src={`https://image.tmdb.org/t/p/w45${s.logo_path}`} alt="" />
              {s.provider_name}
            </button>
          )
        })}
      </div>

      <p className="credito-linha">Dados de streaming: JustWatch</p>

      {escolhidos.length === 0 && !erro && (
        <p className="status">Escolha pelo menos um serviço acima.</p>
      )}
      {erro && <p className="status erro" role="alert">{erro}</p>}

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

      {/* TODO ciclo 2: botão "carregar mais" usando a página 2, 3... */}
    </section>
  )
}
