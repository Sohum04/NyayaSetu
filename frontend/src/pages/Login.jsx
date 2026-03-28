import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Mail, Lock, Eye, EyeOff, ArrowRight, Scale,
  Shield, Sparkles, ChevronRight, Users, FileSearch,
  MessageSquare, Loader2, AlertCircle, KeyRound
} from 'lucide-react'
import Logo from '../components/Logo'

export default function Login({ onLogin }) {
  const navigate = useNavigate()
  const [mode, setMode] = useState('login') // login | register | forgot
  const [usePassword, setUsePassword] = useState(false) // email-first: password hidden by default
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
  })

  const [otpSent, setOtpSent] = useState(false)

  // Show password field for register mode always, login only if toggled
  const showPasswordField = mode === 'register' || (mode === 'login' && usePassword)

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
    setError('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (mode === 'register' && !form.name.trim()) {
      setError('Please enter your full name')
      return
    }
    if (!form.email.trim() || !form.email.includes('@')) {
      setError('Please enter a valid email address')
      return
    }
    if (showPasswordField && form.password.length < 6) {
      setError('Password must be at least 6 characters')
      return
    }

    setLoading(true)

    // Simulate API call
    await new Promise(r => setTimeout(r, 1200))

    setLoading(false)

    if (mode === 'forgot') {
      setOtpSent(true)
      setError('')
      return
    }

    // On success, log the user in
    const user = {
      name: form.name || form.email.split('@')[0],
      email: form.email,
      avatar: form.name?.[0]?.toUpperCase() || form.email[0].toUpperCase(),
    }
    localStorage.setItem('nyayasetu_user', JSON.stringify(user))
    onLogin(user)
    navigate('/')
  }

  function handleGoogleLogin() {
    setLoading(true)
    setTimeout(() => {
      const user = { name: 'User', email: 'user@gmail.com', avatar: 'U' }
      localStorage.setItem('nyayasetu_user', JSON.stringify(user))
      onLogin(user)
      navigate('/')
    }, 1000)
  }

  const features = [
    { icon: MessageSquare, title: 'AI Legal Chat', desc: 'Get instant legal advice powered by Llama 3.3 70B' },
    { icon: FileSearch, title: 'Case Analysis', desc: 'ML-powered outcome prediction with SHAP explanations' },
    { icon: Users, title: 'Find Lawyers', desc: 'Search verified lawyers & courts worldwide' },
    { icon: Shield, title: 'Document Analysis', desc: 'Upload legal documents for comprehensive AI review' },
  ]

  return (
    <div className="min-h-screen flex bg-[#0a0f1a] relative overflow-hidden">
      {/* Background effects */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/4 w-[600px] h-[600px] bg-amber-500/[0.04] rounded-full blur-[120px]" />
        <div className="absolute bottom-0 right-1/4 w-[500px] h-[500px] bg-blue-500/[0.03] rounded-full blur-[100px]" />
        <div className="absolute top-1/2 left-0 w-[400px] h-[400px] bg-indigo-500/[0.03] rounded-full blur-[80px]" />
        {/* Dot pattern */}
        <div className="absolute inset-0 opacity-[0.03]" style={{
          backgroundImage: 'radial-gradient(circle, #fff 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }} />
      </div>

      {/* Left panel — features showcase (hidden on mobile) */}
      <div className="hidden lg:flex lg:w-[55%] xl:w-[58%] flex-col justify-between p-8 xl:p-12 relative">
        <div>
          {/* Logo */}
          <div className="flex items-center gap-3.5 mb-16">
            <div className="p-2 rounded-xl bg-gradient-to-br from-amber-500/20 to-amber-600/5 border border-amber-500/10">
              <Logo size={36} />
            </div>
            <div>
              <h1 className="text-white font-bold text-xl tracking-[-0.02em]">NyayaSetu</h1>
              <p className="text-gray-500 text-[10px] tracking-[0.2em] uppercase font-medium">AI Legal Advisor</p>
            </div>
          </div>

          {/* Hero text */}
          <div className="max-w-xl">
            <div className="flex items-center gap-2 mb-5">
              <span className="px-3 py-1 bg-amber-500/10 border border-amber-500/20 rounded-full text-[11px] font-semibold text-amber-400 tracking-wide">
                <Sparkles className="w-3 h-3 inline mr-1.5 -mt-px" />
                POWERED BY AI
              </span>
            </div>
            <h2 className="text-4xl xl:text-5xl font-extrabold text-white leading-[1.15] tracking-tight mb-5">
              Legal Intelligence
              <br />
              <span className="bg-gradient-to-r from-amber-400 via-amber-300 to-orange-400 bg-clip-text text-transparent">
                at Your Fingertips
              </span>
            </h2>
            <p className="text-gray-400 text-base leading-relaxed max-w-md">
              India's most advanced AI-powered legal assistance platform. Get instant case analysis, outcome predictions, and expert guidance.
            </p>
          </div>

          {/* Feature cards */}
          <div className="grid grid-cols-2 gap-4 mt-12 max-w-lg">
            {features.map((f, i) => (
              <div
                key={i}
                className="group p-4 rounded-2xl bg-white/[0.03] border border-white/[0.06] hover:bg-white/[0.05] hover:border-white/[0.1] transition-all duration-300"
              >
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500/15 to-amber-600/5 flex items-center justify-center mb-3 group-hover:from-amber-500/20 transition-all">
                  <f.icon className="w-5 h-5 text-amber-400" />
                </div>
                <h3 className="text-[13px] font-bold text-white mb-1">{f.title}</h3>
                <p className="text-[11px] text-gray-500 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom stats */}
        <div className="flex items-center gap-6 mt-8">
          {[
            { label: 'Cases Analyzed', value: '1,400+' },
            { label: 'AI Models', value: '3' },
            { label: 'Accuracy', value: '87%+' },
          ].map((s, i) => (
            <div key={i} className="flex items-center gap-3">
              {i > 0 && <div className="w-px h-8 bg-white/10" />}
              <div className={i > 0 ? 'pl-3' : ''}>
                <div className="text-lg font-extrabold text-white tracking-tight">{s.value}</div>
                <div className="text-[10px] text-gray-500 font-medium uppercase tracking-wider">{s.label}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Right panel — login form */}
      <div className="flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-8 relative z-10">
        <div className="w-full max-w-[420px]">
          {/* Mobile logo (hidden on lg) */}
          <div className="flex items-center justify-center gap-3 mb-8 lg:hidden">
            <div className="p-2 rounded-xl bg-gradient-to-br from-amber-500/20 to-amber-600/5 border border-amber-500/10">
              <Logo size={32} />
            </div>
            <div>
              <h1 className="text-white font-bold text-lg tracking-[-0.02em]">NyayaSetu</h1>
              <p className="text-gray-500 text-[9px] tracking-[0.2em] uppercase font-medium">AI Legal Advisor</p>
            </div>
          </div>

          {/* Card */}
          <div className="bg-[#111827]/80 backdrop-blur-2xl border border-white/[0.08] rounded-3xl p-6 sm:p-8 shadow-2xl shadow-black/30">
            {/* Header */}
            <div className="text-center mb-7">
              <h2 className="text-[22px] sm:text-2xl font-extrabold text-white tracking-tight">
                {mode === 'login' && 'Welcome to NyayaSetu'}
                {mode === 'register' && 'Create Account'}
                {mode === 'forgot' && 'Reset Password'}
              </h2>
              <p className="text-sm text-gray-400 mt-1.5">
                {mode === 'login' && 'Sign in or create your account'}
                {mode === 'register' && 'Join NyayaSetu for free legal assistance'}
                {mode === 'forgot' && 'We\'ll send a reset link to your email'}
              </p>
            </div>

            {/* Google login */}
            {mode !== 'forgot' && (
              <>
                <button
                  onClick={handleGoogleLogin}
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-3 py-3.5 px-4 bg-white hover:bg-gray-50 active:scale-[0.98] text-gray-800 font-semibold rounded-xl transition-all duration-200 shadow-lg shadow-black/10 disabled:opacity-50 text-sm"
                >
                  <svg viewBox="0 0 24 24" width="18" height="18">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                  </svg>
                  Continue with Google
                </button>

                {/* Divider */}
                <div className="flex items-center gap-4 my-6">
                  <div className="flex-1 h-px bg-white/[0.08]" />
                  <span className="text-[11px] text-gray-500 font-medium uppercase tracking-wider">or continue with email</span>
                  <div className="flex-1 h-px bg-white/[0.08]" />
                </div>
              </>
            )}

            {/* Error */}
            {error && (
              <div className="flex items-center gap-2 p-3 mb-4 bg-red-500/10 border border-red-500/20 rounded-xl text-sm text-red-400">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {error}
              </div>
            )}

            {/* OTP Sent success */}
            {mode === 'forgot' && otpSent && (
              <div className="flex items-center gap-2 p-3 mb-4 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-sm text-emerald-400">
                <Shield className="w-4 h-4 shrink-0" />
                Reset link sent! Check your inbox.
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Name (register only) */}
              {mode === 'register' && (
                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">Full Name</label>
                  <div className="relative">
                    <Users className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                    <input
                      type="text"
                      name="name"
                      value={form.name}
                      onChange={handleChange}
                      placeholder="Enter your full name"
                      className="w-full pl-11 pr-4 py-3 bg-white/[0.04] border border-white/[0.08] hover:border-white/[0.15] focus:border-amber-500/50 focus:ring-2 focus:ring-amber-500/10 rounded-xl text-sm text-white placeholder-gray-500 transition-all outline-none"
                      autoComplete="name"
                    />
                  </div>
                </div>
              )}

              {/* Email */}
              <div>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                  <input
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="you@example.com"
                    className="w-full pl-11 pr-4 py-3.5 bg-white/[0.04] border border-white/[0.08] hover:border-white/[0.15] focus:border-amber-500/50 focus:ring-2 focus:ring-amber-500/10 rounded-xl text-sm text-white placeholder-gray-500 transition-all outline-none"
                    autoComplete="email"
                  />
                </div>
              </div>

              {/* Password — shown for register always, login only when toggled */}
              {showPasswordField && (
                <div className="animate-in slide-in-from-top-2 duration-200">
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider">Password</label>
                    {mode === 'login' && (
                      <button
                        type="button"
                        onClick={() => { setMode('forgot'); setError(''); setOtpSent(false) }}
                        className="text-[10px] text-amber-400 hover:text-amber-300 font-medium transition-colors"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      value={form.password}
                      onChange={handleChange}
                      placeholder={mode === 'register' ? 'Create a strong password' : 'Enter your password'}
                      className="w-full pl-11 pr-12 py-3 bg-white/[0.04] border border-white/[0.08] hover:border-white/[0.15] focus:border-amber-500/50 focus:ring-2 focus:ring-amber-500/10 rounded-xl text-sm text-white placeholder-gray-500 transition-all outline-none"
                      autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {mode === 'register' && form.password.length > 0 && (
                    <div className="flex gap-1.5 mt-2">
                      {[1, 2, 3, 4].map(i => (
                        <div
                          key={i}
                          className={`flex-1 h-1 rounded-full transition-all duration-300 ${
                            form.password.length >= i * 3
                              ? i <= 1 ? 'bg-red-500' : i <= 2 ? 'bg-amber-500' : i <= 3 ? 'bg-blue-500' : 'bg-emerald-500'
                              : 'bg-white/[0.06]'
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Submit button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2.5 py-3.5 bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-white font-bold rounded-xl transition-all duration-200 shadow-lg shadow-amber-600/25 hover:shadow-xl hover:shadow-amber-500/30 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.97] text-sm"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    {mode === 'login' && !usePassword && 'Continue'}
                    {mode === 'login' && usePassword && 'Sign In'}
                    {mode === 'register' && 'Create Account'}
                    {mode === 'forgot' && (otpSent ? 'Resend Link' : 'Send Reset Link')}
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            {/* Terms */}
            <p className="text-[10px] text-gray-500 text-center mt-5 leading-relaxed">
              By continuing, you agree to our{' '}
              <span className="text-gray-400 hover:text-amber-400 cursor-pointer transition-colors">Terms</span>
              {' '}and{' '}
              <span className="text-gray-400 hover:text-amber-400 cursor-pointer transition-colors">Privacy Policy</span>
            </p>

            {/* Use password instead toggle (like NyayGuru) */}
            {mode === 'login' && (
              <button
                type="button"
                onClick={() => { setUsePassword(!usePassword); setError('') }}
                className="w-full mt-4 flex items-center justify-center gap-2 text-[12px] text-gray-500 hover:text-amber-400 font-medium transition-colors py-2 rounded-lg hover:bg-white/[0.03]"
              >
                <KeyRound className="w-3.5 h-3.5" />
                {usePassword ? 'Hide password' : 'Use password instead'}
              </button>
            )}

            {/* Separator */}
            <div className="h-px bg-white/[0.06] my-4" />

            {/* Toggle mode */}
            <div className="text-center">
              {mode === 'login' ? (
                <p className="text-sm text-gray-400">
                  Don't have an account?{' '}
                  <button
                    onClick={() => { setMode('register'); setError(''); setUsePassword(false) }}
                    className="text-amber-400 hover:text-amber-300 font-semibold transition-colors"
                  >
                    Sign up free
                  </button>
                </p>
              ) : (
                <p className="text-sm text-gray-400">
                  Already have an account?{' '}
                  <button
                    onClick={() => { setMode('login'); setError(''); setOtpSent(false); setUsePassword(false) }}
                    className="text-amber-400 hover:text-amber-300 font-semibold transition-colors"
                  >
                    Sign in
                  </button>
                </p>
              )}
            </div>
          </div>

          {/* Trust badges */}
          <div className="flex items-center justify-center gap-4 mt-6">
            {[
              { icon: Shield, text: 'Secure' },
              { icon: Scale, text: 'Legal Grade' },
              { icon: Sparkles, text: 'AI Powered' },
            ].map((b, i) => (
              <div key={i} className="flex items-center gap-1.5 text-[10px] text-gray-500 font-medium">
                <b.icon className="w-3 h-3 text-gray-600" />
                {b.text}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
