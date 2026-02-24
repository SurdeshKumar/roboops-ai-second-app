import { useState, FormEvent } from 'react'
import { robotsApi } from '../api/client'

interface Props {
  onSuccess: () => void
  onCancel: () => void
}

interface FieldErrors {
  name?: string
  robotId?: string
  model?: string
  zone?: string
}

export function AddRobotForm({ onSuccess, onCancel }: Props) {
  const [name, setName] = useState('')
  const [robotId, setRobotId] = useState('')
  const [model, setModel] = useState('')
  const [zone, setZone] = useState('')
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [submitting, setSubmitting] = useState(false)

  const validate = (): boolean => {
    const errors: FieldErrors = {}
    if (!name.trim()) {
      errors.name = 'Robot name is required'
    } else if (name.trim().length > 100) {
      errors.name = 'Name must be 100 characters or less'
    }
    if (!robotId.trim()) {
      errors.robotId = 'Serial number is required'
    } else if (!/^[A-Za-z0-9_\-]+$/.test(robotId.trim())) {
      errors.robotId = 'Only letters, digits, hyphens, or underscores'
    } else if (robotId.trim().length > 50) {
      errors.robotId = 'Serial number must be 50 characters or less'
    }
    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    if (!validate()) return
    setSubmitting(true)
    try {
      await robotsApi.create({
        name: name.trim(),
        robot_id: robotId.trim(),
        model: model.trim() || undefined,
        zone: zone.trim() || undefined,
      })
      onSuccess()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add robot')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="card p-4 sm:p-6 space-y-4">
      <h3 className="text-base sm:text-lg font-semibold text-white flex items-center gap-2">
        ➕ Add robot
      </h3>

      {error && (
        <div className="error-banner">
          <svg viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.28 7.22a.75.75 0 00-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 101.06 1.06L10 11.06l1.72 1.72a.75.75 0 101.06-1.06L11.06 10l1.72-1.72a.75.75 0 00-1.06-1.06L10 8.94 8.28 7.22z" clipRule="evenodd" /></svg>
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-slate-400 text-sm mb-1">
            Name <span className="text-red-400">*</span>
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => { setName(e.target.value); setFieldErrors(f => ({ ...f, name: undefined })) }}
            className={`input ${fieldErrors.name ? 'input-error' : ''}`}
            placeholder="e.g. Loader Alpha"
          />
          {fieldErrors.name && <p className="field-error">{fieldErrors.name}</p>}
        </div>
        <div>
          <label className="block text-slate-400 text-sm mb-1">
            Serial Number <span className="text-red-400">*</span>
          </label>
          <input
            type="text"
            value={robotId}
            onChange={(e) => { setRobotId(e.target.value); setFieldErrors(f => ({ ...f, robotId: undefined })) }}
            className={`input font-mono ${fieldErrors.robotId ? 'input-error' : ''}`}
            placeholder="e.g. RB-006"
          />
          {fieldErrors.robotId && <p className="field-error">{fieldErrors.robotId}</p>}
          <p className="input-hint">Must be unique. Letters, digits, hyphens allowed.</p>
        </div>
        <div>
          <label className="block text-slate-400 text-sm mb-1">Model</label>
          <input
            type="text"
            value={model}
            onChange={(e) => setModel(e.target.value)}
            className="input"
            placeholder="e.g. WH-Robot v2"
          />
        </div>
        <div>
          <label className="block text-slate-400 text-sm mb-1">Zone</label>
          <input
            type="text"
            value={zone}
            onChange={(e) => setZone(e.target.value)}
            className="input"
            placeholder="e.g. Zone A"
          />
        </div>
      </div>

      <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
        <button type="button" onClick={onCancel} className="btn-secondary">
          Cancel
        </button>
        <button type="submit" disabled={submitting} className="btn-primary">
          {submitting && <div className="spinner" style={{ width: 14, height: 14, borderTopColor: '#fff' }} />}
          {submitting ? 'Adding…' : 'Add robot'}
        </button>
      </div>
    </form>
  )
}
