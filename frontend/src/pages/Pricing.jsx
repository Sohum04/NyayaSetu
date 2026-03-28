import { useState } from 'react'
import {
  Check, X, Sparkles, Zap, Crown, ArrowRight,
  MessageSquare, FileSearch, Shield, Scale, Upload,
  Globe, Brain, Lock, Clock, Star, Users, Headphones,
  ChevronDown, ChevronUp, IndianRupee
} from 'lucide-react'

const plans = [
  {
    id: 'free',
    name: 'Free',
    desc: 'For casual users & quick legal queries',
    price: { monthly: 0, annual: 0 },
    icon: Scale,
    color: 'gray',
    badge: null,
    cta: 'Current Plan',
    ctaStyle: 'border border-gray-300 text-gray-600 hover:bg-gray-50',
    popular: false,
  },
  {
    id: 'pro',
    name: 'Pro',
    desc: 'For regular users, litigants & law students',
    price: { monthly: 499, annual: 399 },
    icon: Zap,
    color: 'amber',
    badge: 'Most Popular',
    cta: 'Subscribe',
    ctaStyle: 'bg-gradient-to-r from-amber-600 to-amber-500 text-white shadow-lg shadow-amber-600/20 hover:shadow-xl hover:from-amber-500 hover:to-amber-400',
    popular: true,
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    desc: 'For lawyers, firms & research-heavy users',
    price: { monthly: 1499, annual: 1199 },
    icon: Crown,
    color: 'violet',
    badge: 'Best Value',
    cta: 'Subscribe',
    ctaStyle: 'bg-gradient-to-r from-violet-600 to-violet-500 text-white shadow-lg shadow-violet-600/20 hover:shadow-xl hover:from-violet-500 hover:to-violet-400',
    popular: false,
  },
]

