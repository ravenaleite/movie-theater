import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocalStorage } from './useLocalStorage.js'
import { tmdb, IMG } from '../services/tmdb.js'
import { verificarNovidades } from '../services/novidades.js'

const INTERVALO = 3 * 60 * 60 * 1000 // checa no máximo a cada 3 horas
const MAX_NOTIFICACOES = 60

// Checa as novidades ao abrir o app e de tempos em tempos, e guarda os avisos
export function useNovidades(lista, streamings, pushAtivo) {
  const [notificacoes, setNotificacoes] = useLocalStorage('movie-theater:notificacoes', [])
  const [estado, setEstado] = useLocalStorage('movie-theater:novidades-estado', {})
  const [verificando, setVerificando] = useState(false)
  const [erro, setErro] = useState('')
  const rodando = useRef(false)

  // A checagem lê sempre os dados mais recentes, sem precisar recriar a função
  const atual = useRef({})
  atual.current = { lista, streamings, estado, pushAtivo }

  const verificar = useCallback(
    async (forcar = false) => {
      if (rodando.current) return
      const ultima = atual.current.estado.verificadoEm
      if (!forcar && ultima && Date.now() - new Date(ultima).getTime() < INTERVALO) return

      rodando.current = true
      setVerificando(true)
      setErro('')
      try {
        const { lista, streamings, estado, pushAtivo } = atual.current
        const { novas, estado: novo } = await verificarNovidades(tmdb, { lista, streamings, estado })
        setEstado(novo)
        if (novas.length) {
          setNotificacoes((antes) => {
            const ids = new Set(antes.map((n) => n.id))
            const ineditas = novas.filter((n) => !ids.has(n.id)).map((n) => ({ ...n, lida: false }))
            return [...ineditas, ...antes].slice(0, MAX_NOTIFICACOES)
          })
          // Com os avisos no celular ligados, quem avisa é o servidor (evita aviso repetido)
          if (!pushAtivo) avisarNoNavegador(novas)
        }
      } catch (e) {
        setErro(e.message)
      } finally {
        rodando.current = false
        setVerificando(false)
      }
    },
    [setEstado, setNotificacoes]
  )

  useEffect(() => {
    verificar()
    const timer = setInterval(() => verificar(), 30 * 60 * 1000)
    return () => clearInterval(timer)
  }, [verificar])

  const marcarTodasLidas = useCallback(
    () => setNotificacoes((antes) => (antes.some((n) => !n.lida) ? antes.map((n) => ({ ...n, lida: true })) : antes)),
    [setNotificacoes]
  )

  return {
    notificacoes,
    naoLidas: notificacoes.filter((n) => !n.lida).length,
    verificadoEm: estado.verificadoEm,
    verificando,
    erro,
    verificarAgora: () => verificar(true),
    marcarTodasLidas,
    limpar: () => setNotificacoes([]),
  }
}

// Notificação do sistema enquanto o app está aberto (se a pessoa já deu permissão)
async function avisarNoNavegador(novas) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return
  const registro = await navigator.serviceWorker?.getRegistration().catch(() => null)
  for (const n of novas.slice(0, 3)) {
    const opcoes = { body: n.texto, icon: IMG(n.poster, 'w185') ?? '/icone-192.png', tag: n.id, data: { link: n.link } }
    if (registro) registro.showNotification(n.titulo, opcoes)
    else new Notification(n.titulo, opcoes)
  }
}
