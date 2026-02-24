import { DashboardStats as Stats } from '../api/client'

interface Props {
  stats: Stats | null
  loading?: boolean
  error?: string | null
}

export function DashboardStats({ stats, loading, error }: Props) {
  if (loading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="card p-4 animate-pulse">
            <div className="h-3 w-16 bg-slate-700 rounded mb-3" />
            <div className="h-6 w-12 bg-slate-700 rounded" />
          </div>
        ))}
      </div>
    )
  }

  if (error) {
    return (
      <div className="error-banner">
        <svg viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.28 7.22a.75.75 0 00-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 101.06 1.06L10 11.06l1.72 1.72a.75.75 0 101.06-1.06L11.06 10l1.72-1.72a.75.75 0 00-1.06-1.06L10 8.94 8.28 7.22z" clipRule="evenodd" /></svg>
        <span>Failed to load stats: {error}</span>
      </div>
    )
  }

  if (!stats) return null

  const cards = [
    {
      label: 'Total robots',
      value: stats.total_robots,
      icon: '🤖',
      className: 'text-slate-200',
    },
    {
      label: 'Active',
      value: stats.active_robots,
      icon: '✅',
      className: 'text-brand-400',
    },
    {
      label: 'High risk',
      value: stats.high_risk_count,
      icon: '⚠️',
      className: stats.high_risk_count > 0 ? 'text-amber-400' : 'text-slate-400',
    },
    {
      label: 'Unread alerts',
      value: stats.alerts_unacknowledged,
      icon: '🔔',
      className: stats.alerts_unacknowledged > 0 ? 'text-red-400' : 'text-slate-400',
    },
    {
      label: 'Fleet health',
      value: `${stats.fleet_health_score}%`,
      icon: '💚',
      className:
        stats.fleet_health_score >= 70
          ? 'text-brand-400'
          : stats.fleet_health_score >= 50
            ? 'text-amber-400'
            : 'text-red-400',
    },
  ]

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
      {cards.map((c) => (
        <div key={c.label} className="card p-4">
          <div className="flex items-center gap-2">
            <span className="text-base">{c.icon}</span>
            <p className="text-slate-500 text-xs sm:text-sm">{c.label}</p>
          </div>
          <p className={`text-xl sm:text-2xl font-bold font-mono mt-2 ${c.className}`}>
            {c.value}
          </p>
        </div>
      ))}
    </div>
  )
}
