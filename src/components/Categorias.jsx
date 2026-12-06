import { CATEGORIAS } from '../services/tmdb.js'

// Botões Filmes · Séries · Documentários
export default function Categorias({ valor, onMudar }) {
  return (
    <div className="categorias" role="group" aria-label="Categoria">
      {CATEGORIAS.map((c) => (
        <button
          key={c.id}
          className={valor === c.id ? 'categoria ativa' : 'categoria'}
          aria-pressed={valor === c.id}
          onClick={() => onMudar(c.id)}
        >
          {c.nome}
        </button>
      ))}
    </div>
  )
}
