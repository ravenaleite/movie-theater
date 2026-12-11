import { useEffect } from 'react'

// Muda o título da aba do navegador: "Minha lista · Movie Theater".
// Sem texto, volta para só "Movie Theater".
export function useTitulo(texto) {
  useEffect(() => {
    document.title = texto ? `${texto} · Movie Theater` : 'Movie Theater'
  }, [texto])
}
