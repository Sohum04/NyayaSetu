import { Routes, Route, NavLink, useLocation } from 'react-router-dom'
import { useState, useEffect, useMemo } from 'react'
import {
  Scale, MessageSquare, TrendingUp, Users, Building2,
  Menu, X, FileSearch, Home as HomeIcon, Wifi, WifiOff,
  Newspaper, Sparkles, Briefcase, ChevronRight, LogIn, UserPlus,
  BarChart3,
} from 'lucide-react'
import Logo from './components/Logo'
import AuthModal from './components/AuthModal'
import Home from './pages/Home'
import Chat from './pages/Chat'
import CaseAnalysis from './pages/CaseAnalysis'
import LegalServices from './pages/LegalServices'
import Login from './pages/Login'
import Pricing from './pages/Pricing'
import Admin from './pages/Admin'
import Research from './pages/Research'

const SESSION_ID = crypto.randomUUID()

const navItems = [
  { to: '/', label: 'Dashboard', icon: HomeIcon, desc: 'Overview & news' },
  { to: '/chat', label: 'Legal Chat', icon: MessageSquare, desc: 'Ask anything' },
  { to: '/case-analysis', label: 'Case Analysis', icon: FileSearch, desc: 'Predict outcomes' },
  { to: '/legal-services', label: 'Legal Services', icon: Briefcase, desc: 'Lawyers & courts' },
  { to: '/pricing', label: 'Pricing', icon: Sparkles, desc: 'Plans & pricing' },
  { to: '/research', label: 'Research', icon: BarChart3, desc: 'IEEE paper results' },
]

