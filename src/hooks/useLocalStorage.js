import { useEffect, useState } from 'react'

// Igual ao useState, mas salva o valor no localStorage a cada mudança.
export function useLocalStorage(chave, valorInicial) {
  const [valor, setValor] = useState(() => {
    try {
      const salvo = localStorage.getItem(chave)
      return salvo ? JSON.parse(salvo) : valorInicial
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
