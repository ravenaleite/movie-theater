import { useTitulo } from '../hooks/useTitulo.js'
// Página de créditos: o aviso do TMDB é obrigatório pelos termos da API,
// então ele fica aqui, longe da tela principal.
export default function Creditos() {
  useTitulo('Créditos')
  return (
    <section className="creditos">
      <header className="topo">
        <h1 className="titulo-pagina">Créditos</h1>
      </header>

      <a href="https://www.themoviedb.org" target="_blank" rel="noreferrer">
        <img
          className="logo-tmdb"
          src="https://www.themoviedb.org/assets/2/v4/logos/v2/blue_short-8e7b30f73a4020692ccca9c88bafe5dcb6f8a62a4c6bc55cd9ba82bb2cd95f6c.svg"
          alt="TMDB"
          width="160"
        />
      </a>
      <p>Este produto usa a API do TMDB, mas não é endossado nem certificado pelo TMDB.</p>
      <p>Dados de onde assistir: JustWatch.</p>
      <p>Movie Theater — criado por Ravena Leite, 2026.</p>
    </section>
  )
}
