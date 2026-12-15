import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './styles/main.css'
import './styles/extra.css'
import App from './App'
import { SiteProvider } from './lib/content'
import { StoreProvider } from './lib/store'
import { AuthProvider } from './lib/auth'
import { ToastProvider, BarProvider } from './components/ui'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <SiteProvider>
        <StoreProvider>
          <AuthProvider>
            <ToastProvider>
              <BarProvider>
                <App />
              </BarProvider>
            </ToastProvider>
          </AuthProvider>
        </StoreProvider>
      </SiteProvider>
    </BrowserRouter>
  </React.StrictMode>,
)

/* images are kept in the browser (see public/sw.js) so a returning visitor never downloads them again */
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => {}) })
}
