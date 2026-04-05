import { useState } from 'react'
import { User, Copy, Check, BookOpen, ThumbsUp, ThumbsDown } from 'lucide-react'
import Markdown from 'react-markdown'
import Logo from './Logo'

export default function MessageBubble({ message, isLatest }) {
  const isUser = message.role === 'user'
  const [copied, setCopied] = useState(false)
  const [feedback, setFeedback] = useState(null)
  const isStreaming = isLatest && !isUser && message.content && !message.content.endsWith('\n\n')

  const timeStr = message.timestamp
    ? new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : ''

  function handleCopy() {
    navigator.clipboard.writeText(message.content).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  if (isUser) {
    return (
      <div className="flex gap-3 justify-end">
        <div className="max-w-[88%] sm:max-w-[75%] order-first">
          <div className="msg-bubble px-4 py-3.5 text-[14px] leading-relaxed bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 text-white rounded-2xl rounded-br-md shadow-[0_4px_16px_rgba(0,0,0,0.12)]">
            <span className="whitespace-pre-wrap">{message.content}</span>
          </div>
          {timeStr && (
            <p className="text-[10px] text-gray-300 mt-1.5 text-right font-medium select-none">
              {timeStr}
            </p>
          )}
        </div>
        <div className="shrink-0 w-8 h-8 rounded-xl bg-gradient-to-br from-gray-800 to-gray-700 flex items-center justify-center shadow-[0_2px_8px_rgba(0,0,0,0.12)] mt-0.5">
          <User className="w-[14px] h-[14px] text-gray-300" />
        </div>
      </div>
    )
  }

  return (
    <div className="flex gap-3 group/msg">
      <div className="shrink-0 w-8 h-8 rounded-xl bg-gradient-to-br from-amber-100 to-amber-50 flex items-center justify-center border border-amber-200/30 shadow-[0_2px_8px_rgba(217,119,6,0.08)] mt-0.5 avatar-ring">
        <Logo size={18} />
      </div>

      <div className="flex-1 min-w-0 max-w-[92%] sm:max-w-[85%]">
        {/* Message body */}
        <div className="msg-bubble px-4 py-3.5 text-[14px] leading-[1.7] bg-white border border-gray-200/50 text-gray-700 rounded-2xl rounded-tl-md shadow-[0_2px_8px_rgba(0,0,0,0.03)]">
          <div className={`prose-chat ${isLatest && isStreaming ? 'streaming-cursor' : ''}`}>
            <Markdown
              components={{
                p: ({ children }) => <p className="mb-2.5 last:mb-0">{children}</p>,
                ul: ({ children }) => <ul className="list-disc pl-5 mb-2.5 space-y-1">{children}</ul>,
                ol: ({ children }) => <ol className="list-decimal pl-5 mb-2.5 space-y-1">{children}</ol>,
                li: ({ children }) => <li className="mb-0.5 leading-relaxed">{children}</li>,
                strong: ({ children }) => <strong className="font-semibold text-gray-900">{children}</strong>,
                em: ({ children }) => <em className="text-gray-600">{children}</em>,
                h1: ({ children }) => <h3 className="font-bold text-[16px] mb-2 mt-4 first:mt-0 text-gray-900 tracking-tight">{children}</h3>,
                h2: ({ children }) => <h3 className="font-bold text-[15px] mb-2 mt-3 first:mt-0 text-gray-900 tracking-tight">{children}</h3>,
                h3: ({ children }) => <h4 className="font-semibold text-[14px] mb-1.5 mt-2.5 first:mt-0 text-gray-800">{children}</h4>,
                code: ({ children, className }) => {
                  if (className) {
                    return (
                      <code className="block bg-gray-900 text-gray-100 px-4 py-3 rounded-xl text-[12.5px] font-mono overflow-x-auto mb-2">{children}</code>
                    )
                  }
                  return (
                    <code className="bg-amber-50/80 text-amber-800 px-1.5 py-0.5 rounded-md text-[12.5px] font-mono border border-amber-100/50">{children}</code>
                  )
                },
                pre: ({ children }) => <div className="mb-2.5">{children}</div>,
                blockquote: ({ children }) => (
                  <blockquote className="border-l-[3px] border-amber-400 pl-3.5 my-2.5 text-gray-500 bg-amber-50/20 py-2 pr-3 rounded-r-lg text-[13.5px]">{children}</blockquote>
                ),
                a: ({ children, href }) => (
                  <a href={href} target="_blank" rel="noopener noreferrer" className="text-amber-700 underline underline-offset-2 decoration-amber-300 hover:decoration-amber-500 transition-colors">{children}</a>
                ),
                hr: () => <hr className="border-gray-200/60 my-3" />,
              }}
            >
              {message.content}
            </Markdown>
          </div>
        </div>

        {/* Action bar — visible on hover */}
        <div className="flex items-center gap-0.5 mt-2 opacity-0 group-hover/msg:opacity-100 translate-y-1 group-hover/msg:translate-y-0 transition-all duration-300">
          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-[10.5px] text-gray-400 hover:text-gray-600 hover:bg-gray-100/80 rounded-lg transition-all duration-200 font-medium"
            title="Copy response"
          >
            {copied ? (
              <>
                <Check className="w-3 h-3 text-emerald-500" />
                <span className="text-emerald-500">Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-3 h-3" />
                <span>Copy</span>
              </>
            )}
          </button>
          <div className="w-px h-3 bg-gray-200/60" />
          <button
            onClick={() => setFeedback(f => f === 'up' ? null : 'up')}
            className={`p-1.5 rounded-lg transition-all duration-250 ${feedback === 'up' ? 'text-emerald-500 bg-emerald-50 scale-110' : 'text-gray-300 hover:text-gray-500 hover:bg-gray-100/80'}`}
            title="Helpful"
          >
            <ThumbsUp className="w-3 h-3" />
          </button>
          <button
            onClick={() => setFeedback(f => f === 'down' ? null : 'down')}
            className={`p-1.5 rounded-lg transition-all duration-250 ${feedback === 'down' ? 'text-red-500 bg-red-50 scale-110' : 'text-gray-300 hover:text-gray-500 hover:bg-gray-100/80'}`}
            title="Not helpful"
          >
            <ThumbsDown className="w-3 h-3" />
          </button>
        </div>

        {/* Source tags */}
        {message.sources && message.sources.length > 0 && (
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <BookOpen className="w-3 h-3 text-gray-300 mr-0.5" />
            {message.sources.map((src, i) => (
              <span
                key={i}
                className="inline-flex items-center px-2.5 py-0.5 text-[10px] bg-gray-50/80 text-gray-400 rounded-lg border border-gray-100/60 font-medium hover:bg-amber-50 hover:text-amber-600 hover:border-amber-200/60 transition-all duration-250 cursor-default"
              >
                {src.title || src.section || src}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
