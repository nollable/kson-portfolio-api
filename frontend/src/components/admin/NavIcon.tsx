/** Linjerna i en ruta på 24x24, som i site/CardIcon.tsx. */
const PATHS = {
  home: 'M3 11l9-8 9 8M5 9.5V21h14V9.5M10 21v-6h4v6',
  stats: 'M4 20V10M10 20V4M16 20v-7M21 20H3',
  jobs: 'M3 8h18v12H3ZM8 8V4h8v4M3 13h18',
  inbox: 'M3 5h18v14H3ZM3 7l9 6 9-6',
  site: 'M4 20h4L19 9l-4-4L4 16ZM13 7l4 4',
  projects: 'M3 6h7l2 3h9v11H3Z',
  mc: 'M6 20a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM18 20a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM6 16.5 9 10h6l3 6.5M9 10H5M15 10l-1-4h3',
  homelab: 'M4 4h16v6H4ZM4 14h16v6H4ZM8 7h.01M8 17h.01',
  visit: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',
  language: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18',
  more: 'M4 7h16M4 12h16M4 17h16',
} as const

/** Bilden bredvid namnet i adminmenyn. */
export default function NavIcon({ name }: { name: keyof typeof PATHS }) {
  return (
    <svg className="adm-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  )
}
