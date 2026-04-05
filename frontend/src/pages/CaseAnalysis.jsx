import { useState, useEffect, useCallback, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import PredictionForm from '../components/PredictionForm'
import ShapChart from '../components/ShapChart'
import {
  Loader2, CheckCircle, XCircle, HelpCircle, Handshake, Brain, BarChart3,
  Sparkles, Upload, FileText, Shield, AlertTriangle, Scale, Users,
  BookOpen, Target, TrendingUp, X, ChevronRight, ChevronDown, ChevronUp,
  Search, Gavel, Zap, ArrowRight, Layers, Award, Hash,
  CircleDot, Crosshair, Activity, RotateCcw
} from 'lucide-react'
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
} from 'recharts'

const PREDICT_API = '/api/predict'
const UPLOAD_PREDICT_API = '/api/predict/upload'
const ANALYZE_API = '/api/analyze'

const outcomeConfig = {
  favourable: {
    icon: CheckCircle, label: 'Favourable',
    bg: 'from-emerald-500 to-emerald-400',
    card: 'bg-gradient-to-br from-emerald-50 to-white border-emerald-200/60',
    text: 'text-emerald-700', badge: 'bg-emerald-100 text-emerald-800',
  },
  unfavourable: {
    icon: XCircle, label: 'Unfavourable',
    bg: 'from-red-500 to-red-400',
    card: 'bg-gradient-to-br from-red-50 to-white border-red-200/60',
    text: 'text-red-700', badge: 'bg-red-100 text-red-800',
  },
  settled: {
    icon: Handshake, label: 'Settlement',
    bg: 'from-blue-500 to-blue-400',
    card: 'bg-gradient-to-br from-blue-50 to-white border-blue-200/60',
    text: 'text-blue-700', badge: 'bg-blue-100 text-blue-800',
  },
  unclear: {
    icon: HelpCircle, label: 'Unclear',
    bg: 'from-amber-500 to-amber-400',
    card: 'bg-gradient-to-br from-amber-50 to-white border-amber-200/60',
    text: 'text-amber-700', badge: 'bg-amber-100 text-amber-800',
  },
}

const PIE_COLORS = { favourable: '#10b981', unfavourable: '#ef4444', settled: '#3b82f6', unclear: '#f59e0b' }

const riskStyles = {
  low: { bg: 'bg-emerald-50', border: 'border-emerald-200', badge: 'bg-emerald-100 text-emerald-800', icon: Shield },
  medium: { bg: 'bg-amber-50', border: 'border-amber-200', badge: 'bg-amber-100 text-amber-800', icon: AlertTriangle },
  high: { bg: 'bg-red-50', border: 'border-red-200', badge: 'bg-red-100 text-red-800', icon: AlertTriangle },
}

