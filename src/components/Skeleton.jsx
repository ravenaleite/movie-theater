// Cartões cinza "piscando" enquanto os filmes carregam.
export function SkeletonGrade({ quantidade = 6 }) {
  return (
    <div className="grade" aria-busy="true" aria-label="Carregando filmes">
      {Array.from({ length: quantidade }, (_, i) => (
        <div key={i} className="card" aria-hidden="true">
          <div className="skeleton skeleton-poster" />
          <div className="skeleton skeleton-linha" />
          <div className="skeleton skeleton-linha curta" />
          <div className="skeleton skeleton-botao" />
        </div>
      ))}
    </div>
  )
}

export function SkeletonFilme() {
  return (
    <div className="filme" aria-busy="true" aria-label="Carregando filme">
      <div className="skeleton" style={{ height: 230, borderRadius: 0 }} />
      <div className="filme-cabecalho">
        <div className="skeleton" style={{ width: 110, height: 165, borderRadius: 10 }} />
        <div style={{ flex: 1 }}>
          <div className="skeleton skeleton-linha" style={{ height: 22, width: '80%' }} />
          <div className="skeleton skeleton-linha curta" />
        </div>
      </div>
      <div className="bloco">
        <div className="skeleton skeleton-linha" />
        <div className="skeleton skeleton-linha" />
        <div className="skeleton skeleton-linha curta" />
      </div>
    </div>
  )
}
