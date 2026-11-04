// Match the issuing backend's environment explicitly, independently of Vite's build mode.
const configuredEnvironment = import.meta.env.VITE_CARD_SECURE_IFRAME
export const secureCardEnvironment = configuredEnvironment === 'sandbox' ? 'sandbox' : 'production'
