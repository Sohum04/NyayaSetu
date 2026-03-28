import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  MessageSquare, TrendingUp, Users, Building2, Send,
  FileSearch, Shield, BookOpen, Scale, ArrowRight,
  Sparkles, FileText, Gavel, Brain, Target, BarChart3,
  CheckCircle, Clock, Zap, Newspaper, ExternalLink,
  Radio, RefreshCw, ChevronRight, AlertCircle, Globe,
  Bookmark, Tag, ArrowUpRight, Flame, Eye, Landmark,
  Hash, CircleDot, TrendingDown, Tv, Signal, Volume2
} from 'lucide-react'
import Logo from '../components/Logo'

const features = [
  {
    to: '/chat',
    icon: MessageSquare,
    title: 'Legal Consultation',
    desc: 'Chat with AI trained on IPC, CPC, family law, property acts & more.',
    color: 'from-blue-600 to-blue-500',
    iconBg: 'bg-blue-100',
    iconColor: 'text-blue-600',
    stats: '25+ Legal Acts',
  },
  {
    to: '/case-analysis',
    icon: FileSearch,
    title: 'Case Analysis & Prediction',
    desc: 'Upload documents, get AI risk assessment, and ML-powered outcome predictions.',
    color: 'from-purple-600 to-purple-500',
    iconBg: 'bg-purple-100',
    iconColor: 'text-purple-600',
    stats: 'XGBoost + SHAP + AI',
  },
  {
    to: '/legal-services',
    icon: Users,
    title: 'Legal Services',
    desc: 'Find verified lawyers by specialization and navigate the court system.',
    color: 'from-amber-600 to-amber-500',
    iconBg: 'bg-amber-100',
    iconColor: 'text-amber-600',
    stats: 'Lawyers + Courts',
  },
]

const quickActions = [
  { label: 'Section 498A — Cruelty by Husband', q: 'What is Section 498A of IPC and what are the remedies?' },
  { label: 'How to file an FIR', q: 'How do I file an FIR at a police station?' },
  { label: 'Tenant eviction rights', q: 'What are my legal rights as a tenant against eviction?' },
  { label: 'Bail provisions', q: 'Explain bail provisions under Indian law' },
  { label: 'Consumer complaint process', q: 'How to file a consumer complaint online?' },
  { label: 'Divorce procedure', q: 'What is the procedure for mutual consent divorce in India?' },
]

const categoryColors = {
  'Legal News': { bg: 'bg-blue-50', text: 'text-blue-700', dot: 'bg-blue-500', icon: Newspaper, accent: 'from-blue-500 to-blue-400', ring: 'ring-blue-500/10' },
  'Court Updates': { bg: 'bg-purple-50', text: 'text-purple-700', dot: 'bg-purple-500', icon: Landmark, accent: 'from-purple-500 to-purple-400', ring: 'ring-purple-500/10' },
  'Supreme Court': { bg: 'bg-red-50', text: 'text-red-700', dot: 'bg-red-500', icon: Gavel, accent: 'from-red-500 to-red-400', ring: 'ring-red-500/10' },
  'New Legislation': { bg: 'bg-amber-50', text: 'text-amber-700', dot: 'bg-amber-500', icon: FileText, accent: 'from-amber-500 to-amber-400', ring: 'ring-amber-500/10' },
  'Government': { bg: 'bg-emerald-50', text: 'text-emerald-700', dot: 'bg-emerald-500', icon: Building2, accent: 'from-emerald-500 to-emerald-400', ring: 'ring-emerald-500/10' },
  'Legal Reform': { bg: 'bg-indigo-50', text: 'text-indigo-700', dot: 'bg-indigo-500', icon: Scale, accent: 'from-indigo-500 to-indigo-400', ring: 'ring-indigo-500/10' },
  'Data Privacy': { bg: 'bg-cyan-50', text: 'text-cyan-700', dot: 'bg-cyan-500', icon: Shield, accent: 'from-cyan-500 to-cyan-400', ring: 'ring-cyan-500/10' },
}

