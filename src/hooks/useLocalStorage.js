import { useEffect, useRef, useState } from 'react'

const EVENTO = 'movie-theater:armazenamento'

// Lê o valor salvo e confere se é do mesmo tipo do valor inicial
function ler(chave, valorInicial) {
  try {
    const salvo = localStorage.getItem(chave)
    if (!salvo) return valorInicial

    const valorLido = JSON.parse(salvo)
    if (Array.isArray(valorInicial)) return Array.isArray(valorLido) ? valorLido : valorInicial
    if (typeof valorInicial === 'string') return typeof valorLido === 'string' ? valorLido : valorInicial
    if (valorLido !== null && typeof valorLido === typeof valorInicial) return valorLido
    return valorInicial
  } catch {
    return valorInicial
  }
}

// Igual ao useState, mas salva o valor no localStorage a cada mudança.
// Telas que usam a mesma chave ficam sincronizadas: marcou um streaming numa,
// as outras (e o sininho de novidades) já enxergam.
export function useLocalStorage(chave, valorInicial) {
  const [valor, setValor] = useState(() => ler(chave, valorInicial))
  // Identifica esta cópia do hook, para ela não reagir ao aviso que ela mesma mandou
  const eu = useRef(Symbol(chave))

  useEffect(() => {
    try {
      const texto = JSON.stringify(valor)
      if (localStorage.getItem(chave) === texto) return
      localStorage.setItem(chave, texto)
      window.dispatchEvent(new CustomEvent(EVENTO, { detail: { chave, origem: eu.current } }))
    } catch {
      // localStorage cheio ou bloqueado: o app continua funcionando sem salvar
    }
  }, [chave, valor])

  useEffect(() => {
    function atualizar(e) {
      // EVENTO: outra tela desta aba mudou; "storage": outra aba do navegador mudou
      if (e.type === EVENTO && e.detail.origem === eu.current) return
      const mudou = e.type === EVENTO ? e.detail.chave : e.key
      if (mudou !== chave) return
      // Lê agora (não depois, dentro do setValor), para pegar exatamente o que foi salvo
      const novo = ler(chave, valorInicial)
      setValor((atual) => (JSON.stringify(novo) === JSON.stringify(atual) ? atual : novo))
    }
    window.addEventListener(EVENTO, atualizar)
    window.addEventListener('storage', atualizar)
    return () => {
      window.removeEventListener(EVENTO, atualizar)
      window.removeEventListener('storage', atualizar)
    }
    // valorInicial costuma ser um [] ou {} novo a cada render: fica de fora de propósito
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave])

  return [valor, setValor]
}
