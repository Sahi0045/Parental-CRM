import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import './mobile.css' // phone layout, after every screen's styles
import { setupNative } from './native'

setupNative()

// After a new release, a tab opened earlier may ask for a screen file that no longer exists: reload once to get the new version.
window.addEventListener('vite:preloadError', (e) => {
  e.preventDefault()
  const k = 'jetsetterss-reloaded'
  if (sessionStorage.getItem(k) !== location.pathname) { sessionStorage.setItem(k, location.pathname); location.reload() }
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
