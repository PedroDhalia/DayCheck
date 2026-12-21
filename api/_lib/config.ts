/**
 * VAPID public key: safe to publish (the browser needs it to subscribe).
 * Must match src/lib/pushConfig.ts. The private key is the VAPID_PRIVATE_KEY
 * environment variable and never leaves the server.
 */
export const VAPID_PUBLIC_KEY =
  'BJZoTrHt0Rv9EBLursf_J4YgfvdThXa4k_6Vdos-FMtxezxmBpcss7vMUNg5sGALArUuxv4tdOGjownpGZ7npso'

/** Contact for the push services (Apple requires a https: or mailto: subject). */
export const DEFAULT_VAPID_SUBJECT = 'https://daycheck-ashen.vercel.app'
