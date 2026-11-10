import {
  combinePresetAndAppleSplashScreens,
  defineConfig,
  minimal2023Preset,
  type AppleDeviceName,
} from '@vite-pwa/assets-generator/config'

/** App background (beige) — fills the iOS icon, maskable icon and splash screens. */
const BACKGROUND = '#F5EFE6'

/** Splash screens only for iPhones that can install PWAs today (no iPads, keeps the build light). */
const IPHONES: AppleDeviceName[] = [
  'iPhone 17 Pro Max',
  'iPhone 17 Pro',
  'iPhone Air',
  'iPhone 17',
  'iPhone 16 Pro Max',
  'iPhone 16 Pro',
  'iPhone 16 Plus',
  'iPhone 16',
  'iPhone 16e',
  'iPhone 15 Pro Max',
  'iPhone 15 Pro',
  'iPhone 15 Plus',
  'iPhone 15',
  'iPhone 14 Pro Max',
  'iPhone 14 Pro',
  'iPhone 14 Plus',
  'iPhone 14',
  'iPhone 13 Pro Max',
  'iPhone 13 Pro',
  'iPhone 13',
  'iPhone 13 mini',
  'iPhone 12 Pro Max',
  'iPhone 12',
  'iPhone 12 mini',
  'iPhone 11 Pro Max',
  'iPhone 11',
  'iPhone XS Max',
  'iPhone X',
  'iPhone 8 Plus',
  'iPhone SE 4.7"',
]

export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: combinePresetAndAppleSplashScreens(
    {
      ...minimal2023Preset,
      // The SVG already has inner margins; fill transparent corners with the app background.
      apple: { ...minimal2023Preset.apple, padding: 0, resizeOptions: { background: BACKGROUND } },
      maskable: { ...minimal2023Preset.maskable, padding: 0, resizeOptions: { background: BACKGROUND } },
    },
    {
      padding: 0.6,
      resizeOptions: { background: BACKGROUND, fit: 'contain' },
      linkMediaOptions: { log: false, addMediaScreen: true, xhtml: false },
      // Explicit name: the default adds "-light" to the <link> href but not to the
      // generated file (assets-generator 2.0), which would 404 on iOS. No dark splash here.
      name: (landscape, size) => `apple-splash-${landscape ? 'landscape' : 'portrait'}-${size.width}x${size.height}.png`,
    },
    IPHONES,
  ),
  images: ['public/favicon.svg'],
})
