import { Outlet, ScrollRestoration, useLocation } from 'react-router'
import Decor from './components/decor/Decor'
import AskDialog from './components/layout/AskDialog'
import Header from './components/layout/Header'
import Footer from './components/layout/Footer'
import PreviewBar from './components/layout/PreviewBar'
import Terminal from './components/terminal/Terminal'
import { useAdminShortcut } from './hooks/useAdminShortcut'
import { useCanonical } from './hooks/useCanonical'
import { useRefCodeCleanup } from './hooks/useRefCodeCleanup'
import { useThemeAttribute } from './hooks/useThemeAttribute'
import { useLeaveGuard } from './hooks/useUnsavedChanges'
import { useFeatures } from './site/features'
import { closeTerminal, openTerminal, useTerminal } from './site/terminal'

/** Ramen runt alla sidor. Själva sidorna står i router.tsx och visas där <Outlet /> är. */
export default function App() {
  const terminal = useTerminal()
  const features = useFeatures()
  // Admin har en egen ram, se AdminLayout.tsx.
  const inAdmin = useLocation().pathname.startsWith('/admin')
  useRefCodeCleanup()
  useCanonical()
  useLeaveGuard()
  useAdminShortcut()
  useThemeAttribute()
  return (
    <>
      {!inAdmin && <Header onTerminal={openTerminal} />}
      <main>
        {/* Pyntet hör till ramen, så att en ny sida får det av sig själv. Admin är alltid neutralt, som i useThemeAttribute. */}
        {!inAdmin && <Decor />}
        <Outlet />
      </main>
      {!inAdmin && <Footer />}
      <PreviewBar />
      {features.terminal && terminal && <Terminal onExit={closeTerminal} />}
      <AskDialog />
      {/* Ny sida börjar överst, bakåt går till där man var, och /#projekt scrollar till sektionen. */}
      <ScrollRestoration />
    </>
  )
}
