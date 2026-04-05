import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, MessageSquare, TrendingUp, Users, Database,
  Settings, LogOut, Shield, Lock, Eye, EyeOff, Loader2,
  Search, ChevronLeft, ChevronRight, Trash2, Edit3, Plus,
  X, Check, AlertTriangle, CheckCircle, XCircle, HelpCircle,
  Activity, Server, Brain, Cpu, ArrowLeft, RefreshCw,
  BarChart3, PieChart as PieChartIcon, Clock, Hash, Layers,
  FileText, Zap, Globe, ExternalLink, ChevronDown, Copy,
  UserPlus, UserX, UserCheck, Crown, Ban, Gift, Link2, Mail,
  ArrowUpCircle, ArrowDownCircle, MoreVertical, Clipboard
} from 'lucide-react'
import {
  PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar,
  XAxis, YAxis, Tooltip, CartesianGrid, Legend
} from 'recharts'

const TABS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'referrals', label: 'Referrals', icon: Gift },
  { id: 'conversations', label: 'Conversations', icon: MessageSquare },
  { id: 'predictions', label: 'Predictions', icon: TrendingUp },
  { id: 'lawyers', label: 'Lawyers', icon: Users },
  { id: 'knowledge', label: 'Knowledge Base', icon: Database },
  { id: 'system', label: 'System', icon: Settings },
]

const PIE_COLORS = {
  favourable: '#10b981', unfavourable: '#ef4444',
  settled: '#3b82f6', unclear: '#f59e0b', unknown: '#9ca3af',
}

function api(path, token, options = {}) {
  return fetch(path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  }).then(async r => {
    const data = await r.json()
    if (r.status === 401) throw new Error('UNAUTHORIZED')
    if (!r.ok) throw new Error(data.error || 'Request failed')
    return data
  })
}

// ═══════════════════════════════════════════════════════════
//  Admin Login Gate
// ═══════════════════════════════════════════════════════════