export default function App() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [backendStatus, setBackendStatus] = useState('checking')
  const [documentContext, setDocumentContext] = useState(null)
  const [authModal, setAuthModal] = useState({ open: false, mode: 'login' })
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('nyayasetu_user')
      return saved ? JSON.parse(saved) : null
    } catch { return null }
  })
  const location = useLocation()

  const currentNav = useMemo(
    () => navItems.find(n => n.to === location.pathname),
    [location.pathname]
  )

  // Top route-progress bar (shows briefly on every route change)
  const [routeKey, setRouteKey] = useState(0)
  useEffect(() => { setRouteKey(k => k + 1) }, [location.pathname])

  // Scroll main content to top on route change
  useEffect(() => {
    const main = document.getElementById('app-main-scroll')
    if (main) main.scrollTo({ top: 0, behavior: 'auto' })
    else window.scrollTo({ top: 0, behavior: 'auto' })
  }, [location.pathname])

  // Topbar shadow when content is scrolled
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const main = document.getElementById('app-main-scroll')
    if (!main) return
    const onScroll = () => setScrolled(main.scrollTop > 4)
    main.addEventListener('scroll', onScroll, { passive: true })
    return () => main.removeEventListener('scroll', onScroll)
  }, [location.pathname])

  useEffect(() => {
    fetch('/api/health')
      .then(r => r.json())
      .then(() => setBackendStatus('online'))
      .catch(() => setBackendStatus('offline'))

    const interval = setInterval(() => {
      fetch('/api/health')
        .then(r => r.json())
        .then(() => setBackendStatus('online'))
        .catch(() => setBackendStatus('offline'))
    }, 30000)
    return () => clearInterval(interval)
  }, [])

  function handleLogout() {
    localStorage.removeItem('nyayasetu_user')
    setUser(null)
  }

  function openAuth(mode = 'login') {
    setAuthModal({ open: true, mode })
  }

  // Dedicated login page — if user navigates to /login directly
  if (location.pathname === '/login' && !user) {
    return <Login onLogin={setUser} />
  }

  // Admin route — standalone page with its own layout
  if (location.pathname === '/admin') {
    return <Admin />
  }

  return (
    <div className="min-h-screen flex bg-[#f5f6fa]">
      {/* Top route progress bar — re-keys on every path change */}
      <div key={routeKey} className="route-progress" aria-hidden="true" />

      {/* Sidebar */}
      <aside className={`
        fixed inset-y-0 left-0 z-50 w-[264px] bg-gradient-to-b from-[#0e1322] to-[#111828] transform transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]
        lg:translate-x-0 lg:static lg:inset-auto
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="flex flex-col h-full relative overflow-hidden">
          {/* Decorative gradient blobs */}
          <div className="absolute -top-20 -right-20 w-56 h-56 bg-amber-500/[0.06] rounded-full blur-[80px] pointer-events-none" />
          <div className="absolute bottom-20 -left-16 w-40 h-40 bg-indigo-500/[0.04] rounded-full blur-[60px] pointer-events-none" />
          <div className="absolute top-1/2 right-0 w-24 h-24 bg-amber-500/[0.03] rounded-full blur-[40px] pointer-events-none" />

          {/* Logo */}
          <div className="flex items-center gap-3.5 px-5 py-5 border-b border-white/[0.06]">
            <div className="relative">
              <div className="p-1.5 rounded-xl bg-gradient-to-br from-amber-500/20 to-amber-600/5">
                <Logo size={32} />
              </div>
              <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-400 rounded-full border-2 border-[#0e1322] shadow-[0_0_8px_rgba(52,211,153,0.5)]" />
            </div>
            <div>
              <h1 className="text-white font-bold text-[17px] leading-tight tracking-[-0.02em]">NyayaSetu</h1>
              <p className="text-gray-500 text-[10px] tracking-[0.2em] uppercase font-medium">AI Legal Advisor</p>
            </div>
          </div>

          {/* Nav */}
          <nav className="flex-1 px-3 py-5 space-y-0.5 relative">
            <p className="px-4 mb-3 text-[10px] font-bold text-gray-600 uppercase tracking-[0.12em]">Navigation</p>
            {navItems.map(({ to, label, icon: Icon, desc }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `sidebar-link group ${isActive ? 'sidebar-link-active' : 'sidebar-link-inactive'}`
                }
              >
                <Icon className="w-[18px] h-[18px] flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <span className="block">{label}</span>
                  <span className="block text-[10px] mt-0.5 opacity-50 font-normal group-hover:opacity-70 transition-opacity truncate">{desc}</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 opacity-0 -translate-x-1 group-hover:opacity-40 group-hover:translate-x-0 transition-all duration-200 flex-shrink-0" />
              </NavLink>
            ))}
          </nav>

          {/* AI Models badge */}
          <div className="mx-3 mb-3">
            <div className="rounded-xl bg-gradient-to-br from-white/[0.04] to-white/[0.01] border border-white/[0.06] p-3.5">
              <div className="flex items-center gap-2 mb-2.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.1em]">AI Models</span>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-gray-500">LLM</span>
                  <span className="text-[10px] font-medium text-amber-400/90 bg-amber-400/[0.08] px-2 py-0.5 rounded-full">Llama 3.3 70B</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-gray-500">ML</span>
                  <span className="text-[10px] font-medium text-blue-400/90 bg-blue-400/[0.08] px-2 py-0.5 rounded-full">XGBoost</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-gray-500">Cases</span>
                  <span className="text-[10px] font-medium text-emerald-400/90 bg-emerald-400/[0.08] px-2 py-0.5 rounded-full">1,400+</span>
                </div>
              </div>
            </div>
          </div>

          {/* User profile + status */}
          <div className="px-3 py-3 border-t border-white/[0.06] relative space-y-2.5">
            {/* User info / Sign-in prompt */}
            {user ? (
              <div className="flex items-center gap-2.5 px-1">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-500 to-amber-400 flex items-center justify-center text-white text-xs font-bold shrink-0 shadow-md">
                  {user?.avatar || 'U'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[12px] font-semibold text-white truncate">{user?.name || 'User'}</p>
                  <p className="text-[10px] text-gray-500 truncate">{user?.email || ''}</p>
                </div>
                <button
                  onClick={handleLogout}
                  className="p-1.5 rounded-lg hover:bg-white/[0.06] text-gray-500 hover:text-red-400 transition-all shrink-0"
                  title="Sign out"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
                </button>
              </div>
            ) : (
              <div className="space-y-1.5 px-1">
                <button onClick={() => openAuth('login')}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-white text-xs font-semibold transition-all">
                  <LogIn className="w-3.5 h-3.5 text-amber-400" /> Sign In
                </button>
                <button onClick={() => openAuth('register')}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-xl bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-white text-xs font-semibold transition-all shadow-md">
                  <UserPlus className="w-3.5 h-3.5" /> Create Account
                </button>
              </div>
            )}
            {/* Status */}
            <div className="flex items-center gap-2.5 px-1">
              {backendStatus === 'online' ? (
                <>
                  <div className="relative flex items-center justify-center w-5 h-5">
                    <span className="absolute w-3 h-3 bg-emerald-400/20 rounded-full animate-ping" />
                    <span className="w-2 h-2 bg-emerald-400 rounded-full relative shadow-[0_0_8px_rgba(52,211,153,0.5)]" />
                  </div>
                  <span className="text-[11px] font-medium text-emerald-400">All Systems Operational</span>
                </>
              ) : backendStatus === 'offline' ? (
                <>
                  <WifiOff className="w-4 h-4 text-red-400" />
                  <span className="text-[11px] font-medium text-red-400">Server Offline</span>
                </>
              ) : (
                <>
                  <div className="w-2 h-2 bg-amber-500 rounded-full animate-pulse" />
                  <span className="text-[11px] text-gray-500">Connecting...</span>
                </>
              )}
            </div>
          </div>
        </div>
      </aside>

      {/* Overlay for mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden fade-in"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col min-h-screen min-w-0">
        {/* Top bar */}
        <header className={`sticky top-0 z-30 border-b border-gray-200/60 transition-all duration-300 ${
          scrolled ? 'topbar-elevated' : 'bg-white/70 backdrop-blur-xl'
        }`}>
          <div className="px-4 py-3 flex items-center gap-4 lg:px-6">
            <button
              className="lg:hidden p-2 rounded-xl hover:bg-gray-100/80 active:scale-95 transition-all"
              onClick={() => setSidebarOpen(!sidebarOpen)}
            >
              {sidebarOpen ? <X className="w-5 h-5 text-gray-600" /> : <Menu className="w-5 h-5 text-gray-600" />}
            </button>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                {currentNav && <currentNav.icon className="w-4 h-4 text-amber-600 hidden sm:block" />}
                <h2 className="text-[15px] font-bold text-gray-900 tracking-[-0.02em] truncate">
                  {currentNav?.label || 'NyayaSetu'}
                </h2>
              </div>
              <p className="text-[11px] text-gray-400 hidden sm:block mt-0.5">
                AI-powered Indian legal assistance platform
              </p>
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
              <span className="hidden sm:inline-flex badge bg-gradient-to-r from-amber-50 to-orange-50 text-amber-700 border border-amber-200/50 shadow-sm">
                <Sparkles className="w-3 h-3 mr-1 text-amber-500" />Llama 3.3 70B
              </span>
              <span className={`hidden md:inline-flex badge ${
                backendStatus === 'online'
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/50'
                  : 'bg-red-50 text-red-700 border border-red-200/50'
              }`}>
                <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                  backendStatus === 'online' ? 'bg-emerald-500 shadow-[0_0_4px_rgba(52,211,153,0.4)]' : 'bg-red-500'
                }`} />
                {backendStatus === 'online' ? 'Online' : 'Offline'}
              </span>
              {/* User avatar / Sign-in buttons in topbar */}
              {user ? (
                <div className="flex items-center gap-2 ml-1 pl-2 border-l border-gray-200/60">
                  <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-amber-500 to-amber-400 flex items-center justify-center text-white text-[11px] font-bold shadow-sm">
                    {user?.avatar || 'U'}
                  </div>
                  <span className="hidden md:block text-[12px] font-semibold text-gray-700 max-w-[100px] truncate">{user?.name || 'User'}</span>
                </div>
              ) : (
                <div className="flex items-center gap-2 ml-1 pl-2 border-l border-gray-200/60">
                  <button onClick={() => openAuth('login')}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition-all flex items-center gap-1.5">
                    <LogIn className="w-3.5 h-3.5" /> Sign In
                  </button>
                  <button onClick={() => openAuth('register')}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 transition-all shadow-sm flex items-center gap-1.5">
                    <UserPlus className="w-3.5 h-3.5" /> Sign Up
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page content */}
        <main id="app-main-scroll" className="flex-1 overflow-auto overflow-x-hidden smooth-scroll" key={location.pathname}>
          <div className="page-enter">
            <Routes>
              <Route path="/" element={<Home openAuth={openAuth} user={user} />} />
              <Route path="/chat" element={<Chat sessionId={SESSION_ID} documentContext={documentContext} setDocumentContext={setDocumentContext} />} />
              <Route path="/case-analysis" element={<CaseAnalysis sessionId={SESSION_ID} setDocumentContext={setDocumentContext} />} />
              <Route path="/legal-services" element={<LegalServices />} />
              <Route path="/pricing" element={<Pricing openAuth={openAuth} user={user} />} />
              <Route path="/login" element={<Login onLogin={setUser} />} />
              <Route path="/admin" element={<Admin />} />
              <Route path="/research" element={<Research />} />
            </Routes>
          </div>
        </main>
      </div>

      {/* Auth Modal — accessible from anywhere */}
      <AuthModal
        open={authModal.open}
        onClose={() => setAuthModal({ open: false, mode: 'login' })}
        onLogin={setUser}
        initialMode={authModal.mode}
      />
    </div>
  )
}
