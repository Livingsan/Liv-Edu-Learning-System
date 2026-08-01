import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import api from '../../api/axios'
import StatCard from '../../components/shared/StatCard'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import {
  HiAcademicCap, HiClock, HiLightningBolt, HiChartBar,
  HiFire, HiSparkles, HiCheckCircle, HiArrowRight,
  HiBadgeCheck, HiClipboardList, HiBookOpen, HiChatAlt2
} from 'react-icons/hi'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'

export default function Dashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [stats, setStats] = useState(null)
  const [analytics, setAnalytics] = useState(null)
  const [tasks, setTasks] = useState([])
  const [recommendations, setRecommendations] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchAll()
  }, [])

  const fetchAll = async () => {
    try {
      const [statsRes, analyticsRes, tasksRes] = await Promise.all([
        api.get('/productivity/stats'),
        api.get('/analytics/student'),
        api.get('/productivity/tasks'),
      ])
      setStats(statsRes.data)
      setAnalytics(analyticsRes.data)
      setTasks(tasksRes.data.filter(t => !t.is_completed).slice(0, 5))
      // Fetch recommendations quietly
      api.get('/ai/recommendations').then(r => setRecommendations(r.data.slice(0, 3))).catch(() => {})
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  const quickActions = [
    { label: 'AI Tutor', icon: HiChatAlt2, to: '/ai/chat', color: 'bg-primary-600/20 text-primary-400 border-primary-500/30' },
    { label: 'Take Quiz', icon: HiSparkles, to: '/ai/quiz', color: 'bg-accent-600/20 text-accent-400 border-accent-500/30' },
    { label: 'Courses', icon: HiAcademicCap, to: '/courses', color: 'bg-blue-600/20 text-blue-400 border-blue-500/30' },
    { label: 'Productivity', icon: HiLightningBolt, to: '/productivity', color: 'bg-green-600/20 text-green-400 border-green-500/30' },
  ]

  if (loading) return <div className="flex items-center justify-center h-96"><LoadingSpinner size="lg" text="Loading dashboard..." /></div>

  return (
    <div className="space-y-6 lg:space-y-8 animate-fade-in max-w-7xl mx-auto">
      {/* Welcome header */}
      <div className="relative overflow-hidden glass rounded-3xl p-6 sm:p-8">
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/2 w-48 h-48 bg-accent-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex items-center justify-between flex-wrap gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-display font-bold text-slate-900 dark:text-white mb-1">
              Good {new Date().getHours() < 12 ? 'Morning' : new Date().getHours() < 17 ? 'Afternoon' : 'Evening'},{' '}
              <span className="gradient-text">{user?.name?.split(' ')[0] || 'Learner'}!</span>
            </h2>
            <p className="text-slate-600 dark:text-gray-400">Ready to level up your knowledge today? 🚀</p>
            <div className="flex items-center gap-3 mt-4 flex-wrap">
              {stats?.study_streak > 0 && (
                <span className="flex items-center gap-1.5 badge-red"><HiFire /> {stats.study_streak} day streak</span>
              )}
              <span className="badge-primary"><HiBadgeCheck /> {stats?.xp_points || 0} XP</span>
              <span className="badge-green"><HiCheckCircle /> {stats?.task_completion_rate || 0}% tasks done</span>
            </div>
          </div>
          <div className="text-right hidden sm:block">
            <p className="text-slate-500 dark:text-gray-500 text-sm font-medium">{new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
          </div>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={HiClock} label="Study Hours" value={`${stats?.total_study_hours || 0}h`} sub="Total this week" color="primary" />
        <StatCard icon={HiAcademicCap} label="Courses" value={analytics?.courses_enrolled || 0} sub="Enrolled" color="blue" />
        <StatCard icon={HiChartBar} label="Quizzes" value={analytics?.total_quizzes || 0} sub="Completed" color="accent" />
        <StatCard icon={HiClipboardList} label="Tasks" value={`${stats?.completed_tasks || 0}/${stats?.total_tasks || 0}`} sub="Completed" color="green" />
      </div>

      {/* Quick Actions */}
      <div>
        <h3 className="section-title"><HiSparkles /> Quick Actions</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {quickActions.map(a => (
            <button key={a.to} onClick={() => navigate(a.to)}
              className={`glass border rounded-2xl p-4 flex flex-col items-center gap-2 hover:scale-105 transition-all duration-200 ${a.color}`}>
              <a.icon className="text-3xl" />
              <span className="text-sm font-semibold">{a.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Study Hours Chart */}
        <div className="lg:col-span-2 card">
          <h3 className="section-title"><HiChartBar /> Study Hours This Week</h3>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={analytics?.study_hours_chart || []}>
              <defs>
                <linearGradient id="studyGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="day" stroke="#4b5563" tick={{ fill: '#9ca3af', fontSize: 12 }} />
              <YAxis stroke="#4b5563" tick={{ fill: '#9ca3af', fontSize: 12 }} />
              <Tooltip contentStyle={{ background: '#1a1a2e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: '#e2e8f0' }} />
              <Area type="monotone" dataKey="hours" stroke="#6366f1" strokeWidth={2} fill="url(#studyGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Upcoming Tasks */}
        <div className="card">
          <h3 className="section-title"><HiClipboardList /> Upcoming Tasks</h3>
          {tasks.length === 0 ? (
            <div className="text-center py-8">
              <HiCheckCircle className="text-4xl text-green-400 mx-auto mb-2" />
              <p className="text-gray-400 text-sm">All caught up!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {tasks.map(t => (
                <div key={t.id} className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 dark:bg-dark-700/40 hover:bg-slate-100 dark:hover:bg-dark-700/60 transition-colors">
                  <div className={`w-2.5 h-2.5 rounded-full mt-1.5 flex-shrink-0 ${
                    t.priority === 'urgent' ? 'bg-red-500' :
                    t.priority === 'high' ? 'bg-orange-500' :
                    t.priority === 'medium' ? 'bg-yellow-500' : 'bg-green-500'
                  }`} />
                  <div className="min-w-0">
                    <p className="text-slate-900 dark:text-white text-sm font-medium truncate">{t.title}</p>
                    <p className="text-slate-500 dark:text-gray-500 text-xs capitalize">{t.category} · {t.priority}</p>
                  </div>
                </div>
              ))}
              <button onClick={() => navigate('/productivity')} className="btn-secondary w-full text-sm">
                View All <HiArrowRight />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* AI Recommendations */}
      {recommendations.length > 0 && (
        <div className="card">
          <h3 className="section-title"><HiSparkles className="text-accent-400" /> AI Recommendations For You</h3>
          <div className="grid md:grid-cols-3 gap-4">
            {recommendations.map((r, i) => (
              <div key={i} className="p-4 rounded-xl bg-slate-50 dark:bg-gradient-to-br from-primary-500/10 to-accent-500/5 border border-slate-200 dark:border-primary-500/20 hover:border-slate-300 dark:hover:border-primary-500/40 transition-all">
                <div className="flex items-center gap-2 mb-2">
                  <span className={`badge-${r.priority === 'high' ? 'red' : r.priority === 'medium' ? 'yellow' : 'green'}`}>{r.priority}</span>
                  <span className="badge-gray text-xs">{r.type}</span>
                </div>
                <p className="text-slate-900 dark:text-white text-sm font-semibold mb-1">{r.title}</p>
                <p className="text-slate-600 dark:text-gray-400 text-xs leading-relaxed">{r.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Progress */}
      {analytics?.avg_course_progress > 0 && (
        <div className="card">
          <h3 className="section-title"><HiBookOpen /> Course Progress</h3>
          <div className="flex items-center gap-4">
            <div className="flex-1">
              <div className="flex justify-between text-sm mb-2">
                <span className="text-slate-500 dark:text-gray-400">Average Progress</span>
                <span className="text-slate-900 dark:text-white font-semibold">{analytics.avg_course_progress}%</span>
              </div>
              <div className="progress-bar">
                <div className="progress-fill" style={{ width: `${analytics.avg_course_progress}%` }} />
              </div>
            </div>
            <button onClick={() => navigate('/courses')} className="btn-primary text-sm whitespace-nowrap">
              My Courses <HiArrowRight />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

