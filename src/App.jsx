import { useEffect } from 'react'
import { Routes, Route, Link } from 'react-router-dom'
import Busca from './pages/Busca.jsx'
import MinhaLista from './pages/MinhaLista.jsx'
import Filme from './pages/Filme.jsx'
import Streaming from './pages/Streaming.jsx'
import Match from './pages/Match.jsx'
import Novidades from './pages/Novidades.jsx'
import Creditos from './pages/Creditos.jsx'
import TabBar from './components/TabBar.jsx'
import { useLocalStorage } from './hooks/useLocalStorage.js'
import { useNovidades } from './hooks/useNovidades.js'
import { chave, normalizar } from './services/tmdb.js'
import { sincronizarPush } from './services/push.js'

export default function App() {
  // A lista fica no localStorage: recarregou a página, ela continua lá.
  // Cada item é um filme (tipo 'movie') ou uma série (tipo 'tv').
  // Itens salvos antes das séries existirem não têm tipo: chave() trata como filme.
  const [lista, setLista] = useLocalStorage('movie-theater:lista', [])
  const [streamings] = useLocalStorage('movie-theater:streamings', [])
  const [pushAtivo, setPushAtivo] = useLocalStorage('movie-theater:push-ativo', false)
  const novidades = useNovidades(lista, streamings, pushAtivo)

  // Avisos no celular ligados: o servidor precisa saber da lista e dos streamings atuais
  useEffect(() => {
    if (!pushAtivo) return
    const timer = setTimeout(() => sincronizarPush({ lista, streamings }).catch(() => {}), 2000)
    return () => clearTimeout(timer)
  }, [lista, streamings, pushAtivo])

  const estaNaLista = (item) => lista.some((f) => chave(f) === chave(item))

  function adicionar(item) {
    // Guarda só o necessário, não a resposta inteira da API
    const { id, tipo, title, poster_path, release_date } = normalizar(item)
    setLista((atual) => {
      if (atual.some((f) => chave(f) === chave({ id, tipo }))) return atual
      return [...atual, { id, tipo, title, poster_path, release_date, visto: false }]
    })
  }

  function remover(item) {
    setLista((atual) => atual.filter((f) => chave(f) !== chave(item)))
  }

  function alternarVisto(item) {
    setLista((atual) => atual.map((f) => (
      chave(f) === chave(item) ? { ...f, visto: !f.visto } : f
    )))
  }

  const acoes = { lista, estaNaLista, adicionar, remover, alternarVisto }

  return (
    <div className="app">
      <main className="conteudo">
        <Routes>
          <Route path="/" element={<Busca {...acoes} />} />
          <Route path="/streaming" element={<Streaming {...acoes} />} />
          <Route path="/match" element={<Match {...acoes} />} />
          <Route path="/lista" element={<MinhaLista {...acoes} />} />
          <Route
            path="/novidades"
            element={
              <Novidades
                novidades={novidades}
                lista={lista}
                streamings={streamings}
                pushAtivo={pushAtivo}
                setPushAtivo={setPushAtivo}
              />
            }
          />
          <Route path="/filme/:id" element={<Filme tipo="movie" {...acoes} />} />
          <Route path="/serie/:id" element={<Filme tipo="tv" {...acoes} />} />
          <Route path="/creditos" element={<Creditos />} />
        </Routes>
        <footer>
          <p className="aviso-tmdb">
            Feito por{' '}
            <a href="https://www.linkedin.com/in/ravena-leite-3a5804399/" target="_blank" rel="noreferrer">
              Ravena Leite
            </a>{' '}
            · 2026 · <Link to="/creditos">Créditos</Link>
          </p>
        </footer>
      </main>
      <TabBar naoLidas={novidades.naoLidas} />
    </div>
  )
}
