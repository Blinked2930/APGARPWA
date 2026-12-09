import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import './index.css'
import App from './App.jsx'

const updateSW = registerSW({
  immediate: true,
  onRegisteredSW(_swUrl, registration) {
    if (!registration) return
    // Check for new builds every 60 seconds and whenever the PWA returns to foreground
    setInterval(() => {
      registration.update()
    }, 60 * 1000)

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        registration.update()
      }
    })
  },
  onNeedRefresh() {
    // Never interrupt an active delivery timer mid-birth; apply immediately when idle
    const hasActiveDelivery = Boolean(localStorage.getItem('deliveryStartTime'))
    if (!hasActiveDelivery) {
      updateSW(true)
    }
  },
})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)