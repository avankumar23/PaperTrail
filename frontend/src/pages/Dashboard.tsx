import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, getError } from '../api'
import { STAGES, SERVICES, RISKS } from '../types'
import type { Order, Summary } from '../types'
import {
  RiskBadge,
  formatDate,
  ErrorMessage,
} from '../components/Shared'

export default function Dashboard() {
  const [orders, setOrders] = useState<Order[]>([])
  const [summary, setSummary] = useState<Summary | null>(null)
  const [stage, setStage] = useState('')
  const [risk, setRisk] = useState('')
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    async function load() {
      setLoading(true)
      setError('')

      try {
        const [ordersRes, summaryRes] = await Promise.all([
          api.get<Order[]>('/orders', {
            params: {
              stage: stage || undefined,
              risk: risk || undefined,
            },
          }),
          api.get<Summary>('/orders/summary'),
        ])

        if (active) {
          setOrders(ordersRes.data)
          setSummary(summaryRes.data)
        }
      } catch (err) {
        if (active) setError(getError(err))
      } finally {
        if (active) setLoading(false)
      }
    }

    void load()

    return () => {
      active = false
    }
  }, [stage, risk])

  const visibleOrders = orders.filter((order) =>
    `${order.reference} ${order.customerName}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  )

  const stats = summary
    ? [
        ['Total orders', summary.total, ''],
        ['Open orders', summary.open, ''],
        ['Late', summary.late, 'danger-text'],
        ['At risk', summary.atRisk, 'warning-text'],
        ['On hold', summary.onHold, ''],
        ['Delivered', summary.delivered, 'success-text'],
      ]
    : []

  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">OPERATIONS WORKSPACE</p>
          <h1>Order overview</h1>
          <p className="muted">
            Monitor deadlines and manage document orders.
          </p>
          {summary && (
            <p className="muted">
              Reference date: {formatDate(summary.today)}
            </p>
          )}
        </div>

        <Link className="primary-button" to="/priorities">
          Today's priorities →
        </Link>
      </div>

      <ErrorMessage message={error} />

      <div className="stats-grid">
        {stats.map(([label, value, color]) => (
          <div className="stat-card" key={label}>
            <p>{label}</p>
            <strong className={String(color)}>{value}</strong>
          </div>
        ))}
      </div>

      <section className="panel">
        <div className="panel-heading">
          <h2>All orders</h2>
          <span className="muted">
            {visibleOrders.length} results
          </span>
        </div>

        <div className="filters">
          <input
            placeholder="Search reference or customer"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search orders"
          />

          <select
            value={stage}
            onChange={(e) => setStage(e.target.value)}
            aria-label="Filter by stage"
          >
            <option value="">All stages</option>
            {Object.entries(STAGES).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>

          <select
            value={risk}
            onChange={(e) => setRisk(e.target.value)}
            aria-label="Filter by risk"
          >
            <option value="">All risk statuses</option>
            {Object.entries(RISKS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>

          <button
            className="secondary-button"
            onClick={() => {
              setStage('')
              setRisk('')
              setSearch('')
            }}
          >
            Reset
          </button>
        </div>

        {loading ? (
          <p className="empty-state">Loading orders...</p>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Customer</th>
                  <th>Service</th>
                  <th>Stage</th>
                  <th>Due date</th>
                  <th>Risk</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {visibleOrders.map((order) => (
                  <tr key={order.id}>
                    <td className="reference">
                      {order.reference}
                    </td>
                    <td>{order.customerName}</td>
                    <td>{SERVICES[order.service]}</td>
                    <td>{order.stageLabel}</td>
                    <td>{formatDate(order.dueDate)}</td>
                    <td><RiskBadge risk={order.risk} /></td>
                    <td>
                      <Link
                        className="text-link"
                        to={`/orders/${order.reference}`}
                      >
                        View →
                      </Link>
                    </td>
                  </tr>
                ))}

                {!visibleOrders.length && (
                  <tr>
                    <td colSpan={7} className="empty-state">
                      No matching orders.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  )
}