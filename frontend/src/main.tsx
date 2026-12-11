import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { AuthProvider } from './auth/AuthContext'
import AppRoutes from './routes/AppRoutes'
import { syncSiteFont } from './theme/fontTheme'
import { syncSitePalette } from './theme/syncSitePalette'
import './index.css'

syncSitePalette()
syncSiteFont()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
