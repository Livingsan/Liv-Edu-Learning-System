import { useState, useEffect } from 'react'
import api from '../../api/axios'
import toast from 'react-hot-toast'
import ReactMarkdown from 'react-markdown'
import { HiCollection, HiSparkles, HiDocumentText, HiRefresh } from 'react-icons/hi'
import LoadingSpinner from '../../components/shared/LoadingSpinner'

const TYPES = [
  { key: 'comprehensive', label: 'Comprehensive Summary', desc: 'Full structured summary' },
  { key: 'key_points', label: 'Key Points', desc: 'Numbered bullet points' },
  { key: 'flashcards', label: 'Flashcards', desc: 'Q&A pairs for revision' },
  { key: 'revision', label: 'Revision Notes', desc: 'Exam-ready quick review' },
]

export default function AiSummarizer() {
  const [documents, setDocuments] = useState([])
  const [docId, setDocId] = useState('')
  const [text, setText] = useState('')
  const [summaryType, setSummaryType] = useState('comprehensive')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    api.get('/documents').then(r => setDocuments(r.data)).catch(() => {})
  }, [])

  const summarize = async () => {
    if (!docId && !text.trim()) return toast.error('Select a document or paste text')
    setLoading(true)
    setResult(null)
    try {
      const payload = { summary_type: summaryType }
      if (docId) payload.document_id = docId
      else payload.text = text
      const res = await api.post('/documents/summarize', payload)
      setResult(res.data)
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Summarization failed')
    } finally { setLoading(false) }
  }

  return (
    <div className="max-w-4xl mx-auto animate-fade-in space-y-6">
      <div className="page-header">
        <h1 className="page-title flex items-center gap-2"><HiCollection className="text-green-400" /> AI Note Summarizer</h1>
        <p className="page-subtitle">Summarize PDFs and notes instantly with AI</p>
      </div>

      <div className="card space-y-5">
        <div>
          <label className="label">Summary Type</label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {TYPES.map(t => (
              <button key={t.key} onClick={() => setSummaryType(t.key)}
                className={`p-3 rounded-xl border text-left transition-all
                  ${summaryType === t.key ? 'bg-primary-600/20 border-primary-500/40' : 'glass border-white/10 hover:border-white/20'}`}>
                <p className={`text-sm font-semibold mb-0.5 ${summaryType === t.key ? 'text-white' : 'text-gray-300'}`}>{t.label}</p>
                <p className="text-xs text-gray-500">{t.desc}</p>
              </button>
            ))}
          </div>
        </div>

        {documents.length > 0 && (
          <div>
            <label className="label">Choose Document</label>
            <select className="input" value={docId} onChange={e => { setDocId(e.target.value); setText('') }}>
              <option value="">-- Paste text instead --</option>
              {documents.filter(d => d.is_indexed || d.full_text_length > 0).map(d => (
                <option key={d.id} value={d.id}>{d.original_name}</option>
              ))}
            </select>
          </div>
        )}

        {!docId && (
          <div>
            <label className="label">Or Paste Text / Notes</label>
            <textarea className="input resize-none text-sm" rows={8}
              placeholder="Paste your lecture notes, textbook content, or any study material here..."
              value={text} onChange={e => setText(e.target.value)} />
          </div>
        )}

        <button onClick={summarize} disabled={loading} className="btn-primary w-full py-3 text-base">
          {loading ? <><div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Summarizing...</>
            : <><HiSparkles /> Generate Summary</>}
        </button>
      </div>

      {loading && (
        <div className="card flex flex-col items-center py-12">
          <LoadingSpinner size="lg" />
          <p className="text-gray-400 mt-4">AI is processing your content...</p>
          <p className="text-gray-600 text-sm mt-1">This may take 30-60 seconds</p>
        </div>
      )}

      {result && (
        <div className="card animate-slide-up">
          <div className="flex items-center justify-between mb-5">
            <h3 className="section-title mb-0 flex items-center gap-2">
              <HiDocumentText className="text-primary-400" />
              {TYPES.find(t => t.key === result.type)?.label || 'Summary'}
            </h3>
            <button onClick={() => { navigator.clipboard.writeText(result.summary); toast.success('Copied!') }}
              className="btn-secondary text-xs py-1.5 px-3">Copy</button>
          </div>
          <div className="prose-ai bg-dark-700/30 rounded-xl p-5 border border-white/10">
            <ReactMarkdown>{result.summary}</ReactMarkdown>
          </div>
        </div>
      )}
    </div>
  )
}

