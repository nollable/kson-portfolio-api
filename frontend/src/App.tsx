import { useState } from 'react'
import { Route, Routes } from 'react-router'
import Header from './components/layout/Header'
import Footer from './components/layout/Footer'
import HomePage from './pages/HomePage'
import ProjectPage from './pages/ProjectPage'
import Terminal from './components/terminal/Terminal'

export default function App() {
  const [terminal, setTerminal] = useState(false)
  if (terminal) return <Terminal onExit={() => setTerminal(false)} />
  return (
    <>
      <Header onTerminal={() => setTerminal(true)} />
      <main>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/projects/:slug" element={<div className="container"><ProjectPage /></div>} />
          <Route path="*" element={<p className="container">Sidan finns inte.</p>} />
        </Routes>
      </main>
      <Footer />
    </>
  )
}
