import { useState } from 'react'
import type { FormEvent } from 'react'
import { api, getError } from '../api'
import { SERVICES, STAGES } from '../types'
import type { TrackingResult, Stage } from '../types'
import {
  ErrorMessage,
  formatDate,
} from '../components/Shared'

const progressStages: Stage[] = [
  'RECEIVED',
  'DOCS_CHECKED',
  'SUBMITTED',
  'ISSUED',
  'DELIVERED',
]

export default function Tracking() {
  const [reference, setReference] = useState('')
  const [email, setEmail] = useState('')
  const [result, setResult] = useState<TrackingResult | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()

    setLoading(true)
    setResult(null)
    setError('')

    try {
      const response = await api.post<TrackingResult>(
        '/track',
        { reference, email },
      )

      setResult(response.data)
    } catch (err) {
      setError(getError(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="tracking-container">
      <div className="tracking-heading">
        <p className="eyebrow">CUSTOMER TRACKING</p>
        <h1>Track your document</h1>
        <p className="muted">
          Enter your order reference and registered email address
          to see the latest status of your document.
        </p>
      </div>

      <form className="panel padded" onSubmit={submit}>
        <label htmlFor="reference">Order reference</label>
        <input
          id="reference"
          value={reference}
          onChange={(e) => setReference(e.target.value)}
          placeholder="PT-1001"
          required
        />

        <label htmlFor="email">Email address</label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          required
        />

        <button
          className="primary-button full-width"
          disabled={loading}
          type="submit"
        >
          {loading ? 'Searching...' : 'Track my order'}
        </button>

        <ErrorMessage message={error} />
      </form>

      {result && (
        <section className="panel padded tracking-result">
          <p className="eyebrow">{result.reference}</p>
          <h2>{SERVICES[result.service]}</h2>

          <div className="info-message">
            <strong>{result.status}</strong>
            <p>{result.message}</p>
          </div>

          {result.stage !== 'ON_HOLD' && (
            <div className="progress-list">
              {progressStages.map((stage, index) => {
                const currentIndex = progressStages.indexOf(result.stage)

                return (
                  <div
                    className={`progress-step ${
                      index <= currentIndex ? 'complete' : ''
                    }`}
                    key={stage}
                  >
                    <span>
                      {index <= currentIndex ? '✓' : index + 1}
                    </span>
                    {STAGES[stage]}
                  </div>
                )
              })}
            </div>
          )}

          {result.stage !== 'DELIVERED' && (
            <p>
              <strong>Target completion date:</strong>{' '}
              {formatDate(result.dueDate)}
            </p>
          )}

          <p className="muted">
            Status since {formatDate(result.stageSince)}
          </p>
        </section>
      )}
    </div>
  )
}