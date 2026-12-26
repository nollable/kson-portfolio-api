import { useState } from 'react'
import { Outlet, ScrollRestoration } from 'react-router'
import Header from './components/layout/Header'
import Footer from './components/layout/Footer'
import PreviewBar from './components/layout/PreviewBar'
import Terminal from './components/terminal/Terminal'
import { useCanonical } from './hooks/useCanonical'
import { useRefCodeCleanup } from './hooks/useRefCodeCleanup'

/** Ramen runt alla sidor. Själva sidorna står i router.tsx och visas där <Outlet /> är. */
export default function App() {
  const [terminal, setTerminal] = useState(false)
  useRefCodeCleanup()
  useCanonical()
  return (
    <>
      <Header onTerminal={() => setTerminal(true)} />
      <main>
        <Outlet />
      </main>
      <Footer />
      <PreviewBar />
      {terminal && <Terminal onExit={() => setTerminal(false)} />}
      {/* Ny sida börjar överst, bakåt går till där man var, och /#projekt scrollar till sektionen. */}
      <ScrollRestoration />
    </>
  )
}
