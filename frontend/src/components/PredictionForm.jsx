import { useState } from 'react'
import { TrendingUp, Scale, FileText, Users, Loader2, Building2, Sparkles } from 'lucide-react'

const CASE_TYPES = [
  { value: 'Criminal', emoji: '⚖️' },
  { value: 'Civil', emoji: '📋' },
  { value: 'Family', emoji: '👨‍👩‍👧' },
  { value: 'Property', emoji: '🏠' },
  { value: 'Consumer', emoji: '🛒' },
  { value: 'Corporate', emoji: '🏢' },
]
const COURT_LEVELS = ['District Court', 'High Court', 'Supreme Court', 'Sessions Court', 'Family Court']
const OPPOSING_PARTIES = ['Individual', 'Company', 'Government', 'Organization']

export default function PredictionForm({ onSubmit, loading }) {
  const [form, setForm] = useState({
    case_type: 'Criminal',
    description: '',
    court_level: 'District Court',
    opposing_party: 'Individual',
  })

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  function handleSubmit(e) {
    e.preventDefault()
    if (!form.description.trim()) return
    onSubmit(form)
  }

  const charCount = form.description.length

  return (
    <form onSubmit={handleSubmit} className="card overflow-hidden hover:shadow-lg transition-shadow duration-300">
      <div className="h-1 bg-gradient-to-r from-amber-500 via-amber-400 to-orange-400" />
      <div className="p-4 sm:p-6 space-y-4 sm:space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-amber-100 to-amber-50 rounded-xl flex items-center justify-center shadow-sm">
            <Scale className="w-4.5 h-4.5 text-amber-600" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-gray-800">Case Details</h3>
            <p className="text-[10px] text-gray-400">Fill in the details for ML prediction</p>
          </div>
        </div>

        {/* Case type chip selector */}
        <div>
          <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Case Type</label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {CASE_TYPES.map((t) => (
              <button
                key={t.value}
                type="button"
                onClick={() => setForm({ ...form, case_type: t.value })}
                className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all duration-200 border ${
                  form.case_type === t.value
                    ? 'bg-gradient-to-br from-amber-50 to-amber-50/50 border-amber-300 text-amber-800 shadow-[0_2px_8px_rgba(245,158,11,0.12)]'
                    : 'bg-white border-gray-100 text-gray-500 hover:border-gray-200 hover:bg-gray-50 hover:-translate-y-0.5'
                }`}
              >
                <span className="text-sm">{t.emoji}</span> {t.value}
              </button>
            ))}
          </div>
        </div>

        {/* Description */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider">Case Description</label>
            <span className={`text-[10px] font-medium ${charCount > 50 ? 'text-emerald-500' : 'text-gray-300'}`}>
              {charCount > 0 && `${charCount} chars`}
            </span>
          </div>
          <textarea
            name="description"
            value={form.description}
            onChange={handleChange}
            rows={5}
            placeholder="Describe the case facts, dispute, and relevant circumstances in detail..."
            className="input-field resize-none"
          />
          {charCount > 0 && charCount < 30 && (
            <p className="text-[10px] text-amber-500 mt-1 font-medium flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> Add more detail for better accuracy
            </p>
          )}
        </div>

        {/* Court level & Opposing party */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
          <div>
            <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5 flex items-center gap-1">
              <Building2 className="w-3 h-3" /> Court Level
            </label>
            <select
              name="court_level"
              value={form.court_level}
              onChange={handleChange}
              className="input-field"
            >
              {COURT_LEVELS.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5 flex items-center gap-1">
              <Users className="w-3 h-3" /> Opposing Party
            </label>
            <select
              name="opposing_party"
              value={form.opposing_party}
              onChange={handleChange}
              className="input-field"
            >
              {OPPOSING_PARTIES.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading || !form.description.trim()}
          className="w-full flex items-center justify-center gap-2.5 py-3.5 bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-700 hover:to-amber-600 text-white font-bold rounded-xl transition-all shadow-lg shadow-amber-600/20 hover:shadow-xl hover:shadow-amber-500/25 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.97] text-sm"
        >
          {loading ? (
            <><Loader2 className="w-4 h-4 animate-spin" /> Predicting...</>
          ) : (
            <><TrendingUp className="w-4 h-4" /> Predict Outcome</>
          )}
        </button>
      </div>
    </form>
  )
}
