import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { IMG } from '../services/tmdb.js'
import { suportePush, ativarPush, desativarPush, inscricaoAtual } from '../services/push.js'
import { useTitulo } from '../hooks/useTitulo.js'

const ICONE = { streaming: '📺', temporada: '🍿', lancamento: '🎬' }

export default function Novidades({ novidades, lista, streamings, pushAtivo, setPushAtivo }) {
  useTitulo('Novidades')
  const { notificacoes, verificando, erro, verificarAgora, marcarTodasLidas, limpar, verificadoEm } = novidades

  // Abriu a página: tudo conta como lido
  useEffect(() => {
    marcarTodasLidas()
  }, [notificacoes.length, marcarTodasLidas])

  return (
    <section>
      <header className="topo">
        <div>
          <h1 className="titulo-pagina">Novidades</h1>
          <p className="slogan">
            {verificadoEm ? `Última checagem: ${quando(verificadoEm)}` : 'Ainda não chequei as novidades'}
          </p>
        </div>
        <button className="btn btn-escuro" onClick={verificarAgora} disabled={verificando}>
          {verificando ? 'Checando…' : 'Checar agora'}
        </button>
      </header>

      <AvisosNoCelular lista={lista} streamings={streamings} pushAtivo={pushAtivo} setPushAtivo={setPushAtivo} />

      {erro && <p className="status erro" role="alert">{erro}</p>}

      {notificacoes.length === 0 ? (
        <div className="vazio">
          <p className="status">Nada novo por enquanto.</p>
          <p className="dica">
            Você recebe um aviso quando um título da <Link to="/lista">Minha lista</Link> entra num streaming que você
            assina, quando uma série da lista ganha temporada ou episódio novo, e quando há estreias nos cinemas e
            nos seus streamings.
          </p>
        </div>
      ) : (
        <>
          <ul className="lista">
            {notificacoes.map((n) => (
              <li key={n.id} className={n.lida ? 'item aviso' : 'item aviso nova'}>
                <Link to={n.link} className="item-poster" aria-label={n.titulo}>
                  {n.poster ? <img src={IMG(n.poster, 'w92')} alt="" /> : <span className="aviso-icone">{ICONE[n.tipo]}</span>}
                </Link>
                <Link to={n.link} className="item-info aviso-texto">
                  <strong>{n.titulo}</strong>
                  <span>{n.texto}</span>
                  <span className="aviso-data">{quando(n.data)}</span>
                </Link>
              </li>
            ))}
          </ul>
          <button className="btn btn-escuro btn-grande" onClick={limpar}>
            Limpar avisos
          </button>
        </>
      )}
    </section>
  )
}

function AvisosNoCelular({ lista, streamings, pushAtivo, setPushAtivo }) {
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState('')
  const suporte = suportePush()

  // Confere se a inscrição ainda existe (a pessoa pode ter limpado os dados do site)
  useEffect(() => {
    if (!pushAtivo) return
    inscricaoAtual().then((inscricao) => {
      if (!inscricao) setPushAtivo(false)
    })
  }, [pushAtivo, setPushAtivo])

  if (suporte.oculto) return null

  async function alternar() {
    setOcupado(true)
    setErro('')
    try {
      if (pushAtivo) {
        await desativarPush()
        setPushAtivo(false)
      } else {
        await ativarPush({ lista, streamings })
        setPushAtivo(true)
      }
    } catch (e) {
      setErro(e.message)
    } finally {
      setOcupado(false)
    }
  }

  return (
    <div className="painel painel-avisos">
      <div>
        <strong>Avisos no celular</strong>
        <p className="dica">
          {pushAtivo
            ? 'Ligados. Uma vez por dia eu checo as novidades e te aviso, mesmo com o app fechado.'
            : 'Receba os avisos mesmo com o app fechado.'}
        </p>
        {!suporte.ok && !pushAtivo && <p className="dica">{suporte.motivo}</p>}
        {erro && <p className="dica erro" role="alert">{erro}</p>}
      </div>
      <button
        className={pushAtivo ? 'btn btn-escuro' : 'btn btn-cheio'}
        onClick={alternar}
        disabled={ocupado || (!suporte.ok && !pushAtivo)}
      >
        {ocupado ? 'Aguarde…' : pushAtivo ? 'Desligar' : 'Ligar avisos'}
      </button>
    </div>
  )
}

// "agora há pouco", "há 3 h", "ontem", "02/12"
function quando(iso) {
  const minutos = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  if (minutos < 2) return 'agora há pouco'
  if (minutos < 60) return `há ${minutos} min`
  const horas = Math.round(minutos / 60)
  if (horas < 24) return `há ${horas} h`
  if (horas < 48) return 'ontem'
  return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
}
