import { lazy, Suspense, useState } from 'react'
import { Route, Routes } from 'react-router'
import Header from './components/layout/Header'
import Footer from './components/layout/Footer'
import HomePage from './pages/HomePage'
import ProjectPage from './pages/ProjectPage'
import Terminal from './components/terminal/Terminal'
import { useCanonical } from './hooks/useCanonical'
import { useRefCodeCleanup } from './hooks/useRefCodeCleanup'
import { useTranslation } from 'react-i18next'

// Egen chunk: besökare laddar aldrig ner adminsidan.
const AdminHomePage = lazy(() => import('./pages/AdminHomePage'))
const AdminStatsPage = lazy(() => import('./pages/AdminStatsPage'))
const AdminProjectsPage = lazy(() => import('./pages/AdminProjectsPage'))
const AdminProjectEditPage = lazy(() => import('./pages/AdminProjectEditPage'))
const AdminJobsPage = lazy(() => import('./pages/AdminJobsPage'))
const AdminJobPage = lazy(() => import('./pages/AdminJobPage'))
const AdminInboxPage = lazy(() => import('./pages/AdminInboxPage'))

export default function App() {
  const { t } = useTranslation()
  const [terminal, setTerminal] = useState(false)
  useRefCodeCleanup()
  useCanonical()
  const adminFallback = <p className="container muted">{t('common.loading')}</p>
  return (
    <>
      <Header onTerminal={() => setTerminal(true)} />
      <main>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/projects/:slug" element={<div className="container"><ProjectPage /></div>} />
          <Route path="/admin" element={<Suspense fallback={adminFallback}><AdminHomePage /></Suspense>} />
          <Route path="/admin/stats" element={<Suspense fallback={adminFallback}><AdminStatsPage /></Suspense>} />
          <Route path="/admin/inbox" element={<Suspense fallback={adminFallback}><AdminInboxPage /></Suspense>} />
          <Route path="/admin/jobs" element={<Suspense fallback={adminFallback}><AdminJobsPage /></Suspense>} />
          <Route path="/admin/jobs/:id" element={<Suspense fallback={adminFallback}><AdminJobPage /></Suspense>} />
          <Route path="/admin/projects" element={<Suspense fallback={adminFallback}><AdminProjectsPage /></Suspense>} />
          <Route path="/admin/projects/new" element={<Suspense fallback={adminFallback}><AdminProjectEditPage /></Suspense>} />
          <Route path="/admin/projects/:slug" element={<Suspense fallback={adminFallback}><AdminProjectEditPage /></Suspense>} />
          <Route path="*" element={<p className="container">{t('app.notFound')}</p>} />
        </Routes>
      </main>
      <Footer />
      {terminal && <Terminal onExit={() => setTerminal(false)} />}
    </>
  )
}
