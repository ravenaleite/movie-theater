// Recebe a inscrição de avisos de um aparelho e guarda no Netlify Blobs.
// POST   /.netlify/functions/inscricao  { subscription, lista, streamings }  → liga ou atualiza
// DELETE /.netlify/functions/inscricao  { endpoint }                        → desliga
//
// Cada aparelho vira um registro com: a inscrição, a Minha lista, os streamings
// marcados e o "estado" da última checagem (usado pela função verificar-novidades).

import { getStore } from '@netlify/blobs'
import { createHash } from 'node:crypto'

export const LOJA = 'inscricoes-push'
const MAX_BYTES = 200_000
const MAX_ITENS = 500
const MAX_STREAMINGS = 60

export const chaveDoAparelho = (endpoint) => createHash('sha256').update(endpoint).digest('hex')

const resposta = (status, corpo) =>
  new Response(JSON.stringify(corpo), { status, headers: { 'content-type': 'application/json' } })

export default async (req) => {
  if (!origemPermitida(req)) return resposta(403, { erro: 'Origem não permitida.' })
  if (!['POST', 'DELETE'].includes(req.method)) return resposta(405, { erro: 'Use POST ou DELETE.' })

  const texto = await req.text()
  if (texto.length > MAX_BYTES) return resposta(413, { erro: 'Dados grandes demais.' })

  let corpo
  try {
    corpo = JSON.parse(texto)
  } catch {
    return resposta(400, { erro: 'JSON inválido.' })
  }

  const loja = getStore(LOJA)

  if (req.method === 'DELETE') {
    if (!enderecoValido(corpo?.endpoint)) return resposta(400, { erro: 'Endpoint inválido.' })
    await loja.delete(chaveDoAparelho(corpo.endpoint))
    return resposta(200, { ok: true })
  }

  const { subscription, lista, streamings } = corpo ?? {}
  if (!inscricaoValida(subscription)) return resposta(400, { erro: 'Inscrição inválida.' })
  if (!Array.isArray(lista) || lista.length > MAX_ITENS) return resposta(400, { erro: 'Lista inválida.' })
  if (!Array.isArray(streamings) || streamings.length > MAX_STREAMINGS) {
    return resposta(400, { erro: 'Streamings inválidos.' })
  }

  // Guarda só os campos conhecidos, com tipos conferidos
  const itens = lista
    .filter((f) => Number.isInteger(f?.id) && ['movie', 'tv'].includes(f?.tipo ?? 'movie'))
    .map((f) => ({
      id: f.id,
      tipo: f.tipo ?? 'movie',
      title: String(f.title ?? '').slice(0, 200),
      poster_path: typeof f.poster_path === 'string' ? f.poster_path.slice(0, 100) : null,
      visto: Boolean(f.visto),
    }))
  const servicos = streamings.filter(Number.isInteger)

  const chave = chaveDoAparelho(subscription.endpoint)
  const antes = await loja.get(chave, { type: 'json' })
  const agora = new Date().toISOString()

  await loja.setJSON(chave, {
    subscription: {
      endpoint: subscription.endpoint,
      keys: { p256dh: subscription.keys.p256dh, auth: subscription.keys.auth },
    },
    lista: itens,
    streamings: servicos,
    estado: antes?.estado ?? {},
    criadoEm: antes?.criadoEm ?? agora,
    atualizadoEm: agora,
  })

  return resposta(200, { ok: true })
}

function enderecoValido(endpoint) {
  try {
    return typeof endpoint === 'string' && endpoint.length < 1000 && new URL(endpoint).protocol === 'https:'
  } catch {
    return false
  }
}

function inscricaoValida(s) {
  return (
    enderecoValido(s?.endpoint) &&
    typeof s?.keys?.p256dh === 'string' &&
    typeof s?.keys?.auth === 'string' &&
    s.keys.p256dh.length < 200 &&
    s.keys.auth.length < 100
  )
}

// Só aceita pedidos vindos do próprio site (o Netlify preenche URL, DEPLOY_URL...)
function origemPermitida(req) {
  const origem = req.headers.get('origin')
  if (!origem) return true // pedidos sem Origin (curl, testes) seguem as outras checagens
  const permitidas = [process.env.URL, process.env.DEPLOY_URL, process.env.DEPLOY_PRIME_URL].filter(Boolean)
  if (permitidas.length === 0) return true // rodando local, fora do Netlify
  return permitidas.includes(origem) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origem)
}
