import { useState, useEffect } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  ResponsiveContainer, Legend,
} from 'recharts'
import {
  Brain, Database, BarChart3, AlertTriangle, Layers,
  FlaskConical, FileText, CheckCircle, XCircle, Loader2,
  ChevronDown, ChevronUp, BookOpen, Scale, Award,
} from 'lucide-react'

const TABS = [
  { id: 'overview',   label: 'Overview',          icon: Brain },
  { id: 'model',      label: 'Model Comparison',  icon: BarChart3 },
  { id: 'confusion',  label: 'Confusion Matrix',  icon: Layers },
  { id: 'rag',        label: 'RAG Evaluation',    icon: Database },
  { id: 'errors',     label: 'Error Analysis',    icon: AlertTriangle },
  { id: 'ablation',   label: 'Ablation Study',    icon: FlaskConical },
  { id: 'dataset',    label: 'Dataset Stats',     icon: FileText },
]

const MODEL_COLORS = {
  'XGBoost': '#d97706',
  'Logistic Regression': '#3b82f6',
  'Random Forest': '#10b981',
}

const OUTCOME_COLORS = {
  favourable: 'bg-emerald-100 text-emerald-800',
  settled: 'bg-amber-100 text-amber-800',
  unfavourable: 'bg-red-100 text-red-800',
}

function Spinner() {
  return (
    <div className="flex items-center justify-center h-48">
      <Loader2 className="w-8 h-8 animate-spin text-amber-600" />
    </div>
  )
}

function NotReady() {
  return (
    <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 text-center">
      <AlertTriangle className="w-10 h-10 text-amber-500 mx-auto mb-3" />
      <p className="font-semibold text-amber-800 mb-1">Research results not generated yet</p>
      <p className="text-sm text-amber-700">
        Run <code className="bg-amber-100 px-1 rounded">python backend/research_evaluate.py</code> to generate the data.
      </p>
    </div>
  )
}

