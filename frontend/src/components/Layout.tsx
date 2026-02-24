import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14 md:h-16">
            <Link to="/" className="flex items-center gap-2 shrink-0">
              <div className="w-8 h-8 rounded-lg bg-brand-500/20 flex items-center justify-center">
                <svg className="w-5 h-5 text-brand-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              </div>
              <span className="text-lg font-bold text-white">RoboOps</span>
              <span className="text-brand-400 text-xs font-mono font-semibold bg-brand-500/10 px-1.5 py-0.5 rounded">AI</span>
            </Link>

            {/* Desktop nav */}
            <nav className="hidden sm:flex items-center gap-4">
              <Link to="/" className="text-slate-300 hover:text-white text-sm font-medium transition">
                Dashboard
              </Link>
              {user && (
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2 text-sm">
                    <div className="w-7 h-7 rounded-full bg-brand-500/20 flex items-center justify-center text-brand-400 font-semibold text-xs">
                      {user.full_name.charAt(0).toUpperCase()}
                    </div>
                    <span className="text-slate-400 hidden md:inline">{user.full_name}</span>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="text-slate-400 hover:text-red-400 text-sm font-medium transition"
                  >
                    Log out
                  </button>
                </div>
              )}
            </nav>

            {/* Mobile menu button */}
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="sm:hidden p-2 text-slate-400 hover:text-white transition"
              aria-label="Menu"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                {mobileOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>

          {/* Mobile menu */}
          {mobileOpen && (
            <div className="sm:hidden border-t border-slate-800 py-3 space-y-2">
              <Link
                to="/"
                onClick={() => setMobileOpen(false)}
                className="block text-slate-300 hover:text-white text-sm font-medium px-2 py-2 rounded-lg hover:bg-slate-800 transition"
              >
                Dashboard
              </Link>
              {user && (
                <>
                  <div className="flex items-center gap-2 px-2 py-2 text-sm text-slate-400">
                    <div className="w-6 h-6 rounded-full bg-brand-500/20 flex items-center justify-center text-brand-400 font-semibold text-xs">
                      {user.full_name.charAt(0).toUpperCase()}
                    </div>
                    {user.full_name}
                  </div>
                  <button
                    onClick={() => { handleLogout(); setMobileOpen(false); }}
                    className="block w-full text-left text-red-400 text-sm font-medium px-2 py-2 rounded-lg hover:bg-slate-800 transition"
                  >
                    Log out
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </header>
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 md:py-8">
        {children}
      </main>
    </div>
  )
}
