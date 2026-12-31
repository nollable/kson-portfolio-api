import type { Card } from './siteForm'

/** Linjerna i en ruta på 24x24. */
const PATHS: Record<Card | 'versions', string> = {
  theme: 'M12 3a9 9 0 1 0 0 18c1.5 0 2-1 2-2 0-1.5-1-1.5-1-2.5s1-1.5 2-1.5h2.5A3.5 3.5 0 0 0 21 11.5C21 6.8 17 3 12 3ZM7.5 12h.01M9.5 7.5h.01M14.5 7.5h.01',
  figure: 'M8 4 3 7l2 4 2-1v10h10V10l2 1 2-4-5-3a4 4 0 0 1-8 0Z',
  lines: 'M4 5h16v11h-9l-5 4v-4H4ZM8 9h8M8 12h5',
  situation: 'M3 8h18v12H3ZM8 8V4h8v4M3 13h18',
  hero: 'M3 4h18v16H3ZM7 8h10M7 12h6',
  about: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21c0-4 3.5-6 8-6s8 2 8 6',
  timeline: 'M6 3v18M6 6h.01M6 12h.01M6 18h.01M11 6h9M11 12h6M11 18h8',
  offline: 'M5 9h11v7a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4ZM16 11h2a2.5 2.5 0 0 1 0 5h-2M8 3v3M12 3v3',
  contact: 'M3 5h18v14H3ZM9 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM6 16c0-1.5 1.3-2 3-2s3 .5 3 2M15 10h3M15 14h3',
  room: 'M3 8l9-5 9 5v8l-9 5-9-5ZM3 8l9 5 9-5M12 13v8',
  garage: 'M3 21V9l9-6 9 6v12M7 21v-9h10v9M7 15h10M7 18h10',
  bike: 'M6 20a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM18 20a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM6 16.5 9 10h6l3 6.5M9 10H5M15 10l-1-4h3',
  sections: 'M9 5h12M9 12h12M9 19h12M4 8V4M2.5 5.5 4 4l1.5 1.5M4 16v4M2.5 18.5 4 20l1.5-1.5',
  features: 'M8 4h8a4 4 0 0 1 0 8H8a4 4 0 0 1 0-8ZM16 8h.01M8 14h8a4 4 0 0 1 0 8H8a4 4 0 0 1 0-8ZM8 18h.01',
  versions: 'M4 12a8 8 0 1 0 3-6.2L4 8M4 4v4h4M12 8v4l3 2',
}

/** Bilden framför kortets namn, så att det går att känna igen utan att läsa. */
export default function CardIcon({ name }: { name: keyof typeof PATHS }) {
  return (
    <svg className="site-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  )
}
