import { useState, useRef, useEffect, useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Send, Loader2, Scale, Trash2, MessageSquare, FileText,
  X as XIcon, Paperclip, Upload, Shield, CheckCircle, XCircle,
  AlertTriangle, ChevronDown, ChevronUp, Sparkles, BookOpen,
  ArrowRight, Gavel, Bot, RotateCcw, Copy, Check, ArrowDown,
  Clock, Zap, Brain, Lock
} from 'lucide-react'
import MessageBubble from '../components/MessageBubble'
import Logo from '../components/Logo'

const API = '/api/chat'
const ANALYZE_API = '/api/analyze'

const SUGGESTIONS = [
  { icon: Gavel, label: 'Section 498A IPC', q: 'What is Section 498A IPC?', category: 'Criminal', gradient: 'from-red-500/10 to-red-500/5' },
  { icon: FileText, label: 'File an FIR', q: 'How to file an FIR?', category: 'Procedure', gradient: 'from-blue-500/10 to-blue-500/5' },
  { icon: Shield, label: 'Bail provisions', q: 'Bail provisions in India', category: 'Criminal', gradient: 'from-purple-500/10 to-purple-500/5' },
  { icon: BookOpen, label: 'Tenant rights', q: 'Tenant eviction rights', category: 'Property', gradient: 'from-emerald-500/10 to-emerald-500/5' },
  { icon: Scale, label: 'Mutual divorce', q: 'Mutual consent divorce process', category: 'Family', gradient: 'from-amber-500/10 to-amber-500/5' },
  { icon: AlertTriangle, label: 'Consumer complaint', q: 'Consumer complaint filing', category: 'Consumer', gradient: 'from-cyan-500/10 to-cyan-500/5' },
]

const riskColors = {
  low: { bg: 'bg-emerald-50', border: 'border-emerald-200', text: 'text-emerald-700', badge: 'bg-emerald-100 text-emerald-800', ring: 'ring-emerald-200' },
  medium: { bg: 'bg-amber-50', border: 'border-amber-200', text: 'text-amber-700', badge: 'bg-amber-100 text-amber-800', ring: 'ring-amber-200' },
  high: { bg: 'bg-red-50', border: 'border-red-200', text: 'text-red-700', badge: 'bg-red-100 text-red-800', ring: 'ring-red-200' },
}

