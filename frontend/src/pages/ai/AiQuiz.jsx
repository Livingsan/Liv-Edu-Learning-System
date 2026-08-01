import { useState, useEffect } from 'react'
import api from '../../api/axios'
import toast from 'react-hot-toast'
import { HiPuzzle, HiSparkles, HiCheck, HiX, HiClock, HiChartBar, HiRefresh } from 'react-icons/hi'
import LoadingSpinner from '../../components/shared/LoadingSpinner'

export default function AiQuiz() {
  const [step, setStep] = useState('setup')
  const [documents, setDocuments] = useState([])
  const [config, setConfig] = useState({ topic: '', document_id: '', num_questions: 10, difficulty: 'medium', question_types: ['mcq', 'true_false'] })
  const [quiz, setQuiz] = useState(null)
  const [answers, setAnswers] = useState({})
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [history, setHistory] = useState([])
  const [timeLeft, setTimeLeft] = useState(0)
  const [startTime, setStartTime] = useState(null)

  useEffect(() => {
    api.get('/documents').then(r => setDocuments(r.data)).catch(() => {})
    api.get('/quiz/history').then(r => setHistory(r.data)).catch(() => {})
  }, [])

  useEffect(() => {
    if (step === 'quiz' && timeLeft > 0) {
      const t = setTimeout(() => setTimeLeft(p => p - 1), 1000)
      return () => clearTimeout(t)
    }
  }, [step, timeLeft])

  const generateQuiz = async () => {
    if (!config.topic && !config.document_id) return toast.error('Enter a topic or select a document')
    setLoading(true)
    try {
      const payload = { num_questions: config.num_questions, difficulty: config.difficulty, question_types: config.question_types }
      if (config.document_id) payload.document_id = config.document_id
      else payload.topic = config.topic
      const res = await api.post('/quiz/generate', payload)
      setQuiz(res.data)
      setAnswers({})
      setStep('quiz')
      setStartTime(Date.now())
      setTimeLeft(config.num_questions * 60)
    } catch (e) { toast.error(e.response?.data?.detail || 'Quiz generation failed') }
    finally { setLoading(false) }
  }

  const submitQuiz = async () => {
    setLoading(true)
    try {
      const timeTaken = Math.floor((Date.now() - startTime) / 1000)
      const res = await api.post('/quiz/submit', { quiz_id: quiz.id, answers, time_taken_seconds: timeTaken })
      setResult(res.data)
      setStep('result')
    } catch (e) { toast.error('Submission failed') }
    finally { setLoading(false) }
  }

  if (step === 'setup') return (
    <div className="max-w-3xl mx-auto animate-fade-in space-y-6">
      <div className="page-header">
        <h1 className="page-title flex items-center gap-2"><HiPuzzle className="text-accent-400" /> AI Quiz Generator</h1>
        <p className="page-subtitle">Generate interactive quizzes from your study documents or any custom topic</p>
      </div>
      <div className="card space-y-5">
        <div>
          <label className="label">Generate From Study Document (Optional)</label>
          <select 
            className="input" 
            value={config.document_id} 
            onChange={e => setConfig(p => ({ ...p, document_id: e.target.value, topic: e.target.value ? '' : p.topic }))}
          >
            <option value="">-- Or enter a custom topic below --</option>
            {documents.map(doc => (
              <option key={doc.id} value={doc.id}>{doc.original_name} ({doc.file_type?.toUpperCase()})</option>
            ))}
          </select>
        </div>

        {!config.document_id && (
          <div>
            <label className="label">Custom Topic</label>
            <input 
              className="input" 
              placeholder="e.g. Python Data Structures, Machine Learning, World History..." 
              value={config.topic} 
              onChange={e => setConfig(p => ({ ...p, topic: e.target.value }))} 
            />
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Number of Questions</label>
            <select 
              className="input" 
              value={config.num_questions} 
              onChange={e => setConfig(p => ({ ...p, num_questions: parseInt(e.target.value) || 5 }))}
            >
              <option value={3}>3 Questions (Quick Quiz)</option>
              <option value={5}>5 Questions (Standard)</option>
              <option value={10}>10 Questions (Comprehensive)</option>
            </select>
          </div>

          <div>
            <label className="label">Difficulty Level</label>
            <select 
              className="input" 
              value={config.difficulty} 
              onChange={e => setConfig(p => ({ ...p, difficulty: e.target.value }))}
            >
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>
        </div>

        <button onClick={generateQuiz} disabled={loading} className="btn-primary w-full py-3.5 text-base flex items-center justify-center gap-2">
          {loading ? (
            <>
              <LoadingSpinner size="sm" />
              <span>Generating Quiz with AI...</span>
            </>
          ) : (
            <>
              <HiSparkles className="text-lg" />
              <span>Generate Quiz</span>
            </>
          )}
        </button>
      </div>
    </div>
  )

  if (step === 'quiz') return (
    <div className="max-w-3xl mx-auto animate-fade-in space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-display font-bold text-white">{quiz.topic}</h1>
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5 badge-yellow"><HiClock /> {timeLeft}s</span>
          <span className="badge-gray">{Object.keys(answers).length}/{quiz.questions.length} answered</span>
        </div>
      </div>
      <div className="space-y-5">
        {quiz.questions.map((q, i) => (
          <div key={i} className="card border border-white/10">
            <p className="text-white font-medium mb-3">{i+1}. {q.question}</p>
            {q.options && q.options.map(opt => (
              <label key={opt} className="flex gap-2 items-center text-gray-300 mb-2 cursor-pointer">
                <input type="radio" name={`q${i}`} checked={answers[i] === opt} onChange={() => setAnswers(p => ({ ...p, [i]: opt }))} />
                {opt}
              </label>
            ))}
          </div>
        ))}
      </div>
      <button onClick={submitQuiz} disabled={loading} className="btn-primary w-full py-3">Submit Quiz</button>
    </div>
  )

  if (step === 'result') return (
    <div className="max-w-3xl mx-auto animate-fade-in space-y-6">
      <div className="card text-center">
        <div className="text-7xl font-display font-bold text-white mb-2">{result.grade}</div>
        <div className="text-4xl font-bold text-white mb-1">{result.score}%</div>
        <button onClick={() => setStep('setup')} className="btn-primary mt-4"><HiRefresh /> New Quiz</button>
      </div>
    </div>
  )
}

