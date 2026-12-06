import { useEffect, useState } from 'react'

// Igual ao useState, mas salva o valor no localStorage a cada mudança.
export function useLocalStorage(chave, valorInicial) {
  const [valor, setValor] = useState(() => {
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
  })

  useEffect(() => {
    try {
      localStorage.setItem(chave, JSON.stringify(valor))
    } catch {
      // localStorage cheio ou bloqueado: o app continua funcionando sem salvar
    }
  }, [chave, valor])

  return [valor, setValor]
}
