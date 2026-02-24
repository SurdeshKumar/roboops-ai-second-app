import { useState, FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

interface FieldErrors {
  fullName?: string
  email?: string
  password?: string
}

export function Register() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [role, setRole] = useState('warehouse_manager')
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [loading, setLoading] = useState(false)
  const { register } = useAuth()
  const navigate = useNavigate()

  const validate = (): boolean => {
    const errors: FieldErrors = {}
    if (!fullName.trim()) errors.fullName = 'Full name is required'
    if (!email.trim()) errors.email = 'Email is required'
    if (!password) {
      errors.password = 'Password is required'
    } else if (password.length < 6) {
      errors.password = 'Password must be at least 6 characters'
    }
    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    if (!validate()) return
    setLoading(true)
    try {
      await register({ email, password, full_name: fullName.trim(), role })
      navigate('/', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-brand-500/20 mb-4">
            <svg className="w-8 h-8 text-brand-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-white">RoboOps AI</h1>
          <p className="text-slate-400 text-sm mt-1">Create your account</p>
        </div>

        <form onSubmit={handleSubmit} className="card p-5 sm:p-6 space-y-4">
          <h2 className="text-lg font-semibold text-white">Register</h2>

          {error && (
            <div className="error-banner">
              <svg viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.28 7.22a.75.75 0 00-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 101.06 1.06L10 11.06l1.72 1.72a.75.75 0 101.06-1.06L11.06 10l1.72-1.72a.75.75 0 00-1.06-1.06L10 8.94 8.28 7.22z" clipRule="evenodd" /></svg>
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-slate-400 text-sm mb-1">
              Full name <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => { setFullName(e.target.value); setFieldErrors(f => ({ ...f, fullName: undefined })) }}
              className={`input ${fieldErrors.fullName ? 'input-error' : ''}`}
              placeholder="Jane Doe"
              id="register-name"
            />
            {fieldErrors.fullName && <p className="field-error">{fieldErrors.fullName}</p>}
          </div>
          <div>
            <label className="block text-slate-400 text-sm mb-1">
              Email <span className="text-red-400">*</span>
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => { setEmail(e.target.value); setFieldErrors(f => ({ ...f, email: undefined })) }}
              required
              className={`input ${fieldErrors.email ? 'input-error' : ''}`}
              placeholder="you@company.com"
              id="register-email"
            />
            {fieldErrors.email && <p className="field-error">{fieldErrors.email}</p>}
          </div>
          <div>
            <label className="block text-slate-400 text-sm mb-1">
              Password <span className="text-red-400">*</span>
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => { setPassword(e.target.value); setFieldErrors(f => ({ ...f, password: undefined })) }}
              className={`input ${fieldErrors.password ? 'input-error' : ''}`}
              id="register-password"
            />
            {fieldErrors.password && <p className="field-error">{fieldErrors.password}</p>}
            <p className="input-hint">Minimum 6 characters</p>
          </div>
          <div>
            <label className="block text-slate-400 text-sm mb-1">Role</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="input"
              id="register-role"
            >
              <option value="warehouse_manager">Warehouse Manager</option>
              <option value="maintenance_engineer">Maintenance Engineer</option>
              <option value="robotics_supervisor">Robotics Supervisor</option>
            </select>
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full" id="register-submit">
            {loading && <div className="spinner" style={{ width: 14, height: 14, borderTopColor: '#fff' }} />}
            {loading ? 'Creating account…' : 'Create account'}
          </button>
          <p className="text-slate-500 text-sm text-center">
            Already have an account?{' '}
            <Link to="/login" className="text-brand-400 hover:underline">
              Sign in
            </Link>
          </p>
        </form>
      </div>
    </div>
  )
}
