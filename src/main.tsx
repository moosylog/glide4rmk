import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { applyStoredTheme } from './ui/shared/theme'
import { MessageHost } from './ui/shared/messages/MessageHost'
import { CrashGuard } from './ui/CrashScreen'
import { startAssistant } from './ui/webmcp'

applyStoredTheme()
// WebMCP: the tools are listed from page load, with or without a keyboard (ADR 0090).
startAssistant()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* A render error shows the crash screen; messages stay, for Guard's word on its download. */}
    <CrashGuard>
      <App />
    </CrashGuard>
    <MessageHost />
  </StrictMode>,
)