const featureSections = [
  {
    title: 'AI Legal Research',
    icon: Brain,
    color: 'text-blue-600 bg-blue-50',
    features: [
      { name: 'AI Legal Chat', desc: 'Indian legal AI assistance', free: true, pro: true, enterprise: true },
      { name: 'Response Modes', desc: 'Short / Medium / Detailed / Auto', free: 'Short, Medium', pro: 'All Modes', enterprise: 'All Modes' },
      { name: 'Response Language', desc: 'Hindi, English & more', free: true, pro: true, enterprise: true },
      { name: 'Web-Based Legal Research', desc: 'Live online legal search', free: false, pro: 'Fast', enterprise: 'Highest' },
      { name: 'Case Law References', desc: 'Supreme & High Court citations', free: 'Basic', pro: 'Extended', enterprise: 'Full Database' },
      { name: 'Priority Response Speed', desc: 'Faster AI processing', free: false, pro: 'Good', enterprise: 'Best' },
    ],
  },
  {
    title: 'Chat Capabilities',
    icon: MessageSquare,
    color: 'text-emerald-600 bg-emerald-50',
    features: [
      { name: 'Queries / Month', desc: 'Monthly query allowance', free: '100', pro: '500', enterprise: 'Unlimited' },
      { name: 'Daily Query Limit', desc: 'Max queries per day', free: '10 / day', pro: 'No limit', enterprise: 'No limit' },
      { name: 'Monthly Output', desc: 'Words generated per month', free: '~40K words', pro: '~2L words', enterprise: 'Unlimited' },
      { name: 'Chat with PDFs', desc: 'Ask questions about uploaded docs', free: true, pro: true, enterprise: true },
      { name: 'Real-time Streaming', desc: 'See responses as generated', free: true, pro: true, enterprise: true },
      { name: 'Voice Input', desc: 'Speech-to-text for queries', free: true, pro: true, enterprise: true },
      { name: 'Edit & Regenerate', desc: 'Modify & retry responses', free: true, pro: true, enterprise: true },
    ],
  },
  {
    title: 'Documents & Storage',
    icon: FileSearch,
    color: 'text-amber-600 bg-amber-50',
    features: [
      { name: 'Storage', desc: 'Cloud storage for documents', free: '100 MB', pro: '1 GB', enterprise: '5 GB' },
      { name: 'Document Uploads', desc: 'Total documents allowed', free: '10', pro: '100', enterprise: 'Unlimited' },
      { name: 'File Size Limit', desc: 'Max upload size per file', free: '5 MB', pro: '25 MB', enterprise: '100 MB' },
      { name: 'OCR (Scanned Docs)', desc: 'Extract text from images/scans', free: 'Basic', pro: 'Full', enterprise: 'Advanced' },
      { name: 'Export Chats', desc: 'Download as TXT / DOCX / PDF', free: 'TXT Only', pro: 'All Formats', enterprise: 'All Formats' },
      { name: 'Chat History', desc: 'Access past conversations', free: '30 Days', pro: '1 Year', enterprise: 'Forever' },
    ],
  },
  {
    title: 'Case Analysis & Prediction',
    icon: Scale,
    color: 'text-purple-600 bg-purple-50',
    features: [
      { name: 'Case Outcome Prediction', desc: 'ML-powered XGBoost predictions', free: '5 / month', pro: '50 / month', enterprise: 'Unlimited' },
      { name: 'SHAP Explanations', desc: 'Transparent AI reasoning', free: true, pro: true, enterprise: true },
      { name: 'Document Analysis', desc: 'Upload case files for AI review', free: '3 / month', pro: '30 / month', enterprise: 'Unlimited' },
      { name: 'Risk Assessment', desc: 'Case risk level evaluation', free: true, pro: true, enterprise: true },
      { name: 'Lawyer Search', desc: 'Find verified lawyers worldwide', free: true, pro: true, enterprise: true },
      { name: 'Court Guidance', desc: 'Jurisdiction & filing info', free: true, pro: true, enterprise: true },
    ],
  },
  {
    title: 'Security & Platform',
    icon: Shield,
    color: 'text-red-600 bg-red-50',
    features: [
      { name: 'Secure Authentication', desc: 'End-to-end protection', free: true, pro: true, enterprise: true },
      { name: 'Multi-device Access', desc: 'Use on any device', free: true, pro: true, enterprise: true },
      { name: 'Private / Temp Chats', desc: 'Non-saved private conversations', free: true, pro: true, enterprise: true },
      { name: 'Data Export & Backup', desc: 'Download all your data', free: false, pro: true, enterprise: true },
      { name: 'Early Access Features', desc: 'Beta features & updates', free: false, pro: true, enterprise: true },
      { name: 'Support', desc: 'Help when you need it', free: 'Community', pro: 'Email', enterprise: 'Priority' },
    ],
  },
]

function FeatureValue({ value }) {
  if (value === true) return <Check className="w-4 h-4 text-emerald-500 mx-auto" />
  if (value === false) return <X className="w-4 h-4 text-gray-300 mx-auto" />
  return <span className="text-[12px] font-semibold text-gray-700">{value}</span>
}

