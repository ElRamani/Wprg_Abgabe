import { Link, NavLink, Outlet } from 'react-router'
import { useAuth } from '../auth/authContext'
import BackendStatus from './BackendStatus'

/** Rahmen um jede Seite: Kopfzeile, Seiteninhalt, Fußzeile. */
export default function Layout() {
  const { credentials } = useAuth()

  return (
    <div className="app">
      <header className="site-header">
        <Link to="/" className="logo">
          Accounthölle
        </Link>
        <nav aria-label="Hauptnavigation">
          <NavLink to="/hall-of-fame">Hall of Fame</NavLink>
          {credentials ? <NavLink to="/profil">Mein Profil</NavLink> : <NavLink to="/login">Login</NavLink>}
        </nav>
      </header>

      <main className="page">
        <Outlet />
      </main>

      <footer className="site-footer">
        <BackendStatus />
        <p>WPRG-Projekt an der HWR Berlin. Städtedaten: GeoNames (CC BY 4.0), Karte: Natural Earth.</p>
      </footer>
    </div>
  )
}
