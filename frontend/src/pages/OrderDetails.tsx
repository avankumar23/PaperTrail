import { useEffect, useState, useCallback } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, getError } from '../api'
import { STAGES, SERVICES } from '../types'
import type { Order, History } from '../types'
import {
  RiskBadge,
  formatDate,
  ErrorMessage,
} from '../components/Shared'

export default function OrderDetails() {
  const { reference } = useParams()

  const [order, setOrder] = useState<Order | null>(null)
  const [history, setHistory] = useState<History[]>([])
  const [actor, setActor] = useState('')
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    try {
      const [orderRes, historyRes] = await Promise.all([
        api.get<Order>(`/orders/${reference}`),
        api.get<History[]>(`/orders/${reference}/history`),
      ])

      setOrder(orderRes.data)
      setHistory(historyRes.data)
    } catch (err) {
      setError(getError(err))
    }
  }, [reference])

  useEffect(() => {
    void load()
  }, [load])

  async function change(action: 'advance' | 'hold' | 'resume') {
    setError('')
    setSuccess('')

    if (!actor.trim()) {
      setError('Please enter your name.')
      return
    }

    if (action === 'hold' && !reason.trim()) {
      setError('Please enter a hold reason.')
      return
    }

    setBusy(true)

    try {
      const body =
        action === 'hold'
          ? { changedBy: actor, reason }
          : { changedBy: actor }

      const response = await api.post<Order>(
        `/orders/${reference}/${action}`,
        body,
      )

      setOrder(response.data)
      setSuccess('Order updated successfully.')
      setReason('')
      await load()
    } catch (err) {
      setError(getError(err))
    } finally {
      setBusy(false)
    }
  }

  if (!order) {
    return (
      <>
        <Link to="/" className="text-link">← Back to orders</Link>
        <ErrorMessage message={error} />
        {!error && <p>Loading order...</p>}
      </>
    )
  }

  return (
    <>
      <Link to="/" className="text-link">← Back to orders</Link>

      <div className="page-heading">
        <div>
          <p className="eyebrow">ORDER DETAILS</p>
          <h1>{order.reference}</h1>
          <p className="muted">{order.customerName}</p>
        </div>
        <RiskBadge risk={order.risk} />
      </div>

      <ErrorMessage message={error} />

      {success && (
        <div className="success-message" role="status">
          {success}
        </div>
      )}

      <div className="details-grid">
        <section className="panel padded">
          <h2>Order information</h2>

          <dl className="details-list">
            <dt>Customer</dt>
            <dd>{order.customerName}</dd>

            <dt>Email</dt>
            <dd>{order.email}</dd>

            <dt>Service</dt>
            <dd>{SERVICES[order.service]}</dd>

            <dt>Current stage</dt>
            <dd>{order.stageLabel}</dd>

            <dt>Received on</dt>
            <dd>{formatDate(order.receivedOn)}</dd>

            <dt>Stage since</dt>
            <dd>{formatDate(order.stageSince)}</dd>

            <dt>SLA due date</dt>
            <dd>{formatDate(order.dueDate)}</dd>

            <dt>Customer deadline</dt>
            <dd>{formatDate(order.neededBy)}</dd>
          </dl>

          {order.stage === 'ON_HOLD' && (
            <div className="warning-message">
              <strong>Hold reason:</strong>{' '}
              {order.holdReason || 'Missing in imported data'}

              <p>
                Previous stage:{' '}
                {order.heldFrom
                  ? STAGES[order.heldFrom]
                  : 'Unknown'}
              </p>
            </div>
          )}
        </section>

        <section className="panel padded">
          <h2>Manage order</h2>

          {order.stage === 'DELIVERED' ? (
            <p className="success-message">
              This order is complete. No further changes are allowed.
            </p>
          ) : (
            <>
              <label htmlFor="actor">Your name</label>
              <input
                id="actor"
                value={actor}
                maxLength={100}
                onChange={(e) => setActor(e.target.value)}
                placeholder="Enter your name"
              />

              {order.stage === 'ON_HOLD' ? (
                <button
                  className="primary-button full-width"
                  disabled={busy}
                  onClick={() => void change('resume')}
                >
                  Resume order
                </button>
              ) : (
                <>
                  {order.nextStage && (
                    <button
                      className="primary-button full-width"
                      disabled={busy}
                      onClick={() => void change('advance')}
                    >
                      Move to {STAGES[order.nextStage]}
                    </button>
                  )}

                  <hr />

                  <label htmlFor="reason">Hold reason</label>
                  <textarea
                    id="reason"
                    value={reason}
                    maxLength={500}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Why is this order blocked?"
                    rows={3}
                  />

                  <button
                    className="secondary-button full-width"
                    disabled={busy}
                    onClick={() => void change('hold')}
                  >
                    Put on hold
                  </button>
                </>
              )}
            </>
          )}
        </section>
      </div>

      <section className="panel padded history-panel">
        <h2>Order history</h2>

        {!history.length && (
          <p className="muted">
            No changes recorded since import.
          </p>
        )}

        {history.map((event) => (
          <div className="history-item" key={event.id}>
            <strong>
              {STAGES[event.fromStage]} → {STAGES[event.toStage]}
            </strong>
            <p>
              {event.action} · {event.changedBy}
            </p>
            {event.reason && <p>Reason: {event.reason}</p>}
            <small className="muted">
              {new Date(event.changedAt).toLocaleString()}
            </small>
          </div>
        ))}
      </section>
    </>
  )
}