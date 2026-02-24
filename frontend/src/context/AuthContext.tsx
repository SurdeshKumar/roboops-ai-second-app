import { createContext, useContext, useState, useCallback, useEffect, ReactNode } from 'react'
import { authApi, User } from '../api/client'

interface AuthState {
  user: User | null
  token: string | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  register: (data: { email: string; password: string; full_name: string; role?: string }) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthState | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const t = localStorage.getItem('roboops_token')
    const u = localStorage.getItem('roboops_user')
    if (t && u) {
      setToken(t)
      try {
        setUser(JSON.parse(u))
      } catch {
        localStorage.removeItem('roboops_token')
        localStorage.removeItem('roboops_user')
      }
    }
    setLoading(false)
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const res = await authApi.login(email, password)
    localStorage.setItem('roboops_token', res.access_token)
    localStorage.setItem('roboops_user', JSON.stringify(res.user))
    setToken(res.access_token)
    setUser(res.user)
  }, [])

  const register = useCallback(
    async (data: { email: string; password: string; full_name: string; role?: string }) => {
      const res = await authApi.register(data)
      localStorage.setItem('roboops_token', res.access_token)
      localStorage.setItem('roboops_user', JSON.stringify(res.user))
      setToken(res.access_token)
      setUser(res.user)
    },
    []
  )

  const logout = useCallback(() => {
    localStorage.removeItem('roboops_token')
    localStorage.removeItem('roboops_user')
    setToken(null)
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider
      value={{ user, token, loading, login, register, logout }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (ctx === undefined) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
