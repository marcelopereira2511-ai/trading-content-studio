import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import type { Message } from '@/types'

interface Props {
  message: Message | { role: 'user' | 'assistant'; content: string; id?: string }
  streaming?: boolean
}

export default function ChatMessage({ message, streaming }: Props) {
  const isUser = message.role === 'user'

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-6`}>
      {!isUser && (
        <div className="w-6 h-6 flex-shrink-0 mt-0.5 mr-3 bg-[#1a1a1a] border border-[#2a2a2a] flex items-center justify-center">
          <span className="text-[#c9a84c] text-[9px] font-semibold">AI</span>
        </div>
      )}

      <div
        className={`max-w-[75%] text-sm leading-relaxed ${
          isUser
            ? 'bg-[#1a1a1a] border border-[#2a2a2a] px-4 py-3 text-[#f0ede8]'
            : 'text-[#f0ede8]'
        }`}
      >
        {isUser ? (
          <p className="whitespace-pre-wrap">{message.content}</p>
        ) : (
          <div className="prose prose-invert prose-sm max-w-none">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                code({ className, children, ...props }) {
                  const isBlock = className?.includes('language-')
                  if (isBlock) {
                    return (
                      <pre className="bg-[#111111] border border-[#2a2a2a] p-4 overflow-x-auto my-3">
                        <code
                          className="text-[#f0ede8] text-xs"
                          style={{ fontFamily: 'var(--font-mono), monospace' }}
                          {...props}
                        >
                          {children}
                        </code>
                      </pre>
                    )
                  }
                  return (
                    <code
                      className="bg-[#1a1a1a] border border-[#2a2a2a] px-1.5 py-0.5 text-[#c9a84c] text-xs"
                      style={{ fontFamily: 'var(--font-mono), monospace' }}
                      {...props}
                    >
                      {children}
                    </code>
                  )
                },
                p({ children }) {
                  return <p className="mb-3 last:mb-0 text-[#f0ede8]">{children}</p>
                },
                ul({ children }) {
                  return <ul className="list-disc list-inside mb-3 space-y-1 text-[#f0ede8]">{children}</ul>
                },
                ol({ children }) {
                  return <ol className="list-decimal list-inside mb-3 space-y-1 text-[#f0ede8]">{children}</ol>
                },
                h1({ children }) {
                  return <h1 className="text-[#f0ede8] text-lg font-semibold mb-2 mt-4">{children}</h1>
                },
                h2({ children }) {
                  return <h2 className="text-[#f0ede8] text-base font-semibold mb-2 mt-4">{children}</h2>
                },
                h3({ children }) {
                  return <h3 className="text-[#c9a84c] text-sm font-semibold mb-2 mt-3 uppercase tracking-widest">{children}</h3>
                },
                strong({ children }) {
                  return <strong className="text-[#c9a84c] font-semibold">{children}</strong>
                },
                blockquote({ children }) {
                  return (
                    <blockquote className="border-l-2 border-[#c9a84c] pl-4 my-3 text-[#7a7570] italic">
                      {children}
                    </blockquote>
                  )
                },
                hr() {
                  return <hr className="border-[#2a2a2a] my-4" />
                },
              }}
            >
              {message.content}
            </ReactMarkdown>
            {streaming && (
              <span className="inline-block w-1.5 h-4 bg-[#c9a84c] animate-pulse ml-0.5 align-middle" />
            )}
          </div>
        )}
      </div>
    </div>
  )
}
