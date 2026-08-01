import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import api from '../../api/axios'
import {
  HiMenu, HiBell, HiSearch, HiMoon, HiSun,
  HiX, HiCheckCircle
} from 'react-icons/hi'
import { formatDistanceToNow } from 'date-fns'

export default function Navbar({ onMenuClick }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [showNotifs, setShowNotifs] = useState(false)
  const [search, setSearch] = useState('')
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem('livEduDarkMode')
    const isDark = saved !== null ? saved === 'true' : true
    // Apply immediately on init
    if (isDark) {
      document.documentElement.classList.add('dark')
      document.documentElement.classList.remove('light')
    } else {
      document.documentElement.classList.remove('dark')
      document.documentElement.classList.add('light')
    }
    return isDark
  })

  useEffect(() => {
    fetchNotifications()
  }, [])

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark')
      document.documentElement.classList.remove('light')
    } else {
      document.documentElement.classList.remove('dark')
      document.documentElement.classList.add('light')
    }
    localStorage.setItem('livEduDarkMode', String(darkMode))
  }, [darkMode])

  const fetchNotifications = async () => {
    try {
      const [notifsRes, countRes] = await Promise.all([
        api.get('/notifications?limit=8'),
        api.get('/notifications/unread-count')
      ])
      setNotifications(notifsRes.data)
      setUnreadCount(countRes.data.count)
    } catch {}
  }

  const markAllRead = async () => {
    try {
      await api.put('/notifications/mark-all-read')
      setUnreadCount(0)
      setNotifications(n => n.map(x => ({ ...x, is_read: true })))
    } catch {}
  }

  const toggleDark = () => setDarkMode(prev => !prev)

  return (
    <header className="sticky top-0 z-30 h-16 w-full bg-white/95 dark:bg-dark-900/90 backdrop-blur-xl border-b border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none flex items-center px-4 sm:px-6 lg:px-8 gap-3 transition-colors duration-200">
      {/* Menu button (mobile) */}
      <button onClick={onMenuClick} className="lg:hidden text-slate-600 dark:text-gray-400 hover:text-slate-900 dark:hover:text-white p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 transition-colors">
        <HiMenu className="text-xl" />
      </button>

      {/* Search - hidden on mobile, visible on md+ */}
      <div className="hidden sm:flex flex-1 max-w-md relative">
        <HiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-gray-500 text-lg" />
        <input
          type="text"
          placeholder="Search courses, notes..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && search) navigate(`/courses?search=${search}`) }}
          className="w-full bg-slate-100 dark:bg-dark-700/50 border border-slate-300 dark:border-white/10 text-slate-900 dark:text-gray-200 placeholder-slate-400 dark:placeholder-gray-500 rounded-xl pl-10 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/40 transition-all"
        />
      </div>
      {/* Mobile search icon */}
      <button onClick={() => navigate('/courses')} className="sm:hidden p-2 rounded-xl text-slate-600 dark:text-gray-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors">
        <HiSearch className="text-xl" />
      </button>

      <div className="ml-auto flex items-center gap-2">
        {/* Dark mode toggle */}
        <button onClick={toggleDark} className="p-2 rounded-xl text-slate-600 dark:text-gray-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors" title={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}>
          {darkMode ? <HiSun className="text-xl text-yellow-400" /> : <HiMoon className="text-xl" />}
        </button>

        {/* Notifications */}
        <div className="relative">
          <button onClick={() => setShowNotifs(!showNotifs)} className="relative p-2 rounded-xl text-slate-600 dark:text-gray-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors">
            <HiBell className="text-xl" />
            {unreadCount > 0 && (
              <span className="notification-dot">{unreadCount > 9 ? '9+' : unreadCount}</span>
            )}
          </button>

          {showNotifs && (
            <div className="absolute right-0 top-12 w-80 bg-white dark:bg-transparent dark:glass-strong border border-slate-200 dark:border-white/10 shadow-xl dark:shadow-2xl rounded-2xl overflow-hidden z-50">
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-white/10">
                <h3 className="font-semibold text-slate-900 dark:text-white text-sm">Notifications</h3>
                <div className="flex items-center gap-2">
                  {unreadCount > 0 && (
                    <button onClick={markAllRead} className="text-xs text-primary-400 hover:text-primary-300">
                      Mark all read
                    </button>
                  )}
                  <button onClick={() => setShowNotifs(false)} className="text-slate-400 dark:text-gray-500 hover:text-slate-700 dark:hover:text-white">
                    <HiX className="text-sm" />
                  </button>
                </div>
              </div>
              <div className="max-h-80 overflow-y-auto">
                {notifications.length === 0 ? (
                  <p className="text-slate-400 dark:text-gray-500 text-sm text-center py-8">No notifications</p>
                ) : notifications.map(n => (
                  <div key={n.id} className={`px-4 py-3 border-b border-slate-100 dark:border-white/5 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors ${!n.is_read ? 'bg-blue-50/60 dark:bg-primary-500/5' : ''}`}>
                    <div className="flex items-start gap-3">
                      <div className={`w-2 h-2 rounded-full mt-2 flex-shrink-0 ${!n.is_read ? 'bg-primary-500' : 'bg-slate-300 dark:bg-gray-600'}`} />
                      <div className="min-w-0">
                        <p className="text-slate-800 dark:text-white text-xs font-medium leading-snug">{n.title}</p>
                        <p className="text-slate-600 dark:text-gray-400 text-xs mt-0.5 leading-snug">{n.message}</p>
                        {n.created_at && (
                          <p className="text-slate-400 dark:text-gray-600 text-xs mt-1">
                            {formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* User avatar */}
        <button onClick={() => navigate('/profile')} className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-500 to-accent-600 flex items-center justify-center font-bold text-white text-sm hover:opacity-90 transition-opacity shadow-md">
          {user?.name?.[0]?.toUpperCase() || 'U'}
        </button>
      </div>
    </header>
  )
}

