import { NavLink } from 'react-router-dom'

export default function TabBar({ naoLidas = 0 }) {
  return (
    <nav className="tabbar" aria-label="Navegação principal">
      <NavLink to="/" end className="tab">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-4-4" />
        </svg>
        Buscar
      </NavLink>
      <NavLink to="/streaming" className="tab">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="5" width="18" height="12" rx="2" />
          <path d="M8 21h8" />
        </svg>
        Streaming
      </NavLink>
      <NavLink to="/match" className="tab">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 20s-7-4.3-9-8.7C1.7 8.3 3.6 5 6.8 5c1.9 0 3.3 1.1 4.2 2.4C11.9 6.1 13.3 5 15.2 5c3.2 0 5.1 3.3 3.8 6.3C17 15.7 12 20 12 20z" />
        </svg>
        Match
      </NavLink>
      <NavLink to="/novidades" className="tab" aria-label={naoLidas ? `Novidades, ${naoLidas} não lidas` : 'Novidades'}>
        <span className="tab-icone">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" />
            <path d="M10 21h4" />
          </svg>
          {naoLidas > 0 && <span className="contador-aviso" aria-hidden="true">{naoLidas > 9 ? '9+' : naoLidas}</span>}
        </span>
        Novidades
      </NavLink>
      <NavLink to="/lista" className="tab">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 3h12v18l-6-4-6 4z" />
        </svg>
        Minha lista
      </NavLink>
    </nav>
  )
}
