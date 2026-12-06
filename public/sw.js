// Service worker do Movie Theater.
// Ele roda em segundo plano, mesmo com o app fechado, e só faz duas coisas:
// 1. mostrar a notificação quando o servidor manda um aviso (push)
// 2. abrir o app na página certa quando a pessoa toca no aviso

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (evento) => evento.waitUntil(self.clients.claim()))

self.addEventListener('push', (evento) => {
  let dados = {}
  try {
    dados = evento.data ? evento.data.json() : {}
  } catch {
    dados = { titulo: evento.data ? evento.data.text() : '' }
  }

  evento.waitUntil(
    self.registration.showNotification(dados.titulo || 'Movie Theater', {
      body: dados.texto || '',
      icon: dados.icone || '/icone-192.png',
      badge: '/icone-192.png',
      tag: dados.id,
      data: { link: dados.link || '/novidades' },
    })
  )
})

self.addEventListener('notificationclick', (evento) => {
  evento.notification.close()
  const url = new URL(evento.notification.data?.link || '/', self.location.origin).href

  evento.waitUntil(
    (async () => {
      const janelas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      const aberta = janelas.find((j) => j.url.startsWith(self.location.origin))
      if (aberta) {
        await aberta.focus()
        return aberta.navigate(url)
      }
      return self.clients.openWindow(url)
    })()
  )
})
