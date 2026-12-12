import { ApiError } from '../../api/client'

/** Felrad för adminsidorna. 401 betyder att Cloudflare Access-inloggningen saknas eller har gått ut. */
export default function AdminError({ error, what }: { error: Error; what: string }) {
  if (error instanceof ApiError && error.status === 401) {
    return (
      <p className="error">
        Inte inloggad, eller så har inloggningen gått ut.{' '}
        <a href={window.location.pathname} onClick={() => window.location.reload()}>Ladda om sidan</a>{' '}
        för att logga in igen.
      </p>
    )
  }
  return <p className="error">Kunde inte {what}: {error.message}</p>
}
