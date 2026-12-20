import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router'
import { AuthProvider } from './auth/AuthProvider'
import Layout from './components/Layout'
import RequireAuth from './components/RequireAuth'
import { GameProvider } from './game/GameProvider'
import BirthdayPage from './pages/BirthdayPage'
import EmailPage from './pages/EmailPage'
import FakeLoginPage from './pages/FakeLoginPage'
import HallOfFamePage from './pages/HallOfFamePage'
import HubPage from './pages/HubPage'
import LoginPage from './pages/LoginPage'
import NamePage from './pages/NamePage'
import NotFoundPage from './pages/NotFoundPage'
import PasswordPage from './pages/PasswordPage'
import PhonePage from './pages/PhonePage'
import ProfilePage from './pages/ProfilePage'
import RewardPage from './pages/RewardPage'
import RunDetailPage from './pages/RunDetailPage'
import StartPage from './pages/StartPage'
import TermsPage from './pages/TermsPage'
import UsernamePage from './pages/UsernamePage'

// Der Globus bringt Kartendaten mit und wird erst geladen, wenn man ihn braucht.
const AddressPage = lazy(() => import('./pages/AddressPage'))

/** Alle Adressen der App und welche Seite dort angezeigt wird. */
export function AppRoutes() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<StartPage />} />

        <Route path="/spiel/login" element={<FakeLoginPage />} />
        <Route path="/spiel" element={<HubPage />} />
        <Route path="/spiel/name" element={<NamePage />} />
        <Route path="/spiel/passwort" element={<PasswordPage />} />
        <Route path="/spiel/username" element={<UsernamePage />} />
        <Route path="/spiel/geburtstag" element={<BirthdayPage />} />
        <Route path="/spiel/telefon" element={<PhonePage />} />
        <Route path="/spiel/email" element={<EmailPage />} />
        <Route
          path="/spiel/adresse"
          element={
            <Suspense fallback={<p>Die Erde wird geladen …</p>}>
              <AddressPage />
            </Suspense>
          }
        />
        <Route path="/spiel/agb" element={<TermsPage />} />
        <Route path="/geschafft/:runId" element={<RewardPage />} />

        <Route path="/hall-of-fame" element={<HallOfFamePage />} />
        <Route path="/hall-of-fame/:runId" element={<RunDetailPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/profil"
          element={
            <RequireAuth>
              <ProfilePage />
            </RequireAuth>
          }
        />

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}

/**
 * Wurzel der App: Router, Anmeldung und Spielstand.
 *
 * `useTransitions={false}` sorgt dafür, dass Seitenwechsel sofort passieren.
 * Sonst greift z. B. beim Abmelden zuerst der Login-Schutz der Profilseite,
 * bevor die Weiterleitung zur Startseite ankommt.
 */
export default function App() {
  return (
    <BrowserRouter useTransitions={false}>
      <AuthProvider>
        <GameProvider>
          <AppRoutes />
        </GameProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
