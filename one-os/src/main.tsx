import { StrictMode, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, useNavigate } from 'react-router-dom'
import '@fontsource-variable/outfit'
import './tokens.css'
import './app.css'
import App from './App'
import { StoreProvider } from './store'
import { setupNative } from './native'

function Native() {
  const nav = useNavigate()
  useEffect(() => { setupNative(n => nav(n)) }, [])
  return null
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <StoreProvider>
        <Native />
        <App />
      </StoreProvider>
    </BrowserRouter>
  </StrictMode>,
)
