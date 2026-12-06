// Avisos no celular mesmo com o app fechado (Web Push).
//
// Como funciona:
// 1. o navegador cria uma "inscrição" (um endereço só deste aparelho)
// 2. o app manda a inscrição + Minha lista + streamings para a função do Netlify
// 3. todo dia uma função agendada checa as novidades e manda o aviso para esse endereço
// 4. o service worker (public/sw.js) mostra a notificação, mesmo com o app fechado

const CHAVE_PUBLICA = import.meta.env.VITE_VAPID_PUBLIC_KEY
const ENDERECO = '/.netlify/functions/inscricao'

const ehIphone = () => /iPhone|iPad|iPod/.test(navigator.userAgent)
const instaladoNaTela = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true

// App de computador (Electron) abre o site como arquivo: lá não há service worker nem push.
// As Novidades continuam funcionando, com o aviso do Windows enquanto o app está aberto.
export const ehAppDeComputador = () => window.location.protocol === 'file:'

// Diz se dá para ativar os avisos neste aparelho, e por quê não
export function suportePush() {
  if (ehAppDeComputador()) {
    return { ok: false, oculto: true, motivo: 'O app de computador avisa enquanto está aberto.' }
  }
  if (ehIphone() && !instaladoNaTela()) {
    return {
      ok: false,
      motivo: 'No iPhone, primeiro instale o app: toque em Compartilhar › Adicionar à Tela de Início, e abra o Movie Theater por lá.',
    }
  }
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
    return { ok: false, motivo: 'Este navegador não aceita notificações. Tente o Chrome, o Edge ou o Firefox.' }
  }
  if (!CHAVE_PUBLICA) {
    return { ok: false, motivo: 'Falta configurar VITE_VAPID_PUBLIC_KEY (veja o README).' }
  }
  if (Notification.permission === 'denied') {
    return { ok: false, motivo: 'As notificações estão bloqueadas. Libere nas configurações do navegador para este site.' }
  }
  return { ok: true }
}

export function registrarServiceWorker() {
  if (ehAppDeComputador() || !('serviceWorker' in navigator)) return Promise.resolve(null)
  return navigator.serviceWorker.register('/sw.js').catch(() => null)
}

export async function inscricaoAtual() {
  if (!('serviceWorker' in navigator)) return null
  const registro = await navigator.serviceWorker.getRegistration()
  return (await registro?.pushManager.getSubscription()) ?? null
}

export async function ativarPush(dados) {
  const permissao = await Notification.requestPermission()
  if (permissao !== 'granted') {
    throw new Error('Sem permissão, não dá para mandar avisos. Você pode liberar depois nas configurações do navegador.')
  }

  await registrarServiceWorker()
  const registro = await navigator.serviceWorker.ready
  const inscricao =
    (await registro.pushManager.getSubscription()) ??
    (await registro.pushManager.subscribe({
      userVisibleOnly: true, // todo push vira uma notificação visível
      applicationServerKey: base64ParaBytes(CHAVE_PUBLICA),
    }))

  try {
    await enviar(inscricao, dados)
  } catch (e) {
    await inscricao.unsubscribe().catch(() => {})
    throw e
  }
}

// Chamado quando a Minha lista ou os streamings mudam
export async function sincronizarPush(dados) {
  const inscricao = await inscricaoAtual()
  if (inscricao) await enviar(inscricao, dados)
}

export async function desativarPush() {
  const inscricao = await inscricaoAtual()
  if (!inscricao) return
  await fetch(ENDERECO, {
    method: 'DELETE',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ endpoint: inscricao.endpoint }),
  }).catch(() => {})
  await inscricao.unsubscribe()
}

async function enviar(inscricao, { lista, streamings }) {
  // Manda só o necessário de cada título
  const itens = lista.map(({ id, tipo, title, poster_path, visto }) => ({
    id,
    tipo: tipo ?? 'movie',
    title,
    poster_path: poster_path ?? null,
    visto: Boolean(visto),
  }))

  let resposta
  try {
    resposta = await fetch(ENDERECO, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ subscription: inscricao.toJSON(), lista: itens, streamings }),
    })
  } catch {
    resposta = null
  }
  if (!resposta?.ok) {
    throw new Error('Não consegui falar com o servidor de avisos. Ele só funciona no site publicado no Netlify.')
  }
}

// A chave pública VAPID vem em base64 "de URL"; o navegador quer bytes
function base64ParaBytes(base64) {
  const preenchido = (base64 + '='.repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')
  return Uint8Array.from(atob(preenchido), (c) => c.charCodeAt(0))
}
