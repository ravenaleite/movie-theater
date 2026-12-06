import { Routes, Route } from 'react-router-dom'
import Busca from './pages/Busca.jsx'
import MinhaLista from './pages/MinhaLista.jsx'
import Filme from './pages/Filme.jsx'
import Streaming from './pages/Streaming.jsx'
import Match from './pages/Match.jsx'
import TabBar from './components/TabBar.jsx'
import { useLocalStorage } from './hooks/useLocalStorage.js'

export default function App() {
  // A lista fica no localStorage: recarregou a página, ela continua lá.
  const [lista, setLista] = useLocalStorage('movie-theater:lista', [])

  const estaNaLista = (id) => lista.some((f) => f.id === id)

  function adicionar(filme) {
    // Guarda só o necessário, não a resposta inteira da API
    const { id, title, poster_path, release_date } = filme
    setLista((atual) => {
      if (atual.some((item) => item.id === id)) return atual
      return [...atual, { id, title, poster_path, release_date, visto: false }]
    })
  }

  function remover(id) {
    setLista((atual) => atual.filter((f) => f.id !== id))
  }

  function alternarVisto(id) {
    setLista((atual) => atual.map((f) => (
      f.id === id ? { ...f, visto: !f.visto } : f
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
          <Route path="/filme/:id" element={<Filme {...acoes} />} />
        </Routes>
        <footer>
          <p className="aviso-tmdb">
            Este produto usa a API do TMDB, mas não é endossado nem certificado pelo TMDB.
          </p>
          <p className="aviso-tmdb">criado por Ravena Leite - 2026</p>
        </footer>
      </main>
      <TabBar />
    </div>
  )
}