export default function Chat({ sessionId, documentContext, setDocumentContext }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content:
        'Namaste! I am **NyayaSetu**, your AI legal advisor powered by Llama 3.3 70B. I\'m trained on 25+ Indian legal acts including IPC, CPC, Hindu Marriage Act, Consumer Protection Act, and more.\n\nYou can ask me about:\n- **Criminal law** — FIR, bail, IPC sections\n- **Civil disputes** — property, contracts, torts\n- **Family law** — divorce, custody, maintenance\n- **Consumer rights** — complaints, refunds\n\n📎 **Tip:** Click the paperclip icon to upload a case file — I\'ll analyze it and guide you through it.\n\nHow can I help you today?',
      sources: [],
      timestamp: Date.now(),
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [expandedAnalysis, setExpandedAnalysis] = useState(null)
  const [showScrollBtn, setShowScrollBtn] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const bottomRef = useRef(null)
  const scrollAreaRef = useRef(null)
  const initialHandled = useRef(false)
  const inputRef = useRef(null)
  const fileInputRef = useRef(null)

  // Smooth scroll to bottom
  const scrollToBottom = useCallback(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [])

  useEffect(() => {
    scrollToBottom()
  }, [messages, scrollToBottom])

  // Show/hide scroll-to-bottom FAB
  useEffect(() => {
    const el = scrollAreaRef.current
    if (!el) return
    function onScroll() {
      const distFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight
      setShowScrollBtn(distFromBottom > 200)
    }
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => el.removeEventListener('scroll', onScroll)
  }, [])

  // Focus input after loading completes
  useEffect(() => {
    if (!loading && !uploading) {
      inputRef.current?.focus()
    }
  }, [loading, uploading])

  useEffect(() => {
    const q = searchParams.get('q')
    if (q && !initialHandled.current) {
      initialHandled.current = true
      setSearchParams({}, { replace: true })
      sendMessage(q)
    }
  }, [])

  // ─── File Upload & Analysis ─────────────────────────
  async function handleFileUpload(e) {
    const file = e.target.files?.[0]
    if (!file) return
    // Reset input so same file can be re-uploaded
    e.target.value = ''

    const allowed = ['application/pdf', 'text/plain',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/msword']
    if (!allowed.includes(file.type) && !file.name.match(/\.(pdf|docx?|txt)$/i)) {
      setMessages(prev => [...prev, {
        role: 'system-card', cardType: 'error',
        content: `Unsupported file type. Please upload PDF, DOCX, or TXT files.`
      }])
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      setMessages(prev => [...prev, {
        role: 'system-card', cardType: 'error',
        content: `File too large (${(file.size/1024/1024).toFixed(1)}MB). Maximum size is 10MB.`
      }])
      return
    }

    // Show user's upload message
    setMessages(prev => [...prev, {
      role: 'user',
      content: `📎 Uploaded case file: **${file.name}** (${(file.size/1024).toFixed(1)} KB)`,
      timestamp: Date.now(),
    }])

    setUploading(true)

    // Show a loading card
    setMessages(prev => [...prev, {
      role: 'system-card', cardType: 'uploading',
      content: `Analyzing ${file.name}...`
    }])

    const formData = new FormData()
    formData.append('file', file)

    try {
      const res = await fetch(ANALYZE_API, { method: 'POST', body: formData })
      const data = await res.json()

      // Remove the uploading card
      setMessages(prev => prev.filter(m => m.cardType !== 'uploading'))

      if (!res.ok) {
        setMessages(prev => [...prev, {
          role: 'system-card', cardType: 'error',
          content: data.error || 'Analysis failed. Please try again.'
        }])
      } else {
        // Save document context
        if (setDocumentContext) {
          setDocumentContext({
            fileName: file.name,
            summary: data.summary,
            text: data.extracted_text_preview || '',
            analysis: data,
          })
        }

        // Insert analysis card
        setMessages(prev => [...prev, {
          role: 'system-card',
          cardType: 'analysis',
          analysis: data,
          fileName: file.name,
        }])

        // Auto-send an AI response about the document
        sendMessage(`I just uploaded a case file called "${file.name}". Please give me an overview of its key legal aspects and what I should focus on.`)
      }
    } catch {
      setMessages(prev => prev.filter(m => m.cardType !== 'uploading'))
      setMessages(prev => [...prev, {
        role: 'system-card', cardType: 'error',
        content: 'Network error. Please check if the server is running.'
      }])
    } finally {
      setUploading(false)
    }
  }

  // ─── Analysis Card Component ──────────────────────────
  function AnalysisCard({ msg }) {
    const { analysis, fileName } = msg
    const risk = riskColors[analysis.risk_level] || riskColors.medium
    const isExpanded = expandedAnalysis === fileName

    return (
      <div className={`rounded-2xl border ${risk.border} overflow-hidden max-w-2xl mx-auto shadow-sm hover:shadow-md transition-shadow duration-300`}>
        {/* Header */}
        <div className={`px-4 sm:px-5 py-3 sm:py-4 flex items-start gap-3 ${risk.bg}`}>
          <div className="w-11 h-11 bg-white rounded-xl flex items-center justify-center border border-gray-200/50 shrink-0 shadow-sm">
            <FileText className="w-5 h-5 text-amber-600" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[13px] font-bold text-gray-900 truncate tracking-tight">{fileName}</p>
            <div className="flex items-center gap-2 mt-1.5">
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-lg text-[10px] font-bold ${risk.badge} shadow-sm`}>
                <Shield className="w-3 h-3 mr-1" />
                {analysis.risk_level?.toUpperCase()} RISK
              </span>
              <span className="w-1 h-1 bg-gray-300 rounded-full" />
              <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-gray-600">
                {analysis.estimated_outcome === 'favourable' && <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />}
                {analysis.estimated_outcome === 'unfavourable' && <XCircle className="w-3.5 h-3.5 text-red-600" />}
                {analysis.estimated_outcome === 'unclear' && <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />}
                <span className="capitalize">{analysis.estimated_outcome} Outlook</span>
              </span>
            </div>
          </div>
        </div>

        {/* Summary */}
        <div className="px-5 py-3 bg-white/80 border-t border-gray-100/60">
          <p className="text-[12.5px] text-gray-600 leading-relaxed">{analysis.summary}</p>
        </div>

        {/* Quick tags row */}
        <div className="px-5 py-3 flex flex-wrap gap-1.5 bg-white/60 border-t border-gray-100/40">
          {analysis.key_parties?.map((p, i) => (
            <span key={i} className="px-2 py-0.5 bg-white rounded-md text-[10px] text-gray-600 border border-gray-200/70 font-medium shadow-[0_1px_2px_rgba(0,0,0,0.02)]">{p}</span>
          ))}
          {analysis.legal_sections?.slice(0, 4).map((s, i) => (
            <span key={i} className="px-2 py-0.5 bg-blue-50/80 rounded-md text-[10px] text-blue-700 border border-blue-200/60 font-medium">{s}</span>
          ))}
          {analysis.legal_sections?.length > 4 && (
            <span className="px-2 py-0.5 bg-gray-50 rounded-md text-[10px] text-gray-500 font-medium">+{analysis.legal_sections.length - 4} more</span>
          )}
        </div>

        {/* Expandable toggle */}
        <button
          onClick={() => setExpandedAnalysis(isExpanded ? null : fileName)}
          className="w-full px-5 py-2.5 flex items-center justify-center gap-1.5 text-[11px] font-semibold text-gray-500 hover:text-gray-700 hover:bg-gray-50/80 transition-all duration-200 border-t border-gray-200/50 bg-white/40"
        >
          {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          {isExpanded ? 'Hide Details' : 'Show Full Analysis'}
        </button>

        {/* Expanded details */}
        <div className={`analysis-expand ${isExpanded ? 'analysis-expand-open' : ''}`}>
          <div className="px-5 pb-5 space-y-4 border-t border-gray-200/50 bg-white/50 pt-4">
            {/* Strengths & Weaknesses side by side */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {analysis.strengths?.length > 0 && (
                <div className="bg-emerald-50/50 rounded-xl p-3 sm:p-3.5 border border-emerald-100/50">
                  <h5 className="text-[11px] font-bold text-emerald-700 mb-2 flex items-center gap-1.5">
                    <CheckCircle className="w-3.5 h-3.5" /> Strengths
                  </h5>
                  <ul className="space-y-1.5">
                    {analysis.strengths.map((s, i) => (
                      <li key={i} className="text-[11px] text-gray-700 flex items-start gap-1.5 leading-relaxed">
                        <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full mt-1.5 shrink-0" />{s}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {analysis.weaknesses?.length > 0 && (
                <div className="bg-red-50/50 rounded-xl p-3 sm:p-3.5 border border-red-100/50">
                  <h5 className="text-[11px] font-bold text-red-700 mb-2 flex items-center gap-1.5">
                    <XCircle className="w-3.5 h-3.5" /> Weaknesses
                  </h5>
                  <ul className="space-y-1.5">
                    {analysis.weaknesses.map((w, i) => (
                      <li key={i} className="text-[11px] text-gray-700 flex items-start gap-1.5 leading-relaxed">
                        <span className="w-1.5 h-1.5 bg-red-500 rounded-full mt-1.5 shrink-0" />{w}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Key Issues */}
            {analysis.key_issues?.length > 0 && (
              <div>
                <h5 className="text-[11px] font-bold text-gray-800 mb-2">Key Legal Issues</h5>
                <ul className="space-y-1.5">
                  {analysis.key_issues.map((issue, i) => (
                    <li key={i} className="text-[11px] text-gray-700 flex items-start gap-2 leading-relaxed">
                      <span className="w-5 h-5 bg-gray-100 rounded-lg flex items-center justify-center text-[9px] font-bold text-gray-500 shrink-0 mt-px">{i+1}</span>
                      {issue}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Recommended Actions */}
            {analysis.recommended_actions?.length > 0 && (
              <div className="bg-gradient-to-br from-amber-50/80 to-orange-50/40 rounded-xl p-4 border border-amber-200/40">
                <h5 className="text-[11px] font-bold text-amber-800 mb-2.5 flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5" /> Recommended Next Steps
                </h5>
                <ol className="space-y-2">
                  {analysis.recommended_actions.map((a, i) => (
                    <li key={i} className="text-[11px] text-gray-700 flex items-start gap-2 leading-relaxed">
                      <span className="w-5 h-5 bg-amber-600 text-white rounded-lg flex items-center justify-center text-[9px] font-bold shrink-0 mt-px shadow-sm">{i+1}</span>
                      {a}
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }

  const sendMessage = useCallback(async (text) => {
    const userMsg = { role: 'user', content: text, timestamp: Date.now() }
    setMessages((prev) => [...prev, userMsg])
    setLoading(true)

    setMessages((prev) => {
      return [...prev, { role: 'assistant', content: '', sources: [], timestamp: Date.now() }]
    })

    try {
      const res = await fetch(API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          session_id: sessionId,
          document_context: documentContext ? documentContext.text : undefined,
          document_summary: documentContext ? documentContext.summary : undefined,
        }),
      })

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() || ''

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          const data = JSON.parse(line.slice(6))

          if (data.type === 'sources') {
            setMessages((prev) => {
              const updated = [...prev]
              const last = updated[updated.length - 1]
              updated[updated.length - 1] = { ...last, sources: data.sources }
              return updated
            })
          } else if (data.type === 'chunk') {
            setMessages((prev) => {
              const updated = [...prev]
              const last = updated[updated.length - 1]
              updated[updated.length - 1] = { ...last, content: last.content + data.content }
              return updated
            })
          }
        }
      }
    } catch {
      setMessages((prev) => {
        const updated = [...prev]
        const last = updated[updated.length - 1]
        updated[updated.length - 1] = {
          ...last,
          content: last.content || 'Sorry, something went wrong. Please try again.',
        }
        return updated
      })
    } finally {
      setLoading(false)
    }
  }, [sessionId, documentContext])

  function handleSend(e) {
    e.preventDefault()
    const text = input.trim()
    if (!text || loading) return
    setInput('')
    // Reset textarea height
    if (inputRef.current) inputRef.current.style.height = 'auto'
    sendMessage(text)
  }

  function clearChat() {
    setMessages([messages[0]])
    setExpandedAnalysis(null)
    if (inputRef.current) inputRef.current.focus()
  }

  // Drag-and-drop file handlers
  function handleDragOver(e) {
    e.preventDefault()
    setDragOver(true)
  }
  function handleDragLeave(e) {
    e.preventDefault()
    setDragOver(false)
  }
  function handleDrop(e) {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files?.[0]
    if (file) {
      handleFileUpload({ target: { files: [file], value: '' }, currentTarget: { value: '' } })
    }
  }

  const showSuggestions = messages.length <= 1 && !loading
  const userMsgCount = messages.filter(m => m.role === 'user').length

  return (
    <div
      className="flex flex-col h-[calc(100vh-57px)] relative"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Drag-over overlay */}
      {dragOver && (
        <div className="absolute inset-0 z-50 bg-amber-50/90 backdrop-blur-sm flex items-center justify-center fade-in">
          <div className="text-center p-8 border-2 border-dashed border-amber-300 rounded-2xl bg-white/60">
            <Upload className="w-10 h-10 text-amber-500 mx-auto mb-3" />
            <p className="text-[15px] font-bold text-amber-800">Drop your case file here</p>
            <p className="text-[12px] text-amber-600 mt-1">PDF, DOCX, or TXT · Max 10MB</p>
          </div>
        </div>
      )}

      {/* Document context banner */}
      {documentContext && (
        <div className="border-b border-amber-200/30 bg-gradient-to-r from-amber-50/80 via-amber-50/40 to-transparent backdrop-blur-sm">
          <div className="px-5 py-2.5 max-w-4xl mx-auto flex items-center gap-3">
            <div className="w-9 h-9 bg-gradient-to-br from-amber-100 to-amber-50 rounded-xl flex items-center justify-center shrink-0 border border-amber-200/40 shadow-sm">
              <FileText className="w-4 h-4 text-amber-700" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[12px] font-bold text-amber-900 truncate tracking-tight">
                {documentContext.fileName}
              </p>
              <p className="text-[10.5px] text-amber-600/70 truncate font-medium leading-snug">
                {documentContext.summary?.slice(0, 120)}{documentContext.summary?.length > 120 ? '…' : ''}
              </p>
            </div>
            {documentContext.analysis && (
              <span className={`shrink-0 inline-flex items-center px-2.5 py-1 rounded-lg text-[10px] font-bold shadow-sm ${
                (riskColors[documentContext.analysis.risk_level] || riskColors.medium).badge
              }`}>
                <Shield className="w-3 h-3 mr-1" />
                {documentContext.analysis.risk_level?.toUpperCase()} RISK
              </span>
            )}
            <button
              onClick={() => setDocumentContext(null)}
              className="p-1.5 rounded-lg hover:bg-amber-100/80 text-amber-400 hover:text-amber-700 shrink-0 transition-all duration-200"
              title="Remove document context"
            >
              <XIcon className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Conversation header */}
      {messages.length > 1 && (
        <div className="px-4 py-2 border-b border-gray-100/50 bg-white/50 backdrop-blur-sm">
          <div className="max-w-4xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-2 text-[11px] text-gray-400 font-medium">
              <MessageSquare className="w-3.5 h-3.5" />
              <span>{userMsgCount} message{userMsgCount !== 1 ? 's' : ''}</span>
              <span className="w-1 h-1 bg-gray-200 rounded-full" />
              <span className="flex items-center gap-1 text-emerald-500">
                <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
                Active
              </span>
            </div>
            <button
              onClick={clearChat}
              className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] text-gray-400 hover:text-red-500 hover:bg-red-50/80 rounded-lg transition-all duration-200 font-medium"
            >
              <RotateCcw className="w-3 h-3" />
              New chat
            </button>
          </div>
        </div>
      )}

      {/* ─── Chat Messages Area ─── */}
      <div ref={scrollAreaRef} className="flex-1 overflow-y-auto chat-scroll-area">
        <div className="max-w-4xl mx-auto px-3 sm:px-4 lg:px-6 py-4 sm:py-6">

          {/* Empty State — Welcome Screen */}
          {showSuggestions && (
            <div className="flex flex-col items-center justify-center min-h-[60vh] relative">
              {/* Floating gradient orbs */}
              <div className="orb orb-amber w-48 h-48 -top-10 -left-20" />
              <div className="orb orb-blue w-40 h-40 top-1/3 -right-16" />
              <div className="orb orb-violet w-36 h-36 bottom-10 left-1/4" />

              {/* Hero icon */}
              <div className="relative mb-6 slide-up">
                <div className="w-20 h-20 bg-gradient-to-br from-amber-100 via-amber-50 to-orange-50 rounded-[22px] flex items-center justify-center border border-amber-200/30 shadow-[0_8px_40px_rgba(217,119,6,0.12)] avatar-ring">
                  <Logo size={42} />
                </div>
                <div className="absolute -bottom-1.5 -right-1.5 w-7 h-7 bg-gradient-to-br from-emerald-400 to-emerald-500 rounded-full border-[3px] border-[#f7f8fb] flex items-center justify-center shadow-lg shadow-emerald-500/20">
                  <Check className="w-3.5 h-3.5 text-white" strokeWidth={3} />
                </div>
              </div>

              <h2 className="text-xl sm:text-[26px] font-extrabold text-shimmer tracking-[-0.03em] mb-2 slide-up" style={{ animationDelay: '50ms' }}>
                How can I help you today?
              </h2>
              <p className="text-[14px] text-gray-400 max-w-lg text-center leading-relaxed mb-12 slide-up" style={{ animationDelay: '100ms' }}>
                Ask about Indian law, analyze case documents, and understand your legal rights — powered by AI.
              </p>

              {/* Suggestion Grid */}
              <div className="w-full max-w-2xl grid grid-cols-1 sm:grid-cols-2 gap-3">
                {SUGGESTIONS.map(({ icon: Icon, label, q, category, gradient }, idx) => (
                  <button
                    key={q}
                    onClick={() => sendMessage(q)}
                    onMouseMove={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect()
                      e.currentTarget.style.setProperty('--mouse-x', `${((e.clientX - rect.left) / rect.width) * 100}%`)
                      e.currentTarget.style.setProperty('--mouse-y', `${((e.clientY - rect.top) / rect.height) * 100}%`)
                    }}
                    className="suggestion-card group flex items-center gap-3.5 px-4 py-4 bg-white/80 backdrop-blur-sm border border-gray-200/50 rounded-2xl text-left slide-up"
                    style={{ animationDelay: `${150 + idx * 70}ms` }}
                  >
                    <div className={`w-11 h-11 bg-gradient-to-br ${gradient} rounded-xl flex items-center justify-center shrink-0 group-hover:scale-110 group-hover:rotate-3 transition-all duration-300`}>
                      <Icon className="w-5 h-5 text-gray-500 group-hover:text-amber-600 transition-colors duration-200" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13.5px] font-semibold text-gray-700 group-hover:text-gray-900 transition-colors">{label}</p>
                      <p className="text-[11px] text-gray-400 font-medium mt-0.5">{category} Law</p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-gray-200 group-hover:text-amber-500 group-hover:translate-x-1 transition-all duration-300 shrink-0" />
                  </button>
                ))}
              </div>

              {/* Capabilities */}
              <div className="flex flex-wrap items-center justify-center gap-2.5 mt-12">
                {[
                  { icon: Sparkles, text: 'Llama 3.3 70B', color: 'text-amber-500' },
                  { icon: BookOpen, text: '25+ Legal Acts', color: 'text-blue-500' },
                  { icon: FileText, text: 'Document Analysis', color: 'text-emerald-500' },
                  { icon: Shield, text: 'Risk Assessment', color: 'text-violet-500' },
                  { icon: Lock, text: 'Private & Secure', color: 'text-gray-500' },
                ].map(({ icon: Icon, text, color }, idx) => (
                  <span
                    key={text}
                    className="chip-float inline-flex items-center gap-1.5 px-3.5 py-2 text-[11px] font-semibold text-gray-500 bg-white/90 backdrop-blur-sm rounded-full border border-gray-100/80 shadow-[0_2px_8px_rgba(0,0,0,0.03)] hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 cursor-default"
                    style={{ animationDelay: `${500 + idx * 80}ms` }}
                  >
                    <Icon className={`w-3.5 h-3.5 ${color}`} />
                    {text}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Messages */}
          {!showSuggestions && (
            <div className="space-y-6">
              {messages.map((msg, i) => (
                <div key={i} className={
                  i === 0 ? 'fade-in' :
                  msg.role === 'user' ? 'chat-msg-user' :
                  msg.role === 'assistant' ? 'chat-msg-bot' :
                  'chat-msg-enter'
                }>
                  {msg.role === 'system-card' ? (
                    msg.cardType === 'analysis' ? (
                      <AnalysisCard msg={msg} />
                    ) : msg.cardType === 'uploading' ? (
                      <div className="max-w-2xl mx-auto">
                        <div className="flex items-center gap-3.5 px-5 py-4 rounded-xl bg-gradient-to-r from-amber-50/80 to-orange-50/40 border border-amber-200/40 shadow-sm">
                          <div className="w-10 h-10 bg-gradient-to-br from-amber-100 to-amber-50 rounded-xl flex items-center justify-center shrink-0">
                            <Loader2 className="w-5 h-5 text-amber-600 animate-spin" />
                          </div>
                          <div>
                            <p className="text-[13px] font-semibold text-amber-800">{msg.content}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <div className="h-1 w-24 bg-amber-200/60 rounded-full overflow-hidden">
                                <div className="h-full bg-amber-500 rounded-full shimmer-bar" />
                              </div>
                              <p className="text-[10.5px] text-amber-500 font-medium">Extracting & analyzing...</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : msg.cardType === 'error' ? (
                      <div className="max-w-2xl mx-auto">
                        <div className="flex items-center gap-3.5 px-5 py-4 rounded-xl bg-red-50/60 border border-red-200/40 shadow-sm">
                          <div className="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center shrink-0">
                            <AlertTriangle className="w-5 h-5 text-red-500" />
                          </div>
                          <p className="text-[13px] text-red-700 font-medium">{msg.content}</p>
                        </div>
                      </div>
                    ) : null
                  ) : (
                    <MessageBubble message={msg} isLatest={i === messages.length - 1} />
                  )}
                </div>
              ))}

              {/* Typing indicator */}
              {loading && messages[messages.length - 1]?.content === '' && (
                <div className="flex gap-3 chat-msg-bot">
                  <div className="shrink-0 w-8 h-8 rounded-xl bg-gradient-to-br from-amber-100 to-amber-50 flex items-center justify-center border border-amber-200/30 shadow-[0_1px_3px_rgba(0,0,0,0.04)] mt-0.5 avatar-ring">
                    <Logo size={18} />
                  </div>
                  <div className="px-5 py-4 bg-white border border-gray-200/50 rounded-2xl rounded-tl-md shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
                    <div className="flex items-center gap-3">
                      <div className="flex gap-1.5">
                        <span className="w-2 h-2 bg-amber-400 rounded-full typing-dot" style={{ animationDelay: '0ms' }} />
                        <span className="w-2 h-2 bg-amber-400 rounded-full typing-dot" style={{ animationDelay: '160ms' }} />
                        <span className="w-2 h-2 bg-amber-400 rounded-full typing-dot" style={{ animationDelay: '320ms' }} />
                      </div>
                      <span className="text-[12px] font-medium text-gray-400 tracking-wide">Researching legal sources…</span>
                    </div>
                  </div>
                </div>
              )}

              <div ref={bottomRef} className="h-1" />
            </div>
          )}
        </div>
      </div>

      {/* Scroll to bottom FAB */}
      {showScrollBtn && !showSuggestions && (
        <button
          onClick={scrollToBottom}
          className="absolute bottom-24 right-3 sm:right-6 w-10 h-10 bg-white/90 backdrop-blur-sm border border-gray-200/80 rounded-full flex items-center justify-center shadow-lg shadow-black/5 hover:shadow-xl hover:bg-white hover:scale-110 transition-all duration-300 z-20 scroll-fab"
        >
          <ArrowDown className="w-4 h-4 text-gray-500" />
        </button>
      )}

      {/* ─── Input Dock ─── */}
      <div className="border-t border-gray-200/20 bg-gradient-to-t from-white via-white/95 to-white/80 backdrop-blur-2xl px-3 sm:px-4 py-3 sm:py-4 relative">
        <form onSubmit={handleSend} className="max-w-4xl mx-auto">
          <div className={`input-dock-glow flex gap-2 items-end rounded-2xl border px-3 sm:px-4 py-3 transition-all duration-300 ${
            dragOver
              ? 'border-amber-300 bg-amber-50/30 ring-2 ring-amber-400/20'
              : 'border-gray-200/60 bg-white/90 backdrop-blur-sm shadow-[0_2px_12px_rgba(0,0,0,0.04)] focus-within:shadow-[0_0_0_3px_rgba(217,119,6,0.08),0_8px_24px_rgba(0,0,0,0.06)] focus-within:border-amber-400/60'
          }`}>
            {/* File upload */}
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,.doc,.txt"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={loading || uploading}
              className="p-2 rounded-xl hover:bg-amber-50 text-gray-400 hover:text-amber-600 disabled:opacity-30 disabled:cursor-not-allowed transition-all duration-200 shrink-0 self-center"
              title="Upload case file (PDF, DOCX, TXT)"
            >
              <Paperclip className="w-[18px] h-[18px]" />
            </button>
            <div className="w-px h-5 bg-gray-200/80 shrink-0 self-center" />
            <div className="flex-1 min-w-0">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => {
                  setInput(e.target.value)
                  e.target.style.height = 'auto'
                  e.target.style.height = Math.min(e.target.scrollHeight, 140) + 'px'
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    handleSend(e)
                  }
                }}
                placeholder={documentContext ? `Ask about ${documentContext.fileName}…` : 'Ask any legal question…'}
                className="w-full px-2 py-2 bg-transparent text-[14px] focus:outline-none placeholder-gray-400/70 resize-none leading-relaxed text-gray-800"
                disabled={loading || uploading}
                rows={1}
                style={{ maxHeight: '140px' }}
              />
            </div>
            <button
              type="submit"
              disabled={loading || uploading || !input.trim()}
              className={`group relative p-3 rounded-xl shrink-0 active:scale-[0.90] transition-all duration-250 self-end overflow-hidden ${
                input.trim() && !loading && !uploading
                  ? 'bg-gradient-to-br from-amber-600 via-amber-500 to-orange-500 text-white shadow-lg shadow-amber-600/25 hover:shadow-xl hover:shadow-amber-500/35 hover:scale-[1.08]'
                  : 'bg-gray-100 text-gray-300 cursor-not-allowed'
              }`}
            >
              {/* Shine effect on active button */}
              {input.trim() && !loading && !uploading && (
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/25 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700 ease-out" />
              )}
              {loading || uploading ? (
                <Loader2 className="w-[18px] h-[18px] animate-spin relative z-10" />
              ) : (
                <Send className="w-[18px] h-[18px] relative z-10 group-hover:rotate-[-12deg] transition-transform duration-300" />
              )}
            </button>
          </div>
          <div className="flex items-center justify-center gap-1.5 mt-2 sm:mt-2.5 select-none">
            <span className="text-[9px] sm:text-[10px] text-gray-400/50 font-medium">
              ⏎ Send · ⇧⏎ New line · Drag & drop files
            </span>
          </div>
        </form>
      </div>
    </div>
  )
}
