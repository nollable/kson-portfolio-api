import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router/dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import '@fontsource/ibm-plex-sans/400.css'
import '@fontsource/ibm-plex-sans/500.css'
import '@fontsource/ibm-plex-sans/600.css'
import '@fontsource/space-grotesk/500.css'
import '@fontsource/space-grotesk/700.css'
import '@fontsource/silkscreen/400.css'
import '@fontsource/jetbrains-mono/400.css'
import './i18n'
import './index.css'
import './themes.css'
import { router } from './router'
import { loadSite } from './site/site'

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 60_000 } },
})

// Väntar högst 800 ms (site.ts). Under tiden syns den statiska sidan i index.html.
void loadSite(window.location).then(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </StrictMode>,
  )
})
