import { Link, Route, Routes } from 'react-router'
import ProjectsPage from './pages/ProjectsPage'
import ProjectPage from './pages/ProjectPage'
import './App.css'

export default function App() {
  return (
    <>
      <header>
        <Link to="/" className="brand">kson.nu</Link>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<ProjectsPage />} />
          <Route path="/projects/:slug" element={<ProjectPage />} />
          <Route path="*" element={<p>Sidan finns inte.</p>} />
        </Routes>
      </main>
    </>
  )
}
