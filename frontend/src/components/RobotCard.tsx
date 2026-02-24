import { Robot } from '../api/client'

function riskColor(score: number | undefined) {
  if (score == null) return 'text-slate-400'
  if (score >= 70) return 'text-red-400'
  if (score >= 50) return 'text-amber-400'
  if (score >= 30) return 'text-yellow-400'
  return 'text-brand-400'
}

function riskBarColor(score: number) {
  if (score >= 70) return 'bg-red-500'
  if (score >= 50) return 'bg-amber-500'
  if (score >= 30) return 'bg-yellow-500'
  return 'bg-brand-500'
}

function statusBadge(status: string) {
  const map: Record<string, string> = {
    active: 'bg-brand-500/20 text-brand-400 border-brand-500/40',
    idle: 'bg-slate-500/20 text-slate-400 border-slate-500/40',
    maintenance: 'bg-amber-500/20 text-amber-400 border-amber-500/40',
    offline: 'bg-red-500/20 text-red-400 border-red-500/40',
  }
  return map[status] || 'bg-slate-500/20 text-slate-400'
}

function statusDot(status: string) {
  const map: Record<string, string> = {
    active: 'bg-brand-400',
    idle: 'bg-slate-400',
    maintenance: 'bg-amber-400',
    offline: 'bg-red-400',
  }
  return map[status] || 'bg-slate-400'
}

interface Props {
  robot: Robot
}

export function RobotCard({ robot }: Props) {
  const risk = robot.risk_score ?? null
  const anomaly = robot.anomaly_score != null ? Math.round(robot.anomaly_score * 100) : null
  const telemetry = robot.latest_telemetry

  return (
    <article className="card p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2 sm:gap-3">
        <div className="min-w-0">
          <h3 className="font-semibold text-white text-base sm:text-lg truncate">{robot.name}</h3>
          <p className="font-mono text-xs sm:text-sm text-slate-400">{robot.robot_id}</p>
          {robot.zone && (
            <p className="text-slate-500 text-xs mt-1">📍 {robot.zone}</p>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium border ${statusBadge(robot.status)}`}
          >
            <span className={`pulse-dot ${statusDot(robot.status)}`} />
            {robot.status}
          </span>
        </div>
      </div>

      {/* Risk gauge */}
      {risk != null && (
        <div className="mt-3">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-slate-500">Failure risk</span>
            <span className={`font-mono text-xs font-semibold ${riskColor(risk)}`}>
              {Math.round(risk)}%
            </span>
          </div>
          <div className="risk-bar">
            <div
              className={`risk-bar-fill ${riskBarColor(risk)}`}
              style={{ width: `${Math.min(100, Math.max(0, risk))}%` }}
            />
          </div>
        </div>
      )}

      {telemetry && (
        <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:text-sm">
          {telemetry.battery_level != null && (
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500">🔋</span>
              <span className="text-white font-mono">{telemetry.battery_level}%</span>
            </div>
          )}
          {telemetry.temperature != null && (
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500">🌡️</span>
              <span className="text-white font-mono">{telemetry.temperature}°C</span>
            </div>
          )}
          {telemetry.motor_hours != null && (
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500">⚙️</span>
              <span className="text-white font-mono">{telemetry.motor_hours}h</span>
            </div>
          )}
          {telemetry.error_count_24h != null && (
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500">❌</span>
              <span className={`font-mono ${telemetry.error_count_24h > 0 ? 'text-red-400' : 'text-white'}`}>
                {telemetry.error_count_24h} errs
              </span>
            </div>
          )}
        </div>
      )}

      {anomaly != null && anomaly >= 30 && (
        <p className="mt-3 text-amber-400 text-xs bg-amber-500/10 rounded-lg px-2 py-1.5">
          ⚠ Anomaly score: {anomaly}% — review recommended
        </p>
      )}
    </article>
  )
}