export default function CaseAnalysis({ sessionId, setDocumentContext }) {
  const navigate = useNavigate()
  const [tab, setTab] = useState('predict')
  const [metrics, setMetrics] = useState(null)

  // Prediction state
  const [predResult, setPredResult] = useState(null)
  const [predLoading, setPredLoading] = useState(false)

  // File prediction state
  const [filePredResult, setFilePredResult] = useState(null)
  const [filePredLoading, setFilePredLoading] = useState(false)
  const [predUploadFile, setPredUploadFile] = useState(null)
  const [predDragOver, setPredDragOver] = useState(false)

  // Document analysis state
  const [analyzeFile, setAnalyzeFile] = useState(null)
  const [analyzeQuery, setAnalyzeQuery] = useState('')
  const [analyzeResult, setAnalyzeResult] = useState(null)
  const [analyzeLoading, setAnalyzeLoading] = useState(false)
  const [analyzeError, setAnalyzeError] = useState('')
  const [showPreview, setShowPreview] = useState(false)
  const analyzeFileRef = useRef(null)

  useEffect(() => {
    fetch('/api/metrics').then(r => r.json()).then(setMetrics).catch(() => {})
  }, [])

  // ── Prediction handlers ──
  async function handlePredictSubmit(formData) {
    setPredLoading(true)
    setPredResult(null)
    try {
      const res = await fetch(PREDICT_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...formData, session_id: sessionId }),
      })
      setPredResult(await res.json())
    } catch {
      setPredResult({ error: 'Something went wrong. Please try again.' })
    } finally {
      setPredLoading(false)
    }
  }

  async function handleFilePredUpload(file) {
    if (!file) return
    setPredUploadFile(file)
    setFilePredLoading(true)
    setFilePredResult(null)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await fetch(UPLOAD_PREDICT_API, { method: 'POST', body: fd })
      setFilePredResult(await res.json())
    } catch {
      setFilePredResult({ error: 'File analysis failed. Please try again.' })
    } finally {
      setFilePredLoading(false)
    }
  }

  const handlePredDrop = useCallback((e) => {
    e.preventDefault()
    setPredDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFilePredUpload(file)
  }, [])

  // ── Document analysis handler ──
  async function handleAnalyzeSubmit(e) {
    e.preventDefault()
    if (!analyzeFile) return
    setAnalyzeLoading(true)
    setAnalyzeError('')
    setAnalyzeResult(null)
    const fd = new FormData()
    fd.append('file', analyzeFile)
    if (analyzeQuery.trim()) fd.append('query', analyzeQuery.trim())
    try {
      const res = await fetch(ANALYZE_API, { method: 'POST', body: fd })
      const data = await res.json()
      if (!res.ok) { setAnalyzeError(data.error || 'Analysis failed') }
      else {
        setAnalyzeResult(data)
        if (setDocumentContext) {
          setDocumentContext({ fileName: analyzeFile.name, summary: data.summary, text: data.extracted_text_preview || '', analysis: data })
        }
      }
    } catch {
      setAnalyzeError('Network error. Please check if the server is running.')
    } finally {
      setAnalyzeLoading(false)
    }
  }

  function handleAnalyzeDrop(e) {
    e.preventDefault()
    const dropped = e.dataTransfer.files[0]
    if (dropped) setAnalyzeFile(dropped)
  }

  // ── Derived data ──
  const activeResult = tab === 'predict' ? predResult : tab === 'upload' ? filePredResult : null
  const activeLoading = tab === 'predict' ? predLoading : tab === 'upload' ? filePredLoading : analyzeLoading

  const pieData = activeResult?.all_probabilities
    ? Object.entries(activeResult.all_probabilities).map(([name, value]) => ({
        name: name.charAt(0).toUpperCase() + name.slice(1),
        value: Math.round(value * 100),
        fill: PIE_COLORS[name] || '#6b7280',
      }))
    : []

  const radarData = activeResult?.case_strength
    ? Object.entries(activeResult.case_strength).map(([key, val]) => ({
        subject: key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
        value: Math.round(val * 100),
        fullMark: 100,
      }))
    : []

  const risk = analyzeResult ? riskStyles[analyzeResult.risk_level] || riskStyles.medium : null

  function resetAll() {
    setPredResult(null)
    setFilePredResult(null)
    setPredUploadFile(null)
    setAnalyzeResult(null)
    setAnalyzeFile(null)
    setAnalyzeError('')
    setAnalyzeQuery('')
  }

  const TAB_CONFIG = [
    { id: 'predict', label: 'Manual Predict', desc: 'Fill form & predict', icon: TrendingUp, accent: 'amber' },
    { id: 'upload', label: 'Upload & Predict', desc: 'Upload doc & predict', icon: Upload, accent: 'blue' },
    { id: 'analyze', label: 'Deep Analysis', desc: 'Full document audit', icon: Gavel, accent: 'violet' },
  ]

  return (
    <div className="p-3 sm:p-4 lg:p-8 max-w-7xl mx-auto overflow-x-hidden">

      {/* ── Hero header ── */}
      <div className="relative mb-8">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-11 h-11 bg-gradient-to-br from-amber-500 to-amber-400 rounded-2xl flex items-center justify-center shadow-lg shadow-amber-500/20 ring-4 ring-amber-500/10">
                <Brain className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-extrabold text-gray-900 tracking-[-0.02em]">Case Analysis</h1>
                <p className="text-xs text-gray-400 font-medium">AI-powered outcome prediction & document intelligence</p>
              </div>
            </div>
          </div>

          {/* Model stats pills */}
          {metrics && (
            <div className="flex flex-wrap gap-2">
              {[
                { icon: Activity, label: 'Accuracy', value: `${(metrics.cv_accuracy * 100).toFixed(1)}%`, bg: 'bg-emerald-50', border: 'border-emerald-100', iconColor: 'text-emerald-500', valueColor: 'text-emerald-700' },
                { icon: Target, label: 'Test', value: `${(metrics.test_accuracy * 100).toFixed(1)}%`, bg: 'bg-blue-50', border: 'border-blue-100', iconColor: 'text-blue-500', valueColor: 'text-blue-700' },
                { icon: Layers, label: 'Cases', value: metrics.total_cases, bg: 'bg-purple-50', border: 'border-purple-100', iconColor: 'text-purple-500', valueColor: 'text-purple-700' },
                { icon: Hash, label: 'Features', value: metrics.n_features, bg: 'bg-amber-50', border: 'border-amber-100', iconColor: 'text-amber-500', valueColor: 'text-amber-700' },
              ].map((s) => (
                <div key={s.label} className={`flex items-center gap-2 px-3 py-1.5 ${s.bg} rounded-xl border ${s.border}`}>
                  <s.icon className={`w-3.5 h-3.5 ${s.iconColor}`} />
                  <span className="text-[10px] text-gray-500 font-medium">{s.label}</span>
                  <span className={`text-xs font-bold ${s.valueColor}`}>{s.value}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Tabs ── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-3 mb-6 sm:mb-8">
        {TAB_CONFIG.map((t) => {
          const active = tab === t.id
          const accents = {
            amber: { activeBorder: 'border-amber-400', activeBg: 'bg-gradient-to-br from-amber-50/80 to-white', activeShadow: 'shadow-[0_4px_20px_rgba(245,158,11,0.12)]', iconBg: 'bg-gradient-to-br from-amber-500 to-amber-400', iconShadow: 'shadow-amber-500/30', dot: 'bg-amber-500' },
            blue: { activeBorder: 'border-blue-400', activeBg: 'bg-gradient-to-br from-blue-50/80 to-white', activeShadow: 'shadow-[0_4px_20px_rgba(59,130,246,0.12)]', iconBg: 'bg-gradient-to-br from-blue-500 to-blue-400', iconShadow: 'shadow-blue-500/30', dot: 'bg-blue-500' },
            violet: { activeBorder: 'border-violet-400', activeBg: 'bg-gradient-to-br from-violet-50/80 to-white', activeShadow: 'shadow-[0_4px_20px_rgba(139,92,246,0.12)]', iconBg: 'bg-gradient-to-br from-violet-500 to-violet-400', iconShadow: 'shadow-violet-500/30', dot: 'bg-violet-500' },
          }
          const a = accents[t.accent]
          return (
            <button
              key={t.id}
              onClick={() => { setTab(t.id); resetAll() }}
              className={`relative p-3 sm:p-4 rounded-2xl border-2 transition-all duration-300 text-left group overflow-hidden ${
                active
                  ? `${a.activeBorder} ${a.activeBg} ${a.activeShadow}`
                  : 'border-gray-100 bg-white hover:border-gray-200 hover:shadow-sm hover:-translate-y-0.5'
              }`}
            >
                <div className="flex items-center gap-2.5 sm:gap-3">
                <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center transition-all duration-300 ${
                  active
                    ? `${a.iconBg} text-white shadow-md ${a.iconShadow} scale-105`
                    : 'bg-gray-100 text-gray-400 group-hover:bg-gray-200 group-hover:text-gray-500'
                }`}>
                  <t.icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className={`text-sm font-bold ${active ? 'text-gray-900' : 'text-gray-600'}`}>
                    {t.label}
                  </p>
                  <p className="text-[10px] text-gray-400 font-medium">{t.desc}</p>
                </div>
              </div>
              {active && (
                <div className={`absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 w-2 h-2 ${a.dot} rounded-full`} />
              )}
            </button>
          )
        })}
      </div>

      {/* ═══════════════════════════════════════════ */}
      {/* TAB 1: Manual Predict                      */}
      {/* ═══════════════════════════════════════════ */}
      {tab === 'predict' && (
        <div className="space-y-6 fade-in">
          {/* Step indicator */}
          <div className="flex items-center gap-3 text-xs">
            <StepBadge n={1} label="Enter Case Details" active={!predResult} done={!!predResult} />
            <div className="flex-1 h-px bg-gray-200" />
            <StepBadge n={2} label="View Prediction" active={!!predResult} />
          </div>

          {!predResult ? (
            <div className="grid md:grid-cols-5 gap-4 sm:gap-6">
              <div className="md:col-span-3">
                <PredictionForm onSubmit={handlePredictSubmit} loading={predLoading} />
              </div>
              <div className="md:col-span-2">
                <FormGuide />
              </div>
            </div>
          ) : (
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-bold text-gray-700 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-500" /> Prediction Results
                </h2>
                <button onClick={() => setPredResult(null)} className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-gray-700 px-3 py-1.5 rounded-lg hover:bg-gray-100 transition-colors">
                  <RotateCcw className="w-3.5 h-3.5" /> New Prediction
                </button>
              </div>
              <PredictionResults result={predResult} loading={predLoading} pieData={pieData} radarData={radarData} />
            </div>
          )}

          {predLoading && <LoadingOverlay label="Running ML prediction..." sub="XGBoost model + SHAP explanation" />}
        </div>
      )}

      {/* ═══════════════════════════════════════════ */}
      {/* TAB 2: Upload & Predict                    */}
      {/* ═══════════════════════════════════════════ */}
      {tab === 'upload' && (
        <div className="space-y-6 fade-in">
          <div className="flex items-center gap-3 text-xs">
            <StepBadge n={1} label="Upload Document" active={!filePredResult} done={!!predUploadFile} />
            <div className="flex-1 h-px bg-gray-200" />
            <StepBadge n={2} label="AI Extracts Details" active={filePredLoading} done={!!filePredResult} />
            <div className="flex-1 h-px bg-gray-200" />
            <StepBadge n={3} label="View Prediction" active={!!filePredResult && !filePredLoading} />
          </div>

          <div className="grid md:grid-cols-2 gap-4 sm:gap-6">
            {/* Upload zone */}
            <div className="card overflow-hidden">
              <div className="h-1 bg-gradient-to-r from-blue-500 to-blue-400" />
              <div className="p-6 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-blue-50 rounded-xl flex items-center justify-center">
                    <FileText className="w-4 h-4 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-gray-800">Upload Case Document</h3>
                    <p className="text-[10px] text-gray-400">AI extracts case details & predicts outcome</p>
                  </div>
                </div>

                <div
                  onDragOver={(e) => { e.preventDefault(); setPredDragOver(true) }}
                  onDragLeave={() => setPredDragOver(false)}
                  onDrop={handlePredDrop}
                  className={`border-2 border-dashed rounded-2xl p-10 text-center transition-all cursor-pointer ${
                    predDragOver ? 'border-blue-400 bg-blue-50/50 scale-[1.01]' : 'border-gray-200 hover:border-blue-300 hover:bg-blue-50/20'
                  }`}
                  onClick={() => document.getElementById('pred-file-input').click()}
                >
                  <input id="pred-file-input" type="file" accept=".pdf,.docx,.doc,.txt"
                    onChange={(e) => handleFilePredUpload(e.target.files[0])} className="hidden" />
                  <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 ${
                    predDragOver ? 'bg-blue-100' : 'bg-gray-50'
                  }`}>
                    <Upload className={`w-7 h-7 ${predDragOver ? 'text-blue-600' : 'text-gray-400'}`} />
                  </div>
                  <p className="text-sm font-bold text-gray-700 mb-1">
                    {predDragOver ? 'Drop file here' : 'Drag & drop your case file'}
                  </p>
                  <p className="text-xs text-gray-400">or click to browse — PDF, DOCX, TXT up to 10MB</p>
                </div>

                {predUploadFile && (
                  <div className="flex items-center gap-3 p-3 bg-blue-50 rounded-xl border border-blue-100">
                    <FileText className="w-5 h-5 text-blue-600 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-gray-800 truncate">{predUploadFile.name}</p>
                      <p className="text-[10px] text-gray-400">{(predUploadFile.size / 1024).toFixed(1)} KB</p>
                    </div>
                    <button onClick={() => { setPredUploadFile(null); setFilePredResult(null) }} className="p-1.5 hover:bg-blue-100 rounded-lg transition-colors">
                      <X className="w-4 h-4 text-gray-400" />
                    </button>
                  </div>
                )}

                {/* What we analyze */}
                <div className="pt-2 space-y-2">
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">What we extract</p>
                  {[
                    { icon: Crosshair, text: 'Auto-detect case type, court level, parties', color: 'text-blue-500' },
                    { icon: BookOpen, text: 'Extract relevant laws & sections', color: 'text-violet-500' },
                    { icon: Shield, text: 'Identify strengths, weaknesses & risks', color: 'text-emerald-500' },
                    { icon: TrendingUp, text: 'ML prediction with confidence scores', color: 'text-amber-500' },
                  ].map((item, i) => (
                    <div key={i} className="flex items-center gap-2.5 text-xs text-gray-500">
                      <item.icon className={`w-3.5 h-3.5 ${item.color} shrink-0`} />
                      <span>{item.text}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Results column */}
            <div>
              {filePredLoading && <LoadingOverlay label="Analyzing document & running prediction..." sub="Extracting details with AI" />}
              {!filePredResult && !filePredLoading && (
                <div className="card p-14 text-center">
                  <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <BarChart3 className="w-8 h-8 text-gray-300" />
                  </div>
                  <p className="text-sm text-gray-400 font-medium">Upload a file to get prediction</p>
                  <p className="text-[10px] text-gray-300 mt-1">Results appear here automatically</p>
                </div>
              )}
              {filePredResult && <PredictionResults result={filePredResult} loading={filePredLoading} pieData={pieData} radarData={radarData} showFileAnalysis />}
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════ */}
      {/* TAB 3: Deep Document Analysis              */}
      {/* ═══════════════════════════════════════════ */}
      {tab === 'analyze' && (
        <div className="space-y-6 fade-in">
          <div className="flex items-center gap-3 text-xs">
            <StepBadge n={1} label="Upload Document" active={!analyzeResult} done={!!analyzeFile} />
            <div className="flex-1 h-px bg-gray-200" />
            <StepBadge n={2} label="AI Analysis" active={analyzeLoading} done={!!analyzeResult} />
            <div className="flex-1 h-px bg-gray-200" />
            <StepBadge n={3} label="View Report" active={!!analyzeResult && !analyzeLoading} />
          </div>

          <div className="grid md:grid-cols-5 gap-4 sm:gap-6">
            {/* Upload column */}
            <div className="md:col-span-2">
              <form onSubmit={handleAnalyzeSubmit} className="card overflow-hidden sticky top-20">
                <div className="h-1 bg-gradient-to-r from-violet-500 to-violet-400" />
                <div className="p-6 space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 bg-violet-50 rounded-xl flex items-center justify-center">
                      <Gavel className="w-4 h-4 text-violet-600" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-gray-800">Analyze Document</h3>
                      <p className="text-[10px] text-gray-400">FIR, complaint, agreement, judgment</p>
                    </div>
                  </div>

                  <div
                    onDrop={handleAnalyzeDrop}
                    onDragOver={(e) => e.preventDefault()}
                    onClick={() => analyzeFileRef.current?.click()}
                    className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all ${
                      analyzeFile ? 'border-violet-300 bg-violet-50/30' : 'border-gray-200 hover:border-violet-300 hover:bg-violet-50/20'
                    }`}
                  >
                    <input ref={analyzeFileRef} type="file" accept=".pdf,.docx,.doc,.txt"
                      onChange={(e) => setAnalyzeFile(e.target.files[0])} className="hidden" />
                    {analyzeFile ? (
                      <div className="space-y-1.5">
                        <FileText className="w-10 h-10 text-violet-600 mx-auto" />
                        <p className="text-sm font-bold text-gray-900">{analyzeFile.name}</p>
                        <p className="text-xs text-gray-500">{(analyzeFile.size / 1024).toFixed(1)} KB · Click to change</p>
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        <Upload className="w-10 h-10 text-gray-400 mx-auto" />
                        <p className="text-sm text-gray-600 font-medium">Drop file or click to browse</p>
                        <p className="text-xs text-gray-400">PDF, DOCX, TXT · Max 10MB</p>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">
                      Specific Question <span className="normal-case font-medium">(optional)</span>
                    </label>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input type="text" value={analyzeQuery} onChange={(e) => setAnalyzeQuery(e.target.value)}
                        placeholder="e.g. What are the weak points?" className="input-field pl-10" />
                    </div>
                  </div>

                  <button type="submit" disabled={!analyzeFile || analyzeLoading}
                    className="w-full flex items-center justify-center gap-2 py-3 bg-gradient-to-r from-violet-600 to-violet-500 hover:from-violet-700 hover:to-violet-600 text-white font-bold rounded-xl transition-all shadow-md shadow-violet-600/20 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.97] text-sm">
                    {analyzeLoading ? (
                      <><Loader2 className="w-4 h-4 animate-spin" /> Analyzing...</>
                    ) : (
                      <><Zap className="w-4 h-4" /> Analyze Document</>
                    )}
                  </button>

                  {analyzeError && (
                    <div className="p-3 bg-red-50 border border-red-200/60 rounded-xl text-sm text-red-700 flex items-start gap-2 font-medium">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" /> {analyzeError}
                    </div>
                  )}
                </div>
              </form>
            </div>

            {/* Results column */}
            <div className="md:col-span-3">
              {!analyzeResult && !analyzeLoading && (
                <div className="card p-14 text-center">
                  <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <FileText className="w-8 h-8 text-gray-300" />
                  </div>
                  <p className="text-sm text-gray-400 font-medium">Upload a document to see the report</p>
                  <p className="text-[10px] text-gray-300 mt-1">Risk assessment, key issues, strengths & weaknesses</p>
                </div>
              )}

              {analyzeLoading && <LoadingOverlay label="Analyzing document with AI..." sub="Extracting insights — this may take 10-30 seconds" />}

              {analyzeResult && (
                <div className="space-y-4 slide-up">
                  {/* Risk & Summary hero */}
                  <div className="card overflow-hidden">
                    <div className={`${risk.bg} ${risk.border} border p-5`}>
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <span className={`inline-flex items-center gap-1.5 badge ${risk.badge} mb-2.5`}>
                            <risk.icon className="w-3 h-3" />
                            Risk: {analyzeResult.risk_level?.toUpperCase()}
                          </span>
                          <h3 className="text-lg font-extrabold text-gray-900">
                            {analyzeResult.document_type || 'Legal Document'}
                          </h3>
                        </div>
                        {analyzeResult.estimated_outcome && (
                          <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl ${
                            outcomeConfig[analyzeResult.estimated_outcome]?.badge || 'bg-gray-100 text-gray-700'
                          }`}>
                            {outcomeConfig[analyzeResult.estimated_outcome]?.icon &&
                              (() => { const Icon = outcomeConfig[analyzeResult.estimated_outcome].icon; return <Icon className="w-4 h-4" /> })()
                            }
                            <span className="text-xs font-bold capitalize">{analyzeResult.estimated_outcome}</span>
                          </div>
                        )}
                      </div>
                      <p className="text-sm text-gray-700 leading-relaxed">{analyzeResult.summary}</p>
                      <button onClick={() => navigate('/chat')}
                        className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-gray-900 hover:bg-gray-800 text-white rounded-xl text-xs font-bold transition-all shadow-md active:scale-[0.97]">
                        <Scale className="w-3.5 h-3.5" /> Chat about this document <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  {/* Parties + Sections chips */}
                  <div className="grid sm:grid-cols-2 gap-4">
                    {analyzeResult.key_parties?.length > 0 && (
                      <div className="card p-5">
                        <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5" /> Parties Involved
                        </h4>
                        <div className="flex flex-wrap gap-2">
                          {analyzeResult.key_parties.map((p, i) => (
                            <span key={i} className="px-3 py-1 bg-gray-50 rounded-lg text-xs font-semibold text-gray-700 border border-gray-100">{p}</span>
                          ))}
                        </div>
                      </div>
                    )}
                    {analyzeResult.legal_sections?.length > 0 && (
                      <div className="card p-5">
                        <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                          <BookOpen className="w-3.5 h-3.5" /> Legal Sections
                        </h4>
                        <div className="flex flex-wrap gap-2">
                          {analyzeResult.legal_sections.map((s, i) => (
                            <span key={i} className="px-3 py-1 bg-blue-50 rounded-lg text-xs font-semibold text-blue-700 border border-blue-100">{s}</span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Strengths & Weaknesses */}
                  <div className="grid sm:grid-cols-2 gap-4">
                    {analyzeResult.strengths?.length > 0 && (
                      <div className="card p-5 bg-emerald-50/40 border border-emerald-100">
                        <h4 className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                          <Shield className="w-3.5 h-3.5" /> Strengths
                        </h4>
                        <div className="space-y-2">
                          {analyzeResult.strengths.map((s, i) => (
                            <div key={i} className="flex items-start gap-2.5">
                              <CheckCircle className="w-3.5 h-3.5 text-emerald-500 mt-0.5 shrink-0" />
                              <span className="text-xs text-gray-700 leading-relaxed">{s}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {analyzeResult.weaknesses?.length > 0 && (
                      <div className="card p-5 bg-red-50/40 border border-red-100">
                        <h4 className="text-[10px] font-bold text-red-700 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5" /> Weaknesses
                        </h4>
                        <div className="space-y-2">
                          {analyzeResult.weaknesses.map((w, i) => (
                            <div key={i} className="flex items-start gap-2.5">
                              <XCircle className="w-3.5 h-3.5 text-red-500 mt-0.5 shrink-0" />
                              <span className="text-xs text-gray-700 leading-relaxed">{w}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Key Issues */}
                  {analyzeResult.key_issues?.length > 0 && (
                    <div className="card p-5">
                      <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                        <CircleDot className="w-3.5 h-3.5" /> Key Legal Issues
                      </h4>
                      <div className="grid sm:grid-cols-2 gap-2">
                        {analyzeResult.key_issues.map((issue, i) => (
                          <div key={i} className="flex items-start gap-2.5 p-2.5 bg-gray-50 rounded-xl">
                            <span className="w-5 h-5 bg-amber-100 text-amber-700 rounded-lg flex items-center justify-center text-[10px] font-bold shrink-0">{i + 1}</span>
                            <span className="text-xs text-gray-700">{issue}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Actions */}
                  {analyzeResult.recommended_actions?.length > 0 && (
                    <div className="card overflow-hidden">
                      <div className="h-1 bg-gradient-to-r from-amber-500 to-amber-400" />
                      <div className="p-5">
                        <h4 className="text-[10px] font-bold text-amber-800 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                          <Award className="w-3.5 h-3.5" /> Recommended Next Steps
                        </h4>
                        <div className="space-y-2.5">
                          {analyzeResult.recommended_actions.map((a, i) => (
                            <div key={i} className="flex items-start gap-3">
                              <span className="w-6 h-6 bg-gradient-to-br from-amber-600 to-amber-500 text-white rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 shadow-sm">{i + 1}</span>
                              <span className="text-sm text-gray-700 leading-relaxed pt-0.5">{a}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Detailed Analysis */}
                  {analyzeResult.detailed_analysis && (
                    <div className="card p-5">
                      <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2.5">Detailed Analysis</h4>
                      <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">{analyzeResult.detailed_analysis}</p>
                    </div>
                  )}

                  {/* Document preview collapsible */}
                  {analyzeResult.extracted_text_preview && (
                    <div className="card overflow-hidden">
                      <button onClick={() => setShowPreview(!showPreview)}
                        className="flex items-center gap-2 text-[10px] font-bold text-gray-400 uppercase tracking-wider w-full p-5 hover:bg-gray-50 transition-colors">
                        <FileText className="w-3.5 h-3.5" />
                        Extracted Text ({analyzeResult.total_characters?.toLocaleString()} chars)
                        {showPreview ? <ChevronUp className="w-4 h-4 ml-auto" /> : <ChevronDown className="w-4 h-4 ml-auto" />}
                      </button>
                      {showPreview && (
                        <div className="px-5 pb-5">
                          <pre className="text-xs text-gray-600 bg-gray-50 rounded-xl p-4 max-h-60 overflow-auto whitespace-pre-wrap font-mono leading-relaxed border border-gray-100">
                            {analyzeResult.extracted_text_preview}
                          </pre>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}


/* ─── Step badge ─── */
function StepBadge({ n, label, active, done }) {
  return (
    <div className="flex items-center gap-2">
      <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold transition-all ${
        done
          ? 'bg-emerald-500 text-white'
          : active
          ? 'bg-amber-500 text-white shadow-md shadow-amber-500/30'
          : 'bg-gray-100 text-gray-400'
      }`}>
        {done ? <CheckCircle className="w-3.5 h-3.5" /> : n}
      </div>
      <span className={`text-xs font-semibold whitespace-nowrap ${active || done ? 'text-gray-700' : 'text-gray-400'}`}>
        {label}
      </span>
    </div>
  )
}

/* ─── Form guide sidebar ─── */
function FormGuide() {
  return (
    <div className="card p-6 space-y-5 sticky top-20">
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 bg-amber-50 rounded-xl flex items-center justify-center">
          <BookOpen className="w-4 h-4 text-amber-600" />
        </div>
        <h3 className="text-sm font-bold text-gray-700">How It Works</h3>
      </div>

      <div className="space-y-4">
        {[
          { n: '1', title: 'Select case type', desc: 'Choose the category that best matches your case' },
          { n: '2', title: 'Describe the case', desc: 'Write a brief summary of the facts and dispute' },
          { n: '3', title: 'Set parameters', desc: 'Choose court level and opposing party type' },
          { n: '4', title: 'Get prediction', desc: 'Our XGBoost model analyzes using 15 features trained on 1400+ real cases' },
        ].map((s) => (
          <div key={s.n} className="flex gap-3">
            <div className="w-6 h-6 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center text-[10px] font-bold shrink-0">
              {s.n}
            </div>
            <div>
              <p className="text-xs font-bold text-gray-700">{s.title}</p>
              <p className="text-[10px] text-gray-400 leading-relaxed">{s.desc}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="p-3 bg-amber-50 rounded-xl border border-amber-100">
        <p className="text-[10px] text-amber-800 font-medium leading-relaxed">
          <strong>Tip:</strong> Be as detailed as possible in the description for better predictions. Include key facts, dates, and relevant circumstances.
        </p>
      </div>
    </div>
  )
}

/* ─── Loading overlay ─── */
function LoadingOverlay({ label, sub }) {
  return (
    <div className="card p-14 text-center fade-in">
      <div className="relative w-16 h-16 mx-auto mb-5">
        <div className="absolute inset-0 bg-amber-100 rounded-2xl animate-ping opacity-30" />
        <div className="relative w-16 h-16 bg-amber-50 rounded-2xl flex items-center justify-center">
          <Loader2 className="w-7 h-7 text-amber-600 animate-spin" />
        </div>
      </div>
      <p className="text-sm text-gray-800 font-bold">{label}</p>
      <p className="text-xs text-gray-400 mt-1">{sub}</p>
    </div>
  )
}

/* ─── Shared prediction results ─── */
function PredictionResults({ result, loading, pieData, radarData, showFileAnalysis }) {
  if (loading) return null
  if (!result) return null

  if (result.error) {
    return (
      <div className="p-4 bg-red-50 border border-red-200/60 text-red-700 rounded-2xl text-sm font-medium flex items-start gap-2">
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
        {result.error}
      </div>
    )
  }

  const cfg = outcomeConfig[result.prediction] || outcomeConfig.unclear
  const Icon = cfg.icon

  return (
    <div className="space-y-4 slide-up">
      {/* Outcome hero */}
      <div className={`card overflow-hidden border ${cfg.card}`}>
        <div className="p-6">
          <div className="flex items-center gap-4 mb-5">
            <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${cfg.bg} flex items-center justify-center shadow-lg`}>
              <Icon className="w-7 h-7 text-white" />
            </div>
            <div className="flex-1">
              <div className="text-2xl font-extrabold capitalize tracking-tight text-gray-900">{cfg.label}</div>
              <div className="text-sm text-gray-500 font-medium">
                Confidence: <strong className={cfg.text}>{(result.confidence * 100).toFixed(1)}%</strong>
              </div>
            </div>
          </div>

          {/* Confidence bar */}
          <div className="relative mb-2">
            <div className="w-full bg-gray-100 rounded-full h-3 overflow-hidden">
              <div
                className={`h-3 rounded-full transition-all duration-1000 ease-out bg-gradient-to-r ${cfg.bg}`}
                style={{ width: `${result.confidence * 100}%` }}
              />
            </div>
            <div className="flex justify-between text-[9px] text-gray-400 mt-1 font-medium px-0.5">
              <span>0%</span><span>50%</span><span>100%</span>
            </div>
          </div>

          {result.explanation && (
            <p className="text-sm text-gray-600 leading-relaxed mt-3 p-3 bg-white/60 rounded-xl">{result.explanation}</p>
          )}
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
        {pieData.length > 0 && (
          <div className="card p-5">
            <h3 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-3">Outcome Probabilities</h3>
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={42} outerRadius={68} paddingAngle={3} dataKey="value">
                  {pieData.map((entry, i) => <Cell key={i} fill={entry.fill} stroke="none" />)}
                </Pie>
                <Tooltip formatter={(val) => `${val}%`} contentStyle={{ fontSize: 11, borderRadius: 12, border: '1px solid #e5e7eb', boxShadow: '0 4px 12px rgba(0,0,0,0.06)' }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex flex-wrap gap-2 justify-center mt-2">
              {pieData.map((d) => (
                <div key={d.name} className="flex items-center gap-1.5 text-[10px] font-semibold text-gray-500">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: d.fill }} /> {d.name} {d.value}%
                </div>
              ))}
            </div>
          </div>
        )}
        {radarData.length > 0 && (
          <div className="card p-5">
            <h3 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-3">Case Strength</h3>
            <ResponsiveContainer width="100%" height={180}>
              <RadarChart data={radarData} cx="50%" cy="50%" outerRadius={58}>
                <PolarGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <PolarAngleAxis dataKey="subject" tick={{ fontSize: 8, fill: '#6b7280' }} />
                <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                <Radar dataKey="value" stroke="#d97706" fill="#d97706" fillOpacity={0.2} strokeWidth={2} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* SHAP */}
      {result.factors?.length > 0 && (
        <div className="card overflow-hidden">
          <div className="h-1 bg-gradient-to-r from-amber-500 to-amber-400" />
          <div className="p-6">
            <div className="flex items-center gap-2 mb-1">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <h3 className="text-sm font-bold text-gray-700">Key Factors (SHAP)</h3>
            </div>
            <p className="text-[10px] text-gray-400 mb-4">How each feature pushed the prediction</p>
            <ShapChart factors={result.factors} />
          </div>
        </div>
      )}

      {/* File analysis details */}
      {showFileAnalysis && result.file_analysis && (
        <div className="space-y-4">
          <div className="card p-5">
            <h3 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-4">Document Analysis</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
              {[
                { label: 'Case Type', value: result.file_analysis.case_type_detected, icon: Scale, bg: 'bg-amber-50', border: 'border-amber-100', iconColor: 'text-amber-600' },
                { label: 'Court Level', value: result.file_analysis.court_level_detected, icon: BookOpen, bg: 'bg-blue-50', border: 'border-blue-100', iconColor: 'text-blue-600' },
                { label: 'Opposing Party', value: result.file_analysis.opposing_party_detected, icon: Users, bg: 'bg-violet-50', border: 'border-violet-100', iconColor: 'text-violet-600' },
              ].map((item) => (
                <div key={item.label} className={`${item.bg} rounded-xl p-3 text-center border ${item.border}`}>
                  <item.icon className={`w-4 h-4 ${item.iconColor} mx-auto mb-1.5`} />
                  <p className="text-[9px] text-gray-400 font-medium">{item.label}</p>
                  <p className="text-xs font-bold text-gray-800 capitalize">{item.value}</p>
                </div>
              ))}
            </div>
            {result.file_analysis.summary && (
              <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">AI Summary</p>
                <p className="text-sm text-gray-700 leading-relaxed">{result.file_analysis.summary}</p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            {result.file_analysis.key_issues?.length > 0 && (
              <div className="card p-5">
                <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2.5">Key Issues</h4>
                <div className="space-y-1.5">
                  {result.file_analysis.key_issues.map((issue, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <ChevronRight className="w-3 h-3 text-amber-500 mt-0.5 shrink-0" />
                      <span className="text-xs text-gray-600">{issue}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {result.file_analysis.relevant_laws?.length > 0 && (
              <div className="card p-5">
                <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2.5">Relevant Laws</h4>
                <div className="space-y-1.5">
                  {result.file_analysis.relevant_laws.map((law, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <BookOpen className="w-3 h-3 text-blue-500 mt-0.5 shrink-0" />
                      <span className="text-xs text-gray-600">{law}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            {result.file_analysis.strengths?.length > 0 && (
              <div className="card p-5 bg-emerald-50/40 border border-emerald-100">
                <h4 className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5" /> Strengths
                </h4>
                <div className="space-y-1.5">
                  {result.file_analysis.strengths.map((s, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <CheckCircle className="w-3 h-3 text-emerald-500 mt-0.5 shrink-0" />
                      <span className="text-xs text-gray-600">{s}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {result.file_analysis.weaknesses?.length > 0 && (
              <div className="card p-5 bg-red-50/40 border border-red-100">
                <h4 className="text-[10px] font-bold text-red-700 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" /> Weaknesses
                </h4>
                <div className="space-y-1.5">
                  {result.file_analysis.weaknesses.map((w, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <XCircle className="w-3 h-3 text-red-500 mt-0.5 shrink-0" />
                      <span className="text-xs text-gray-600">{w}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {result.file_analysis.risk_factors?.length > 0 && (
            <div className="card p-5 bg-amber-50/40 border border-amber-100">
              <h4 className="text-[10px] font-bold text-amber-700 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" /> Risk Factors
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {result.file_analysis.risk_factors.map((r, i) => (
                  <div key={i} className="flex items-start gap-2 p-2 bg-white/60 rounded-lg">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400 mt-1.5 shrink-0" />
                    <span className="text-xs text-gray-600">{r}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {result.model_type && (
        <p className="text-[9px] text-gray-400 text-center font-medium pt-2">{result.model_type}</p>
      )}
    </div>
  )
}
