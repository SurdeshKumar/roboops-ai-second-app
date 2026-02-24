import { useState, useEffect, useCallback } from 'react'
import { RobotCard } from '../components/RobotCard'
import { DashboardStats as StatsComponent } from '../components/DashboardStats'
import { AlertList } from '../components/AlertList'
import { AddRobotForm } from '../components/AddRobotForm'
import {
  robotsApi,
  alertsApi,
  dashboardApi,
  Robot,
  Alert,
  DashboardStats,
} from '../api/client'

export function Dashboard() {
  const [robots, setRobots] = useState<Robot[]>([])
  const [alerts, setAlerts] = useState<Alert[]>([])
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [alertsLoading, setAlertsLoading] = useState(true)
  const [statsLoading, setStatsLoading] = useState(true)
  const [showAddForm, setShowAddForm] = useState(false)
  const [robotsError, setRobotsError] = useState<string | null>(null)
  const [alertsError, setAlertsError] = useState<string | null>(null)
  const [statsError, setStatsError] = useState<string | null>(null)

  const loadRobots = useCallback(() => {
    setLoading(true)
    setRobotsError(null)
    robotsApi
      .list()
      .then(setRobots)
      .catch((err) => setRobotsError(err.message))
      .finally(() => setLoading(false))
  }, [])

  const loadAlerts = useCallback(() => {
    setAlertsLoading(true)
    setAlertsError(null)
    alertsApi
      .list({ limit: 20 })
      .then(setAlerts)
      .catch((err) => setAlertsError(err.message))
      .finally(() => setAlertsLoading(false))
  }, [])

  const loadStats = useCallback(() => {
    setStatsLoading(true)
    setStatsError(null)
    dashboardApi
      .stats()
      .then(setStats)
      .catch((err) => setStatsError(err.message))
      .finally(() => setStatsLoading(false))
  }, [])

  useEffect(() => {
    loadRobots()
    loadStats()
    loadAlerts()
  }, [loadRobots, loadStats, loadAlerts])

  const handleRobotAdded = () => {
    setShowAddForm(false)
    loadRobots()
    loadStats()
  }
  const handleAlertAck = () => {
    loadAlerts()
    loadStats()
  }

  return (
    <div className="space-y-4 sm:space-y-6 md:space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white">Fleet Dashboard</h1>
          <p className="text-slate-500 text-xs sm:text-sm mt-0.5">Real-time monitoring & predictive maintenance</p>
        </div>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className={showAddForm ? 'btn-secondary' : 'btn-primary'}
        >
          {showAddForm ? '✕ Cancel' : '+ Add robot'}
        </button>
      </div>

      {/* Stats */}
      <StatsComponent stats={stats} loading={statsLoading} error={statsError} />

      {/* Add Robot Form */}
      {showAddForm && (
        <AddRobotForm onSuccess={handleRobotAdded} onCancel={() => setShowAddForm(false)} />
      )}

      {/* Main content grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        {/* Robots */}
        <div className="lg:col-span-2">
          <div className="flex items-center justify-between mb-3 sm:mb-4">
            <h2 className="text-base sm:text-lg font-semibold text-white flex items-center gap-2">
              🤖 Robots
              <span className="text-xs font-mono text-slate-500">({robots.length})</span>
            </h2>
            {robotsError && (
              <button
                onClick={loadRobots}
                className="text-xs text-brand-400 hover:underline"
              >
                Retry
              </button>
            )}
          </div>

          {loading ? (
            <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="card p-5 animate-pulse space-y-3">
                  <div className="flex justify-between">
                    <div>
                      <div className="h-4 w-28 bg-slate-700 rounded" />
                      <div className="h-3 w-16 bg-slate-700 rounded mt-2" />
                    </div>
                    <div className="h-5 w-14 bg-slate-700 rounded-full" />
                  </div>
                  <div className="h-2 w-full bg-slate-700 rounded" />
                  <div className="grid grid-cols-2 gap-2">
                    <div className="h-3 bg-slate-700 rounded" />
                    <div className="h-3 bg-slate-700 rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : robotsError ? (
            <div className="error-banner">
              <svg viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.28 7.22a.75.75 0 00-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 101.06 1.06L10 11.06l1.72 1.72a.75.75 0 101.06-1.06L11.06 10l1.72-1.72a.75.75 0 00-1.06-1.06L10 8.94 8.28 7.22z" clipRule="evenodd" /></svg>
              <span>Failed to load robots: {robotsError}</span>
            </div>
          ) : robots.length === 0 ? (
            <div className="card p-8 text-center">
              <p className="text-3xl mb-2">🤖</p>
              <p className="text-slate-400 text-sm">No robots yet. Click "Add robot" to get started.</p>
            </div>
          ) : (
            <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2">
              {robots.map((r) => (
                <RobotCard key={r.id} robot={r} />
              ))}
            </div>
          )}
        </div>

        {/* Alerts sidebar */}
        <div>
          <AlertList
            alerts={alerts}
            onAck={handleAlertAck}
            loading={alertsLoading}
            error={alertsError}
          />
        </div>
      </div>
    </div>
  )
}