function AdminLogin({ onLogin }) {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPw, setShowPw] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    if (!password.trim()) return setError('Password is required')
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Login failed')
      onLogin(data.token)
    } catch (err) {
      setError(err.message === 'Invalid password' ? 'Invalid admin password' : err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-900 to-gray-800 px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-amber-500 to-amber-600 flex items-center justify-center shadow-lg shadow-amber-500/25">
            <Shield className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Admin Panel</h1>
          <p className="text-gray-400 text-sm mt-1">NyayaSetu Administration</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6 space-y-4">
          {error && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              {error}
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Admin Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <input
                type={showPw ? 'text' : 'password'}
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="w-full pl-10 pr-10 py-3 bg-white/5 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500/50 placeholder-gray-600"
                placeholder="Enter admin password"
                autoFocus
              />
              <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300">
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-gradient-to-r from-amber-600 to-amber-500 text-white font-semibold rounded-xl hover:from-amber-500 hover:to-amber-400 disabled:opacity-50 transition-all duration-200 flex items-center justify-center gap-2 text-sm shadow-lg shadow-amber-600/20"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Shield className="w-4 h-4" />}
            {loading ? 'Authenticating...' : 'Access Admin Panel'}
          </button>
        </form>

        <p className="text-center text-gray-600 text-xs mt-4">Set ADMIN_PASSWORD in .env to customize</p>
      </div>
    </div>
  )
}


// ═══════════════════════════════════════════════════════════
//  Dashboard Tab
// ═══════════════════════════════════════════════════════════

function DashboardTab({ token }) {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    api('/api/admin/stats', token)
      .then(setStats)
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [token])

  if (loading) return <LoadingState />
  if (!stats) return <ErrorState message="Failed to load dashboard stats" />

  const predPieData = Object.entries(stats.prediction_distribution || {}).map(([name, value]) => ({ name, value }))
  const caseBarData = Object.entries(stats.case_type_distribution || {}).map(([name, value]) => ({ name: name || 'Unknown', value }))

  const statCards = [
    { label: 'Total Sessions', value: stats.total_sessions, icon: Users, color: 'from-blue-500 to-blue-400', bg: 'bg-blue-50' },
    { label: 'Total Messages', value: stats.total_messages, icon: MessageSquare, color: 'from-emerald-500 to-emerald-400', bg: 'bg-emerald-50' },
    { label: 'Predictions', value: stats.total_predictions, icon: TrendingUp, color: 'from-purple-500 to-purple-400', bg: 'bg-purple-50' },
    { label: 'Lawyers', value: stats.total_lawyers, icon: Users, color: 'from-amber-500 to-amber-400', bg: 'bg-amber-50' },
    { label: 'KB Documents', value: stats.knowledge_base_docs, icon: Database, color: 'from-cyan-500 to-cyan-400', bg: 'bg-cyan-50' },
    { label: 'Avg Confidence', value: `${(stats.avg_confidence * 100).toFixed(1)}%`, icon: BarChart3, color: 'from-rose-500 to-rose-400', bg: 'bg-rose-50' },
  ]

  return (
    <div className="space-y-6">
      {/* Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        {statCards.map(s => (
          <div key={s.label} className="card p-4 hover:shadow-md transition-shadow">
            <div className={`w-10 h-10 rounded-xl ${s.bg} flex items-center justify-center mb-3`}>
              <s.icon className={`w-5 h-5 bg-gradient-to-br ${s.color} bg-clip-text`} style={{ color: s.color.includes('blue') ? '#3b82f6' : s.color.includes('emerald') ? '#10b981' : s.color.includes('purple') ? '#a855f7' : s.color.includes('amber') ? '#f59e0b' : s.color.includes('cyan') ? '#06b6d4' : '#f43f5e' }} />
            </div>
            <p className="text-2xl font-bold text-gray-900 tracking-tight">{typeof s.value === 'number' ? s.value.toLocaleString() : s.value}</p>
            <p className="text-xs text-gray-500 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Prediction Distribution */}
        <div className="card p-5">
          <h3 className="text-sm font-bold text-gray-900 mb-4 flex items-center gap-2">
            <PieChartIcon className="w-4 h-4 text-purple-500" />
            Prediction Distribution
          </h3>
          {predPieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={predPieData} cx="50%" cy="50%" innerRadius={55} outerRadius={90} paddingAngle={3} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                  {predPieData.map(entry => (
                    <Cell key={entry.name} fill={PIE_COLORS[entry.name] || PIE_COLORS.unknown} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <EmptyChart />
          )}
        </div>

        {/* Case Type Distribution */}
        <div className="card p-5">
          <h3 className="text-sm font-bold text-gray-900 mb-4 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-amber-500" />
            Case Types
          </h3>
          {caseBarData.length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={caseBarData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="value" fill="#f59e0b" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <EmptyChart />
          )}
        </div>
      </div>

      {/* Messages breakdown */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="card p-5">
          <h3 className="text-sm font-bold text-gray-900 mb-4 flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-blue-500" />
            Messages Breakdown
          </h3>
          <div className="flex gap-4">
            <div className="flex-1 rounded-xl bg-blue-50 p-4 text-center">
              <p className="text-2xl font-bold text-blue-700">{stats.messages_by_role?.user || 0}</p>
              <p className="text-xs text-blue-600 mt-1">User Messages</p>
            </div>
            <div className="flex-1 rounded-xl bg-emerald-50 p-4 text-center">
              <p className="text-2xl font-bold text-emerald-700">{stats.messages_by_role?.assistant || 0}</p>
              <p className="text-xs text-emerald-600 mt-1">AI Responses</p>
            </div>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="card p-5">
          <h3 className="text-sm font-bold text-gray-900 mb-4 flex items-center gap-2">
            <Activity className="w-4 h-4 text-emerald-500" />
            Recent Activity
          </h3>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {(stats.recent_activity || []).slice(0, 8).map((a, i) => (
              <div key={i} className="flex items-start gap-2 text-xs">
                <span className={`mt-0.5 w-2 h-2 rounded-full shrink-0 ${a.role === 'user' ? 'bg-blue-400' : 'bg-emerald-400'}`} />
                <span className="text-gray-500 shrink-0 w-14 truncate">{a.session_id?.slice(0, 8)}</span>
                <span className="text-gray-700 truncate flex-1">{a.content}</span>
              </div>
            ))}
            {!stats.recent_activity?.length && <p className="text-xs text-gray-400">No recent activity</p>}
          </div>
        </div>
      </div>
    </div>
  )
}


// ═══════════════════════════════════════════════════════════
//  Conversations Tab
// ═══════════════════════════════════════════════════════════

function ConversationsTab({ token }) {
  const [sessions, setSessions] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [selectedSession, setSelectedSession] = useState(null)
  const [messages, setMessages] = useState([])
  const [messagesLoading, setMessagesLoading] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState(null)

  const loadSessions = useCallback(() => {
    setLoading(true)
    api(`/api/admin/sessions?page=${page}&per_page=15`, token)
      .then(data => { setSessions(data.sessions); setTotal(data.total) })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [token, page])

  useEffect(() => { loadSessions() }, [loadSessions])

  function viewSession(sessionId) {
    setSelectedSession(sessionId)
    setMessagesLoading(true)
    api(`/api/admin/sessions/${sessionId}/messages`, token)
      .then(data => setMessages(data.messages || []))
      .catch(() => setMessages([]))
      .finally(() => setMessagesLoading(false))
  }

  function handleSearch() {
    if (!searchQuery.trim()) { setSearchResults(null); return }
    api(`/api/admin/messages/search?q=${encodeURIComponent(searchQuery)}`, token)
      .then(data => setSearchResults(data.messages || []))
      .catch(() => setSearchResults([]))
  }

  const totalPages = Math.ceil(total / 15)

  if (selectedSession) {
    return (
      <div className="space-y-4">
        <button onClick={() => { setSelectedSession(null); setMessages([]) }} className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 transition-colors">
          <ChevronLeft className="w-4 h-4" /> Back to sessions
        </button>
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-blue-500" />
              Session: <span className="font-mono text-xs bg-gray-100 px-2 py-0.5 rounded">{selectedSession.slice(0, 16)}...</span>
            </h3>
            <span className="text-xs text-gray-400">{messages.length} messages</span>
          </div>
          {messagesLoading ? <LoadingState /> : (
            <div className="space-y-3 max-h-[60vh] overflow-y-auto">
              {messages.map((m, i) => (
                <div key={i} className={`flex gap-3 ${m.role === 'user' ? '' : ''}`}>
                  <div className={`w-7 h-7 rounded-lg shrink-0 flex items-center justify-center text-xs font-bold text-white ${m.role === 'user' ? 'bg-blue-500' : 'bg-emerald-500'}`}>
                    {m.role === 'user' ? 'U' : 'AI'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-semibold text-gray-700 capitalize">{m.role}</span>
                      <span className="text-[10px] text-gray-400">{m.created_at ? new Date(m.created_at).toLocaleString() : ''}</span>
                    </div>
                    <p className="text-sm text-gray-600 whitespace-pre-wrap break-words">{m.content}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Search */}
      <div className="card p-4">
        <div className="flex gap-2">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSearch()}
              className="input-field pl-10"
              placeholder="Search across all messages..."
            />
          </div>
          <button onClick={handleSearch} className="btn-primary">Search</button>
          {searchResults !== null && (
            <button onClick={() => { setSearchResults(null); setSearchQuery('') }} className="btn-ghost text-xs">Clear</button>
          )}
        </div>
      </div>

      {/* Search Results */}
      {searchResults !== null ? (
        <div className="card p-5">
          <h3 className="text-sm font-bold text-gray-900 mb-3">Search Results ({searchResults.length})</h3>
          {searchResults.length === 0 ? (
            <p className="text-sm text-gray-400">No messages found</p>
          ) : (
            <div className="space-y-2 max-h-[60vh] overflow-y-auto">
              {searchResults.map((m, i) => (
                <div key={i} className="flex items-start gap-3 p-3 rounded-xl bg-gray-50 hover:bg-gray-100 transition-colors cursor-pointer" onClick={() => viewSession(m.session_id)}>
                  <span className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${m.role === 'user' ? 'bg-blue-400' : 'bg-emerald-400'}`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-[10px] font-mono text-gray-400">{m.session_id?.slice(0, 12)}</span>
                      <span className="text-[10px] text-gray-400">{m.created_at ? new Date(m.created_at).toLocaleString() : ''}</span>
                    </div>
                    <p className="text-xs text-gray-700 truncate">{m.content}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Sessions List */}
          <div className="card overflow-hidden">
            <div className="px-5 py-3 border-b border-gray-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-gray-900">Chat Sessions</h3>
              <span className="text-xs text-gray-400">{total} total</span>
            </div>
            {loading ? <LoadingState /> : sessions.length === 0 ? (
              <div className="p-8 text-center text-gray-400 text-sm">No sessions found</div>
            ) : (
              <div className="divide-y divide-gray-50">
                {sessions.map(s => (
                  <div key={s.session_id} onClick={() => viewSession(s.session_id)} className="px-5 py-3 flex items-center gap-4 hover:bg-gray-50 cursor-pointer transition-colors">
                    <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center shrink-0">
                      <MessageSquare className="w-4 h-4 text-blue-500" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 font-mono truncate">{s.session_id}</p>
                      <p className="text-[11px] text-gray-400 mt-0.5">{s.message_count} messages · {s.user_messages} from user</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-[11px] text-gray-400">{s.last_active ? new Date(s.last_active).toLocaleDateString() : ''}</p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-gray-300" />
                  </div>
                ))}
              </div>
            )}
            {/* Pagination */}
            {totalPages > 1 && (
              <div className="px-5 py-3 border-t border-gray-100 flex items-center justify-between">
                <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="btn-ghost disabled:opacity-30">
                  <ChevronLeft className="w-4 h-4" /> Prev
                </button>
                <span className="text-xs text-gray-400">Page {page} of {totalPages}</span>
                <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="btn-ghost disabled:opacity-30">
                  Next <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}


// ═══════════════════════════════════════════════════════════
//  Predictions Tab
// ═══════════════════════════════════════════════════════════

function PredictionsTab({ token }) {
  const [predictions, setPredictions] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [outcomeFilter, setOutcomeFilter] = useState('')
  const [caseTypeFilter, setCaseTypeFilter] = useState('')
  const [expanded, setExpanded] = useState(null)

  const loadPredictions = useCallback(() => {
    setLoading(true)
    let url = `/api/admin/predictions?page=${page}&per_page=15`
    if (outcomeFilter) url += `&outcome=${outcomeFilter}`
    if (caseTypeFilter) url += `&case_type=${encodeURIComponent(caseTypeFilter)}`
    api(url, token)
      .then(data => { setPredictions(data.predictions); setTotal(data.total) })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [token, page, outcomeFilter, caseTypeFilter])

  useEffect(() => { loadPredictions() }, [loadPredictions])

  const outcomeIcons = { favourable: CheckCircle, unfavourable: XCircle, unclear: HelpCircle }
  const outcomeColors = { favourable: 'text-emerald-600 bg-emerald-50', unfavourable: 'text-red-600 bg-red-50', unclear: 'text-amber-600 bg-amber-50' }
  const totalPages = Math.ceil(total / 15)

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="card p-4 flex flex-wrap gap-3 items-center">
        <select value={outcomeFilter} onChange={e => { setOutcomeFilter(e.target.value); setPage(1) }} className="select-field w-auto min-w-[140px]">
          <option value="">All Outcomes</option>
          <option value="favourable">Favourable</option>
          <option value="unfavourable">Unfavourable</option>
          <option value="unclear">Unclear</option>
        </select>
        <input
          value={caseTypeFilter}
          onChange={e => { setCaseTypeFilter(e.target.value); setPage(1) }}
          className="input-field w-auto min-w-[180px]"
          placeholder="Filter by case type..."
        />
        <span className="text-xs text-gray-400 ml-auto">{total} total predictions</span>
      </div>

      {/* Predictions Table */}
      <div className="card overflow-hidden">
        {loading ? <LoadingState /> : predictions.length === 0 ? (
          <div className="p-8 text-center text-gray-400 text-sm">No predictions found</div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50/50">
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Outcome</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Case Type</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Confidence</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Session</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Date</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase w-8"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {predictions.map((p, i) => {
                    const Icon = outcomeIcons[p.prediction] || HelpCircle
                    const colorCls = outcomeColors[p.prediction] || 'text-gray-600 bg-gray-50'
                    return (
                      <>
                        <tr key={p.id || i} className="hover:bg-gray-50/50 transition-colors cursor-pointer" onClick={() => setExpanded(expanded === i ? null : i)}>
                          <td className="px-4 py-3">
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold ${colorCls}`}>
                              <Icon className="w-3.5 h-3.5" />
                              {p.prediction}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-gray-700 font-medium">{p.case_type || '—'}</td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <div className="w-16 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                                <div className="h-full bg-amber-500 rounded-full" style={{ width: `${(p.confidence || 0) * 100}%` }} />
                              </div>
                              <span className="text-xs text-gray-600">{((p.confidence || 0) * 100).toFixed(1)}%</span>
                            </div>
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-gray-400">{p.session_id?.slice(0, 12)}</td>
                          <td className="px-4 py-3 text-xs text-gray-400">{p.created_at ? new Date(p.created_at).toLocaleDateString() : '—'}</td>
                          <td className="px-4 py-3">
                            <ChevronDown className={`w-4 h-4 text-gray-300 transition-transform ${expanded === i ? 'rotate-180' : ''}`} />
                          </td>
                        </tr>
                        {expanded === i && (
                          <tr key={`${p.id || i}-detail`}>
                            <td colSpan={6} className="px-4 py-3 bg-gray-50/50">
                              <p className="text-xs text-gray-600 whitespace-pre-wrap">{p.description || 'No description'}</p>
                              {p.shap_data && (
                                <div className="mt-2 flex flex-wrap gap-1.5">
                                  {(Array.isArray(p.shap_data) ? p.shap_data : []).slice(0, 8).map((f, fi) => (
                                    <span key={fi} className="px-2 py-0.5 rounded-md bg-white border border-gray-200 text-[10px] text-gray-600">
                                      {f.feature}: {typeof f.importance === 'number' ? f.importance.toFixed(3) : f.importance}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </td>
                          </tr>
                        )}
                      </>
                    )
                  })}
                </tbody>
              </table>
            </div>
            {totalPages > 1 && (
              <div className="px-5 py-3 border-t border-gray-100 flex items-center justify-between">
                <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="btn-ghost disabled:opacity-30">
                  <ChevronLeft className="w-4 h-4" /> Prev
                </button>
                <span className="text-xs text-gray-400">Page {page} of {totalPages}</span>
                <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="btn-ghost disabled:opacity-30">
                  Next <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}


// ═══════════════════════════════════════════════════════════
//  Lawyers Tab (CRUD)
// ═══════════════════════════════════════════════════════════

const EMPTY_LAWYER = { name: '', specialization: '', experience_years: 0, win_rate: 0, jurisdiction: '', location: '', contact: '' }

function LawyersTab({ token }) {
  const [lawyers, setLawyers] = useState([])
  const [loading, setLoading] = useState(true)
  const [source, setSource] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editingLawyer, setEditingLawyer] = useState(null)
  const [form, setForm] = useState(EMPTY_LAWYER)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState(null)

  const loadLawyers = useCallback(() => {
    setLoading(true)
    api('/api/admin/lawyers', token)
      .then(data => { setLawyers(data.lawyers || []); setSource(data.source || '') })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [token])

  useEffect(() => { loadLawyers() }, [loadLawyers])

  function openCreate() {
    setEditingLawyer(null)
    setForm(EMPTY_LAWYER)
    setShowModal(true)
  }

  function openEdit(lawyer) {
    setEditingLawyer(lawyer)
    setForm({
      name: lawyer.name || '',
      specialization: lawyer.specialization || '',
      experience_years: lawyer.experience_years || 0,
      win_rate: lawyer.win_rate || 0,
      jurisdiction: lawyer.jurisdiction || '',
      location: lawyer.location || '',
      contact: lawyer.contact || '',
    })
    setShowModal(true)
  }

  async function handleSave() {
    if (!form.name.trim() || !form.specialization.trim()) return
    setSaving(true)
    try {
      if (editingLawyer) {
        await api(`/api/admin/lawyers/${editingLawyer.id}`, token, { method: 'PUT', body: JSON.stringify(form) })
      } else {
        await api('/api/admin/lawyers', token, { method: 'POST', body: JSON.stringify(form) })
      }
      setShowModal(false)
      loadLawyers()
    } catch {
      // error handled silently
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id) {
    if (!confirm('Are you sure you want to delete this lawyer?')) return
    setDeletingId(id)
    try {
      await api(`/api/admin/lawyers/${id}`, token, { method: 'DELETE' })
      loadLawyers()
    } catch {
      // error
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-400">{lawyers.length} lawyers</span>
          {source && <span className="text-[10px] px-2 py-0.5 rounded-full bg-gray-100 text-gray-500">Source: {source}</span>}
        </div>
        {source === 'supabase' && (
          <button onClick={openCreate} className="btn-primary flex items-center gap-2">
            <Plus className="w-4 h-4" /> Add Lawyer
          </button>
        )}
      </div>

      <div className="card overflow-hidden">
        {loading ? <LoadingState /> : lawyers.length === 0 ? (
          <div className="p-8 text-center text-gray-400 text-sm">No lawyers found</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50/50">
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Name</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Specialization</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Exp.</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Win Rate</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Location</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Contact</th>
                  {source === 'supabase' && <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {lawyers.map((l, i) => (
                  <tr key={l.id || i} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-4 py-3 font-medium text-gray-900">{l.name}</td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded-lg bg-amber-50 text-amber-700 text-xs font-semibold capitalize">{l.specialization}</span>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{l.experience_years} yrs</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-12 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                          <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${(l.win_rate || 0) * 100}%` }} />
                        </div>
                        <span className="text-xs text-gray-600">{((l.win_rate || 0) * 100).toFixed(0)}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{l.location || l.jurisdiction || '—'}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{l.contact || '—'}</td>
                    {source === 'supabase' && (
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button onClick={() => openEdit(l)} className="p-1.5 rounded-lg hover:bg-blue-50 text-blue-500 transition-colors" title="Edit">
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button onClick={() => handleDelete(l.id)} disabled={deletingId === l.id} className="p-1.5 rounded-lg hover:bg-red-50 text-red-500 transition-colors disabled:opacity-30" title="Delete">
                            {deletingId === l.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-2xl w-full max-w-lg">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-gray-900">{editingLawyer ? 'Edit Lawyer' : 'Add New Lawyer'}</h3>
              <button onClick={() => setShowModal(false)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-gray-500 mb-1.5">Name *</label>
                  <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="input-field" placeholder="Adv. Full Name" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1.5">Specialization *</label>
                  <select value={form.specialization} onChange={e => setForm({ ...form, specialization: e.target.value })} className="select-field">
                    <option value="">Select...</option>
                    <option value="criminal">Criminal</option>
                    <option value="civil">Civil</option>
                    <option value="family">Family</option>
                    <option value="property">Property</option>
                    <option value="consumer">Consumer</option>
                    <option value="corporate">Corporate</option>
                    <option value="tax">Tax</option>
                    <option value="labour">Labour</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1.5">Experience (years)</label>
                  <input type="number" min="0" value={form.experience_years} onChange={e => setForm({ ...form, experience_years: parseInt(e.target.value) || 0 })} className="input-field" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1.5">Win Rate (0-1)</label>
                  <input type="number" min="0" max="1" step="0.01" value={form.win_rate} onChange={e => setForm({ ...form, win_rate: parseFloat(e.target.value) || 0 })} className="input-field" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1.5">Jurisdiction</label>
                  <input value={form.jurisdiction} onChange={e => setForm({ ...form, jurisdiction: e.target.value })} className="input-field" placeholder="Maharashtra" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1.5">Location</label>
                  <input value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} className="input-field" placeholder="Pune" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1.5">Contact</label>
                  <input value={form.contact} onChange={e => setForm({ ...form, contact: e.target.value })} className="input-field" placeholder="+91 98765 43210" />
                </div>
              </div>
            </div>
            <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-end gap-3">
              <button onClick={() => setShowModal(false)} className="btn-outline">Cancel</button>
              <button onClick={handleSave} disabled={saving || !form.name.trim() || !form.specialization.trim()} className="btn-primary flex items-center gap-2">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                {editingLawyer ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}


// ═══════════════════════════════════════════════════════════
//  Knowledge Base Tab
// ═══════════════════════════════════════════════════════════

function KnowledgeBaseTab({ token }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState(null)

  useEffect(() => {
    api('/api/admin/knowledge-base', token)
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [token])

  if (loading) return <LoadingState />
  if (!data) return <ErrorState message="Failed to load knowledge base" />

  // Group by act
  const byAct = {}
  for (const doc of data.documents || []) {
    const act = doc.act || 'Unknown'
    if (!byAct[act]) byAct[act] = []
    byAct[act].push(doc)
  }

  return (
    <div className="space-y-4">
      <div className="card p-5 flex items-center gap-4">
        <div className="w-12 h-12 rounded-xl bg-cyan-50 flex items-center justify-center">
          <Database className="w-6 h-6 text-cyan-600" />
        </div>
        <div>
          <p className="text-2xl font-bold text-gray-900">{data.total_documents}</p>
          <p className="text-xs text-gray-500">Total documents in ChromaDB vector store</p>
        </div>
      </div>

      {/* Grouped by Act */}
      {Object.entries(byAct).map(([act, docs]) => (
        <div key={act} className="card overflow-hidden">
          <div className="px-5 py-3 bg-gray-50/50 border-b border-gray-100 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
              <FileText className="w-4 h-4 text-amber-500" /> {act}
            </h3>
            <span className="text-xs text-gray-400">{docs.length} sections</span>
          </div>
          <div className="divide-y divide-gray-50">
            {docs.map((doc, i) => (
              <div key={doc.id} className="px-5 py-3">
                <div className="flex items-center justify-between cursor-pointer" onClick={() => setExpanded(expanded === doc.id ? null : doc.id)}>
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <span className="text-xs font-mono text-gray-400 shrink-0">§{doc.section}</span>
                    <span className="text-sm text-gray-700 truncate">{doc.title}</span>
                    {doc.category && <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 shrink-0">{doc.category}</span>}
                  </div>
                  <ChevronDown className={`w-4 h-4 text-gray-300 transition-transform shrink-0 ${expanded === doc.id ? 'rotate-180' : ''}`} />
                </div>
                {expanded === doc.id && (
                  <p className="mt-2 text-xs text-gray-500 leading-relaxed bg-gray-50 rounded-lg p-3">{doc.content_preview}...</p>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}


// ═══════════════════════════════════════════════════════════
//  System Tab
// ═══════════════════════════════════════════════════════════

function SystemTab({ token }) {
  const [system, setSystem] = useState(null)
  const [loading, setLoading] = useState(true)

  function refresh() {
    setLoading(true)
    api('/api/admin/system', token)
      .then(setSystem)
      .catch(() => {})
      .finally(() => setLoading(false))
  }

  useEffect(() => { refresh() }, [token])

  if (loading) return <LoadingState />
  if (!system) return <ErrorState message="Failed to load system info" />

  const statusColor = s => s === 'connected' || s === 'configured' || s === 'loaded' ? 'bg-emerald-100 text-emerald-700' : s === 'error' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'
  const envColor = v => v === 'set' || v?.startsWith('set') ? 'text-emerald-600' : 'text-red-500'

  return (
    <div className="space-y-6">
      {/* Refresh */}
      <div className="flex justify-end">
        <button onClick={refresh} className="btn-ghost flex items-center gap-2 text-xs">
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      {/* Platform Info */}
      <div className="card p-5">
        <h3 className="text-sm font-bold text-gray-900 mb-4 flex items-center gap-2">
          <Server className="w-4 h-4 text-gray-500" /> Platform
        </h3>
        <div className="grid sm:grid-cols-2 gap-3">
          <div className="flex items-center justify-between bg-gray-50 rounded-xl p-3">
            <span className="text-xs text-gray-500">Python</span>
            <span className="text-xs font-mono font-semibold text-gray-700">{system.python_version}</span>
          </div>
          <div className="flex items-center justify-between bg-gray-50 rounded-xl p-3">
            <span className="text-xs text-gray-500">Platform</span>
            <span className="text-xs font-mono font-semibold text-gray-700 truncate ml-2">{system.platform?.split('-').slice(0, 2).join('-')}</span>
          </div>
        </div>
      </div>

      {/* Services */}
      <div className="card p-5">
        <h3 className="text-sm font-bold text-gray-900 mb-4 flex items-center gap-2">
          <Activity className="w-4 h-4 text-emerald-500" /> Services
        </h3>
        <div className="grid sm:grid-cols-2 gap-3">
          {Object.entries(system.services || {}).map(([name, info]) => (
            <div key={name} className="flex items-center justify-between bg-gray-50 rounded-xl p-3">
              <div>
                <p className="text-xs font-semibold text-gray-700 capitalize">{name.replace(/_/g, ' ')}</p>
                {info.model && <p className="text-[10px] text-gray-400">{info.model}</p>}
                {info.documents !== undefined && <p className="text-[10px] text-gray-400">{info.documents} docs</p>}
                {info.url && <p className="text-[10px] text-gray-400 truncate max-w-[180px]">{info.url}</p>}
              </div>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-lg ${statusColor(info.status)}`}>{info.status}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Environment */}
      <div className="card p-5">
        <h3 className="text-sm font-bold text-gray-900 mb-4 flex items-center gap-2">
          <Lock className="w-4 h-4 text-amber-500" /> Environment Variables
        </h3>
        <div className="space-y-2">
          {Object.entries(system.environment || {}).map(([key, value]) => (
            <div key={key} className="flex items-center justify-between bg-gray-50 rounded-xl p-3">
              <span className="text-xs font-mono text-gray-600">{key}</span>
              <span className={`text-xs font-semibold ${envColor(value)}`}>{value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Model Metrics */}
      {system.model_metrics && (
        <div className="card p-5">
          <h3 className="text-sm font-bold text-gray-900 mb-4 flex items-center gap-2">
            <Brain className="w-4 h-4 text-purple-500" /> ML Model Metrics
          </h3>
          <div className="grid sm:grid-cols-3 gap-3">
            {system.model_metrics.test_accuracy !== undefined && (
              <div className="bg-purple-50 rounded-xl p-4 text-center">
                <p className="text-2xl font-bold text-purple-700">{(system.model_metrics.test_accuracy * 100).toFixed(1)}%</p>
                <p className="text-xs text-purple-600 mt-1">Test Accuracy</p>
              </div>
            )}
            {system.model_metrics.cv_mean !== undefined && (
              <div className="bg-blue-50 rounded-xl p-4 text-center">
                <p className="text-2xl font-bold text-blue-700">{(system.model_metrics.cv_mean * 100).toFixed(1)}%</p>
                <p className="text-xs text-blue-600 mt-1">CV Accuracy</p>
              </div>
            )}
            {system.model_metrics.cv_std !== undefined && (
              <div className="bg-amber-50 rounded-xl p-4 text-center">
                <p className="text-2xl font-bold text-amber-700">±{(system.model_metrics.cv_std * 100).toFixed(1)}%</p>
                <p className="text-xs text-amber-600 mt-1">CV Std Dev</p>
              </div>
            )}
          </div>
          {system.model_metrics.classification_report && (
            <div className="mt-4">
              <p className="text-xs font-semibold text-gray-500 mb-2">Classification Report</p>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="py-2 text-left text-gray-500 font-semibold">Class</th>
                      <th className="py-2 text-center text-gray-500 font-semibold">Precision</th>
                      <th className="py-2 text-center text-gray-500 font-semibold">Recall</th>
                      <th className="py-2 text-center text-gray-500 font-semibold">F1-Score</th>
                      <th className="py-2 text-center text-gray-500 font-semibold">Support</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(system.model_metrics.classification_report)
                      .filter(([k]) => !['accuracy', 'macro avg', 'weighted avg'].includes(k))
                      .map(([cls, m]) => (
                        <tr key={cls} className="border-b border-gray-50">
                          <td className="py-2 font-medium text-gray-700 capitalize">{cls}</td>
                          <td className="py-2 text-center text-gray-600">{(m.precision * 100).toFixed(1)}%</td>
                          <td className="py-2 text-center text-gray-600">{(m.recall * 100).toFixed(1)}%</td>
                          <td className="py-2 text-center text-gray-600">{(m['f1-score'] * 100).toFixed(1)}%</td>
                          <td className="py-2 text-center text-gray-400">{m.support}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}


// ═══════════════════════════════════════════════════════════
//  Users Tab
// ═══════════════════════════════════════════════════════════

const PLAN_OPTIONS = ['Free', 'Basic', 'Pro', 'Enterprise']
const STATUS_OPTIONS = ['active', 'suspended', 'banned']
const PLAN_COLORS = { Free: 'bg-gray-100 text-gray-700', Basic: 'bg-blue-100 text-blue-700', Pro: 'bg-purple-100 text-purple-700', Enterprise: 'bg-amber-100 text-amber-700' }
const STATUS_COLORS = { active: 'bg-emerald-100 text-emerald-700', suspended: 'bg-yellow-100 text-yellow-700', banned: 'bg-red-100 text-red-700' }
const EMPTY_USER = { name: '', email: '', plan: 'Free', status: 'active', referred_by: '' }

function UsersTab({ token }) {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState(null)
  const [search, setSearch] = useState('')
  const [planFilter, setPlanFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [perPage] = useState(15)
  const [showModal, setShowModal] = useState(false)
  const [editingUser, setEditingUser] = useState(null)
  const [form, setForm] = useState(EMPTY_USER)
  const [saving, setSaving] = useState(false)
  const [actionMenu, setActionMenu] = useState(null)
  const [planModal, setPlanModal] = useState(null)

  const loadUsers = useCallback(() => {
    setLoading(true)
    const params = new URLSearchParams({ page, per_page: perPage })
    if (search) params.set('search', search)
    if (planFilter) params.set('plan', planFilter)
    if (statusFilter) params.set('status', statusFilter)
    api(`/api/admin/users?${params}`, token)
      .then(data => { setUsers(data.users || []); setTotal(data.total || 0) })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [token, page, perPage, search, planFilter, statusFilter])

  const loadStats = useCallback(() => {
    api('/api/admin/users/stats', token).then(setStats).catch(() => {})
  }, [token])

  useEffect(() => { loadUsers() }, [loadUsers])
  useEffect(() => { loadStats() }, [loadStats])

  function openCreate() { setEditingUser(null); setForm(EMPTY_USER); setShowModal(true) }
  function openEdit(u) { setEditingUser(u); setForm({ name: u.name || '', email: u.email || '', plan: u.plan || 'Free', status: u.status || 'active', referred_by: '' }); setShowModal(true) }

  async function handleSave() {
    if (!form.email.trim()) return
    setSaving(true)
    try {
      if (editingUser) {
        await api(`/api/admin/users/${editingUser.id}`, token, { method: 'PUT', body: JSON.stringify(form) })
      } else {
        await api('/api/admin/users', token, { method: 'POST', body: JSON.stringify(form) })
      }
      setShowModal(false); loadUsers(); loadStats()
    } catch {} finally { setSaving(false) }
  }

  async function handleChangePlan(userId, newPlan) {
    try {
      await api(`/api/admin/users/${userId}/plan`, token, { method: 'PUT', body: JSON.stringify({ plan: newPlan }) })
      loadUsers(); loadStats()
    } catch {}
    setPlanModal(null)
  }

  async function handleChangeStatus(userId, newStatus) {
    try {
      await api(`/api/admin/users/${userId}/status`, token, { method: 'PUT', body: JSON.stringify({ status: newStatus }) })
      loadUsers(); loadStats()
    } catch {}
    setActionMenu(null)
  }

  async function handleDelete(userId) {
    if (!confirm('Permanently delete this user? This cannot be undone.')) return
    try {
      await api(`/api/admin/users/${userId}`, token, { method: 'DELETE' })
      loadUsers(); loadStats()
    } catch {}
    setActionMenu(null)
  }

  async function handleRegenReferral(userId) {
    try {
      await api(`/api/admin/users/${userId}/referral-code`, token, { method: 'POST' })
      loadUsers()
    } catch {}
    setActionMenu(null)
  }

  function copyToClipboard(text) {
    navigator.clipboard.writeText(text).catch(() => {})
  }

  const totalPages = Math.ceil(total / perPage)

  return (
    <div className="space-y-5">
      {/* Stats Row */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="card p-4">
            <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center mb-2"><Users className="w-5 h-5 text-blue-500" /></div>
            <p className="text-2xl font-bold text-gray-900">{stats.total?.toLocaleString() || 0}</p>
            <p className="text-xs text-gray-500">Total Users</p>
          </div>
          <div className="card p-4">
            <div className="w-9 h-9 rounded-xl bg-purple-50 flex items-center justify-center mb-2"><Crown className="w-5 h-5 text-purple-500" /></div>
            <p className="text-2xl font-bold text-gray-900">{(stats.by_plan?.Pro || 0) + (stats.by_plan?.Enterprise || 0)}</p>
            <p className="text-xs text-gray-500">Premium Users</p>
          </div>
          <div className="card p-4">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 flex items-center justify-center mb-2"><UserCheck className="w-5 h-5 text-emerald-500" /></div>
            <p className="text-2xl font-bold text-gray-900">{stats.by_status?.active || 0}</p>
            <p className="text-xs text-gray-500">Active Users</p>
          </div>
          <div className="card p-4">
            <div className="w-9 h-9 rounded-xl bg-amber-50 flex items-center justify-center mb-2"><Gift className="w-5 h-5 text-amber-500" /></div>
            <p className="text-2xl font-bold text-gray-900">{stats.referral_signups || 0}</p>
            <p className="text-xs text-gray-500">Referral Sign-ups</p>
          </div>
        </div>
      )}

      {/* Plan Distribution */}
      {stats?.by_plan && Object.keys(stats.by_plan).length > 0 && (
        <div className="card p-5">
          <h3 className="text-sm font-bold text-gray-900 mb-3 flex items-center gap-2"><PieChartIcon className="w-4 h-4 text-purple-500" /> Plan Distribution</h3>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={Object.entries(stats.by_plan).map(([n, v]) => ({ name: n, value: v }))} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value"
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                {Object.entries(stats.by_plan).map(([name]) => (
                  <Cell key={name} fill={name === 'Free' ? '#9ca3af' : name === 'Basic' ? '#3b82f6' : name === 'Pro' ? '#a855f7' : '#f59e0b'} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Filters & Search */}
      <div className="card p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input type="text" placeholder="Search by name, email, or referral code..."
              className="w-full pl-9 pr-4 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
              value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} />
          </div>
          <select value={planFilter} onChange={e => { setPlanFilter(e.target.value); setPage(1) }}
            className="px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30">
            <option value="">All Plans</option>
            {PLAN_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
          <select value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1) }}
            className="px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30">
            <option value="">All Statuses</option>
            {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
          </select>
          <button onClick={openCreate} className="px-4 py-2 rounded-lg bg-gradient-to-r from-amber-500 to-amber-600 text-white text-sm font-semibold flex items-center gap-2 hover:from-amber-600 hover:to-amber-700 transition-all shadow-sm">
            <UserPlus className="w-4 h-4" /> Add User
          </button>
        </div>
      </div>

      {/* Users Table */}
      <div className="card overflow-hidden">
        {loading ? <LoadingState /> : users.length === 0 ? (
          <div className="p-8 text-center text-gray-400 text-sm">No users found</div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50/50">
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">User</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Plan</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Status</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Referral Code</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Joined</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {users.map(u => (
                    <tr key={u.id} className="hover:bg-gray-50/50 transition-colors group">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-white text-xs font-bold">
                            {(u.name || u.email || '?')[0].toUpperCase()}
                          </div>
                          <div>
                            <p className="font-medium text-gray-900 text-sm">{u.name || '—'}</p>
                            <p className="text-xs text-gray-400">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <button onClick={() => setPlanModal(u)} className={`px-2.5 py-0.5 rounded-lg text-xs font-semibold ${PLAN_COLORS[u.plan] || PLAN_COLORS.Free} hover:opacity-80 cursor-pointer transition-opacity`}>
                          {u.plan || 'Free'}
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2.5 py-0.5 rounded-lg text-xs font-semibold ${STATUS_COLORS[u.status] || STATUS_COLORS.active}`}>
                          {u.status || 'active'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {u.referral_code ? (
                          <button onClick={() => copyToClipboard(u.referral_code)} className="flex items-center gap-1.5 text-xs text-gray-600 hover:text-amber-600 font-mono transition-colors" title="Click to copy">
                            <Copy className="w-3 h-3" />{u.referral_code}
                          </button>
                        ) : <span className="text-xs text-gray-300">—</span>}
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-500">{u.created_at ? new Date(u.created_at).toLocaleDateString() : '—'}</td>
                      <td className="px-4 py-3 text-right relative">
                        <button onClick={() => setActionMenu(actionMenu === u.id ? null : u.id)} className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors">
                          <MoreVertical className="w-4 h-4 text-gray-400" />
                        </button>
                        {actionMenu === u.id && (
                          <div className="absolute right-4 top-12 w-48 bg-white rounded-xl shadow-lg border border-gray-100 py-1.5 z-50">
                            <button onClick={() => { openEdit(u); setActionMenu(null) }} className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2">
                              <Edit3 className="w-3.5 h-3.5" /> Edit Details
                            </button>
                            <button onClick={() => { setPlanModal(u); setActionMenu(null) }} className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2">
                              <ArrowUpCircle className="w-3.5 h-3.5" /> Change Plan
                            </button>
                            <button onClick={() => handleRegenReferral(u.id)} className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2">
                              <RefreshCw className="w-3.5 h-3.5" /> Regenerate Referral
                            </button>
                            <div className="border-t border-gray-100 my-1" />
                            {u.status !== 'active' && (
                              <button onClick={() => handleChangeStatus(u.id, 'active')} className="w-full px-4 py-2 text-left text-sm text-emerald-600 hover:bg-emerald-50 flex items-center gap-2">
                                <UserCheck className="w-3.5 h-3.5" /> Activate
                              </button>
                            )}
                            {u.status !== 'suspended' && (
                              <button onClick={() => handleChangeStatus(u.id, 'suspended')} className="w-full px-4 py-2 text-left text-sm text-yellow-600 hover:bg-yellow-50 flex items-center gap-2">
                                <Ban className="w-3.5 h-3.5" /> Suspend
                              </button>
                            )}
                            {u.status !== 'banned' && (
                              <button onClick={() => handleChangeStatus(u.id, 'banned')} className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2">
                                <UserX className="w-3.5 h-3.5" /> Ban
                              </button>
                            )}
                            <div className="border-t border-gray-100 my-1" />
                            <button onClick={() => handleDelete(u.id)} className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2">
                              <Trash2 className="w-3.5 h-3.5" /> Delete User
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
                <p className="text-xs text-gray-500">Showing {(page - 1) * perPage + 1}–{Math.min(page * perPage, total)} of {total}</p>
                <div className="flex items-center gap-1">
                  <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="p-1.5 rounded-lg hover:bg-gray-100 disabled:opacity-30"><ChevronLeft className="w-4 h-4" /></button>
                  {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                    const p = totalPages <= 5 ? i + 1 : page <= 3 ? i + 1 : page >= totalPages - 2 ? totalPages - 4 + i : page - 2 + i
                    return (
                      <button key={p} onClick={() => setPage(p)} className={`w-8 h-8 rounded-lg text-xs font-semibold transition-colors ${page === p ? 'bg-amber-500 text-white' : 'text-gray-500 hover:bg-gray-100'}`}>{p}</button>
                    )
                  })}
                  <button disabled={page >= totalPages} onClick={() => setPage(p => p + 1)} className="p-1.5 rounded-lg hover:bg-gray-100 disabled:opacity-30"><ChevronRight className="w-4 h-4" /></button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Create / Edit User Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <h3 className="font-bold text-gray-900">{editingUser ? 'Edit User' : 'Create User'}</h3>
              <button onClick={() => setShowModal(false)} className="p-1 rounded-lg hover:bg-gray-100"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase mb-1 block">Email *</label>
                <input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
                  placeholder="user@example.com" disabled={!!editingUser} />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase mb-1 block">Name</label>
                <input type="text" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
                  placeholder="Full Name" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-gray-500 uppercase mb-1 block">Plan</label>
                  <select value={form.plan} onChange={e => setForm(f => ({ ...f, plan: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30">
                    {PLAN_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-500 uppercase mb-1 block">Status</label>
                  <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30">
                    {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
                  </select>
                </div>
              </div>
              {!editingUser && (
                <div>
                  <label className="text-xs font-semibold text-gray-500 uppercase mb-1 block">Referred By (code)</label>
                  <input type="text" value={form.referred_by} onChange={e => setForm(f => ({ ...f, referred_by: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                    placeholder="NYS-XXXXXXXX" />
                </div>
              )}
            </div>
            <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-100 bg-gray-50/50">
              <button onClick={() => setShowModal(false)} className="px-4 py-2 rounded-lg text-sm text-gray-600 hover:bg-gray-100 transition-colors">Cancel</button>
              <button onClick={handleSave} disabled={saving || !form.email.trim()}
                className="px-5 py-2 rounded-lg bg-gradient-to-r from-amber-500 to-amber-600 text-white text-sm font-semibold disabled:opacity-50 flex items-center gap-2 hover:from-amber-600 hover:to-amber-700">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                {editingUser ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Plan Change Modal */}
      {planModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm mx-4 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <h3 className="font-bold text-gray-900">Change Plan</h3>
              <button onClick={() => setPlanModal(null)} className="p-1 rounded-lg hover:bg-gray-100"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-6">
              <p className="text-sm text-gray-500 mb-4">Select a new plan for <span className="font-semibold text-gray-900">{planModal.email}</span></p>
              <div className="space-y-2">
                {PLAN_OPTIONS.map(p => (
                  <button key={p} onClick={() => handleChangePlan(planModal.id, p)}
                    className={`w-full px-4 py-3 rounded-xl text-left text-sm font-semibold flex items-center justify-between transition-all ${planModal.plan === p ? 'bg-amber-50 border-2 border-amber-500 text-amber-700' : 'bg-gray-50 border-2 border-transparent text-gray-700 hover:bg-gray-100'}`}>
                    <span className="flex items-center gap-2">
                      {p === 'Enterprise' && <Crown className="w-4 h-4 text-amber-500" />}
                      {p === 'Pro' && <Zap className="w-4 h-4 text-purple-500" />}
                      {p}
                    </span>
                    {planModal.plan === p && <CheckCircle className="w-4 h-4 text-amber-500" />}
                    {planModal.plan !== p && (
                      <span className="text-xs text-gray-400">
                        {PLAN_OPTIONS.indexOf(p) > PLAN_OPTIONS.indexOf(planModal.plan) ? '↑ Upgrade' : '↓ Downgrade'}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}


// ═══════════════════════════════════════════════════════════
//  Referrals Tab
// ═══════════════════════════════════════════════════════════

function ReferralsTab({ token }) {
  const [data, setData] = useState({ referrals: [], stats: {} })
  const [loading, setLoading] = useState(true)
  const [batchCount, setBatchCount] = useState(5)
  const [batchPrefix, setBatchPrefix] = useState('NYS')
  const [generatedCodes, setGeneratedCodes] = useState([])
  const [generating, setGenerating] = useState(false)
  const [expandedCode, setExpandedCode] = useState(null)

  const loadReferrals = useCallback(() => {
    setLoading(true)
    api('/api/admin/referrals', token)
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [token])

  useEffect(() => { loadReferrals() }, [loadReferrals])

  async function handleGenerateBatch() {
    setGenerating(true)
    try {
      const res = await api('/api/admin/referrals/generate-batch', token, {
        method: 'POST',
        body: JSON.stringify({ count: batchCount, prefix: batchPrefix }),
      })
      setGeneratedCodes(res.codes || [])
    } catch {} finally { setGenerating(false) }
  }

  function copyToClipboard(text) {
    navigator.clipboard.writeText(text).catch(() => {})
  }

  function copyAllCodes() {
    navigator.clipboard.writeText(generatedCodes.join('\n')).catch(() => {})
  }

  const s = data.stats || {}

  return (
    <div className="space-y-5">
      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="card p-4">
          <div className="w-9 h-9 rounded-xl bg-amber-50 flex items-center justify-center mb-2"><Link2 className="w-5 h-5 text-amber-500" /></div>
          <p className="text-2xl font-bold text-gray-900">{s.total_codes || 0}</p>
          <p className="text-xs text-gray-500">Total Codes</p>
        </div>
        <div className="card p-4">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 flex items-center justify-center mb-2"><CheckCircle className="w-5 h-5 text-emerald-500" /></div>
          <p className="text-2xl font-bold text-gray-900">{s.active_codes || 0}</p>
          <p className="text-xs text-gray-500">Active Codes</p>
        </div>
        <div className="card p-4">
          <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center mb-2"><UserPlus className="w-5 h-5 text-blue-500" /></div>
          <p className="text-2xl font-bold text-gray-900">{s.total_referred || 0}</p>
          <p className="text-xs text-gray-500">Total Referrals</p>
        </div>
        <div className="card p-4">
          <div className="w-9 h-9 rounded-xl bg-purple-50 flex items-center justify-center mb-2"><TrendingUp className="w-5 h-5 text-purple-500" /></div>
          <p className="text-2xl font-bold text-gray-900">{s.conversion_rate || 0}%</p>
          <p className="text-xs text-gray-500">Conversion Rate</p>
        </div>
      </div>

      {/* Batch Code Generator */}
      <div className="card p-5">
        <h3 className="text-sm font-bold text-gray-900 mb-4 flex items-center gap-2"><Zap className="w-4 h-4 text-amber-500" /> Generate Referral Codes</h3>
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="text-xs font-semibold text-gray-500 uppercase mb-1 block">Prefix</label>
            <input type="text" value={batchPrefix} onChange={e => setBatchPrefix(e.target.value)}
              className="w-24 px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30" />
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-500 uppercase mb-1 block">Count</label>
            <input type="number" min={1} max={50} value={batchCount} onChange={e => setBatchCount(Math.min(50, Math.max(1, +e.target.value)))}
              className="w-20 px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30" />
          </div>
          <button onClick={handleGenerateBatch} disabled={generating}
            className="px-4 py-2 rounded-lg bg-gradient-to-r from-amber-500 to-amber-600 text-white text-sm font-semibold flex items-center gap-2 hover:from-amber-600 hover:to-amber-700 disabled:opacity-50">
            {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />} Generate
          </button>
        </div>
        {generatedCodes.length > 0 && (
          <div className="mt-4 p-4 bg-gray-50 rounded-xl">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-semibold text-gray-500">{generatedCodes.length} codes generated</p>
              <button onClick={copyAllCodes} className="text-xs text-amber-600 hover:text-amber-700 font-semibold flex items-center gap-1"><Clipboard className="w-3 h-3" /> Copy All</button>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2">
              {generatedCodes.map((code, i) => (
                <button key={i} onClick={() => copyToClipboard(code)} className="px-3 py-2 bg-white rounded-lg text-xs font-mono text-gray-700 hover:bg-amber-50 hover:text-amber-700 transition-colors border border-gray-100 flex items-center gap-1.5">
                  <Copy className="w-3 h-3 text-gray-400" />{code}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Referral Leaderboard */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
          <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2"><Crown className="w-4 h-4 text-amber-500" /> Referral Leaderboard</h3>
          <button onClick={loadReferrals} className="p-1.5 rounded-lg hover:bg-gray-100"><RefreshCw className="w-4 h-4 text-gray-400" /></button>
        </div>
        {loading ? <LoadingState /> : (data.referrals || []).length === 0 ? (
          <div className="p-8 text-center text-gray-400 text-sm">No referral data yet</div>
        ) : (
          <div className="divide-y divide-gray-50">
            {data.referrals.map((r, i) => (
              <div key={r.code} className="px-5 py-3">
                <div className="flex items-center justify-between cursor-pointer" onClick={() => setExpandedCode(expandedCode === r.code ? null : r.code)}>
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${i < 3 ? 'bg-gradient-to-br from-amber-400 to-amber-600 text-white' : 'bg-gray-100 text-gray-500'}`}>
                      {i + 1}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">{r.owner_name || r.owner_email}</p>
                      <p className="text-xs text-gray-400 font-mono">{r.code}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <p className="text-lg font-bold text-gray-900">{r.referral_count}</p>
                      <p className="text-[10px] text-gray-400">referrals</p>
                    </div>
                    <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${expandedCode === r.code ? 'rotate-180' : ''}`} />
                  </div>
                </div>
                {expandedCode === r.code && r.referred_users?.length > 0 && (
                  <div className="mt-3 ml-11 space-y-2">
                    {r.referred_users.map(ru => (
                      <div key={ru.id} className="flex items-center gap-3 text-xs text-gray-500 bg-gray-50 px-3 py-2 rounded-lg">
                        <UserCheck className="w-3.5 h-3.5 text-emerald-500" />
                        <span className="font-medium text-gray-700">{ru.name || ru.email}</span>
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${PLAN_COLORS[ru.plan] || PLAN_COLORS.Free}`}>{ru.plan}</span>
                        <span className="ml-auto">{ru.created_at ? new Date(ru.created_at).toLocaleDateString() : ''}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}


// ═══════════════════════════════════════════════════════════
//  Shared Components
// ═══════════════════════════════════════════════════════════

function LoadingState() {
  return (
    <div className="flex items-center justify-center py-12">
      <Loader2 className="w-6 h-6 text-amber-500 animate-spin" />
    </div>
  )
}

function ErrorState({ message }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-gray-400">
      <AlertTriangle className="w-8 h-8 mb-2" />
      <p className="text-sm">{message}</p>
    </div>
  )
}

function EmptyChart() {
  return (
    <div className="flex items-center justify-center h-[240px] text-gray-300">
      <div className="text-center">
        <BarChart3 className="w-8 h-8 mx-auto mb-2" />
        <p className="text-xs">No data yet</p>
      </div>
    </div>
  )
}


// ═══════════════════════════════════════════════════════════
//  Main Admin Component
// ═══════════════════════════════════════════════════════════

export default function Admin() {
  const navigate = useNavigate()
  const [token, setToken] = useState(() => sessionStorage.getItem('admin_token') || '')
  const [activeTab, setActiveTab] = useState('dashboard')

  function handleLogin(t) {
    setToken(t)
    sessionStorage.setItem('admin_token', t)
  }

  function handleLogout() {
    setToken('')
    sessionStorage.removeItem('admin_token')
  }

  // If token is expired / invalid, clear on 401
  function handleAuthError() {
    handleLogout()
  }

  if (!token) {
    return <AdminLogin onLogin={handleLogin} />
  }

  const ActiveComponent = {
    dashboard: DashboardTab,
    users: UsersTab,
    referrals: ReferralsTab,
    conversations: ConversationsTab,
    predictions: PredictionsTab,
    lawyers: LawyersTab,
    knowledge: KnowledgeBaseTab,
    system: SystemTab,
  }[activeTab] || DashboardTab

  return (
    <div className="min-h-screen flex bg-[#f5f6fa]">
      {/* Admin Sidebar */}
      <aside className="w-[240px] bg-gradient-to-b from-[#0e1322] to-[#111828] shrink-0 hidden lg:flex flex-col">
        <div className="px-5 py-5 border-b border-white/[0.06]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500 to-amber-600 flex items-center justify-center">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-white font-bold text-sm">Admin Panel</h1>
              <p className="text-gray-500 text-[10px] tracking-[0.15em] uppercase">NyayaSetu</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-0.5">
          {TABS.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-[13px] font-medium transition-all duration-200 ${
                activeTab === tab.id
                  ? 'bg-white/[0.1] text-white'
                  : 'text-gray-400 hover:text-gray-200 hover:bg-white/[0.05]'
              }`}
            >
              <tab.icon className="w-[18px] h-[18px]" />
              {tab.label}
            </button>
          ))}
        </nav>

        <div className="px-3 py-4 border-t border-white/[0.06] space-y-2">
          <button onClick={() => navigate('/')} className="w-full flex items-center gap-3 px-4 py-2 rounded-xl text-[12px] text-gray-500 hover:text-gray-300 hover:bg-white/[0.05] transition-all">
            <ArrowLeft className="w-4 h-4" /> Back to App
          </button>
          <button onClick={handleLogout} className="w-full flex items-center gap-3 px-4 py-2 rounded-xl text-[12px] text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-all">
            <LogOut className="w-4 h-4" /> Logout
          </button>
        </div>
      </aside>

      {/* Content */}
      <div className="flex-1 min-w-0">
        {/* Mobile header */}
        <div className="lg:hidden sticky top-0 z-30 bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-amber-500" />
            <span className="text-sm font-bold text-gray-900">Admin</span>
          </div>
          <div className="flex items-center gap-1 overflow-x-auto">
            {TABS.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                  activeTab === tab.id ? 'bg-amber-50 text-amber-700' : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Page Header */}
        <div className="px-6 py-5 border-b border-gray-200/60 bg-white/70 backdrop-blur-xl">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-gray-900 tracking-tight">{TABS.find(t => t.id === activeTab)?.label}</h2>
              <p className="text-xs text-gray-400 mt-0.5">NyayaSetu Admin Panel</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] px-2 py-1 rounded-full bg-emerald-50 text-emerald-600 font-semibold flex items-center gap-1">
                <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full" />
                Authenticated
              </span>
            </div>
          </div>
        </div>

        {/* Tab Content */}
        <div className="p-6">
          <ActiveComponent token={token} />
        </div>
      </div>
    </div>
  )
}
