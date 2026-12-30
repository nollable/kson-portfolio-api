import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import type { MotorcycleDetail } from '../../../api/types'
import './bike.css'
import BikeGallery from './BikeGallery'
import BikeIntro from './BikeIntro'
import BikeLog from './BikeLog'
import FuseBox from './FuseBox'

interface BikeDetailProps {
  bike: MotorcycleDetail
}

export default function BikeDetail({ bike }: BikeDetailProps) {
  const { t } = useTranslation('mc')
  return (
    <article className="bike-page">
      <Link viewTransition to="/mc" className="px-btn back-link">{'\u2190'} {t('bike.back')}</Link>
      <BikeIntro bike={bike} />
      {bike.fuseBox && <FuseBox bike={bike} />}
      <BikeGallery bike={bike} />
      <BikeLog bike={bike} />
    </article>
  )
}