function timeAgo(dateStr) {
  if (!dateStr) return ''
  const diff = Date.now() - new Date(dateStr).getTime()
  const days = Math.floor(diff / 86400000)
  if (days === 0) return 'Today'
  if (days === 1) return 'Yesterday'
  if (days < 7) return `${days}d ago`
  if (days < 30) return `${Math.floor(days / 7)}w ago`
  if (days < 365) return `${Math.floor(days / 30)}mo ago`
  return `${Math.floor(days / 365)}y ago`
}

export default function Home() {
  const [input, setInput] = useState('')
  const [metrics, setMetrics] = useState(null)
  const [news, setNews] = useState([])
  const [newsLoading, setNewsLoading] = useState(true)
  const [newsFilter, setNewsFilter] = useState('All')
  const [showAllNews, setShowAllNews] = useState(false)
  const navigate = useNavigate()
  const [liveTime, setLiveTime] = useState(new Date())

  useEffect(() => {
    fetch('/api/metrics')
      .then(r => r.json())
      .then(setMetrics)
      .catch(() => {})

    fetchNews()

    const clockInterval = setInterval(() => setLiveTime(new Date()), 1000)
    return () => clearInterval(clockInterval)
  }, [])

  function fetchNews() {
    setNewsLoading(true)
    fetch('/api/news')
      .then(r => r.json())
      .then(data => {
        setNews(data.news || [])
        setNewsLoading(false)
      })
      .catch(() => setNewsLoading(false))
  }

  function goToChat(text) {
    navigate('/chat?q=' + encodeURIComponent(text))
  }

  function handleSubmit(e) {
    e.preventDefault()
    const text = input.trim()
    if (!text) return
    goToChat(text)
  }

  const stats = [
    { icon: Brain, label: 'AI Model', value: 'Llama 3.3', sub: '70B parameters', color: 'text-purple-500', bgColor: 'bg-purple-50' },
    { icon: Target, label: 'ML Accuracy', value: metrics ? `${(metrics.cv_accuracy * 100).toFixed(1)}%` : '—', sub: '5-fold cross-val', color: 'text-emerald-500', bgColor: 'bg-emerald-50' },
    { icon: BarChart3, label: 'Cases Trained', value: metrics?.total_cases || '315', sub: `${metrics?.n_features || 8} features`, color: 'text-blue-500', bgColor: 'bg-blue-50' },
    { icon: Gavel, label: 'Court Types', value: '8', sub: 'covered nationwide', color: 'text-amber-500', bgColor: 'bg-amber-50' },
  ]

  const newsCategories = ['All', ...new Set(news.map(n => n.category))]
  const filteredNews = newsFilter === 'All' ? news : news.filter(n => n.category === newsFilter)
  const displayNews = showAllNews ? filteredNews : filteredNews.slice(0, 6)
  const liveCount = news.filter(n => n.isLive).length

  return (
    <div className="p-3 sm:p-4 lg:p-8 max-w-6xl mx-auto w-full overflow-x-hidden">
      {/* Hero */}
      <div className="rounded-2xl mb-8 overflow-hidden relative fade-in shadow-[0_8px_40px_rgba(0,0,0,0.12)]">
        <div className="absolute inset-0 bg-gradient-to-br from-[#0a0e18] via-[#111929] to-[#161d2f]" />
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-amber-500/[0.07] rounded-full blur-[120px] -translate-y-1/2 translate-x-1/3" />
        <div className="absolute bottom-0 left-0 w-[300px] h-[300px] bg-blue-500/[0.05] rounded-full blur-[100px] translate-y-1/2 -translate-x-1/3" />
        <div className="absolute top-1/2 left-1/2 w-[200px] h-[200px] bg-purple-500/[0.03] rounded-full blur-[80px] -translate-x-1/2 -translate-y-1/2" />
        <div className="absolute inset-0 bg-dot-pattern opacity-[0.03]" />
        {/* Subtle top shine */}
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/[0.08] to-transparent" />

        <div className="relative p-5 sm:p-8 lg:p-10">
          <div className="flex flex-col lg:flex-row lg:items-center gap-6 lg:gap-8">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2.5 sm:gap-3 mb-4 sm:mb-5">
                <div className="relative shrink-0">
                  <div className="p-1.5 sm:p-2 rounded-xl sm:rounded-2xl bg-gradient-to-br from-amber-500/20 to-amber-600/5 border border-amber-500/10">
                    <Logo size={36} />
                  </div>
                  <div className="absolute inset-0 bg-amber-500/15 rounded-xl sm:rounded-2xl blur-xl -z-10" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white tracking-[-0.02em]">NyayaSetu</h1>
                    <span className="hidden sm:inline px-2 py-0.5 bg-amber-500/10 border border-amber-500/20 rounded-md text-[10px] font-bold text-amber-400/90 tracking-wider">v2.0</span>
                  </div>
                  <p className="text-amber-400/80 text-[12px] sm:text-[13px] font-semibold tracking-wide mt-0.5">AI Legal Advisor for Indian Law</p>
                </div>
              </div>
              <p className="text-gray-400/90 text-[13px] sm:text-sm lg:text-[15px] max-w-xl mb-5 sm:mb-7 leading-relaxed">
                Get instant legal guidance on Indian law. Upload case documents for analysis,
                predict case outcomes with ML, and find the right lawyers and courts.
              </p>
              <form onSubmit={handleSubmit} className="flex gap-2 sm:gap-2.5 max-w-lg">
                <div className="flex-1 relative group">
                  <Scale className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 group-focus-within:text-amber-400 transition-colors duration-200" />
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Ask any legal question..."
                    className="w-full pl-11 pr-4 py-3 rounded-xl bg-white/[0.06] border border-white/[0.08] text-white placeholder-gray-500 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500/25 focus:bg-white/[0.09] transition-all duration-200"
                  />
                </div>
                <button
                  type="submit"
                  disabled={!input.trim()}
                  className="px-6 py-3 bg-gradient-to-r from-amber-600 to-amber-500 text-white rounded-xl hover:from-amber-500 hover:to-amber-400 disabled:opacity-30 disabled:cursor-not-allowed transition-all duration-200 font-semibold text-sm shadow-lg shadow-amber-600/20 hover:shadow-xl hover:shadow-amber-500/25 active:scale-[0.97]"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
            <div className="hidden lg:grid grid-cols-2 gap-3 shrink-0">
              {stats.map(({ icon: Icon, label, value, sub, color }) => (
                <div key={label} className="bg-white/[0.05] backdrop-blur-md rounded-xl p-4 min-w-[148px] border border-white/[0.08] hover:bg-white/[0.09] hover:border-white/[0.12] transition-all duration-300 group relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-br from-white/[0.02] to-transparent pointer-events-none" />
                  <Icon className={`w-5 h-5 ${color} mb-2.5 opacity-80 group-hover:opacity-100 transition-opacity relative`} />
                  <div className="text-2xl font-extrabold text-white tracking-tight relative">{value}</div>
                  <div className="text-[11px] text-gray-400 font-medium mt-0.5 relative">{label}</div>
                  <div className="text-[10px] text-gray-500/80 mt-0.5 relative">{sub}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Stats */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3 mb-6 lg:hidden">
        {stats.map(({ icon: Icon, label, value, sub, color, bgColor }) => (
          <div key={label} className="card p-3.5 text-center slide-up">
            <div className={`w-9 h-9 ${bgColor} rounded-lg flex items-center justify-center mx-auto mb-2`}>
              <Icon className={`w-4 h-4 ${color}`} />
            </div>
            <div className="text-lg font-extrabold text-gray-900">{value}</div>
            <div className="text-[10px] text-gray-500 font-medium">{label}</div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="mb-8">
        <div className="flex items-center gap-2.5 mb-3">
          <div className="w-7 h-7 bg-gradient-to-br from-amber-100 to-amber-50 rounded-lg flex items-center justify-center">
            <Zap className="w-3.5 h-3.5 text-amber-600" />
          </div>
          <h3 className="section-title mb-0">Quick Questions</h3>
        </div>
        <div className="flex flex-wrap gap-2">
          {quickActions.map(({ label, q }) => (
            <button
              key={q}
              onClick={() => goToChat(q)}
              className="group px-4 py-2.5 text-[12px] bg-white border border-gray-200/70 rounded-xl text-gray-600 hover:border-amber-300 hover:text-amber-700 hover:bg-gradient-to-r hover:from-amber-50/80 hover:to-amber-50/30 hover:shadow-[0_2px_12px_rgba(217,119,6,0.08)] transition-all duration-200 active:scale-[0.97] font-medium"
            >
              {label}
              <ArrowUpRight className="w-3 h-3 inline ml-1 opacity-0 -translate-y-0.5 group-hover:opacity-70 group-hover:translate-y-0 transition-all duration-200" />
            </button>
          ))}
        </div>
      </div>

      {/* ═══════════════ LIVE LEGAL NEWS BOARD ═══════════════ */}
      <div className="mb-8 rounded-2xl overflow-hidden border border-gray-200/60 bg-white max-w-full" style={{ boxShadow: '0 4px 24px rgba(0,0,0,0.06)' }}>

        {/* ── Broadcast Header Bar ── */}
        <div className="bg-gradient-to-r from-gray-900 via-gray-800 to-gray-900 px-3 sm:px-5 py-3 flex items-center justify-between relative overflow-hidden gap-2">
          {/* Subtle grid pattern overlay */}
          <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.1) 1px, transparent 1px)', backgroundSize: '20px 20px' }} />

          <div className="flex items-center gap-2 sm:gap-3 relative min-w-0">
            {/* LIVE badge */}
            <div className="flex items-center gap-1.5 sm:gap-2 bg-red-600 px-2 sm:px-3 py-1.5 rounded-lg shadow-lg shadow-red-600/30 shrink-0">
              <span className="w-2 h-2 bg-white rounded-full live-dot" />
              <span className="text-[10px] sm:text-[11px] font-extrabold text-white tracking-wider">LIVE</span>
            </div>
            <div className="w-px h-6 bg-gray-600 hidden sm:block" />
            <Tv className="w-4 h-4 text-amber-400 hidden sm:block shrink-0" />
            <div className="min-w-0">
              <h3 className="text-xs sm:text-sm font-bold text-white tracking-tight leading-none truncate">Legal News Board</h3>
              <p className="text-[10px] text-gray-400 font-medium mt-0.5 truncate">
                {news.length > 0 ? `${news.length} articles` : 'Loading...'} 
                {liveCount > 0 && <span className="text-red-400 ml-1.5">• {liveCount} breaking</span>}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 relative shrink-0">
            {/* Live clock */}
            <div className="hidden md:flex items-center gap-2 text-gray-300 bg-white/5 px-3 py-1.5 rounded-lg border border-white/10">
              <Clock className="w-3.5 h-3.5 text-amber-400" />
              <span className="text-xs font-mono font-semibold tracking-wide">
                {liveTime.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })}
              </span>
              <span className="text-[9px] text-gray-500 font-medium">IST</span>
            </div>
            <button
              onClick={fetchNews}
              disabled={newsLoading}
              className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] text-gray-300 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 rounded-lg transition-all font-semibold"
            >
              <RefreshCw className={`w-3 h-3 ${newsLoading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>

        {/* ── Scrolling News Ticker ── */}
        {news.length > 0 && (
          <div className="bg-red-600 relative overflow-hidden max-w-full">
            <div className="absolute left-0 top-0 bottom-0 w-20 sm:w-24 bg-gradient-to-r from-red-700 to-transparent z-10 flex items-center pl-2 sm:pl-3">
              <span className="text-[10px] font-extrabold text-white tracking-widest flex items-center gap-1.5">
                <Signal className="w-3 h-3 breaking-flash" />
                BREAKING
              </span>
            </div>
            <div className="overflow-hidden py-2 pl-20 sm:pl-24">
              <div className="ticker-strip">
                {[...filteredNews, ...filteredNews].map((item, idx) => (
                  <a
                    key={`ticker-${idx}`}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 px-4 whitespace-nowrap text-[11px] text-white/90 hover:text-white font-medium transition-colors"
                  >
                    <span className="w-1 h-1 bg-white/60 rounded-full shrink-0" />
                    <span className="max-w-xs truncate">{item.title}</span>
                    <span className="text-[9px] text-red-200/70 font-normal">{item.source}</span>
                  </a>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── Category Channel Tabs ── */}
        <div className="bg-gray-50 border-b border-gray-200/80 px-3 sm:px-5 py-2 flex items-center gap-1 overflow-x-auto scrollbar-none max-w-full">
          <span className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider mr-2 shrink-0">Channels:</span>
          {newsCategories.map(cat => {
            const catMeta = categoryColors[cat]
            const isActive = newsFilter === cat
            return (
              <button
                key={cat}
                onClick={() => { setNewsFilter(cat); setShowAllNews(false) }}
                className={`px-3 py-1.5 text-[11px] rounded-md whitespace-nowrap transition-all duration-150 font-semibold flex items-center gap-1.5 border ${
                  isActive
                    ? 'bg-gray-900 text-white border-gray-900 shadow-sm'
                    : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300 hover:bg-gray-100'
                }`}
              >
                {cat !== 'All' && catMeta?.icon && (() => {
                  const CatIcon = catMeta.icon
                  return <CatIcon className={`w-3 h-3 ${isActive ? 'text-amber-400' : 'opacity-40'}`} />
                })()}
                {cat}
                {cat === 'All' && news.length > 0 && (
                  <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold ${isActive ? 'bg-white/20' : 'bg-gray-100 text-gray-400'}`}>{news.length}</span>
                )}
              </button>
            )
          })}
        </div>

        {/* ── News Content Area ── */}
        <div className="p-3 sm:p-5">
          {newsLoading ? (
            /* Loading skeleton */
            <div className="space-y-4">
              <div className="h-40 rounded-xl bg-gray-100 shimmer" />
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {[1,2,3,4,5,6].map(i => (
                  <div key={i} className="rounded-xl bg-gray-50 p-4 space-y-3 border border-gray-100">
                    <div className="flex items-center gap-2">
                      <div className="h-4 w-14 bg-gray-100 rounded shimmer" />
                      <div className="h-3 w-10 bg-gray-100 rounded" />
                    </div>
                    <div className="space-y-1.5">
                      <div className="h-3.5 bg-gray-100 rounded w-full shimmer" />
                      <div className="h-3.5 bg-gray-100 rounded w-3/4" />
                    </div>
                    <div className="h-3 bg-gray-50 rounded w-1/2" />
                  </div>
                ))}
              </div>
            </div>
          ) : filteredNews.length === 0 ? (
            <div className="text-center py-16">
              <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-gray-100">
                <AlertCircle className="w-8 h-8 text-gray-200" />
              </div>
              <p className="text-sm text-gray-500 font-semibold mb-1">No news available</p>
              <p className="text-xs text-gray-400">Try selecting a different channel or refresh the feed</p>
            </div>
          ) : (
            <>
              {/* ── Lead Story ── */}
              {filteredNews.length > 0 && newsFilter === 'All' && (() => {
                const featured = filteredNews[0]
                const fCat = categoryColors[featured.category] || categoryColors['Legal News']
                const FeatIcon = fCat.icon || Gavel
                return (
                  <a
                    href={featured.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block mb-5 group"
                  >
                    <div className="bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 rounded-xl overflow-hidden relative hover:shadow-2xl hover:shadow-gray-900/20 transition-all duration-300">
                      {/* Decorative accent */}
                      <div className={`absolute top-0 left-0 w-full h-1 bg-gradient-to-r ${fCat.accent}`} />
                      <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-amber-500/5 to-transparent rounded-full blur-3xl -translate-y-1/2 translate-x-1/4 pointer-events-none" />

                      <div className="p-6 flex items-start gap-5 relative">
                        <div className={`w-14 h-14 bg-gradient-to-br ${fCat.accent} rounded-xl flex items-center justify-center shrink-0 shadow-lg group-hover:scale-105 transition-transform duration-300`}>
                          {featured.isLive ? (
                            <Radio className="w-6 h-6 text-white" />
                          ) : (
                            <FeatIcon className="w-6 h-6 text-white" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-2.5 flex-wrap">
                            <span className="text-[10px] font-extrabold text-amber-400 tracking-wider uppercase">Lead Story</span>
                            {featured.isLive && (
                              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-red-500/90 rounded text-[9px] font-bold text-white">
                                <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />LIVE
                              </span>
                            )}
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${fCat.bg} ${fCat.text}`}>
                              {featured.category}
                            </span>
                          </div>
                          <h4 className="text-lg font-extrabold text-white mb-2 group-hover:text-amber-300 transition-colors leading-snug tracking-tight line-clamp-2">
                            {featured.title}
                          </h4>
                          <p className="text-[13px] text-gray-400 line-clamp-2 leading-relaxed mb-3">{featured.summary}</p>
                          <div className="flex items-center gap-4 text-[11px] text-gray-500">
                            <span className="flex items-center gap-1"><Globe className="w-3 h-3" />{featured.source}</span>
                            <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{timeAgo(featured.date)}</span>
                            <span className="ml-auto text-amber-400 font-semibold flex items-center gap-1 group-hover:gap-1.5 transition-all">
                              Read more <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </a>
                )
              })()}

              {/* ── News Grid ── */}
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {(newsFilter === 'All' ? displayNews.slice(1) : displayNews).map((item, idx) => {
                  const cat = categoryColors[item.category] || categoryColors['Legal News']
                  const CatIcon = cat.icon || Newspaper
                  return (
                    <a
                      key={item.id}
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex flex-col rounded-xl border border-gray-100 bg-white hover:border-gray-200 hover:shadow-md transition-all duration-200 overflow-hidden slide-up"
                      style={{ animationDelay: `${idx * 30}ms` }}
                    >
                      {/* Category color bar */}
                      <div className={`h-0.5 bg-gradient-to-r ${cat.accent}`} />

                      <div className="p-4 flex flex-col flex-1">
                        {/* Meta row */}
                        <div className="flex items-center gap-2 mb-2.5">
                          <div className={`w-5 h-5 rounded ${cat.bg} flex items-center justify-center`}>
                            <CatIcon className={`w-2.5 h-2.5 ${cat.text}`} />
                          </div>
                          <span className={`text-[9px] font-bold uppercase tracking-wider ${cat.text}`}>{item.category}</span>
                          {item.isLive && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-red-500 rounded text-[8px] font-bold text-white ml-auto">
                              <span className="w-1 h-1 bg-white rounded-full animate-pulse" />LIVE
                            </span>
                          )}
                        </div>

                        {/* Headline */}
                        <h4 className="text-[13px] font-bold text-gray-900 mb-2 group-hover:text-amber-700 transition-colors line-clamp-2 leading-snug flex-1">
                          {item.title}
                        </h4>

                        {/* Summary */}
                        <p className="text-[11px] text-gray-500 line-clamp-2 mb-3 leading-relaxed">{item.summary}</p>

                        {/* Footer */}
                        <div className="flex items-center justify-between text-[10px] text-gray-400 pt-2.5 border-t border-gray-50 font-medium mt-auto">
                          <div className="flex items-center gap-1">
                            <Globe className="w-3 h-3 opacity-50" />
                            <span className="truncate max-w-[90px]">{item.source}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Clock className="w-3 h-3 opacity-50" />
                            {timeAgo(item.date)}
                          </div>
                        </div>
                      </div>
                    </a>
                  )
                })}
              </div>

              {/* Show more */}
              {filteredNews.length > 6 && !showAllNews && (
                <div className="text-center mt-5">
                  <button
                    onClick={() => setShowAllNews(true)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-gray-700 bg-gray-50 border border-gray-200 rounded-xl hover:bg-gray-100 hover:border-gray-300 hover:shadow-sm transition-all duration-200 active:scale-[0.97]"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    View all {filteredNews.length} articles
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Two-column: How It Works + Recent Legislation */}
      <div className="grid md:grid-cols-3 gap-4 sm:gap-6 mb-6 sm:mb-8">
        <div className="md:col-span-2">
          <h3 className="section-title mb-3 sm:mb-4">How It Works</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
            {[
              { step: '1', icon: FileText, title: 'Describe or Upload', desc: 'Type your legal question or upload a case document (FIR, complaint, agreement).', gradient: 'from-blue-600 to-blue-500' },
              { step: '2', icon: Zap, title: 'AI Analysis', desc: 'RAG pipeline searches 25+ legal acts while XGBoost predicts from 315 trained cases.', gradient: 'from-purple-600 to-purple-500' },
              { step: '3', icon: CheckCircle, title: 'Actionable Advice', desc: 'Get plain-English explanations, risk assessments, SHAP factors & next steps.', gradient: 'from-emerald-600 to-emerald-500' },
            ].map(({ step, icon: Icon, title, desc, gradient }) => (
              <div key={step} className="card p-5 slide-up relative group hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 overflow-hidden">
                <div className={`absolute top-0 left-0 w-full h-0.5 bg-gradient-to-r ${gradient} opacity-30 group-hover:opacity-100 transition-opacity`} />
                <div className={`w-8 h-8 bg-gradient-to-br ${gradient} text-white rounded-xl flex items-center justify-center text-xs font-bold shadow-md mb-3`}>{step}</div>
                <Icon className="w-5 h-5 text-gray-400 mb-3 group-hover:text-amber-600 transition-colors" />
                <h4 className="text-sm font-bold text-gray-900 mb-1">{title}</h4>
                <p className="text-xs text-gray-500 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Laws sidebar */}
        <div>
          <h3 className="section-title mb-4">Recent Legislation</h3>
          <div className="rounded-2xl overflow-hidden border border-gray-200/60 bg-white" style={{ boxShadow: 'var(--shadow-card)' }}>
            <div className="bg-gradient-to-r from-gray-900 to-gray-800 px-4 py-2.5 flex items-center gap-2">
              <FileText className="w-3.5 h-3.5 text-amber-400" />
              <span className="text-[11px] font-bold text-white tracking-tight">Legislative Updates</span>
              <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full ml-auto live-dot" />
            </div>
            <div className="p-3 space-y-0.5">
              {news.filter(n => n.category === 'New Legislation' || n.category === 'Legal Reform').slice(0, 5).map((item, i) => {
                const lCat = categoryColors[item.category] || categoryColors['New Legislation']
                const LIcon = lCat.icon || Gavel
                return (
                  <a
                    key={item.id || i}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-start gap-2.5 group p-2.5 rounded-lg hover:bg-gray-50 transition-all duration-150"
                  >
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${lCat.bg}`}>
                      <LIcon className={`w-3 h-3 ${lCat.text}`} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-bold text-gray-800 group-hover:text-amber-700 transition-colors line-clamp-2 leading-snug">{item.title}</p>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span className="text-[9px] text-gray-400 font-medium flex items-center gap-1"><Clock className="w-2.5 h-2.5" />{timeAgo(item.date)}</span>
                      </div>
                    </div>
                    <ArrowUpRight className="w-3 h-3 text-gray-300 group-hover:text-amber-500 shrink-0 mt-1 opacity-0 group-hover:opacity-100 transition-all" />
                  </a>
                )
              })}
              {news.filter(n => n.category === 'New Legislation' || n.category === 'Legal Reform').length === 0 && (
                <div className="text-center py-6">
                  <div className="w-10 h-10 bg-gray-50 rounded-lg flex items-center justify-center mx-auto mb-2">
                    <Gavel className="w-5 h-5 text-gray-200" />
                  </div>
                  <p className="text-xs text-gray-400">Loading legislation updates...</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Model Performance (if metrics loaded) */}
      {metrics && metrics.per_class && (
        <div className="mb-8">
          <h3 className="section-title mb-4">Model Performance</h3>
          <div className="card p-6 relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-emerald-500 via-blue-500 to-amber-500 opacity-40" />
            <div className="grid sm:grid-cols-4 gap-3 mb-6">
              <div className="text-center p-4 bg-gradient-to-br from-emerald-50/80 to-emerald-50/20 rounded-xl border border-emerald-100/60 hover:shadow-md transition-shadow">
                <div className="text-3xl font-extrabold text-emerald-700 tracking-tight">{(metrics.cv_accuracy * 100).toFixed(1)}%</div>
                <div className="text-[11px] text-emerald-600 font-semibold mt-1.5">Cross-Val Accuracy</div>
              </div>
              <div className="text-center p-4 bg-gradient-to-br from-blue-50/80 to-blue-50/20 rounded-xl border border-blue-100/60 hover:shadow-md transition-shadow">
                <div className="text-3xl font-extrabold text-blue-700 tracking-tight">{(metrics.test_accuracy * 100).toFixed(1)}%</div>
                <div className="text-[11px] text-blue-600 font-semibold mt-1.5">Test Accuracy</div>
              </div>
              <div className="text-center p-4 bg-gradient-to-br from-purple-50/80 to-purple-50/20 rounded-xl border border-purple-100/60 hover:shadow-md transition-shadow">
                <div className="text-3xl font-extrabold text-purple-700 tracking-tight">{metrics.r2_score_label_encoded != null ? metrics.r2_score_label_encoded.toFixed(3) : '—'}</div>
                <div className="text-[11px] text-purple-600 font-semibold mt-1.5">R² Score</div>
              </div>
              <div className="text-center p-4 bg-gradient-to-br from-amber-50/80 to-amber-50/20 rounded-xl border border-amber-100/60 hover:shadow-md transition-shadow">
                <div className="text-3xl font-extrabold text-amber-700 tracking-tight">{metrics.total_cases}</div>
                <div className="text-[11px] text-amber-600 font-semibold mt-1.5">Training Cases</div>
              </div>
            </div>
            <div className="space-y-2.5">
              <h4 className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-3">Per-Class F1 Scores</h4>
              {Object.entries(metrics.per_class).map(([cls, v]) => (
                <div key={cls} className="flex items-center gap-3">
                  <span className="text-[12px] text-gray-600 w-24 capitalize font-medium truncate">{cls}</span>
                  <div className="flex-1 bg-gray-100/80 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-amber-500 to-amber-400 h-2 rounded-full transition-all duration-1000 ease-out"
                      style={{ width: `${v.f1 * 100}%` }}
                    />
                  </div>
                  <span className="text-[12px] font-bold text-gray-700 w-11 text-right tabular-nums">{(v.f1 * 100).toFixed(0)}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Feature Cards */}
      <div className="mb-6 sm:mb-8">
        <h3 className="section-title mb-3 sm:mb-4">Features</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4">
          {features.map(({ to, icon: Icon, title, desc, color, iconBg, iconColor, stats: featureStats }, idx) => (
            <Link
              key={to}
              to={to}
              className="card group p-4 sm:p-6 flex flex-col slide-up hover:shadow-[0_16px_48px_rgba(0,0,0,0.08)] hover:-translate-y-1.5 transition-all duration-300 relative overflow-hidden"
              style={{ animationDelay: `${idx * 60}ms` }}
            >
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r opacity-0 group-hover:opacity-100 transition-opacity duration-300" style={{backgroundImage: `linear-gradient(to right, var(--tw-gradient-stops))`}} />
              <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${color} opacity-0 group-hover:opacity-100 transition-opacity duration-300`} />
              <div className="flex items-start justify-between mb-4">
                <div className={`w-12 h-12 ${iconBg} rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300 shadow-sm`}>
                  <Icon className={`w-5.5 h-5.5 ${iconColor}`} />
                </div>
                <span className="badge bg-gray-50 text-gray-400 border border-gray-100/80 text-[10px]">{featureStats}</span>
              </div>
              <h3 className="text-[15px] font-bold text-gray-900 mb-1.5 group-hover:text-amber-700 transition-colors duration-200">
                {title}
              </h3>
              <p className="text-[13px] text-gray-500 flex-1 leading-relaxed">{desc}</p>
              <div className="flex items-center gap-1.5 mt-4 text-xs font-semibold text-amber-600 group-hover:gap-2.5 transition-all duration-300">
                Get started <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Footer */}
      <div className="text-center py-8 border-t border-gray-200/50 relative">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-px bg-gradient-to-r from-transparent via-amber-300/40 to-transparent" />
        <div className="flex items-center justify-center gap-2 mb-2.5">
          <Logo size={18} />
          <span className="text-[13px] font-bold text-gray-600 tracking-tight">NyayaSetu</span>
          <span className="text-[10px] text-gray-300 font-medium">v2.0</span>
        </div>
        <p className="text-[11px] text-gray-400 max-w-md mx-auto leading-relaxed">
          NyayaSetu is an AI-powered tool for informational purposes only. It does not constitute legal advice. Always consult a qualified advocate.
        </p>
      </div>
    </div>
  )
}
