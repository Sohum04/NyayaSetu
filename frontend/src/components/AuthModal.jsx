import { useState, useEffect } from 'react'
import {
  Mail, Lock, Eye, EyeOff, ArrowRight,
  Shield, Users, Loader2, AlertCircle,
  X, Gift
} from 'lucide-react'
import Logo from './Logo'

export default function AuthModal({ open, onClose, onLogin, initialMode = 'login' }) {
  const [mode, setMode] = useState(initialMode) // login | register | forgot
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [resetSent, setResetSent] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', password: '', referral_code: '' })

  useEffect(() => {
    if (open) {
      setMode(initialMode)
      setError('')
      setResetSent(false)
      setForm({ name: '', email: '', password: '', referral_code: '' })
    }
  }, [open, initialMode])

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (open) document.body.style.overflow = 'hidden'
    else document.body.style.overflow = ''
    return () => { document.body.style.overflow = '' }
  }, [open])

  if (!open) return null

  const showPasswordField = mode === 'register' || mode === 'login'

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
    setError('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (mode === 'register' && !form.name.trim()) {
      setError('Please enter your full name'); return
    }
    if (!form.email.trim() || !form.email.includes('@')) {
      setError('Please enter a valid email address'); return
    }
    if (showPasswordField && form.password.length < 6) {
      setError('Password must be at least 6 characters'); return
    }

    setLoading(true)

    try {
      const endpoint = mode === 'register' ? '/api/auth/register' : mode === 'forgot' ? '/api/auth/forgot' : '/api/auth/login'
      const body = mode === 'register'
        ? { name: form.name, email: form.email, password: form.password, referral_code: form.referral_code || undefined }
        : mode === 'forgot'
          ? { email: form.email }
          : { email: form.email, password: form.password }

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Something went wrong')
        setLoading(false)
        return
      }

      if (mode === 'forgot') {
        setResetSent(true)
        setLoading(false)
        return
      }

      // Success — log user in
      const user = data.user || {
        id: data.id,
        name: data.name || form.name || form.email.split('@')[0],
        email: data.email || form.email,
        plan: data.plan || 'Free',
        referral_code: data.referral_code || '',
        avatar: (data.name || form.name || form.email)[0].toUpperCase(),
      }
      if (!user.avatar) user.avatar = (user.name || user.email)[0].toUpperCase()
      localStorage.setItem('nyayasetu_user', JSON.stringify(user))
      onLogin(user)
      onClose()
    } catch {
      setError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  function handleGoogleLogin() {
    setLoading(true)
    // Simulated Google OAuth — replace with real implementation
    setTimeout(() => {
      const user = { name: 'User', email: 'user@gmail.com', avatar: 'U', plan: 'Free' }
      localStorage.setItem('nyayasetu_user', JSON.stringify(user))
      onLogin(user)
      onClose()
      setLoading(false)
    }, 1000)
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

      {/* Modal */}
      <div className="relative w-full max-w-[440px] mx-4 bg-[#111827] border border-white/[0.08] rounded-3xl shadow-2xl shadow-black/40 overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Close button */}
        <button onClick={onClose} className="absolute top-4 right-4 z-10 p-2 rounded-xl hover:bg-white/[0.06] text-gray-400 hover:text-white transition-all">
          <X className="w-5 h-5" />
        </button>

        {/* Background effects */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute -top-20 -right-20 w-56 h-56 bg-amber-500/[0.06] rounded-full blur-[80px]" />
          <div className="absolute -bottom-16 -left-16 w-40 h-40 bg-blue-500/[0.04] rounded-full blur-[60px]" />
        </div>

        <div className="relative p-6 sm:p-8">
          {/* Logo */}
          <div className="flex items-center justify-center gap-3 mb-6">
            <div className="p-1.5 rounded-xl bg-gradient-to-br from-amber-500/20 to-amber-600/5 border border-amber-500/10">
              <Logo size={28} />
            </div>
            <div>
              <h1 className="text-white font-bold text-lg tracking-[-0.02em]">NyayaSetu</h1>
              <p className="text-gray-500 text-[9px] tracking-[0.2em] uppercase font-medium">AI Legal Advisor</p>
            </div>
          </div>

          {/* Header */}
          <div className="text-center mb-6">
            <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
              {mode === 'login' && 'Welcome Back'}
              {mode === 'register' && 'Create Account'}
              {mode === 'forgot' && 'Reset Password'}
            </h2>
            <p className="text-sm text-gray-400 mt-1.5">
              {mode === 'login' && 'Sign in to access all features'}
              {mode === 'register' && 'Join NyayaSetu for free legal assistance'}
              {mode === 'forgot' && "We'll send a reset link to your email"}
            </p>
          </div>

          {/* Google login */}
          {mode !== 'forgot' && (
            <>
              <button onClick={handleGoogleLogin} disabled={loading}
                className="w-full flex items-center justify-center gap-3 py-3 px-4 bg-white hover:bg-gray-50 active:scale-[0.98] text-gray-800 font-semibold rounded-xl transition-all duration-200 shadow-lg shadow-black/10 disabled:opacity-50 text-sm">
                <svg viewBox="0 0 24 24" width="18" height="18">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                </svg>
                Continue with Google
              </button>
              <div className="flex items-center gap-4 my-5">
                <div className="flex-1 h-px bg-white/[0.08]" />
                <span className="text-[11px] text-gray-500 font-medium uppercase tracking-wider">or</span>
                <div className="flex-1 h-px bg-white/[0.08]" />
              </div>
            </>
          )}

          {/* Error */}
          {error && (
            <div className="flex items-center gap-2 p-3 mb-4 bg-red-500/10 border border-red-500/20 rounded-xl text-sm text-red-400">
              <AlertCircle className="w-4 h-4 shrink-0" />{error}
            </div>
          )}

          {mode === 'forgot' && resetSent && (
            <div className="flex items-center gap-2 p-3 mb-4 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-sm text-emerald-400">
              <Shield className="w-4 h-4 shrink-0" />Reset link sent! Check your inbox.
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'register' && (
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">Full Name</label>
                <div className="relative">
                  <Users className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                  <input type="text" name="name" value={form.name} onChange={handleChange} placeholder="Enter your full name"
                    className="w-full pl-11 pr-4 py-3 bg-white/[0.04] border border-white/[0.08] hover:border-white/[0.15] focus:border-amber-500/50 focus:ring-2 focus:ring-amber-500/10 rounded-xl text-sm text-white placeholder-gray-500 transition-all outline-none"
                    autoComplete="name" />
                </div>
              </div>
            )}

            <div>
              {mode === 'register' && <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">Email</label>}
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                <input type="email" name="email" value={form.email} onChange={handleChange} placeholder="you@example.com"
                  className="w-full pl-11 pr-4 py-3 bg-white/[0.04] border border-white/[0.08] hover:border-white/[0.15] focus:border-amber-500/50 focus:ring-2 focus:ring-amber-500/10 rounded-xl text-sm text-white placeholder-gray-500 transition-all outline-none"
                  autoComplete="email" />
              </div>
            </div>

            {showPasswordField && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider">Password</label>
                  {mode === 'login' && (
                    <button type="button" onClick={() => { setMode('forgot'); setError(''); setResetSent(false) }}
                      className="text-[10px] text-amber-400 hover:text-amber-300 font-medium transition-colors">
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                  <input type={showPassword ? 'text' : 'password'} name="password" value={form.password} onChange={handleChange}
                    placeholder={mode === 'register' ? 'Create a strong password' : 'Enter your password'}
                    className="w-full pl-11 pr-12 py-3 bg-white/[0.04] border border-white/[0.08] hover:border-white/[0.15] focus:border-amber-500/50 focus:ring-2 focus:ring-amber-500/10 rounded-xl text-sm text-white placeholder-gray-500 transition-all outline-none"
                    autoComplete={mode === 'register' ? 'new-password' : 'current-password'} />
                  <button type="button" onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors">
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {mode === 'register' && form.password.length > 0 && (
                  <div className="flex gap-1.5 mt-2">
                    {[1, 2, 3, 4].map(i => (
                      <div key={i} className={`flex-1 h-1 rounded-full transition-all duration-300 ${
                        form.password.length >= i * 3
                          ? i <= 1 ? 'bg-red-500' : i <= 2 ? 'bg-amber-500' : i <= 3 ? 'bg-blue-500' : 'bg-emerald-500'
                          : 'bg-white/[0.06]'
                      }`} />
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Referral code for register */}
            {mode === 'register' && (
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">Referral Code <span className="text-gray-600">(optional)</span></label>
                <div className="relative">
                  <Gift className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                  <input type="text" name="referral_code" value={form.referral_code} onChange={handleChange} placeholder="NYS-XXXXXXXX"
                    className="w-full pl-11 pr-4 py-3 bg-white/[0.04] border border-white/[0.08] hover:border-white/[0.15] focus:border-amber-500/50 focus:ring-2 focus:ring-amber-500/10 rounded-xl text-sm text-white placeholder-gray-500 transition-all outline-none font-mono"
                    autoComplete="off" />
                </div>
              </div>
            )}

            <button type="submit" disabled={loading}
              className="w-full flex items-center justify-center gap-2.5 py-3.5 bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-white font-bold rounded-xl transition-all duration-200 shadow-lg shadow-amber-600/25 hover:shadow-xl hover:shadow-amber-500/30 disabled:opacity-50 active:scale-[0.97] text-sm">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : (
                <>
                  {mode === 'login' && 'Sign In'}
                  {mode === 'register' && 'Create Account'}
                  {mode === 'forgot' && (resetSent ? 'Resend Link' : 'Send Reset Link')}
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>



          <div className="h-px bg-white/[0.06] my-4" />

          <div className="text-center">
            {mode === 'login' ? (
              <p className="text-sm text-gray-400">
                Don't have an account?{' '}
                <button onClick={() => { setMode('register'); setError('') }}
                  className="text-amber-400 hover:text-amber-300 font-semibold transition-colors">Sign up free</button>
              </p>
            ) : (
              <p className="text-sm text-gray-400">
                Already have an account?{' '}
                <button onClick={() => { setMode('login'); setError(''); setResetSent(false) }}
                  className="text-amber-400 hover:text-amber-300 font-semibold transition-colors">Sign in</button>
              </p>
            )}
          </div>

          <p className="text-[10px] text-gray-500 text-center mt-4 leading-relaxed">
            By continuing, you agree to our{' '}
            <span className="text-gray-400 hover:text-amber-400 cursor-pointer transition-colors">Terms</span>
            {' '}and{' '}
            <span className="text-gray-400 hover:text-amber-400 cursor-pointer transition-colors">Privacy Policy</span>
          </p>
        </div>
      </div>
    </div>
  )
}
