import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { installUrduFont } from './adapters/urduFont'
import { I18nProvider } from './i18n/I18nProvider'

// Adds the @font-face rule for the bundled Naskh font. The browser downloads the file only when Urdu is shown.
installUrduFont()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nProvider>
      <App />
    </I18nProvider>
  </StrictMode>,
)
