import { createBrowserRouter } from 'react-router'
import App from './App'
import { AppError, NotFound, PageLoading } from './pages/RouteStates'
import HomePage from './pages/HomePage'
import ProjectPage from './pages/ProjectPage'
import FeatureRoute from './site/FeatureRoute'

/**
 * Alla sidor på kson.nu. Håll i synk med nginx.conf, som bara släpper igenom kända adresser.
 *
 * Adminsidorna är egna chunkar (lazy), så besökare laddar aldrig ner dem. Routern väntar tills chunken är
 * hämtad innan den byter sida, så den gamla sidan ligger kvar i stället för att en laddtext blinkar till.
 * HydrateFallback visas bara när man går direkt till en adminsida.
 */
export const router = createBrowserRouter([
  {
    element: <App />,
    errorElement: <AppError />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/projects/:slug', element: <div className="container"><ProjectPage /></div> },
      {
        element: <FeatureRoute feature="mc" />,
        children: [
          { path: '/mc', HydrateFallback: PageLoading, lazy: { Component: async () => (await import('./pages/McPage')).default } },
          { path: '/mc/:slug', HydrateFallback: PageLoading, lazy: { Component: async () => (await import('./pages/McBikePage')).default } },
        ],
      },
      {
        path: '/admin',
        HydrateFallback: PageLoading,
        lazy: { Component: async () => (await import('./components/admin/AdminLayout')).default },
        children: [
          { index: true, HydrateFallback: PageLoading, lazy: { Component: async () => (await import('./pages/AdminHomePage')).default } },
          { path: 'site', HydrateFallback: PageLoading, lazy: { Component: async () => (await import('./pages/AdminSitePage')).default } },
          { path: 'stats', HydrateFallback: PageLoading, lazy: { Component: async () => (await import('./pages/AdminStatsPage')).default } },
          { path: 'inbox', HydrateFallback: PageLoading, lazy: { Component: async () => (await import('./pages/AdminInboxPage')).default } },
          { path: 'jobs', HydrateFallback: PageLoading, lazy: { Component: async () => (await import('./pages/AdminJobsPage')).default } },
          { path: 'jobs/:id', HydrateFallback: PageLoading, lazy: { Component: async () => (await import('./pages/AdminJobPage')).default } },
          { path: 'projects', HydrateFallback: PageLoading, lazy: { Component: async () => (await import('./pages/AdminProjectsPage')).default } },
          { path: 'projects/new', HydrateFallback: PageLoading, lazy: { Component: async () => (await import('./pages/AdminProjectEditPage')).default } },
          { path: 'projects/:slug', HydrateFallback: PageLoading, lazy: { Component: async () => (await import('./pages/AdminProjectEditPage')).default } },
          { path: 'mc', HydrateFallback: PageLoading, lazy: { Component: async () => (await import('./pages/AdminMcPage')).default } },
          { path: 'mc/new', HydrateFallback: PageLoading, lazy: { Component: async () => (await import('./pages/AdminMcEditPage')).default } },
          { path: 'mc/sounds', HydrateFallback: PageLoading, lazy: { Component: async () => (await import('./pages/AdminMcSoundsPage')).default } },
          { path: 'mc/:slug', HydrateFallback: PageLoading, lazy: { Component: async () => (await import('./pages/AdminMcEditPage')).default } },
          { path: 'homelab', HydrateFallback: PageLoading, lazy: { Component: async () => (await import('./pages/AdminHomelabPage')).default } },
          { path: 'homelab/new', HydrateFallback: PageLoading, lazy: { Component: async () => (await import('./pages/AdminHomelabEditPage')).default } },
          { path: 'homelab/machine/:id', HydrateFallback: PageLoading, lazy: { Component: async () => (await import('./pages/AdminHomelabEditPage')).default } },
        ],
      },
      { path: '*', element: <NotFound /> },
    ],
  },
])
