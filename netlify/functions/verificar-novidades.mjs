// Função agendada: todo dia às 8h (horário de Brasília) checa as novidades de cada
// aparelho inscrito e manda os avisos, mesmo com o app fechado.
// Para rodar na hora (teste): painel do Netlify › Functions › verificar-novidades › Run now.

import * as webpush from 'web-push'
import { getStore } from '@netlify/blobs'
import { criarTmdb, IMG } from '../../src/services/tmdbBase.js'
import { verificarNovidades } from '../../src/services/novidades.js'
import { LOJA } from './inscricao.mjs'

export const config = { schedule: '0 11 * * *' } // 11h UTC = 8h em Brasília

const MAX_AVISOS = 3 // por aparelho, por dia: mais que isso vira um resumo

export default async () => {
  const publica = process.env.VITE_VAPID_PUBLIC_KEY
  const privada = process.env.VAPID_PRIVATE_KEY
  const contato = process.env.VAPID_SUBJECT || process.env.URL // endereço do site serve de contato
  if (!publica || !privada || !contato) {
    console.error('Faltam VITE_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY ou a URL do site. Veja o README.')
    return
  }
  webpush.setVapidDetails(contato, publica, privada)

  const api = criarTmdb({ token: process.env.VITE_TMDB_TOKEN, apiKey: process.env.VITE_TMDB_API_KEY })
  const loja = getStore(LOJA)
  const { blobs } = await loja.list()

  let aparelhos = 0
  let enviados = 0
  let removidos = 0

  for (const { key } of blobs) {
    const registro = await loja.get(key, { type: 'json' })
    if (!registro) continue
    aparelhos++

    try {
      const { novas, estado } = await verificarNovidades(api, {
        lista: registro.lista,
        streamings: registro.streamings,
        estado: registro.estado,
      })

      const avisos =
        novas.length > MAX_AVISOS
          ? [
              ...novas.slice(0, MAX_AVISOS - 1),
              {
                id: `resumo:${estado.verificadoEm}`,
                titulo: `Mais ${novas.length - (MAX_AVISOS - 1)} novidades`,
                texto: 'Abra o Movie Theater para ver todas.',
                link: '/novidades',
              },
            ]
          : novas

      let inscricaoMorta = false
      for (const aviso of avisos) {
        try {
          await webpush.sendNotification(
            registro.subscription,
            JSON.stringify({
              id: aviso.id,
              titulo: aviso.titulo,
              texto: aviso.texto,
              link: aviso.link,
              icone: aviso.poster ? IMG(aviso.poster, 'w185') : undefined,
            }),
            { TTL: 24 * 60 * 60 } // se o celular estiver desligado, o aviso espera até 1 dia
          )
          enviados++
        } catch (e) {
          // 404/410: a pessoa desinstalou o app ou bloqueou os avisos
          if (e.statusCode === 404 || e.statusCode === 410) {
            inscricaoMorta = true
            break
          }
          console.error(`Falha ao enviar para ${key.slice(0, 8)}…: ${e.statusCode ?? ''} ${e.message}`)
        }
      }

      if (inscricaoMorta) {
        await loja.delete(key)
        removidos++
      } else {
        await loja.setJSON(key, { ...registro, estado })
      }
    } catch (e) {
      console.error(`Falha ao checar ${key.slice(0, 8)}…: ${e.message}`)
    }
  }

  console.log(`Novidades: ${aparelhos} aparelhos, ${enviados} avisos enviados, ${removidos} inscrições removidas.`)
}
