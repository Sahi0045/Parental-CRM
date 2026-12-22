// Android integration via Capacitor: hardware back button, status bar colours that follow the theme, splash.
import { Capacitor } from '@capacitor/core'
import { App } from '@capacitor/app'
import { StatusBar, Style } from '@capacitor/status-bar'
import { SplashScreen } from '@capacitor/splash-screen'

export const isNative = Capacitor.isNativePlatform()
const ROOTS = ['/', '/hq', '/welcome', '/signed-out']

function syncBars() {
  const bg = getComputedStyle(document.documentElement).getPropertyValue('--one-canvas').trim() || '#f4f4f4'
  const dark = parseInt(bg.replace('#', '').slice(0, 2), 16) < 128
  StatusBar.setStyle({ style: dark ? Style.Dark : Style.Light }).catch(() => {})
  StatusBar.setBackgroundColor({ color: bg }).catch(() => {})
}

let done = false
export function setupNative(navigate: (to: number) => void) {
  if (!isNative || done) return
  done = true
  document.documentElement.classList.add('native')
  App.addListener('backButton', ({ canGoBack }) => {
    const open = document.querySelector('.scrim, .sheet-scrim')
    if (open) { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); (open as HTMLElement).click(); return }
    if (!canGoBack || ROOTS.includes(location.pathname)) App.exitApp(); else navigate(-1)
  })
  syncBars()
  window.addEventListener('one-theme', () => setTimeout(syncBars, 30))
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => setTimeout(syncBars, 30))
  setTimeout(() => SplashScreen.hide().catch(() => {}), 300)
}
