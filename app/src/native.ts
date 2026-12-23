import { isOverlayStep } from './components/overlay'
/* Native-only behaviour for the Android app. On the web every call here is a no-op. */
import { Capacitor } from '@capacitor/core'

export const isNative = Capacitor.isNativePlatform()

export async function setupNative() {
  if (!isNative) return
  document.documentElement.classList.add('native')
  const [{ App }, { StatusBar, Style }] = await Promise.all([import('@capacitor/app'), import('@capacitor/status-bar')])

  StatusBar.setStyle({ style: Style.Light }).catch(() => {})
  StatusBar.setBackgroundColor({ color: '#F4F4F4' }).catch(() => {})

  // Android back button: close an open sheet or modal first, then go back, and leave the app from a home screen.
  App.addListener('backButton', ({ canGoBack }) => {
    const url = new URL(window.location.href)
    if (url.searchParams.has('modal')) {
      if (isOverlayStep()) { window.history.back(); return }
      url.searchParams.delete('modal')
      window.history.replaceState(window.history.state, '', url.pathname + (url.search || '') + url.hash)
      window.dispatchEvent(new PopStateEvent('popstate'))
      return
    }
    const escapable = document.querySelector('.sheet-scrim, .scrim')
    if (escapable) { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); return }
    const home = ['/', '/app', '/sign-in'].includes(url.pathname)
    if (canGoBack && !home) window.history.back()
    else App.exitApp()
  })
}
