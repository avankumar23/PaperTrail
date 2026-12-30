import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, getError } from '../api'
import type { PriorityResult } from '../types'
import { SERVICES, STAGES } from '../types'
import {
  RiskBadge,
  formatDate,
  ErrorMessage,
} from '../components/Shared'

export default function Priorities() {
  const [data, setData] = useState<PriorityResult | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get<PriorityResult>('/orders/priorities')
      .then((response) => setData(response.data))
      .catch((err) => setError(getError(err)))
  }, [])

  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">DAILY WORK PLAN</p>
          <h1>Today's priorities</h1>
          <p className="muted">
            Focus on the orders with the earliest deadlines.
          </p>
        </div>
      </div>

      <ErrorMessage message={error} />

      {!data && !error && <p>Loading priorities...</p>}

      {data && (
        <>
          <div className="info-message">
            Showing {data.priorities.length} of{' '}
            {data.actionableCount} actionable orders for{' '}
            {formatDate(data.today)}. Ranking uses the earlier
            of the SLA deadline and customer deadline.
          </div>

          <section className="panel">
            <div className="panel-heading">
              <h2>Recommended work queue</h2>
            </div>

            {data.priorities.map((order) => (
              <div className="priority-row" key={order.id}>
                <span className="rank">{order.rank}</span>

                <div className="priority-content">
                  <Link
                    className="text-link"
                    to={`/orders/${order.reference}`}
                  >
                    {order.reference}
                  </Link>

                  <strong>{order.customerName}</strong>

                  <p className="muted">
                    {SERVICES[order.service]} · {STAGES[order.stage]}
                  </p>

                  <p className="priority-reason">
                    {order.reason}
                  </p>
                </div>

                <div>
                  <RiskBadge risk={order.risk} />
                  <p className="muted deadline">
                    Deadline: {formatDate(order.effectiveDeadline)}
                  </p>
                </div>
              </div>
            ))}

            {!data.priorities.length && (
              <p className="empty-state">No actionable orders.</p>
            )}
          </section>

          <section className="panel history-panel">
            <div className="panel-heading">
              <h2>Blocked orders requiring attention</h2>
            </div>

            {data.blocked.map((order) => (
              <div className="priority-row" key={order.id}>
                <div className="priority-content">
                  <Link
                    className="text-link"
                    to={`/orders/${order.reference}`}
                  >
                    {order.reference}
                  </Link>

                  <strong>{order.customerName}</strong>
                  <p>{order.reason}</p>
                </div>

                <RiskBadge risk={order.risk} />
              </div>
            ))}

            {!data.blocked.length && (
              <p className="empty-state">No blocked orders.</p>
            )}
          </section>
        </>
      )}
    </>
  )
}