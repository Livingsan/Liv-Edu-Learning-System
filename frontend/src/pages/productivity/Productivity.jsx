import { useState, useEffect } from 'react'
import api from '../../api/axios'
import toast from 'react-hot-toast'
import {
  HiCheckCircle, HiPlus, HiClock, HiCalendar,
  HiLightningBolt, HiCheck, HiTrash, HiStop
} from 'react-icons/hi'
import LoadingSpinner from '../../components/shared/LoadingSpinner'

export default function Productivity() {
  const [tasks, setTasks] = useState([])
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)
  const [newTask, setNewTask] = useState({ title: '', priority: 'medium', category: 'study' })
  const [activeSession, setActiveSession] = useState(null)
  const [sessionTimer, setSessionTimer] = useState(0)

  useEffect(() => {
    fetchData()
  }, [])

  const [sessionStartRef, setSessionStartRef] = useState(null)

  useEffect(() => {
    let interval
    if (activeSession) {
      // Use sessionStartRef for new sessions (starts at 0), fall back to server time for resumed sessions
      const startTime = sessionStartRef || new Date(activeSession.started_at).getTime()
      interval = setInterval(() => {
        setSessionTimer(Math.floor((Date.now() - startTime) / 1000))
      }, 1000)
    }
    return () => clearInterval(interval)
  }, [activeSession, sessionStartRef])

  const fetchData = async () => {
    try {
      const [tasksRes, sessionsRes] = await Promise.all([
        api.get('/productivity/tasks'),
        api.get('/productivity/sessions')
      ])
      setTasks(tasksRes.data)
      setSessions(sessionsRes.data)
      const active = sessionsRes.data.find(s => s.status === 'active')
      if (active) setActiveSession(active)
    } catch {
      toast.error('Failed to load data')
    } finally {
      setLoading(false)
    }
  }

  const addTask = async (e) => {
    e.preventDefault()
    if (!newTask.title.trim()) return
    try {
      await api.post('/productivity/tasks', newTask)
      setNewTask({ title: '', priority: 'medium', category: 'study' })
      fetchData()
    } catch { toast.error('Failed to add task') }
  }

  const toggleTask = async (task) => {
    try {
      if (!task.is_completed) {
        await api.post(`/productivity/tasks/${task.id}/complete`)
        toast.success('Task completed! +5 XP')
      } else {
        await api.put(`/productivity/tasks/${task.id}`, { is_completed: false })
      }
      fetchData()
    } catch { toast.error('Error updating task') }
  }

  const deleteTask = async (id) => {
    try {
      await api.delete(`/productivity/tasks/${id}`)
      fetchData()
    } catch { toast.error('Error deleting task') }
  }

  const startSession = async () => {
    const subject = prompt('What subject are you studying?')
    if (!subject) return
    try {
      const now = Date.now()
      const res = await api.post('/productivity/sessions/start', { subject, planned_minutes: 25 })
      setActiveSession(res.data)
      setSessionStartRef(now)
      setSessionTimer(0)
      toast.success('Study session started. Focus!')
    } catch { toast.error('Failed to start session') }
  }

  const stopSession = async () => {
    if (!activeSession) return
    const startTime = sessionStartRef || new Date(activeSession.started_at).getTime()
    const elapsedSeconds = Math.floor((Date.now() - startTime) / 1000)
    const actualMinutes = Math.max(1, Math.floor(elapsedSeconds / 60))
    try {
      await api.post('/productivity/sessions/end', {
        session_id: activeSession.id,
        actual_minutes: actualMinutes,
        productivity_rating: 4,
        notes: ''
      })
      toast.success(`Session ended! 🎉 ${actualMinutes} min added.`)
      setActiveSession(null)
      setSessionTimer(0)
      setSessionStartRef(null)
      fetchData()
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Failed to end session')
    }
  }

  const formatTime = (secs) => {
    const h = Math.floor(secs / 3600)
    const m = Math.floor((secs % 3600) / 60)
    const s = secs % 60
    return `${h > 0 ? h + ':' : ''}${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
  }

  if (loading) return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>

  return (
    <div className="max-w-6xl mx-auto animate-fade-in space-y-6">
      <div className="page-header mb-0">
        <h1 className="page-title flex items-center gap-2"><HiLightningBolt className="text-green-400" /> Productivity</h1>
        <p className="page-subtitle">Manage your tasks and track your study sessions</p>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Study Timer */}
        <div className="lg:col-span-1 space-y-6">
          <div className="card text-center relative overflow-hidden">
            {activeSession && <div className="absolute inset-0 bg-primary-500/10 animate-pulse-slow pointer-events-none" />}
            <h3 className="section-title justify-center mb-6"><HiClock /> Focus Timer</h3>
            <div className="text-6xl font-display font-bold text-white tracking-wider mb-6">
              {formatTime(sessionTimer)}
            </div>
            {activeSession ? (
              <div className="space-y-4">
                <p className="text-gray-400 text-sm">Studying: <span className="text-white">{activeSession.subject}</span></p>
                <button onClick={stopSession} className="btn-danger w-full py-3">
                  <HiStop /> Stop Session
                </button>
              </div>
            ) : (
              <button onClick={startSession} className="btn-primary w-full py-3">
                <HiClock /> Start Study Session
              </button>
            )}
          </div>

          <div className="card">
            <h3 className="section-title"><HiCalendar /> Recent Sessions</h3>
            <div className="space-y-3">
              {sessions.filter(s => s.status === 'completed').slice(0, 5).map(s => (
                <div key={s.id} className="flex justify-between items-center p-3 rounded-xl bg-dark-700/50">
                  <div>
                    <p className="text-sm text-white font-medium">{s.subject}</p>
                    <p className="text-xs text-gray-500">{new Date(s.started_at).toLocaleDateString()}</p>
                  </div>
                  <span className="badge-primary">{s.actual_minutes} min</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Tasks List */}
        <div className="lg:col-span-2 card flex flex-col h-[calc(100vh-12rem)]">
          <h3 className="section-title"><HiCheckCircle /> To-Do List</h3>
          
          <form onSubmit={addTask} className="flex gap-2 mb-6">
            <input
              className="input flex-1"
              placeholder="Add a new task..."
              value={newTask.title}
              onChange={e => setNewTask({ ...newTask, title: e.target.value })}
            />
            <select
              className="input w-auto"
              value={newTask.priority}
              onChange={e => setNewTask({ ...newTask, priority: e.target.value })}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
            <button type="submit" className="btn-primary px-4"><HiPlus /></button>
          </form>

          <div className="flex-1 overflow-y-auto space-y-2 pr-2">
            {tasks.length === 0 ? (
              <div className="text-center py-10">
                <p className="text-gray-500">No tasks yet. Add one above!</p>
              </div>
            ) : (
              tasks.map(task => (
                <div key={task.id} className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${
                  task.is_completed ? 'bg-dark-800/50 border-transparent opacity-60' : 'bg-dark-700/30 border-white/5 hover:border-white/10'
                }`}>
                  <button onClick={() => toggleTask(task)} className={`w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all ${
                    task.is_completed ? 'bg-green-500 border-green-500 text-white' : 'border-gray-500 text-transparent hover:border-green-400'
                  }`}>
                    <HiCheck className="text-sm" />
                  </button>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-medium truncate ${task.is_completed ? 'line-through text-gray-500' : 'text-gray-200'}`}>
                      {task.title}
                    </p>
                    <div className="flex gap-2 mt-1">
                      <span className={`text-[10px] px-2 py-0.5 rounded-full uppercase tracking-wider font-semibold ${
                        task.priority === 'urgent' ? 'bg-red-500/20 text-red-400' :
                        task.priority === 'high' ? 'bg-orange-500/20 text-orange-400' :
                        task.priority === 'medium' ? 'bg-yellow-500/20 text-yellow-400' :
                        'bg-gray-500/20 text-gray-400'
                      }`}>{task.priority}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full uppercase tracking-wider font-semibold bg-primary-500/10 text-primary-400">
                        {task.category}
                      </span>
                    </div>
                  </div>
                  <button onClick={() => deleteTask(task.id)} className="text-gray-500 hover:text-red-400 p-2">
                    <HiTrash />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