// ── Overview Tab ─────────────────────────────────────────────────────────────
function OverviewTab({ data }) {
  if (!data) return <NotReady />
  const { xgboost_metrics: m, dataset_summary: ds, system_components: sc } = data

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Training Cases', value: ds?.cases?.toLocaleString(), color: 'amber' },
          { label: 'Legal Documents', value: ds?.legal_docs, color: 'blue' },
          { label: 'Model Features', value: ds?.n_features, color: 'emerald' },
          { label: 'CV Accuracy', value: m?.cv_accuracy ? `${(m.cv_accuracy * 100).toFixed(1)}%` : '—', color: 'purple' },
        ].map(({ label, value, color }) => (
          <div key={label} className={`bg-${color}-50 border border-${color}-200 rounded-xl p-4 text-center`}>
            <p className={`text-2xl font-bold text-${color}-700`}>{value ?? '—'}</p>
            <p className="text-xs text-gray-500 mt-1">{label}</p>
          </div>
        ))}
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-5">
        <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
          <Scale className="w-4 h-4 text-amber-600" /> System Architecture
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {sc?.map(comp => (
            <div key={comp.name} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
              <CheckCircle className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-medium text-gray-800">{comp.name}</p>
                <p className="text-xs text-gray-500">{comp.type}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-5">
        <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
          <Award className="w-4 h-4 text-amber-600" /> XGBoost Performance Summary
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-2 font-medium text-gray-600">Class</th>
                <th className="text-center py-2 font-medium text-gray-600">Precision</th>
                <th className="text-center py-2 font-medium text-gray-600">Recall</th>
                <th className="text-center py-2 font-medium text-gray-600">F1-Score</th>
              </tr>
            </thead>
            <tbody>
              {m?.per_class && Object.entries(m.per_class).map(([cls, v]) => (
                <tr key={cls} className="border-b border-gray-100">
                  <td className="py-2">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${OUTCOME_COLORS[cls] || 'bg-gray-100 text-gray-700'}`}>
                      {cls}
                    </span>
                  </td>
                  <td className="text-center py-2">{(v.precision * 100).toFixed(1)}%</td>
                  <td className="text-center py-2">{(v.recall * 100).toFixed(1)}%</td>
                  <td className="text-center py-2 font-semibold">{(v.f1 * 100).toFixed(1)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {data.generated_at && (
          <p className="text-xs text-gray-400 mt-3">Generated: {new Date(data.generated_at).toLocaleString()}</p>
        )}
      </div>
    </div>
  )
}

// ── Model Comparison Tab ──────────────────────────────────────────────────────
function ModelComparisonTab({ data }) {
  if (!data) return <NotReady />
  const models = data.models || []
  if (!models.length) return <NotReady />

  const chartData = [
    { metric: 'CV Accuracy', ...Object.fromEntries(models.map(m => [m.model_name, +(m.cv_mean * 100).toFixed(2)])) },
    { metric: 'Test Accuracy', ...Object.fromEntries(models.map(m => [m.model_name, +(m.test_accuracy * 100).toFixed(2)])) },
    { metric: 'Macro F1', ...Object.fromEntries(models.map(m => [m.model_name, +(m.macro_avg.f1 * 100).toFixed(2)])) },
    { metric: 'Macro Precision', ...Object.fromEntries(models.map(m => [m.model_name, +(m.macro_avg.precision * 100).toFixed(2)])) },
    { metric: 'Macro Recall', ...Object.fromEntries(models.map(m => [m.model_name, +(m.macro_avg.recall * 100).toFixed(2)])) },
  ]

  const classes = models[0]?.outcome_classes || ['favourable', 'settled', 'unfavourable']

  return (
    <div className="space-y-6">
      <div className="bg-white border border-gray-200 rounded-xl p-5">
        <h3 className="font-semibold text-gray-800 mb-4">Accuracy & F1 Comparison (%)</h3>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={chartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="metric" tick={{ fontSize: 11 }} />
            <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} unit="%" />
            <Tooltip formatter={(v) => `${v}%`} />
            <Legend />
            {models.map(m => (
              <Bar key={m.model_name} dataKey={m.model_name}
                fill={MODEL_COLORS[m.model_name] || '#6b7280'} radius={[3, 3, 0, 0]} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-5">
        <h3 className="font-semibold text-gray-800 mb-4">Per-Class Metrics — All Models</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="text-left px-3 py-2">Model</th>
                <th className="text-center px-2 py-2">CV Mean ± Std</th>
                <th className="text-center px-2 py-2">Test Acc</th>
                {classes.map(c => (
                  <th key={c} className="text-center px-2 py-2" colSpan={3}>
                    <span className={`px-1.5 py-0.5 rounded text-xs ${OUTCOME_COLORS[c] || 'bg-gray-100'}`}>{c}</span>
                  </th>
                ))}
              </tr>
              <tr className="border-b border-gray-100 text-xs text-gray-400">
                <th className="px-3 py-1"></th><th></th><th></th>
                {classes.map(c => (
                  ['P','R','F1'].map(h => <th key={c+h} className="text-center px-2 py-1">{h}</th>)
                ))}
              </tr>
            </thead>
            <tbody>
              {models.map(m => (
                <tr key={m.model_name} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="px-3 py-2 font-medium" style={{ color: MODEL_COLORS[m.model_name] }}>
                    {m.model_name}
                  </td>
                  <td className="text-center px-2 py-2 text-xs">
                    {(m.cv_mean * 100).toFixed(1)}% ± {(m.cv_std * 100).toFixed(1)}%
                  </td>
                  <td className="text-center px-2 py-2 font-semibold">
                    {(m.test_accuracy * 100).toFixed(1)}%
                  </td>
                  {classes.map(c => (
                    ['precision','recall','f1'].map(k => (
                      <td key={c+k} className="text-center px-2 py-2 text-xs">
                        {m.per_class[c] ? (m.per_class[c][k] * 100).toFixed(1) + '%' : '—'}
                      </td>
                    ))
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-5">
        <h3 className="font-semibold text-gray-800 mb-3">Model Hyperparameters</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {models.map(m => (
            <div key={m.model_name} className="p-3 rounded-lg bg-gray-50 border border-gray-200">
              <p className="font-medium text-sm mb-2" style={{ color: MODEL_COLORS[m.model_name] }}>{m.model_name}</p>
              {Object.entries(m.hyperparameters || {}).map(([k, v]) => (
                <div key={k} className="flex justify-between text-xs text-gray-600 py-0.5">
                  <span>{k}</span><span className="font-mono">{String(v)}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ── Confusion Matrix Tab ──────────────────────────────────────────────────────
function ConfusionMatrixTab({ data }) {
  if (!data) return <NotReady />
  const { confusion_matrix: cm, outcome_classes: classes, errors, per_class } = data
  if (!cm || !classes) return <NotReady />

  const maxVal = Math.max(...cm.flat())

  function cellColor(val, row, col) {
    if (row === col) {
      const intensity = Math.round((val / maxVal) * 100)
      return `rgba(16, 185, 129, ${0.15 + intensity * 0.007})`
    }
    if (val === 0) return '#f9fafb'
    const intensity = Math.round((val / maxVal) * 100)
    return `rgba(239, 68, 68, ${0.1 + intensity * 0.008})`
  }

  return (
    <div className="space-y-6">
      <div className="bg-white border border-gray-200 rounded-xl p-5">
        <h3 className="font-semibold text-gray-800 mb-4">Confusion Matrix — XGBoost (Test Set)</h3>
        <div className="overflow-x-auto">
          <div className="inline-block min-w-full">
            <div className="mb-2 text-xs text-gray-400 text-center pl-24">Predicted →</div>
            <div className="flex">
              <div className="w-24 shrink-0" />
              {classes.map(c => (
                <div key={c} className="flex-1 text-center text-xs font-medium text-gray-600 pb-2 min-w-[100px]">
                  <span className={`px-2 py-0.5 rounded-full ${OUTCOME_COLORS[c] || 'bg-gray-100'}`}>{c}</span>
                </div>
              ))}
            </div>
            {cm.map((row, ri) => (
              <div key={ri} className="flex items-center">
                <div className="w-24 shrink-0 flex flex-col items-end pr-3">
                  {ri === 0 && <span className="text-xs text-gray-400 mb-1">Actual ↓</span>}
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${OUTCOME_COLORS[classes[ri]] || 'bg-gray-100'}`}>
                    {classes[ri]}
                  </span>
                </div>
                {row.map((val, ci) => (
                  <div key={ci} className="flex-1 min-w-[100px] h-20 flex items-center justify-center m-1 rounded-lg border-2 transition-all"
                    style={{
                      background: cellColor(val, ri, ci),
                      borderColor: ri === ci ? '#10b981' : val > 0 ? '#fca5a5' : '#e5e7eb',
                    }}
                  >
                    <span className="text-2xl font-bold text-gray-800">{val}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
        <div className="mt-4 flex gap-4 text-xs text-gray-500">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-emerald-200 inline-block border-2 border-emerald-400" /> Correct prediction
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-red-200 inline-block" /> Misclassification
          </span>
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-5">
        <h3 className="font-semibold text-gray-800 mb-3">Per-Class Performance</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {classes.map(cls => {
            const v = per_class?.[cls]
            return (
              <div key={cls} className="p-4 rounded-lg bg-gray-50 border border-gray-200">
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${OUTCOME_COLORS[cls] || 'bg-gray-100'}`}>{cls}</span>
                <div className="mt-3 space-y-2">
                  {[['Precision', v?.precision], ['Recall', v?.recall], ['F1-Score', v?.f1]].map(([lbl, val]) => (
                    <div key={lbl}>
                      <div className="flex justify-between text-xs text-gray-600 mb-1">
                        <span>{lbl}</span><span className="font-semibold">{val ? (val * 100).toFixed(1) + '%' : '—'}</span>
                      </div>
                      <div className="h-1.5 bg-gray-200 rounded-full">
                        <div className="h-1.5 bg-amber-500 rounded-full" style={{ width: `${(val || 0) * 100}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {errors?.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
          <p className="text-sm font-medium text-amber-800">
            Total misclassified cases: <strong>{errors.length}</strong> out of {
              cm.flat().reduce((a, b) => a + b, 0)
            } test samples
            ({((errors.length / cm.flat().reduce((a, b) => a + b, 0)) * 100).toFixed(1)}% error rate)
          </p>
          <p className="text-xs text-amber-600 mt-1">See Error Analysis tab for details on each misclassified case.</p>
        </div>
      )}
    </div>
  )
}

// ── RAG Evaluation Tab ────────────────────────────────────────────────────────
function RAGEvaluationTab({ data }) {
  if (!data) return <NotReady />
  const { evaluations: evals, summary } = data
  if (!evals?.length) return <NotReady />

  const [expanded, setExpanded] = useState(null)

  const QUALITY_BADGE = {
    'RAG Superior': 'bg-emerald-100 text-emerald-800',
    'Comparable': 'bg-amber-100 text-amber-800',
    'LLM Sufficient': 'bg-gray-100 text-gray-700',
  }

  const chartData = evals.map(e => ({
    id: e.id,
    domain: e.domain,
    score: e.retrieval_relevance_score,
  }))

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-4">
        {Object.entries(summary?.quality_label_distribution || {}).map(([lbl, count]) => (
          <div key={lbl} className={`p-4 rounded-xl border text-center ${QUALITY_BADGE[lbl] || 'bg-gray-50 border-gray-200'}`}>
            <p className="text-2xl font-bold">{count}</p>
            <p className="text-xs mt-1">{lbl}</p>
          </div>
        ))}
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-5">
        <h3 className="font-semibold text-gray-800 mb-3">
          Retrieval Relevance Score by Query
          <span className="ml-2 text-xs font-normal text-gray-400">(avg: {(summary?.avg_retrieval_relevance * 100)?.toFixed(0)}%)</span>
        </h3>
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="id" tick={{ fontSize: 11 }} />
            <YAxis domain={[0, 1]} tick={{ fontSize: 11 }} />
            <Tooltip formatter={v => `${(v * 100).toFixed(0)}%`} />
            <Bar dataKey="score" fill="#d97706" radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="space-y-3">
        {evals.map((e, i) => (
          <div key={e.id} className="bg-white border border-gray-200 rounded-xl overflow-hidden">
            <button
              className="w-full flex items-center justify-between p-4 hover:bg-gray-50 transition-colors"
              onClick={() => setExpanded(expanded === i ? null : i)}
            >
              <div className="flex items-center gap-3 text-left">
                <span className="text-xs font-mono text-gray-400 w-8">{e.id}</span>
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${QUALITY_BADGE[e.quality_label]}`}>
                  {e.quality_label}
                </span>
                <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">{e.domain}</span>
                <span className="text-sm text-gray-700 truncate max-w-xs">{e.query}</span>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="text-xs text-gray-500">Relevance: {(e.retrieval_relevance_score * 100).toFixed(0)}%</span>
                {expanded === i ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </div>
            </button>
            {expanded === i && (
              <div className="border-t border-gray-100 p-4">
                <p className="text-sm font-medium text-gray-700 mb-3">{e.query}</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">LLM Only</p>
                    <div className="bg-gray-50 rounded-lg p-3 text-xs text-gray-700 leading-relaxed">
                      {e.llm_only_answer || e.llm_only_preview}
                    </div>
                    <p className="text-xs text-gray-400 mt-1">{e.llm_response_length} chars</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-emerald-600 uppercase tracking-wide mb-2">RAG + LLM</p>
                    <div className="bg-emerald-50 rounded-lg p-3 text-xs text-gray-700 leading-relaxed">
                      {e.rag_answer || e.rag_preview}
                    </div>
                    <p className="text-xs text-gray-400 mt-1">{e.rag_response_length} chars</p>
                    {e.retrieved_docs?.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {e.retrieved_docs.map((d, di) => (
                          <span key={di} className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full border border-blue-200">
                            {d.act} §{d.section}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

// ── Error Analysis Tab ────────────────────────────────────────────────────────
function ErrorAnalysisTab({ data }) {
  if (!data) return <NotReady />
  const { errors } = data
  if (!errors?.length) return <NotReady />

  return (
    <div className="space-y-5">
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
        <p className="text-sm text-amber-800">
          <strong>{errors.length} misclassified cases</strong> from the 280-case test set (20% hold-out).
          All misclassifications are in the <strong>Settled</strong> class — the model confuses ambiguous
          settlement cases with Favourable or Unfavourable outcomes due to overlapping feature patterns.
        </p>
      </div>

      {errors.map((e, i) => {
        const maxImp = Math.max(...(e.top_shap_factors || []).map(f => Math.abs(f.importance)))
        return (
          <div key={i} className="bg-white border border-gray-200 rounded-xl p-5">
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-mono text-gray-400">Case #{e.case_idx}</span>
                <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded-full text-xs">{e.case_type}</span>
                <span className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full text-xs">{e.court_level}</span>
                <span className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full text-xs">{e.opposing_party}</span>
              </div>
              <div className="flex items-center gap-2 shrink-0 ml-2">
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${OUTCOME_COLORS[e.actual]}`}>
                  Actual: {e.actual}
                </span>
                <span className="text-gray-400">→</span>
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${OUTCOME_COLORS[e.predicted]} ring-2 ring-red-300`}>
                  Predicted: {e.predicted}
                </span>
              </div>
            </div>

            <p className="text-sm text-gray-600 italic mb-4 leading-relaxed">
              "{e.description_preview}{e.description_preview?.length >= 200 ? '...' : ''}"
            </p>

            {e.top_shap_factors?.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Top SHAP Factors</p>
                <div className="space-y-2">
                  {e.top_shap_factors.map((f, fi) => {
                    const pct = maxImp > 0 ? Math.abs(f.importance) / maxImp * 100 : 0
                    const positive = f.importance > 0
                    return (
                      <div key={fi} className="flex items-center gap-2">
                        <span className="text-xs text-gray-600 w-40 shrink-0">{f.feature}</span>
                        <div className="flex-1 h-4 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className={`h-4 rounded-full ${positive ? 'bg-emerald-400' : 'bg-red-400'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className={`text-xs font-mono w-14 text-right ${positive ? 'text-emerald-700' : 'text-red-700'}`}>
                          {f.importance > 0 ? '+' : ''}{f.importance.toFixed(3)}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

// ── Ablation Study Tab ────────────────────────────────────────────────────────
function AblationTab({ data }) {
  if (!data) return <NotReady />
  const { configurations, results, summary } = data
  if (!results?.length) return <NotReady />

  const configs = Object.keys(configurations || {})
  const cases = [...new Set(results.map(r => r.case_id))]

  const CONFIG_STYLE = {
    full:     { label: 'Full System', color: 'emerald', badge: 'bg-emerald-100 text-emerald-800' },
    no_rag:   { label: 'No RAG',      color: 'amber',   badge: 'bg-amber-100 text-amber-800' },
    rag_only: { label: 'RAG Only',    color: 'blue',    badge: 'bg-blue-100 text-blue-800' },
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {configs.map(cfg => {
          const style = CONFIG_STYLE[cfg] || { label: cfg, badge: 'bg-gray-100 text-gray-700' }
          return (
            <div key={cfg} className="bg-white border border-gray-200 rounded-xl p-4">
              <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${style.badge}`}>{style.label}</span>
              <p className="text-xs text-gray-600 mt-2">{configurations[cfg]}</p>
            </div>
          )
        })}
      </div>

      {cases.map(caseId => {
        const caseResults = results.filter(r => r.case_id === caseId)
        const first = caseResults[0]
        return (
          <div key={caseId} className="bg-white border border-gray-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3 bg-gray-50 border-b border-gray-200">
              <p className="text-sm font-medium text-gray-800">
                Case: <span className="text-amber-600 capitalize">{caseId?.replace('_', ' ')}</span>
              </p>
              <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{first?.case_description}</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-gray-100">
              {caseResults.map(r => {
                const style = CONFIG_STYLE[r.config] || {}
                return (
                  <div key={r.config} className="p-4">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${style.badge}`}>{style.label}</span>
                    {r.ml_prediction && (
                      <div className="mt-2 flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded-full text-xs ${OUTCOME_COLORS[r.ml_prediction]}`}>
                          {r.ml_prediction}
                        </span>
                        {r.ml_confidence && (
                          <span className="text-xs text-gray-500">{(r.ml_confidence * 100).toFixed(0)}%</span>
                        )}
                      </div>
                    )}
                    {r.rag_docs_retrieved !== null && r.rag_docs_retrieved !== undefined && (
                      <p className="text-xs text-gray-400 mt-1">
                        {r.rag_docs_retrieved > 0 ? `${r.rag_docs_retrieved} docs retrieved` : 'No retrieval'}
                      </p>
                    )}
                    <p className="text-xs text-gray-600 mt-2 leading-relaxed">{r.llm_response_preview}</p>
                    <span className="mt-2 inline-block text-xs text-gray-400 italic">{r.qualitative_label}</span>
                  </div>
                )
              })}
            </div>
          </div>
        )
      })}

      {summary && (
        <div className="bg-white border border-gray-200 rounded-xl p-5">
          <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-amber-600" /> Ablation Summary
          </h3>
          <div className="space-y-3">
            {Object.entries(summary).filter(([k]) => k !== 'note').map(([k, v]) => (
              <div key={k} className="flex gap-3">
                <span className={`shrink-0 px-2 py-0.5 rounded-full text-xs font-medium h-fit ${
                  k === 'full_system_advantage' ? 'bg-emerald-100 text-emerald-700' :
                  k === 'no_rag_gap' ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700'
                }`}>
                  {k.replace(/_/g, ' ')}
                </span>
                <p className="text-sm text-gray-600">{v}</p>
              </div>
            ))}
            {summary.note && <p className="text-sm text-amber-600 italic">{summary.note}</p>}
          </div>
        </div>
      )}
    </div>
  )
}

// ── Dataset Stats Tab ─────────────────────────────────────────────────────────
function DatasetStatsTab({ data }) {
  if (!data) return <NotReady />
  const { cases, legal_docs, lawyers } = data

  const DIST_COLOR = ['bg-amber-400', 'bg-blue-400', 'bg-emerald-400', 'bg-purple-400', 'bg-pink-400', 'bg-gray-400']

  function DistBar({ dist }) {
    if (!dist) return null
    const total = Object.values(dist).reduce((a, b) => a + b, 0)
    const entries = Object.entries(dist).sort((a, b) => b[1] - a[1])
    return (
      <div className="space-y-1.5">
        {entries.map(([k, v], i) => (
          <div key={k} className="flex items-center gap-2">
            <span className="text-xs text-gray-600 w-28 shrink-0 truncate capitalize">{k}</span>
            <div className="flex-1 h-4 bg-gray-100 rounded-full overflow-hidden">
              <div className={`h-4 ${DIST_COLOR[i % DIST_COLOR.length]} rounded-full`}
                style={{ width: `${(v / total) * 100}%` }} />
            </div>
            <span className="text-xs text-gray-500 w-8 text-right">{v}</span>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Cases Dataset */}
      {cases && (
        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 bg-amber-50 border-b border-amber-200 flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-amber-900">{cases.name}</h3>
              <p className="text-xs text-amber-600 mt-0.5">{cases.source}</p>
            </div>
            <div className="flex gap-3">
              <span className="px-3 py-1 bg-amber-200 text-amber-800 rounded-full text-sm font-bold">{cases.count?.toLocaleString()} records</span>
              <span className="px-3 py-1 bg-white text-gray-600 rounded-full text-sm border">{cases.n_features} features</span>
            </div>
          </div>
          <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Fields</p>
              <div className="space-y-2">
                {cases.fields?.map(f => (
                  <div key={f.name} className="flex gap-2 text-xs">
                    <span className="font-mono text-amber-700 w-32 shrink-0">{f.name}</span>
                    <span className="text-gray-400">{f.type}</span>
                    <span className="text-gray-600">— {f.description}</span>
                  </div>
                ))}
              </div>
              <div className="mt-4">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Train/Test Split</p>
                <div className="flex gap-2">
                  <span className="px-2 py-1 bg-emerald-50 text-emerald-700 rounded text-xs">Train: {cases.split?.train}</span>
                  <span className="px-2 py-1 bg-blue-50 text-blue-700 rounded text-xs">Test: {cases.split?.test}</span>
                </div>
              </div>
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Class Distribution</p>
              <DistBar dist={cases.class_distribution} />
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mt-4 mb-3">Case Types</p>
              <DistBar dist={cases.case_type_distribution} />
            </div>
          </div>
        </div>
      )}

      {/* Legal Docs Dataset */}
      {legal_docs && (
        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 bg-blue-50 border-b border-blue-200 flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-blue-900">{legal_docs.name}</h3>
              <p className="text-xs text-blue-600 mt-0.5">{legal_docs.source}</p>
            </div>
            <span className="px-3 py-1 bg-blue-200 text-blue-800 rounded-full text-sm font-bold">{legal_docs.count} documents</span>
          </div>
          <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">RAG Configuration</p>
              <div className="space-y-1 text-xs">
                <div className="flex gap-2"><span className="text-gray-400 w-28">Embedding model</span><span className="font-mono text-gray-700">{legal_docs.embedding_model}</span></div>
                <div className="flex gap-2"><span className="text-gray-400 w-28">Vector store</span><span className="font-mono text-gray-700">{legal_docs.vector_store}</span></div>
                <div className="flex gap-2"><span className="text-gray-400 w-28">Retrieval</span><span className="font-mono text-gray-700">{legal_docs.retrieval}</span></div>
              </div>
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Category Distribution</p>
              <DistBar dist={legal_docs.category_distribution} />
            </div>
          </div>
          {legal_docs.sample?.length > 0 && (
            <div className="px-5 pb-5">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Sample Documents</p>
              <div className="space-y-2">
                {legal_docs.sample.map(doc => (
                  <div key={doc.id} className="p-3 bg-gray-50 rounded-lg text-xs">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-semibold text-gray-800">{doc.title}</span>
                      <span className="text-gray-400">{doc.act} §{doc.section}</span>
                    </div>
                    <p className="text-gray-500 leading-relaxed">{doc.content_preview}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Lawyers Dataset */}
      {lawyers && (
        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 bg-emerald-50 border-b border-emerald-200 flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-emerald-900">{lawyers.name}</h3>
              <p className="text-xs text-emerald-600 mt-0.5">{lawyers.source}</p>
            </div>
            <span className="px-3 py-1 bg-emerald-200 text-emerald-800 rounded-full text-sm font-bold">{lawyers.count} records</span>
          </div>
          <div className="p-5">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Fields</p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {lawyers.fields?.map(f => (
                <div key={f.name} className="text-xs p-2 bg-gray-50 rounded">
                  <span className="font-mono text-emerald-700">{f.name}</span>
                  <span className="text-gray-400 block">{f.type}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Main Research Page ────────────────────────────────────────────────────────
export default function Research() {
  const [activeTab, setActiveTab] = useState('overview')
  const [tabsData, setTabsData] = useState({})
  const [loading, setLoading] = useState({})

  const ENDPOINTS = {
    overview: '/api/research/overview',
    model:    '/api/research/baseline',
    confusion: '/api/research/error-analysis',
    rag:      '/api/research/rag-evaluation',
    errors:   '/api/research/error-analysis',
    ablation: '/api/research/ablation',
    dataset:  '/api/research/dataset-stats',
  }

  useEffect(() => {
    const key = activeTab
    if (tabsData[key] !== undefined) return
    setLoading(prev => ({ ...prev, [key]: true }))
    fetch(ENDPOINTS[key])
      .then(r => r.json())
      .then(d => setTabsData(prev => ({ ...prev, [key]: d.error ? null : d })))
      .catch(() => setTabsData(prev => ({ ...prev, [key]: null })))
      .finally(() => setLoading(prev => ({ ...prev, [key]: false })))
  }, [activeTab])

  function renderTab() {
    if (loading[activeTab]) return <Spinner />
    const d = tabsData[activeTab]
    switch (activeTab) {
      case 'overview':  return <OverviewTab data={d} />
      case 'model':     return <ModelComparisonTab data={d} />
      case 'confusion': return <ConfusionMatrixTab data={d} />
      case 'rag':       return <RAGEvaluationTab data={d} />
      case 'errors':    return <ErrorAnalysisTab data={d} />
      case 'ablation':  return <AblationTab data={d} />
      case 'dataset':   return <DatasetStatsTab data={d} />
      default:          return null
    }
  }

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Brain className="w-7 h-7 text-amber-600" />
          Research & Evaluation
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          IEEE paper evidence — baseline comparison, RAG evaluation, ablation study, and dataset documentation
        </p>
      </div>

      {/* Tab bar */}
      <div className="flex gap-1 overflow-x-auto pb-2 mb-6 scrollbar-hide">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all ${
              activeTab === id
                ? 'bg-amber-600 text-white shadow-sm'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <Icon className="w-4 h-4" />
            {label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {renderTab()}
    </div>
  )
}