export default function Pricing() {
  const [billing, setBilling] = useState('monthly')
  const [expandedSections, setExpandedSections] = useState(
    featureSections.map((_, i) => i < 2) // first 2 expanded
  )

  function toggleSection(i) {
    setExpandedSections(prev => {
      const next = [...prev]
      next[i] = !next[i]
      return next
    })
  }

  return (
    <div className="min-h-screen pb-20">
      {/* Header */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-amber-50/60 via-white to-orange-50/40 pointer-events-none" />
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-amber-400/[0.05] rounded-full blur-[100px] pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-violet-400/[0.04] rounded-full blur-[80px] pointer-events-none" />

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12 pb-10 sm:pb-14">
          {/* Badge */}
          <div className="flex justify-center mb-5">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-amber-100/80 border border-amber-200/60 rounded-full text-[11px] font-bold text-amber-700 tracking-wide uppercase">
              <Sparkles className="w-3 h-3" />
              Plans & Pricing
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-gray-900 text-center leading-tight tracking-[-0.02em]">
            Choose the plan that fits
            <br className="hidden sm:block" />
            <span className="bg-gradient-to-r from-amber-600 via-amber-500 to-orange-500 bg-clip-text text-transparent"> your legal needs</span>
          </h1>
          <p className="text-center text-gray-500 mt-3 text-sm sm:text-base max-w-lg mx-auto leading-relaxed">
            Start free and upgrade as your needs grow. All plans include core AI features.
          </p>

          {/* Billing toggle */}
          <div className="flex items-center justify-center gap-3 mt-8">
            <button
              onClick={() => setBilling('monthly')}
              className={`px-5 py-2 rounded-xl text-[13px] font-semibold transition-all duration-200 ${
                billing === 'monthly'
                  ? 'bg-white text-gray-900 shadow-md shadow-black/5 border border-gray-200/80'
                  : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
              }`}
            >
              Monthly
            </button>
            <button
              onClick={() => setBilling('annual')}
              className={`px-5 py-2 rounded-xl text-[13px] font-semibold transition-all duration-200 relative ${
                billing === 'annual'
                  ? 'bg-white text-gray-900 shadow-md shadow-black/5 border border-gray-200/80'
                  : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
              }`}
            >
              Annual
              <span className="absolute -top-2 -right-2 px-1.5 py-0.5 bg-emerald-500 text-white text-[9px] font-bold rounded-full leading-tight">
                -20%
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Pricing Cards */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 -mt-2">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-6">
          {plans.map((plan) => {
            const price = plan.price[billing]
            const Icon = plan.icon
            const isPro = plan.popular

            return (
              <div
                key={plan.id}
                className={`relative rounded-2xl border transition-all duration-300 ${
                  isPro
                    ? 'border-amber-300/70 bg-gradient-to-b from-amber-50/80 via-white to-white shadow-xl shadow-amber-200/20 scale-[1.02] z-10'
                    : 'border-gray-200/70 bg-white hover:shadow-lg hover:border-gray-300/80 hover:scale-[1.01]'
                }`}
              >
                {/* Popular badge */}
                {plan.badge && (
                  <div className={`absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider shadow-md ${
                    isPro
                      ? 'bg-gradient-to-r from-amber-600 to-amber-500 text-white'
                      : 'bg-gradient-to-r from-violet-600 to-violet-500 text-white'
                  }`}>
                    {plan.badge}
                  </div>
                )}

                <div className="p-6 sm:p-7">
                  {/* Plan header */}
                  <div className="flex items-center gap-3 mb-4">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      plan.color === 'amber' ? 'bg-amber-100 text-amber-600' :
                      plan.color === 'violet' ? 'bg-violet-100 text-violet-600' :
                      'bg-gray-100 text-gray-600'
                    }`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-gray-900 tracking-tight">{plan.name}</h3>
                      <p className="text-[11px] text-gray-500">{plan.desc}</p>
                    </div>
                  </div>

                  {/* Price */}
                  <div className="flex items-baseline gap-1.5 mb-1">
                    {price === 0 ? (
                      <span className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight">Free</span>
                    ) : (
                      <>
                        <span className="text-[15px] font-bold text-gray-500">₹</span>
                        <span className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight">{price}</span>
                        <span className="text-[13px] text-gray-400 font-medium">/ month</span>
                      </>
                    )}
                  </div>
                  {billing === 'annual' && price > 0 && (
                    <p className="text-[11px] text-emerald-600 font-semibold mb-4">
                      ₹{price * 12} billed annually · Save ₹{(plan.price.monthly - price) * 12}/yr
                    </p>
                  )}
                  {price === 0 && <p className="text-[11px] text-gray-400 font-medium mb-4">No credit card required</p>}
                  {billing === 'monthly' && price > 0 && <div className="mb-4" />}

                  {/* CTA */}
                  <button className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-[13px] transition-all duration-200 active:scale-[0.97] ${plan.ctaStyle}`}>
                    {plan.cta}
                    {plan.cta !== 'Current Plan' && <ArrowRight className="w-4 h-4" />}
                  </button>

                  {/* Quick features */}
                  <div className="mt-6 pt-5 border-t border-gray-100 space-y-3">
                    {plan.id === 'free' && [
                      '100 queries / month',
                      '10 queries / day limit',
                      '100 MB storage',
                      'Basic case predictions',
                      'Community support',
                    ].map(f => (
                      <div key={f} className="flex items-center gap-2.5 text-[12.5px] text-gray-600">
                        <Check className="w-4 h-4 text-gray-400 shrink-0" /> {f}
                      </div>
                    ))}
                    {plan.id === 'pro' && [
                      '500 queries / month',
                      'No daily limit',
                      '1 GB storage',
                      'All response modes',
                      '50 case predictions / month',
                      'Email support',
                    ].map(f => (
                      <div key={f} className="flex items-center gap-2.5 text-[12.5px] text-gray-700 font-medium">
                        <Check className="w-4 h-4 text-amber-500 shrink-0" /> {f}
                      </div>
                    ))}
                    {plan.id === 'enterprise' && [
                      'Unlimited queries',
                      'No daily limit',
                      '5 GB storage',
                      'Full case law database',
                      'Unlimited predictions',
                      'Priority support',
                    ].map(f => (
                      <div key={f} className="flex items-center gap-2.5 text-[12.5px] text-gray-700 font-medium">
                        <Check className="w-4 h-4 text-violet-500 shrink-0" /> {f}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Detailed Feature Comparison */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 mt-16 sm:mt-20">
        <div className="text-center mb-10">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
            Detailed Feature Comparison
          </h2>
          <p className="text-sm text-gray-500 mt-2 max-w-md mx-auto">
            Every feature across all plans. Click sections to expand.
          </p>
        </div>

        {/* Comparison table */}
        <div className="border border-gray-200/70 rounded-2xl overflow-hidden bg-white shadow-sm">
          {/* Table header — plan names */}
          <div className="grid grid-cols-[1fr_100px_100px_100px] sm:grid-cols-[1fr_130px_130px_130px] bg-gray-50/80 border-b border-gray-200/60 sticky top-0 z-10">
            <div className="px-4 sm:px-6 py-4">
              <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Feature</span>
            </div>
            {plans.map(p => (
              <div key={p.id} className="px-3 py-4 text-center">
                <span className={`text-[12px] font-bold ${
                  p.id === 'pro' ? 'text-amber-600' : p.id === 'enterprise' ? 'text-violet-600' : 'text-gray-600'
                }`}>
                  {p.name}
                </span>
              </div>
            ))}
          </div>

          {/* Feature sections */}
          {featureSections.map((section, si) => {
            const SIcon = section.icon
            const isExpanded = expandedSections[si]

            return (
              <div key={si}>
                {/* Section header */}
                <button
                  onClick={() => toggleSection(si)}
                  className="w-full grid grid-cols-[1fr_auto] items-center px-4 sm:px-6 py-3.5 bg-gray-50/40 border-b border-gray-100 hover:bg-gray-50/80 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${section.color}`}>
                      <SIcon className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-[13px] font-bold text-gray-800 uppercase tracking-wide">{section.title}</span>
                  </div>
                  {isExpanded ? (
                    <ChevronUp className="w-4 h-4 text-gray-400" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-gray-400" />
                  )}
                </button>

                {/* Feature rows */}
                {isExpanded && section.features.map((feat, fi) => (
                  <div
                    key={fi}
                    className="grid grid-cols-[1fr_100px_100px_100px] sm:grid-cols-[1fr_130px_130px_130px] border-b border-gray-100/70 hover:bg-gray-50/30 transition-colors"
                  >
                    <div className="px-4 sm:px-6 py-3">
                      <p className="text-[12.5px] font-semibold text-gray-800">{feat.name}</p>
                      <p className="text-[10.5px] text-gray-400 mt-0.5 hidden sm:block">{feat.desc}</p>
                    </div>
                    <div className="px-3 py-3 flex items-center justify-center">
                      <FeatureValue value={feat.free} />
                    </div>
                    <div className="px-3 py-3 flex items-center justify-center">
                      <FeatureValue value={feat.pro} />
                    </div>
                    <div className="px-3 py-3 flex items-center justify-center">
                      <FeatureValue value={feat.enterprise} />
                    </div>
                  </div>
                ))}
              </div>
            )
          })}

          {/* Recommended for row */}
          <div className="grid grid-cols-[1fr_100px_100px_100px] sm:grid-cols-[1fr_130px_130px_130px] border-t border-gray-200/80 bg-gradient-to-r from-gray-50/80 to-gray-50/40">
            <div className="px-4 sm:px-6 py-4">
              <p className="text-[12.5px] font-bold text-gray-800">Recommended For</p>
            </div>
            <div className="px-2 py-4 flex items-center justify-center">
              <span className="text-[10.5px] text-gray-500 font-medium text-center leading-tight">Casual users</span>
            </div>
            <div className="px-2 py-4 flex items-center justify-center">
              <span className="text-[10.5px] text-amber-600 font-bold text-center leading-tight">Students & litigants</span>
            </div>
            <div className="px-2 py-4 flex items-center justify-center">
              <span className="text-[10.5px] text-violet-600 font-bold text-center leading-tight">Lawyers & firms</span>
            </div>
          </div>
        </div>
      </div>

      {/* FAQ Section */}
      <div className="max-w-3xl mx-auto px-4 sm:px-6 mt-16 sm:mt-20">
        <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 text-center tracking-tight mb-8">
          Frequently Asked Questions
        </h2>
        <div className="space-y-3">
          {[
            {
              q: 'Is NyayaSetu free to use?',
              a: 'Yes! The free plan includes 100 queries per month, basic case predictions, document analysis, and access to all core AI features. No credit card required.',
            },
            {
              q: 'Can I upgrade or downgrade anytime?',
              a: 'Absolutely. You can switch plans at any time. When upgrading, you get immediate access to new features. When downgrading, your current plan stays active until the billing cycle ends.',
            },
            {
              q: 'Is this legal advice?',
              a: 'NyayaSetu provides AI-powered legal information and guidance, not formal legal advice. For complex legal matters, we recommend consulting with a qualified lawyer. Our platform helps you understand the law and find the right professionals.',
            },
            {
              q: 'What payment methods do you accept?',
              a: 'We accept UPI, credit/debit cards, net banking, and popular wallets. All transactions are secured with industry-standard encryption.',
            },
            {
              q: 'What happens when I exceed my query limit?',
              a: 'You\'ll receive a notification when approaching your limit. Once reached, you can wait for the next billing cycle or upgrade your plan for instant access to more queries.',
            },
          ].map((faq, i) => (
            <FAQItem key={i} q={faq.q} a={faq.a} />
          ))}
        </div>
      </div>

      {/* Bottom CTA */}
      <div className="max-w-3xl mx-auto px-4 sm:px-6 mt-16">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0e1322] to-[#1a2234] p-8 sm:p-10 text-center">
          <div className="absolute top-0 right-0 w-60 h-60 bg-amber-500/10 rounded-full blur-[80px] pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-violet-500/10 rounded-full blur-[60px] pointer-events-none" />
          <div className="relative z-10">
            <h3 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mb-3">
              Have a Legal Query? Start Free.
            </h3>
            <p className="text-sm text-gray-400 mb-6 max-w-md mx-auto leading-relaxed">
              Join thousands of users getting instant legal guidance. Up to 100 free queries every month.
            </p>
            <button className="inline-flex items-center gap-2 px-8 py-3.5 bg-gradient-to-r from-amber-600 to-amber-500 text-white font-bold rounded-xl shadow-lg shadow-amber-600/20 hover:shadow-xl hover:from-amber-500 hover:to-amber-400 transition-all active:scale-[0.97] text-sm">
              Get Started Free <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function FAQItem({ q, a }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="border border-gray-200/70 rounded-xl overflow-hidden bg-white hover:shadow-sm transition-shadow">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-5 py-4 text-left"
      >
        <span className="text-[13.5px] font-semibold text-gray-800 pr-4">{q}</span>
        {open ? <ChevronUp className="w-4 h-4 text-gray-400 shrink-0" /> : <ChevronDown className="w-4 h-4 text-gray-400 shrink-0" />}
      </button>
      {open && (
        <div className="px-5 pb-4 -mt-1">
          <p className="text-[13px] text-gray-500 leading-relaxed">{a}</p>
        </div>
      )}
    </div>
  )
}
