import type { CapacitorConfig } from '@capacitor/cli'

/* Android app: the same Vite build that Vercel serves, bundled into the APK so it opens instantly
   and works offline. Data and sign-in are saved on the phone, like the browser version. */
const config: CapacitorConfig = {
  appId: 'com.jetsetterss.studio',
  appName: 'Jetsetterss',
  webDir: 'dist',
  android: {
    // App scheme https://localhost keeps localStorage and client-side routes working.
    allowMixedContent: false,
    backgroundColor: '#F4F4F4',
  },
  plugins: {
    // Keep the web view inside the status and gesture bars (no content under the clock or the home bar).
    SystemBars: { insetsHandling: 'native', style: 'LIGHT', initialViewportFitValueHint: 'auto' },
    SplashScreen: {
      launchShowDuration: 900,
      launchAutoHide: true,
      backgroundColor: '#055B75',
      showSpinner: false,
      androidScaleType: 'CENTER_CROP',
    },
    StatusBar: {
      style: 'LIGHT', // dark text on the light canvas
      backgroundColor: '#F4F4F4',
      overlaysWebView: false,
    },
  },
}

export default config
