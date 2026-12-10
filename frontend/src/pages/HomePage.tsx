import ProjectsSection from '../components/home/ProjectsSection'
import Hero from '../components/home/Hero'
import About from '../components/home/About'

export default function HomePage() {
  return (
    <div className="container">
      <Hero />
      <ProjectsSection />
      <About />
    </div>
  )
}
