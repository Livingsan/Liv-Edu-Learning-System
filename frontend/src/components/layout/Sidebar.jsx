import { NavLink, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import {
  HiHome, HiAcademicCap, HiChatAlt2, HiClipboardList,
  HiChartBar, HiCog, HiUser, HiX, HiSparkles,
  HiDocumentText, HiLightningBolt, HiPuzzle, HiCollection,
  HiTemplate, HiShieldCheck, HiLogout, HiBadgeCheck
} from 'react-icons/hi'

const navItems = [
  { to: '/dashboard', icon: HiHome, label: 'Dashboard' },
  { to: '/courses', icon: HiAcademicCap, label: 'Courses' },
  { to: '/documents', icon: HiDocumentText, label: 'Documents' },
  { label: 'AI Tools', divider: true },
  { to: '/ai/chat', icon: HiChatAlt2, label: 'AI Tutor Chat' },
  { to: '/ai/quiz', icon: HiPuzzle, label: 'AI Quiz' },
  { to: '/ai/summarizer', icon: HiCollection, label: 'Note Summarizer' },
  { to: '/ai/rag', icon: HiSparkles, label: 'RAG Assistant' },
  { label: 'Productivity', divider: true },
  { to: '/productivity', icon: HiLightningBolt, label: 'Productivity' },
  { to: '/analytics', icon: HiChartBar, label: 'Analytics' },
  { label: 'Account', divider: true },
  { to: '/profile', icon: HiUser, label: 'Profile' },
]

export default function Sidebar({ isOpen, onClose }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div className="fixed inset-0 bg-black/60 z-20 lg:hidden" onClick={onClose} />
      )}

      <aside className={`
        fixed top-0 left-0 h-full w-64 z-30 flex flex-col
        bg-white dark:bg-dark-800/95 dark:backdrop-blur-xl border-r border-[#E2E8F0] dark:border-white/10
        transition-transform duration-300 ease-in-out
        ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        {/* Logo */}
        <div className="flex items-center justify-between px-5 py-5 border-b border-[#E2E8F0] dark:border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center shadow-lg shadow-primary-500/30">
              <HiSparkles className="text-white text-lg" />
            </div>
            <div>
              <h1 className="font-display font-bold text-[#0F172A] dark:text-white text-sm leading-tight">LIV Edu</h1>
              <p className="text-[#64748B] dark:text-gray-500 text-xs">Learning System</p>
            </div>
          </div>
          <button onClick={onClose} className="lg:hidden text-[#64748B] dark:text-gray-400 hover:text-[#0F172A] dark:hover:text-white p-1">
            <HiX className="text-xl" />
          </button>
        </div>

        {/* User profile strip */}
        <div className="mx-4 mt-4 p-3 bg-white dark:bg-transparent dark:glass border border-[#E2E8F0] dark:border-transparent rounded-xl flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary-500 to-accent-600 flex items-center justify-center font-bold text-white text-sm flex-shrink-0">
            {user?.name?.[0]?.toUpperCase() || 'U'}
          </div>
          <div className="min-w-0">
            <p className="text-[#0F172A] dark:text-white text-sm font-medium truncate">{user?.name || 'User'}</p>
            <span className={`text-xs capitalize px-2 py-0.5 rounded-full ${
              user?.role === 'admin' ? 'bg-red-500/20 text-red-300' :
              user?.role === 'lecturer' ? 'bg-accent-500/20 text-accent-300' :
              'bg-primary-500/20 text-primary-300'
            }`}>{user?.role}</span>
          </div>
          {user?.xp_points > 0 && (
            <div className="ml-auto flex items-center gap-1 text-yellow-400 text-xs font-semibold">
              <HiBadgeCheck />
              <span>{user.xp_points}</span>
            </div>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
          {navItems.map((item, i) => {
            if (item.divider) return (
              <div key={i} className="pt-4 pb-1 px-1">
                <p className="text-[#64748B] dark:text-gray-600 text-xs font-semibold uppercase tracking-widest">{item.label}</p>
              </div>
            )
            if (item.to === '/admin' && !['admin', 'lecturer'].includes(user?.role)) return null
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onClose}
                className={({ isActive }) => isActive ? 'sidebar-link-active' : 'sidebar-link'}
              >
                <item.icon className="text-lg flex-shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            )
          })}
          {['admin', 'lecturer'].includes(user?.role) && (
            <NavLink to="/admin" onClick={onClose} className={({ isActive }) => isActive ? 'sidebar-link-active' : 'sidebar-link'}>
              <HiShieldCheck className="text-lg flex-shrink-0" />
              <span>Admin Panel</span>
            </NavLink>
          )}
        </nav>

        {/* Logout */}
        <div className="p-3 border-t border-[#E2E8F0] dark:border-white/10">
          <button onClick={handleLogout} className="sidebar-link w-full text-red-400 hover:text-red-300 hover:bg-red-500/10">
            <HiLogout className="text-lg" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  )
}

