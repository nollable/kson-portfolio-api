import { lazy, Suspense, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import Header from './components/layout/Header'
import Footer from './components/layout/Footer'
import HomePage from './pages/HomePage'
import ProjectPage from './pages/ProjectPage'
import Terminal from './components/terminal/Terminal'

// Egen chunk: besökare laddar aldrig ner adminsidan.
const AdminStatsPage = lazy(() => import('./pages/AdminStatsPage'))

export default function App() {
  const [terminal, setTerminal] = useState(false)
  return (
    <>
      <Header onTerminal={() => setTerminal(true)} />
      <main>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/projects/:slug" element={<div className="container"><ProjectPage /></div>} />
          <Route path="/admin" element={<Navigate to="/admin/stats" replace />} />
          <Route path="/admin/stats" element={<Suspense fallback={<p className="container muted">Laddar...</p>}><AdminStatsPage /></Suspense>} />
          <Route path="*" element={<p className="container">Sidan finns inte.</p>} />
        </Routes>
      </main>
      <Footer />
      {terminal && <Terminal onExit={() => setTerminal(false)} />}
    </>
  )
}
