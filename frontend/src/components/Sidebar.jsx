import { NavLink, useNavigate } from 'react-router-dom';
import { useUser } from '../context/UserContext';
import {
  FiZap, FiGrid, FiMessageCircle, FiTrendingUp,
  FiUser, FiMenu, FiX
} from 'react-icons/fi';
import { GiMuscleUp, GiFruitBowl } from 'react-icons/gi';
import { useState } from 'react';

const NAV_ITEMS = [
  { to: '/dashboard', icon: FiGrid,          label: 'Dashboard'  },
  { to: '/workout',   icon: GiMuscleUp,      label: 'Workout'    },
  { to: '/diet',      icon: GiFruitBowl,     label: 'Diet Plan'  },
  { to: '/chat',      icon: FiMessageCircle, label: 'AI Chat'    },
  { to: '/progress',  icon: FiTrendingUp,    label: 'Progress'   },
  { to: '/profile',   icon: FiUser,          label: 'Profile'    },
];

export default function Sidebar() {
  const { profile } = useUser();
  const [mobileOpen, setMobileOpen] = useState(false);

  const SidebarContent = () => (
    <>
      {/* Logo */}
      <div className="px-6 py-6 border-b border-white/5">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-brand-500/20 border border-brand-500/30 flex items-center justify-center">
            <FiZap className="text-brand-400" size={18} />
          </div>
          <div>
            <div className="font-display font-black text-white text-sm leading-none">AI FITNESS</div>
            <div className="text-xs text-white/30 mt-0.5">Coach</div>
          </div>
        </div>
      </div>

      {/* Nav links */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {NAV_ITEMS.map(({ to, icon: Icon, label }) => (
          <NavLink key={to} to={to} onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `nav-link ${isActive ? 'active' : ''}`
            }>
            <Icon size={18} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* User card */}
      <div className="px-3 py-4 border-t border-white/5">
        <div className="flex items-center gap-3 px-3 py-3 rounded-xl bg-white/3">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center text-sm font-bold text-white flex-shrink-0">
            {profile?.name?.charAt(0)?.toUpperCase() || '?'}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-semibold text-white truncate">{profile?.name}</div>
            <div className="text-xs text-white/30 truncate">{profile?.goal}</div>
          </div>
          <div className="w-2 h-2 rounded-full bg-brand-400 flex-shrink-0" />
        </div>
      </div>
    </>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex flex-col w-60 min-h-screen flex-shrink-0"
        style={{ background: 'rgba(10,22,40,0.8)', backdropFilter: 'blur(20px)', borderRight: '1px solid rgba(255,255,255,0.06)' }}>
        <SidebarContent />
      </aside>

      {/* Mobile top bar */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-4 py-3"
        style={{ background: 'rgba(5,11,18,0.95)', backdropFilter: 'blur(20px)', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-brand-500/20 border border-brand-500/30 flex items-center justify-center">
            <FiZap className="text-brand-400" size={14} />
          </div>
          <span className="font-display font-black text-white text-sm">AI FITNESS</span>
        </div>
        <button className="text-white/60 hover:text-white transition-colors" onClick={() => setMobileOpen(o => !o)}>
          {mobileOpen ? <FiX size={22} /> : <FiMenu size={22} />}
        </button>
      </div>

      {/* Mobile slide-in drawer */}
      {mobileOpen && (
        <>
          <div className="lg:hidden fixed inset-0 bg-black/60 z-40" onClick={() => setMobileOpen(false)} />
          <aside className="lg:hidden fixed top-0 left-0 bottom-0 z-50 flex flex-col w-64"
            style={{ background: 'rgba(5,11,18,0.98)', backdropFilter: 'blur(20px)', borderRight: '1px solid rgba(255,255,255,0.08)' }}>
            <SidebarContent />
          </aside>
        </>
      )}
    </>
  );
}
