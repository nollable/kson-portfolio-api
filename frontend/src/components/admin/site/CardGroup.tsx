import { type ReactNode, useId } from 'react'
import { useTranslation } from 'react-i18next'

interface CardGroupProps {
  /** Namnet under site.cardGroups i språkfilerna. Ger också gruppen dess färg. */
  name: 'look' | 'texts' | 'mc' | 'layout'
  children: ReactNode
}

/** Kort som hör ihop, under en gemensam rubrik. */
export default function CardGroup({ name, children }: CardGroupProps) {
  const { t } = useTranslation('admin')
  const id = useId()
  return (
    <section className={`site-group site-group-${name}`} aria-labelledby={id}>
      <div className="site-group-head">
        <h2 id={id}>{t(`site.cardGroups.${name}`)}</h2>
        <p>{t(`site.cardGroups.${name}Hint`)}</p>
      </div>
      {children}
    </section>
  )
}
