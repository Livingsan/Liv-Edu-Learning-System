import { useState, useEffect, useRef } from 'react'
import api from '../../api/axios'
import toast from 'react-hot-toast'
import ReactMarkdown from 'react-markdown'
import { HiChatAlt2, HiPaperAirplane, HiTrash, HiSparkles, HiRefresh } from 'react-icons/hi'
import LoadingSpinner from '../../components/shared/LoadingSpinner'

const SUBJECTS = ['General', 'Mathematics', 'Programming', 'Science', 'Database', 'Physics', 'Chemistry']

export default function AiChat() {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [loadingHistory, setLoadingHistory] = useState(true)
  const [subject, setSubject] = useState('General')
  const bottomRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => { fetchHistory() }, [])
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages, loading])

  const fetchHistory = async () => {
    try {
      const res = await api.get('/ai/chat/history?limit=30')
      setMessages(res.data)
    } catch {}
    finally { setLoadingHistory(false) }
  }

  const sendMessage = async (e) => {
    e.preventDefault()
    if (!input.trim() || loading) return
    const userMsg = { role: 'user', content: input.trim(), timestamp: new Date().toISOString() }
    setMessages(p => [...p, userMsg])
    setInput('')
    setLoading(true)
    try {
      const res = await api.post('/ai/chat', { content: userMsg.content, subject: subject.toLowerCase() })
      setMessages(p => [...p, { role: 'assistant', content: res.data.response, timestamp: res.data.timestamp }])
    } catch (e) {
      toast.error('AI is unavailable. Make sure Ollama is running.')
      setMessages(p => p.slice(0, -1))
    } finally { setLoading(false); inputRef.current?.focus() }
  }

  const clearHistory = async () => {
    try {
      await api.delete('/ai/chat/history')
      setMessages([])
      toast.success('Chat history cleared')
    } catch { toast.error('Failed to clear history') }
  }

  return (
    <div className="max-w-4xl mx-auto h-[calc(100vh-6rem)] flex flex-col animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="page-header mb-0">
          <h1 className="page-title flex items-center gap-2"><HiChatAlt2 className="text-primary-400" /> AI Tutor Chat</h1>
          <p className="page-subtitle">Ask anything academic</p>
        </div>
        <div className="flex items-center gap-2">
          <select value={subject} onChange={e => setSubject(e.target.value)}
            className="bg-dark-700/60 border border-white/10 rounded-xl px-3 py-2 text-sm text-gray-300 focus:outline-none focus:ring-1 focus:ring-primary-500/50">
            {SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <button onClick={clearHistory} className="btn-secondary text-sm py-2"><HiTrash /></button>
        </div>
      </div>

      {/* Chat area */}
      <div className="flex-1 overflow-y-auto space-y-4 pb-4 pr-1">
        {loadingHistory ? (
          <div className="flex justify-center pt-20"><LoadingSpinner text="Loading history..." /></div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-primary-500/20 to-accent-500/20 flex items-center justify-center mb-4 animate-float border border-primary-500/20">
              <HiSparkles className="text-4xl text-primary-400" />
            </div>
            <h3 className="text-white font-semibold text-lg mb-2">AI Tutor Ready!</h3>
            <p className="text-gray-400 text-sm max-w-sm">Ask me anything — math problems, coding help, science concepts, or any academic topic.</p>
            <div className="grid grid-cols-2 gap-2 mt-6 max-w-md">
              {['Explain recursion in Python', 'Solve: x² + 5x + 6 = 0', 'What is DNA replication?', 'Explain JOIN in SQL'].map(q => (
                <button key={q} onClick={() => setInput(q)}
                  className="text-left p-3 glass rounded-xl text-xs text-gray-400 hover:text-white hover:border-primary-500/30 border border-white/10 transition-all">
                  "{q}"
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg, i) => (
            <div key={i} className={`flex gap-3 animate-slide-up ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              {msg.role === 'assistant' && (
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center flex-shrink-0 mt-1">
                  <HiSparkles className="text-white text-sm" />
                </div>
              )}
              <div className={msg.role === 'user' ? 'chat-bubble-user' : 'chat-bubble-ai'}>
                {msg.role === 'assistant' ? (
                  <div className="prose-ai text-sm"><ReactMarkdown>{msg.content}</ReactMarkdown></div>
                ) : (
                  <p className="text-gray-100 text-sm">{msg.content}</p>
                )}
                <p className="text-gray-600 text-xs mt-2">
                  {msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                </p>
              </div>
              {msg.role === 'user' && (
                <div className="w-8 h-8 rounded-xl bg-primary-600/30 border border-primary-500/30 flex items-center justify-center flex-shrink-0 mt-1">
                  <span className="text-primary-300 text-xs font-bold">U</span>
                </div>
              )}
            </div>
          ))
        )}
        {loading && (
          <div className="flex gap-3 justify-start animate-slide-up">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center flex-shrink-0">
              <HiSparkles className="text-white text-sm" />
            </div>
            <div className="chat-bubble-ai flex items-center gap-2">
              <div className="flex gap-1">
                {[0,1,2].map(i => <div key={i} className="w-2 h-2 bg-primary-400 rounded-full animate-bounce" style={{ animationDelay: `${i*0.15}s` }} />)}
              </div>
              <span className="text-gray-400 text-sm">Thinking...</span>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <form onSubmit={sendMessage} className="mt-2">
        <div className="glass-strong border border-white/10 rounded-2xl flex items-end gap-3 p-3">
          <textarea
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(e) } }}
            placeholder={`Ask about ${subject}... (Enter to send, Shift+Enter for new line)`}
            rows={2}
            className="flex-1 bg-transparent text-gray-100 text-sm placeholder-gray-600 resize-none focus:outline-none leading-relaxed"
          />
          <button type="submit" disabled={!input.trim() || loading}
            className="w-10 h-10 rounded-xl bg-primary-600 hover:bg-primary-500 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-all flex-shrink-0">
            <HiPaperAirplane className="text-white text-lg -rotate-45" />
          </button>
        </div>
        <p className="text-gray-600 text-xs text-center mt-2">AI responses may not always be accurate. Verify important information.</p>
      </form>
    </div>
  )
}

