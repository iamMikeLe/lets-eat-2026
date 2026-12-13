import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './shared/theme/fonts.css'
import './index.css'
import { App } from '@/app/App'
import { applyStartingTheme } from '@/shared/theme/theme'

applyStartingTheme()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
