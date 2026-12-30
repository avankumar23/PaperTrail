import { RISKS } from '../types'
import type { Risk } from '../types'

export function RiskBadge({ risk }: { risk: Risk }) {
  return (
    <span className={`risk-badge ${risk.toLowerCase()}`}>
      {RISKS[risk]}
    </span>
  )
}

export function formatDate(value: string | null) {
  if (!value) return '—'

  return new Date(value).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

export function ErrorMessage({
  message,
}: {
  message: string
}) {
  return message ? (
    <div className="error-message" role="alert">
      {message}
    </div>
  ) : null
}