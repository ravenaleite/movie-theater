import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { tmdb, IMG, chave, rota } from '../services/tmdb.js'
import Categorias from '../components/Categorias.jsx'
import { useLocalStorage } from '../hooks/useLocalStorage.js'
import { useTitulo } from '../hooks/useTitulo.js'

// Match a dois, no mesmo celular:
// 1. a primeira pessoa curte ou passa cada filme
// 2. passa o celular
// 3. a segunda pessoa faz o mesmo, com os mesmos títulos
// 4. aparecem os títulos que os dois curtiram

const TAMANHO_BARALHO = 15

export default function Match({ estaNaLista, adicionar }) {
  useTitulo('Match a dois')
  const [nomes, setNomes] = useLocalStorage('movie-theater:nomes', ['', ''])
  const [streamings] = useLocalStorage('movie-theater:streamings', [])
  const [categoria, setCategoria] = useLocalStorage('movie-theater:categoria', 'filmes')
  // O andamento da partida fica salvo: dá pra trocar de aba e voltar sem perder nada
  const [etapa, setEtapa] = useLocalStorage('movie-theater:match-etapa', 'inicio') // inicio | pessoa1 | troca | pessoa2 | resultado
  const [baralho, setBaralho] = useLocalStorage('movie-theater:match-baralho', [])
  const [posicao, setPosicao] = useLocalStorage('movie-theater:match-posicao', 0)
  const [curtidas, setCurtidas] = useLocalStorage('movie-theater:match-curtidas', [[], []])
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState('')

  const nome1 = nomes[0].trim() || 'Pessoa 1'
  const nome2 = nomes[1].trim() || 'Pessoa 2'
  const pessoa = etapa === 'pessoa1' ? 0 : 1
  const filme = baralho[posicao]

  async function comecar() {
    setCarregando(true)
    setErro('')
    try {
      // Página aleatória para o baralho mudar a cada partida
      const pagina = 1 + Math.floor(Math.random() * 5)
      const buscar = (p) =>
        streamings.length ? tmdb.catalogo(categoria, streamings, p) : tmdb.populares(categoria, p)
      let dados = await buscar(pagina)
      // Poucos filmes nos streamings marcados: a página sorteada pode vir vazia.
      // Nesse caso, volta para a página 1, que sempre tem os mais populares.
      if (dados.results.length === 0 && pagina > 1) dados = await buscar(1)
      const comPoster = dados.results.filter((f) => f.poster_path)
      if (comPoster.length === 0) {
        throw new Error('Não encontrei títulos disponíveis para montar esta partida.')
      }
      setBaralho(embaralhar(comPoster).slice(0, TAMANHO_BARALHO))
      setCurtidas([[], []])
      setPosicao(0)
      setEtapa('pessoa1')
    } catch (e) {
      setErro(e.message)
    } finally {
      setCarregando(false)
    }
  }

  const responder = useCallback(
    (curtiu) => {
      if (!filme) return
      if (curtiu) {
        setCurtidas((atual) => {
          const novo = [[...atual[0]], [...atual[1]]]
          novo[pessoa].push(chave(filme))
          return novo
        })
      }
      const proxima = posicao + 1
      if (proxima < baralho.length) {
        setPosicao(proxima)
      } else {
        setPosicao(0)
        setEtapa(etapa === 'pessoa1' ? 'troca' : 'resultado')
      }
    },
    [filme, pessoa, posicao, baralho.length, etapa]
  )

  // Atalhos: seta para a esquerda = passar, seta para a direita = curtir
  useEffect(() => {
    if (etapa !== 'pessoa1' && etapa !== 'pessoa2') return
    function tecla(e) {
      if (e.key === 'ArrowLeft') responder(false)
      if (e.key === 'ArrowRight') responder(true)
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [etapa, responder])

  // ---------- telas ----------

  if (etapa === 'inicio') {
    return (
      <section>
        <header className="topo">
          <div>
            <h1 className="titulo-pagina">Match a dois</h1>
            <p className="slogan">Cada um escolhe. O app mostra o que os dois querem ver.</p>
          </div>
        </header>

        <div className="painel">
          <label className="campo">
            Primeira pessoa
            <input
              value={nomes[0]}
              placeholder="Seu nome"
              onChange={(e) => setNomes([e.target.value, nomes[1]])}
            />
          </label>
          <label className="campo">
            Segunda pessoa
            <input
              value={nomes[1]}
              placeholder="Nome de quem vai assistir com você"
              onChange={(e) => setNomes([nomes[0], e.target.value])}
            />
          </label>
          <div className="campo">
            O que vocês querem ver?
            <Categorias valor={categoria} onMudar={setCategoria} />
          </div>
          <p className="dica">
            {streamings.length
              ? `Os títulos vêm dos ${streamings.length} streamings que você marcou.`
              : 'Os títulos vêm dos mais populares. Marque seus streamings na aba Streaming para filtrar.'}
          </p>
          {erro && <p className="status erro" role="alert">{erro}</p>}
          <button className="btn btn-cheio btn-grande" onClick={comecar} disabled={carregando}>
            {carregando ? 'Separando os títulos…' : 'Começar'}
          </button>
        </div>
      </section>
    )
  }

  if (etapa === 'troca') {
    return (
      <section className="centro">
        <img className="gato-grande" src="/logo-gato.svg" alt="" width="120" height="120" />
        <h1 className="titulo-pagina">Vez de {nome2}</h1>
        <p className="slogan">
          {nome1} já escolheu. Passe o celular sem espiar as respostas!
        </p>
        <button className="btn btn-cheio btn-grande" onClick={() => setEtapa('pessoa2')}>
          Sou {nome2}, bora
        </button>
      </section>
    )
  }

  if (etapa === 'resultado') {
    const ids = curtidas[0].filter((id) => curtidas[1].includes(id))
    const matches = baralho.filter((f) => ids.includes(chave(f)))
    return (
      <section>
        <header className="topo">
          <div>
            <h1 className="titulo-pagina">
              {matches.length ? '🎬 Sessão marcada!' : 'Nenhum match dessa vez'}
            </h1>
            <p className="slogan">
              {matches.length
                ? `${nome1} e ${nome2} querem ver ${matches.length === 1 ? 'este título' : `estes ${matches.length} títulos`}`
                : 'Que tal tentar outra rodada?'}
            </p>
          </div>
        </header>

        <ul className="lista">
          {matches.map((f) => (
            <li key={chave(f)} className="item">
              <Link to={rota(f)} className="item-poster" aria-label={`Ver ${f.title}`}>
                <img src={IMG(f.poster_path, 'w92')} alt="" />
              </Link>
              <div className="item-info">
                <strong>{f.title}</strong>
                <span>{f.tipo === 'tv' ? 'Série · ' : ''}{f.release_date?.slice(0, 4)}</span>
              </div>
              {estaNaLista(f) ? (
                <span className="visto">✓ Na lista</span>
              ) : (
                <button className="btn btn-add" onClick={() => adicionar(f)}>+ Lista</button>
              )}
            </li>
          ))}
        </ul>

        <button className="btn btn-escuro btn-grande" onClick={() => setEtapa('inicio')}>
          Jogar de novo
        </button>
      </section>
    )
  }

  // pessoa1 ou pessoa2: o baralho
  const nomeDaVez = pessoa === 0 ? nome1 : nome2
  return (
    <section className="match">
      <p className="vez">
        Vez de <strong>{nomeDaVez}</strong> · {posicao + 1} de {baralho.length}
      </p>
      <div className="progresso" aria-hidden="true">
        <span style={{ width: `${((posicao + 1) / baralho.length) * 100}%` }} />
      </div>

      {filme && (
        <article className="carta" key={`${pessoa}-${chave(filme)}`}>
          <img src={IMG(filme.poster_path, 'w500')} alt={`Pôster de ${filme.title}`} />
          <div className="carta-info">
            <h2>{filme.title}</h2>
            <p>
              {filme.release_date?.slice(0, 4)} · ★ {filme.vote_average?.toFixed(1).replace('.', ',')}
            </p>
          </div>
        </article>
      )}

      <div className="botoes-match">
        <button className="redondo passar" onClick={() => responder(false)} aria-label="Passar">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
        <button className="redondo curtir" onClick={() => responder(true)} aria-label="Quero ver">
          <svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 21s-7.5-4.6-9.6-9.3C1 8.5 3 5 6.5 5c2 0 3.5 1.2 4.5 2.6C12 6.2 13.5 5 15.5 5 19 5 21 8.5 19.6 11.7 17.5 16.4 12 21 12 21z" />
          </svg>
        </button>
      </div>
      <p className="dica centro-texto">No computador: ← passar · → quero ver</p>
    </section>
  )
}

// Fisher-Yates: embaralha sem favorecer nenhuma posição
function embaralhar(lista) {
  const copia = [...lista]
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copia[i], copia[j]] = [copia[j], copia[i]]
  }
  return copia
}
