import { useState, useEffect, useRef } from 'react'
import api from '../../api/axios'
import toast from 'react-hot-toast'
import ReactMarkdown from 'react-markdown'
import { HiSparkles, HiPaperAirplane, HiDocumentText, HiDatabase } from 'react-icons/hi'

export default function RagAssistant() {
  const [documents, setDocuments] = useState([])
  const [selectedDocs, setSelectedDocs] = useState([])
  const [query, setQuery] = useState('')
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef(null)

  useEffect(() => {
    api.get('/documents').then(r => {
      const indexed = r.data.filter(d => d.is_indexed)
      setDocuments(indexed)
    }).catch(() => {})
  }, [])

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  const toggleDoc = (id) => setSelectedDocs(p => p.includes(id) ? p.filter(d => d !== id) : [...p, id])

  const ask = async (e) => {
    e.preventDefault()
    if (!query.trim() || loading) return
    const q = query.trim()
    setMessages(p => [...p, { role: 'user', content: q }])
    setQuery('')
    setLoading(true)
    try {
      const docIds = selectedDocs.length > 0
        ? documents.filter(d => selectedDocs.includes(d.id)).map(d => d.file_id)
        : documents.map(d => d.file_id)
      const res = await api.post('/documents/rag/query', { query: q, document_ids: docIds, top_k: 5 })
      setMessages(p => [...p, { role: 'assistant', content: res.data.answer, context_used: res.data.context_used, sources: res.data.sources_count }])
    } catch (e) {
      toast.error(e.response?.data?.detail || 'RAG query failed')
      setMessages(p => p.slice(0, -1))
    } finally { setLoading(false) }
  }

  return (
    <div className="max-w-5xl mx-auto h-[calc(100vh-6rem)] flex flex-col gap-4 animate-fade-in">
      <div className="page-header mb-0">
        <h1 className="page-title flex items-center gap-2"><HiDatabase className="text-purple-400" /> RAG Smart Assistant</h1>
        <p className="page-subtitle">Ask questions about your uploaded documents using AI</p>
      </div>

      <div className="flex gap-4 flex-1 min-h-0">
        {/* Document sidebar */}
        <div className="w-56 flex-shrink-0 card overflow-y-auto">
          <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2"><HiDocumentText /> Documents</h3>
          {documents.length === 0 ? (
            <div className="text-center py-6">
              <p className="text-gray-500 text-xs">No indexed documents. Upload PDFs in Documents page.</p>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-gray-500 text-xs mb-3">Select docs to search (all if none selected)</p>
              {documents.map(d => (
                <label key={d.id} className={`flex items-start gap-2 p-2 rounded-lg cursor-pointer transition-all border
                  ${selectedDocs.includes(d.id) ? 'bg-primary-600/20 border-primary-500/30' : 'border-transparent hover:bg-dark-700/40'}`}>
                  <input type="checkbox" className="mt-0.5 accent-indigo-500" checked={selectedDocs.includes(d.id)} onChange={() => toggleDoc(d.id)} />
                  <div className="min-w-0">
                    <p className="text-xs text-white font-medium truncate">{d.original_name}</p>
                    <p className="text-gray-600 text-xs">{d.chunks_count} chunks</p>
                  </div>
                </label>
              ))}
            </div>
          )}
        </div>

        {/* Chat area */}
        <div className="flex-1 flex flex-col min-h-0">
          <div className="flex-1 overflow-y-auto space-y-4 pb-4">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center">
                <div className="w-16 h-16 rounded-2xl bg-purple-500/20 border border-purple-500/20 flex items-center justify-center mb-4 animate-float">
                  <HiDatabase className="text-3xl text-purple-400" />
                </div>
                <h3 className="text-white font-semibold mb-2">Document-Aware AI</h3>
                <p className="text-gray-400 text-sm max-w-xs">Ask questions and the AI will search through your uploaded documents to find relevant answers.</p>
                <div className="grid gap-2 mt-5 max-w-sm w-full">
                  {['Summarize the main topics', 'What are the key concepts?', 'Explain the important formulas', 'List the chapter highlights'].map(q => (
                    <button key={q} onClick={() => setQuery(q)} className="text-left p-3 glass rounded-xl text-xs text-gray-400 hover:text-white border border-white/10 hover:border-purple-500/30 transition-all">"{q}"</button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg, i) => (
                <div key={i} className={`flex gap-3 animate-slide-up ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  {msg.role === 'assistant' && (
                    <div className="w-8 h-8 rounded-xl bg-purple-500/20 border border-purple-500/30 flex items-center justify-center flex-shrink-0 mt-1">
                      <HiDatabase className="text-purple-400 text-sm" />
                    </div>
                  )}
                  <div className={msg.role === 'user' ? 'chat-bubble-user' : 'chat-bubble-ai max-w-2xl'}>
                    {msg.role === 'assistant' ? (
                      <>
                        <div className="prose-ai text-sm"><ReactMarkdown>{msg.content}</ReactMarkdown></div>
                        {msg.context_used && <p className="text-purple-500 text-xs mt-2 flex items-center gap-1"><HiDocumentText /> Retrieved from {msg.sources} document source(s)</p>}
                      </>
                    ) : (
                      <p className="text-gray-100 text-sm">{msg.content}</p>
                    )}
                  </div>
                </div>
              ))
            )}
            {loading && (
              <div className="flex gap-3 justify-start">
                <div className="w-8 h-8 rounded-xl bg-purple-500/20 flex items-center justify-center"><HiDatabase className="text-purple-400 text-sm" /></div>
                <div className="chat-bubble-ai flex items-center gap-2">
                  <div className="flex gap-1">{[0,1,2].map(i => <div key={i} className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: `${i*0.15}s` }} />)}</div>
                  <span className="text-gray-400 text-sm">Searching documents...</span>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <form onSubmit={ask} className="mt-2">
            <div className="glass-strong border border-white/10 rounded-2xl flex items-center gap-3 p-3">
              <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Ask about your documents..."
                className="flex-1 bg-transparent text-gray-100 text-sm placeholder-gray-600 focus:outline-none" />
              <button type="submit" disabled={!query.trim() || loading}
                className="w-10 h-10 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-40 flex items-center justify-center transition-all">
                <HiPaperAirplane className="text-white text-lg -rotate-45" />
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

