export default function StatCard({ icon: Icon, label, value, sub, color = 'primary', trend }) {
  const colors = {
    primary: 'from-primary-500/20 to-primary-600/10 text-primary-400',
    accent: 'from-accent-500/20 to-accent-600/10 text-accent-400',
    green: 'from-green-500/20 to-green-600/10 text-green-400',
    yellow: 'from-yellow-500/20 to-yellow-600/10 text-yellow-400',
    blue: 'from-blue-500/20 to-blue-600/10 text-blue-400',
    red: 'from-red-500/20 to-red-600/10 text-red-400',
  }
  return (
    <div className="stat-card group">
      <div className={`stat-icon bg-gradient-to-br ${colors[color]}`}>
        {Icon && <Icon className="text-2xl" />}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[#64748B] dark:text-gray-400 text-sm font-medium truncate">{label}</p>
        <p className="text-2xl font-display font-bold text-[#0F172A] dark:text-white mt-0.5">{value}</p>
        {sub && <p className="text-[#64748B] dark:text-gray-500 text-xs mt-1">{sub}</p>}
        {trend !== undefined && (
          <span className={`text-xs font-medium ${trend >= 0 ? 'text-green-400' : 'text-red-400'}`}>
            {trend >= 0 ? '↑' : '↓'} {Math.abs(trend)}%
          </span>
        )}
      </div>
    </div>
  )
}

