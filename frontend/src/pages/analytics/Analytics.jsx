import { useState, useEffect } from 'react'
import api from '../../api/axios'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip as RechartsTooltip, ResponsiveContainer,
  PieChart, Pie, Cell, AreaChart, Area
} from 'recharts'
import { HiChartBar, HiAcademicCap, HiClock, HiClipboardCheck } from 'react-icons/hi'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import StatCard from '../../components/shared/StatCard'

const COLORS = ['#6366f1', '#d946ef', '#14b8a6', '#f59e0b', '#ef4444']

export default function Analytics() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/analytics/student')
      .then(res => setData(res.data))
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>
  if (!data) return null

  return (
    <div className="max-w-6xl mx-auto animate-fade-in space-y-6">
      <div className="page-header">
        <h1 className="page-title flex items-center gap-2"><HiChartBar className="text-accent-400" /> Learning Analytics</h1>
        <p className="page-subtitle">Track your academic progress and performance</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={HiClock} label="Total Study Time" value={`${data.total_study_hours}h`} color="primary" />
        <StatCard icon={HiAcademicCap} label="Courses Enrolled" value={data.courses_enrolled} color="blue" />
        <StatCard icon={HiClipboardCheck} label="Task Completion" value={`${data.task_completion_rate}%`} color="green" />
        <StatCard icon={HiChartBar} label="Avg Course Progress" value={`${data.avg_course_progress}%`} color="accent" />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Study Hours */}
        <div className="card">
          <h3 className="section-title">Study Hours (Last 7 Days)</h3>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={data.study_hours_chart}>
              <defs>
                <linearGradient id="colorHours" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.8}/>
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <XAxis dataKey="day" stroke="#6b7280" />
              <YAxis stroke="#6b7280" />
              <RechartsTooltip contentStyle={{ backgroundColor: '#1a1a2e', borderColor: '#374151' }} />
              <Area type="monotone" dataKey="hours" stroke="#6366f1" fillOpacity={1} fill="url(#colorHours)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Quiz Performance */}
        <div className="card">
          <h3 className="section-title">Recent Quiz Performance</h3>
          {data.quiz_performance?.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={data.quiz_performance} layout="vertical" margin={{ left: 20 }}>
                <XAxis type="number" domain={[0, 100]} stroke="#6b7280" />
                <YAxis dataKey="topic" type="category" stroke="#6b7280" width={100} tick={{ fontSize: 12 }} />
                <RechartsTooltip contentStyle={{ backgroundColor: '#1a1a2e', borderColor: '#374151' }} />
                <Bar dataKey="score" fill="#d946ef" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-[300px] text-gray-500 text-sm">
              Take some quizzes to see your performance
            </div>
          )}
        </div>

        {/* Subject Breakdown */}
        <div className="card lg:col-span-2">
          <h3 className="section-title">Time Spent by Subject (Minutes)</h3>
          {data.subject_breakdown?.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie data={data.subject_breakdown} dataKey="minutes" nameKey="subject" cx="50%" cy="50%" outerRadius={100} label>
                  {data.subject_breakdown.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <RechartsTooltip contentStyle={{ backgroundColor: '#1a1a2e', borderColor: '#374151' }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-[300px] text-gray-500 text-sm">
              Log study sessions to see breakdown
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

