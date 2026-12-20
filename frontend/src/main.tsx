import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Schriften liegen im Projekt (keine Google-Server). Nur lateinische Zeichen inkl. Umlaute.
import '@fontsource/atkinson-hyperlegible/latin-400.css'
import '@fontsource/atkinson-hyperlegible/latin-700.css'
import '@fontsource/bagel-fat-one/latin-400.css'
import '@fontsource/caveat/latin-500.css'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
