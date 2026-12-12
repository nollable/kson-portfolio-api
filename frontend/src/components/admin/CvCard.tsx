import { CV_URL } from '../../hooks/useCv'
import { useCvAdmin } from './useCvAdmin'

export default function CvCard() {
  const cv = useCvAdmin()

  return (
    <section className="admin-card cv-card">
      <div>
        <h2>CV</h2>
        <p>{cv.statusText}</p>
        {cv.error && <p className="error">{cv.error}</p>}
      </div>
      <div className="cv-actions">
        {cv.available && (
          <a className="ap-btn" href={CV_URL} target="_blank" rel="noreferrer">Visa</a>
        )}
        <label className="ap-btn primary ap-upload" aria-busy={cv.busy}>
          {cv.busy ? 'Laddar upp...' : cv.available ? 'Byt CV' : 'Ladda upp CV'}
          <input type="file" className="ap-file" accept="application/pdf" disabled={cv.busy} onChange={cv.onFile} />
        </label>
        {cv.available && (
          <button type="button" className="ap-btn danger" disabled={cv.busy} onClick={cv.remove}>Ta bort</button>
        )}
      </div>
    </section>
  )
}
