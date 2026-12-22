import type { CapacitorConfig } from '@capacitor/cli'
const config: CapacitorConfig = {
  appId: 'com.oneos.executive',
  appName: 'ONE OS',
  webDir: 'dist',
  android: { allowMixedContent: false, backgroundColor: '#F4F4F4' },
  plugins: {
    SystemBars: { insetsHandling: 'native', style: 'LIGHT', initialViewportFitValueHint: 'auto' },
    SplashScreen: { launchShowDuration: 900, launchAutoHide: true, backgroundColor: '#033A4C', showSpinner: false, androidScaleType: 'CENTER_CROP' },
    StatusBar: { style: 'LIGHT', backgroundColor: '#F4F4F4', overlaysWebView: false },
  },
}
export default config
