import { useState } from 'react'
import { Alert, alertsApi } from '../api/client'

function severityClass(s: string) {
  const map: Record<string, string> = {
    critical: 'border-l-red-500 bg-red-500/5',
    high: 'border-l-amber-500 bg-amber-500/5',
    medium: 'border-l-yellow-500 bg-yellow-500/5',
    low: 'border-l-slate-500 bg-slate-500/5',
  }
  return map[s] || map.low
}

function severityBadge(s: string) {
  const map: Record<string, string> = {
    critical: 'bg-red-500/20 text-red-400',
    high: 'bg-amber-500/20 text-amber-400',
    medium: 'bg-yellow-500/20 text-yellow-400',
    low: 'bg-slate-500/20 text-slate-400',
  }
  return map[s] || map.low
}

interface Props {
  alerts: Alert[]
  onAck: (id: number) => void
  loading?: boolean
  error?: string | null
}

export function AlertList({ alerts, onAck, loading, error }: Props) {
  const [ackingId, setAckingId] = useState<number | null>(null)
  const [ackError, setAckError] = useState<string | null>(null)

  const handleAck = async (id: number) => {
    setAckingId(id)
    setAckError(null)
    try {
      await alertsApi.acknowledge(id)
      onAck(id)
    } catch (err) {
      setAckError(err instanceof Error ? err.message : 'Failed to acknowledge')
    } finally {
      setAckingId(null)
    }
  }

  return (
    <div className="card overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
        <h2 className="text-base sm:text-lg font-semibold text-white flex items-center gap-2">
          🔔 Anomaly alerts
          {!loading && alerts.filter(a => !a.acknowledged).length > 0 && (
            <span className="text-xs font-mono bg-red-500/20 text-red-400 px-1.5 py-0.5 rounded-full">
              {alerts.filter(a => !a.acknowledged).length}
            </span>
          )}
        </h2>
      </div>

      {loading ? (
        <div className="p-6 flex items-center justify-center gap-2">
          <div className="spinner" />
          <span className="text-slate-500 text-sm">Loading alerts…</span>
        </div>
      ) : error ? (
        <div className="p-4">
          <div className="error-banner">
            <svg viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.28 7.22a.75.75 0 00-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 101.06 1.06L10 11.06l1.72 1.72a.75.75 0 101.06-1.06L11.06 10l1.72-1.72a.75.75 0 00-1.06-1.06L10 8.94 8.28 7.22z" clipRule="evenodd" /></svg>
            <span>{error}</span>
          </div>
        </div>
      ) : alerts.length === 0 ? (
        <div className="p-6 text-center">
          <p className="text-slate-500 text-sm">✅ No active alerts</p>
        </div>
      ) : (
        <>
          {ackError && (
            <div className="px-4 pt-3">
              <div className="error-banner text-xs">{ackError}</div>
            </div>
          )}
          <ul className="divide-y divide-slate-800/50 max-h-80 overflow-y-auto">
            {alerts.map((a) => (
              <li
                key={a.id}
                className={`px-4 py-3 border-l-4 ${severityClass(a.severity)} ${a.acknowledged ? 'opacity-50' : ''
                  } transition-opacity`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-medium text-white text-sm">
                        {a.robot_name || a.robot_robot_id || `Robot #${a.robot_id}`}
                      </p>
                      <span className={`text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded ${severityBadge(a.severity)}`}>
                        {a.severity}
                      </span>
                    </div>
                    <p className="text-slate-400 text-xs mt-1">
                      Risk {Math.round(a.risk_score)}% · Anomaly {Math.round(a.anomaly_score * 100)}%
                    </p>
                    {a.message && (
                      <p className="text-slate-500 text-xs mt-1 line-clamp-2">{a.message}</p>
                    )}
                  </div>
                  {!a.acknowledged && (
                    <button
                      onClick={() => handleAck(a.id)}
                      disabled={ackingId === a.id}
                      className="text-xs font-medium text-brand-400 hover:text-brand-300 transition disabled:opacity-50 shrink-0 flex items-center gap-1"
                    >
                      {ackingId === a.id && <div className="spinner" style={{ width: 12, height: 12 }} />}
                      {ackingId === a.id ? 'Acking…' : 'Acknowledge'}
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
